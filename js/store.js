/* Panel NOVUM – stan aplikacji, uprawnienia, reguły i akcje.
   W prototypie dane są trzymane w przeglądarce (localStorage). Docelowo: serwer + baza danych. */
(function () {
  const KEY = 'novum-panel-demo';
  const S = (window.S = { data: null });

  S.load = () => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const d = JSON.parse(raw);
        if (d.v === window.SEED.v) { S.data = d; S.syncAll(); return; }
      }
    } catch (e) { /* brak dostępu do localStorage */ }
    S.reset(false);
  };
  S.reset = (keepUser) => {
    const cur = keepUser && S.data ? S.data.currentUser : null;
    S.data = JSON.parse(JSON.stringify(window.SEED));
    S.data.currentUser = cur;
    S.data.read = {};
    S.syncAll();
    S.save();
  };
  // zwraca false, gdy w przeglądarce zabrakło miejsca (np. za dużo zdjęć w prototypie)
  S.save = () => { try { localStorage.setItem(KEY, JSON.stringify(S.data)); return true; } catch (e) { return false; } };

  S.me = () => S.data.users.find((u) => u.id === S.data.currentUser);
  S.user = (id) => S.data.users.find((u) => u.id === id) || { id, name: '—', dept: 'zarzad', title: '' };
  S.order = (id) => S.data.orders.find((o) => o.id === id);
  S.orderByNr = (nr) => S.data.orders.find((o) => o.nr.toLowerCase() === String(nr || '').toLowerCase());
  S.task = (id) => S.data.tasks.find((t) => t.id === id);
  S.deptUsers = (dept) => S.data.users.filter((u) => u.dept === dept);

  /* ---------- Uprawnienia (kto co może edytować) ---------- */
  const PERM = {
    orderCreate: ['sprzedaz'],
    orderSales: ['sprzedaz'],
    production: ['produkcja'],
    packing: ['magazyn'],
    transport: ['spedycja'],
    taskCreate: ['sprzedaz', 'produkcja', 'konstrukcja', 'magazyn', 'spedycja', 'marketing', 'serwis'],
    taskEdit: ['konstrukcja'],
    events: ['marketing'],
    service: ['serwis'],
    mkCreate: ['sprzedaz', 'produkcja', 'konstrukcja', 'magazyn', 'spedycja', 'marketing', 'serwis'],
    mkEdit: ['marketing'],
  };
  S.can = (act) => {
    const me = S.me();
    if (!me) return false;
    return me.dept === 'zarzad' || (PERM[act] || []).includes(me.dept);
  };
  // Dane handlowe zamówienia: zamówienia ZS – sprzedaż, zamówienia serwisowe RLS – serwis
  S.canSales = (o) => (o.kind === 'RLS' ? S.can('service') : S.can('orderSales'));

  /* ---------- Transporty (jeden transport = jedno lub kilka zamówień) ---------- */
  S.shipment = (id) => S.data.shipments.find((s) => s.id === id);
  S.shipmentOf = (o) => (o.shipmentId ? S.shipment(o.shipmentId) : null);
  S.shipOrders = (sh) => sh.orders.map(S.order).filter(Boolean);
  S.chosenOffer = (sh) => (sh && sh.chosen ? sh.offers.find((f) => f.id === sh.chosen) : null);
  S.carrierByName = (name) => S.data.carriers.find((c) => c.name === name);
  S.shipSummary = (sh) => {
    const os = S.shipOrders(sh);
    const packs = os.flatMap((o) => o.packages);
    const s = U.packSum(packs);
    return {
      os, packs, n: s.n, kg: s.kg, ldm: U.ldm(packs),
      countries: [...new Set(os.map((o) => o.country))], cities: [...new Set(os.map((o) => `${o.city} (${o.country})`))],
      buyers: [...new Set(os.map((o) => o.buyer))], due: os.map((o) => o.due).sort()[0] || null,
      payOk: os.every((o) => o.payment.ok), bombs: os.filter((o) => o.bomb).length,
    };
  };
  // Kopia danych transportu w zamówieniu (do list, kart klienta itp.) + podział kosztu wg wagi
  S.syncShipment = (sh) => {
    const os = S.shipOrders(sh);
    const ch = S.chosenOffer(sh);
    const total = os.reduce((a, o) => a + U.packSum(o.packages).kg, 0);
    for (const o of os) {
      const share = ch ? (total ? (ch.price * U.packSum(o.packages).kg) / total : ch.price / os.length) : null;
      o.shipmentId = sh.id;
      o.transport = {
        loadDate: sh.status === 'szuka' ? null : sh.loadDate, loadTime: sh.loadTime, vehicle: sh.vehicle,
        carrier: ch ? ch.carrier : null, shippedAt: sh.shippedAt, cost: share === null ? null : Math.round(share), cur: ch ? ch.cur : null,
      };
    }
  };
  S.syncAll = () => {
    S.data.shipments = S.data.shipments || [];
    for (const o of S.data.orders) if (!o.shipmentId || !S.shipment(o.shipmentId)) { o.shipmentId = null; o.transport = {}; }
    S.data.shipments.forEach(S.syncShipment);
  };
  S.carrier = (o) => (o.transport && o.transport.carrier) || '—';
  S.nextShipNr = () => {
    const t = U.today();
    const n = Math.max(0, ...S.data.shipments.map((s) => Number(s.nr.slice(3, 6)) || 0)) + 1;
    return `TR-${String(n).padStart(3, '0')}/${t.slice(5, 7)}/${t.slice(0, 4)}`;
  };
  // Załadunki w danym dniu i kolizje na rampie (odstęp mniejszy niż ustawiony slot)
  S.loadsOn = (date) => S.data.shipments.filter((s) => s.status !== 'szuka' && s.loadDate === date).sort((a, b) => U.minutes(a.loadTime) - U.minutes(b.loadTime));
  S.conflicts = (sh, date, time) => {
    const slot = Number((S.data.settings || {}).slot) || 60;
    const d = date || sh.loadDate;
    const m = U.minutes(time || sh.loadTime);
    return S.loadsOn(d).filter((x) => x.id !== sh.id && x.status === 'zlecony' && Math.abs(U.minutes(x.loadTime) - m) < slot);
  };
  // Ostatnie zlecone ceny na dany kierunek (kraj)
  S.priceHistory = (country) => S.data.shipments
    .filter((s) => s.chosen && S.shipOrders(s).some((o) => o.country === country))
    .map((s) => ({ ...S.chosenOffer(s), nr: s.nr, date: s.loadDate || s.createdAt.slice(0, 10), summary: S.shipSummary(s) }))
    .filter((x) => x.carrier && x.price > 0)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 5);

  /* ---------- Reguły dla zamówień ---------- */
  S.stageIdx = (o) => U.STAGES.findIndex((s) => s.k === o.stage);
  S.isShipped = (o) => S.stageIdx(o) >= 5;
  S.isOpen = (o) => o.stage !== 'zrealizowane';
  S.buffer = (o) => ({ 'MONTAŻ': 3, 'WYSYŁKA KRAJ': 2, 'WYSYŁKA EXPORT': 5, 'ODBIÓR WŁASNY': 1 }[o.delivery] || 3);
  S.prodDone = (o) => S.stageIdx(o) >= 2;
  S.inProd = (o) => o.stage === 'potwierdzone' || o.stage === 'produkcja';
  S.xlFriday = (o) => U.weekFriday(o.xl);
  // Opóźnienie produkcji liczone od piątku tygodnia z XL.
  // Dopóki produkcja trwa – rośnie z każdym dniem; po zakończeniu produkcji jest „zamrożone”.
  S.delay = (o) => {
    const end = S.prodDone(o) ? o.stageDates.gotowe || U.today() : U.today();
    const d = U.diff(end, S.xlFriday(o));
    return d > 0 ? d : 0;
  };
  S.lateNow = (o) => !S.prodDone(o) && S.delay(o) > 0;
  S.planSlip = (o) => !S.prodDone(o) && o.plan > o.xl;

  /* ---------- Scoring = priorytet zamówienia ---------- */
  S.score = (o) => {
    if (S.isShipped(o)) return { label: 'Gotowe' };
    if (S.prodDone(o)) return { label: o.delivery.startsWith('WYSYŁKA') ? 'WYSYŁKA' : 'Gotowe' };
    const parts = [];
    if (o.bomb) parts.push(['Bomba – przetarg / kary', 10]);
    const d = S.delay(o);
    if (d > 0) parts.push([`Opóźnienie ${d} dni (1 pkt za każde rozpoczęte 5 dni)`, Math.ceil(d / 5)]);
    else {
      const left = U.diff(S.xlFriday(o), U.today());
      if (left <= 5) parts.push(['Termin z XL w tym tygodniu', 4]);
      else if (left <= 12) parts.push(['Termin z XL w przyszłym tygodniu', 2]);
      if (o.plan > o.xl) parts.push([`Plan ${o.plan - o.xl} tyg. po terminie z XL`, 2 * (o.plan - o.xl)]);
    }
    const v = Math.floor((o.value || 0) / 50000);
    if (v > 0) parts.push([`Wartość ${U.money(o.value)} (1 pkt za każde 50 tys.)`, v]);
    return { total: parts.reduce((a, p) => a + p[1], 0), parts };
  };
  S.scoreVal = (o) => {
    const s = S.score(o);
    return s.label ? (S.isShipped(o) ? -2 : -1) : s.total;
  };

  /* ---------- Kary umowne (bomby) ---------- */
  S.penalty = (o) => {
    if (!o.bomb || !o.penalty || o.penalty.type === 'none') return null;
    const p = o.penalty;
    const perDay = p.type === 'percent' ? ((o.value || 0) * p.rate) / 100 : Number(p.rate || 0);
    const capAmt = p.cap ? ((o.value || 0) * p.cap) / 100 : Infinity;
    const done = o.stage === 'zrealizowane';
    const endNow = done ? o.stageDates.zrealizowane || U.today() : U.today();
    const daysNow = Math.max(0, U.diff(endNow, o.due));
    const daysFc = done ? daysNow : Math.max(daysNow, U.diff(S.eta(o), o.due), 0);
    const amt = (n) => Math.min(n * perDay, capAmt);
    return { perDay, capAmt, daysNow, daysFc, now: amt(daysNow), forecast: amt(daysFc), capped: daysFc * perDay > capAmt, done };
  };

  /* ---------- Obciążenie produkcji ---------- */
  S.capacity = () => Number((S.data.settings || {}).capacity) || 300;
  S.remainingHours = (o) => Math.round(((o.hours || 0) * (U.PSTAGES.length - Math.min(o.pstage || 0, U.PSTAGES.length))) / U.PSTAGES.length);
  // Obciążenie tygodnia; dla bieżącego tygodnia doliczamy zaległości z poprzednich tygodni
  S.weekLoad = (w, withBacklog) => {
    const cw = U.curWeek();
    const os = S.data.orders.filter((o) => S.inProd(o) && (o.plan === w || (withBacklog && w === cw && o.plan < cw)));
    const backlog = os.filter((o) => o.plan < w);
    return {
      h: os.reduce((a, o) => a + S.remainingHours(o), 0),
      n: os.length,
      backlogH: backlog.reduce((a, o) => a + S.remainingHours(o), 0),
      bombs: os.filter((o) => o.bomb).length,
    };
  };
  // Przewidywana data dostawy / montażu
  S.eta = (o) => {
    const i = S.stageIdx(o);
    const t = U.today();
    if (i >= 5) return o.stageDates.zrealizowane || U.addDays(o.stageDates.wyslane || t, S.buffer(o));
    let ready;
    if (i <= 1) ready = U.weekFriday(o.plan);
    else if (i === 4 && o.transport.loadDate) ready = o.transport.loadDate;
    else ready = t;
    if (ready < t) ready = t;
    return U.addDays(ready, S.buffer(o));
  };
  S.health = (o) => {
    if (S.isShipped(o)) return 'ok';
    if (S.lateNow(o)) return 'late';
    if (S.planSlip(o) || (o.bomb && S.eta(o) > o.due)) return 'risk';
    return 'ok';
  };
  S.atRisk = (o) => S.health(o) !== 'ok';

  /* ---------- Zadania ---------- */
  S.taskDays = (t) => U.diff(t.expected, U.today());
  S.taskHealth = (t) => {
    if (t.status === 'Zakończone') return 'done';
    if (t.status === 'Do weryfikacji') return 'review'; // piłka po stronie zlecającego
    const d = S.taskDays(t);
    return d < 0 ? 'late' : d <= 2 ? 'soon' : 'ok';
  };
  S.nextTaskId = () => {
    const max = Math.max(...S.data.tasks.map((t) => Number(t.id.split('_')[1]) || 0), 4000);
    return `LZN26_${max + 1}`;
  };

  /* ---------- Powiadomienia ---------- */
  S.notify = (to, text, link, kind = 'bell') => {
    S.data.notifs.unshift({ id: 'n' + Date.now() + Math.random().toString(36).slice(2, 6), to, at: U.now(), text, link, kind });
  };
  // Powiadomienia wyliczane automatycznie z terminów (przypomnienia)
  S.autoNotifs = () => {
    const t = U.today();
    const out = [];
    for (const k of S.data.tasks) {
      // wycena zaakceptowana, ale koszt jeszcze nie wpisany do Comarch
      if (k.status === 'Zakończone' && k.todo === 'Wycena' && !k.comarch) {
        out.push({ id: `a-${k.id}-comarch-${t}`, to: k.by, at: `${t}T07:05`, text: `Wycena ${k.id} zaakceptowana – wpisz koszt do Comarch i odhacz w panelu.`, link: '#/zadania/' + k.id, kind: 'money', auto: true });
      }
      if (k.status === 'Zakończone') continue;
      // wynik czeka na akceptację zlecającego – przypomnienie dla zlecającego, nie dla konstruktora
      if (k.status === 'Do weryfikacji') {
        out.push({ id: `a-${k.id}-review-${t}`, to: k.by, at: `${t}T07:00`, text: `Czeka na Twoją akceptację: ${k.id} – ${k.todo}: ${k.desc}`, link: '#/zadania/' + k.id, kind: 'check', auto: true });
        continue;
      }
      const d = S.taskDays(k);
      if (d > 2) continue;
      const text = d < 0
        ? `Zadanie ${k.id} jest po terminie (${-d} dni): ${k.desc}`
        : `Termin zadania ${k.id} mija ${U.relDays(d)}: ${k.desc}`;
      const kind = d < 0 ? 'alert' : 'clock';
      out.push({ id: `a-${k.id}-${d < 0 ? 'late' : 'soon'}-${t}`, to: k.assignee || 'dept:konstrukcja', at: `${t}T07:00`, text, link: '#/zadania/' + k.id, kind, auto: true });
      out.push({ id: `a-${k.id}-req-${d < 0 ? 'late' : 'soon'}-${t}`, to: k.by, at: `${t}T07:00`, text: `Twoje zlecenie – ${text.charAt(0).toLowerCase()}${text.slice(1)}`, link: '#/zadania/' + k.id, kind, auto: true });
    }
    for (const o of S.data.orders) {
      if (!o.bomb || !S.atRisk(o)) continue;
      const late = S.lateNow(o) ? S.delay(o) : 0;
      const pen = S.penalty(o);
      let text = late > 0
        ? `Bomba! ${o.nr} (${o.buyer}) – produkcja opóźniona o ${late} dni (od piątku tyg. ${o.xl}).`
        : `Bomba zagrożona: ${o.nr} (${o.buyer}) – plan tyg. ${o.plan}, termin z XL tyg. ${o.xl}, termin umowny ${U.fmt(o.due)}.`;
      if (pen && pen.forecast > 0) text += ` Prognoza kary: ${U.money(pen.forecast)}.`;
      out.push({ id: `a-bomb-${o.id}-${t}`, to: o.by, at: `${t}T07:00`, text, link: '#/zamowienie/' + o.id, kind: 'bomb', auto: true });
      out.push({ id: `a-bomb-p-${o.id}-${t}`, to: 'dept:produkcja', at: `${t}T07:00`, text, link: '#/zamowienie/' + o.id, kind: 'bomb', auto: true });
    }
    S.mkAutoNotifs(t).forEach((n) => out.push({ ...n, at: `${t}T07:10`, auto: true }));
    return out;
  };
  S.myNotifs = () => {
    const me = S.me();
    if (!me) return [];
    const all = [...S.autoNotifs(), ...S.data.notifs];
    const seen = new Set();
    return all
      .filter((n) => {
        const mine = n.to === me.id || n.to === 'dept:' + me.dept || n.to === 'all' || (me.dept === 'zarzad' && n.kind === 'bomb');
        if (!mine) return false;
        const key = n.text; // bez duplikatów (np. dział + osoba)
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .sort((a, b) => b.at.localeCompare(a.at));
  };
  S.isRead = (n) => (S.data.read[S.data.currentUser] || []).includes(n.id);
  S.markRead = (id) => {
    const arr = (S.data.read[S.data.currentUser] = S.data.read[S.data.currentUser] || []);
    if (!arr.includes(id)) arr.push(id);
  };
  S.unreadCount = () => S.myNotifs().filter((n) => !S.isRead(n)).length;

  /* ---------- Akcje: zamówienia ---------- */
  const log = (o, text) => o.history.push({ at: U.now(), by: S.me().id, text });
  const setStage = (o, k) => { o.stage = k; o.stageDates[k] = U.today(); };

  S.startProduction = (o) => {
    setStage(o, 'produkcja');
    o.pstage = 0;
    log(o, `Rozpoczęto produkcję – plan: tydz. ${o.plan}`);
    S.notify(o.by, `Produkcja rozpoczęła ${o.nr} (${o.buyer}) – plan na tydz. ${o.plan}.`, '#/zamowienie/' + o.id, 'factory');
  };
  // Zakończenie kolejnego etapu produkcji; po ostatnim – zamówienie gotowe
  S.advancePStage = (o) => {
    const k = o.pstage || 0;
    o.pstage = k + 1;
    log(o, `Produkcja: zakończono etap „${U.PSTAGES[k]}”`);
    if (o.pstage >= U.PSTAGES.length) S.markReady(o);
  };
  S.markReady = (o) => {
    o.pstage = U.PSTAGES.length;
    setStage(o, 'gotowe');
    log(o, 'Produkcja zakończona – gotowe do spakowania');
    S.notify('dept:magazyn', `${o.nr} gotowe do spakowania – ${o.buyer}${o.bomb ? ' (BOMBA – priorytet)' : ''}.`, '#/zamowienie/' + o.id, 'factory');
    S.notify(o.by, `${o.nr} – produkcja zakończona, zamówienie trafiło do magazynu.`, '#/zamowienie/' + o.id, 'factory');
  };
  // Przesunięcie w planie (lub samo podanie powodu opóźnienia, gdy tydzień się nie zmienia)
  S.shiftOrder = (o, w, reason, note) => {
    const old = o.plan;
    const me = S.me();
    o.plan = w;
    const why = reason ? ` (${reason}${note ? ': ' + note : ''})` : '';
    if (reason) o.delays.push({ at: U.now(), by: me.id, from: old, to: w, reason, note: note || '' });
    if (w !== old) log(o, `Przesunięto produkcję: tydz. ${old} → ${w}${why}`);
    else if (reason) log(o, `Podano powód opóźnienia${why}`);
    if (w > old) {
      const pen = S.penalty(o);
      S.notify(o.by, `Produkcja przesunęła ${o.nr} z tyg. ${old} na tyg. ${w}${why}. Przewidywana dostawa: ${U.fmt(S.eta(o))}.${pen && pen.forecast ? ` Prognoza kary: ${U.money(pen.forecast)}.` : ''}`, '#/zamowienie/' + o.id, 'alert');
    } else if (w === old && reason && o.by !== me.id) {
      S.notify(o.by, `${me.name} podał(a) powód opóźnienia ${o.nr}: ${reason}${note ? ' – ' + note : ''}.`, '#/zamowienie/' + o.id, 'alert');
    }
  };
  S.setHours = (o, h) => {
    const old = o.hours;
    o.hours = h;
    log(o, `Pracochłonność: ${old} h → ${h} h`);
  };
  S.savePacking = (o, packs, picked, photos) => {
    const first = o.stage === 'gotowe';
    o.packages = packs;
    if (picked) o.picked = picked;
    if (photos) {
      if (photos.length !== (o.photos || []).length) log(o, `Zdjęcia z pakowania: ${photos.length}`);
      o.photos = photos;
    }
    const sh = S.shipmentOf(o);
    if (sh) S.syncShipment(sh);
    const s = U.packSum(packs);
    const dims = packs.map(U.packNote).join(', ');
    if (first) {
      o.packedAt = U.now();
      o.packedBy = S.me().id;
      setStage(o, 'spakowane');
      log(o, `Spakowano: ${s.n} szt., ${U.num(s.kg)} kg`);
      const pay = o.payment.ok ? '' : ' UWAGA: brak płatności – nie wysyłać bez zgody sprzedaży.';
      S.notify('dept:spedycja', `${o.nr} spakowane (${s.n} szt., ${U.num(s.kg)} kg: ${dims}) – ${U.COUNTRIES[o.country] || o.country}, ${o.city}. Można szukać transportu.${pay}`, '#/zamowienie/' + o.id, 'box');
      S.notify(o.by, `${o.nr} spakowane: ${s.n} szt., ${U.num(s.kg)} kg. Spedycja dostała wymiary automatycznie.`, '#/zamowienie/' + o.id, 'box');
    } else {
      log(o, `Zaktualizowano wymiary: ${dims}`);
      if (S.stageIdx(o) <= 4) S.notify('dept:spedycja', `Magazyn zmienił wymiary w ${o.nr}: ${dims}.`, '#/zamowienie/' + o.id, 'box');
    }
  };
  /* ---------- Akcje: transporty ---------- */
  const shLink = (sh) => '#/spedycja/transport/' + sh.id;
  S.createShipment = (orderIds) => {
    const sh = {
      id: 'sh' + Date.now(), nr: S.nextShipNr(), orders: [], offers: [], chosen: null, loadDate: null, loadTime: '', vehicle: '',
      shippedAt: null, status: 'szuka', requests: [], createdAt: U.now(), by: S.me().id, note: '',
    };
    S.data.shipments.push(sh);
    orderIds.forEach((id) => S.addToShipment(sh, id, true));
    S.syncShipment(sh);
    return sh;
  };
  S.addToShipment = (sh, oid, silent) => {
    const o = S.order(oid);
    if (!o || sh.orders.includes(oid)) return;
    const prev = S.shipmentOf(o);
    if (prev && prev.id !== sh.id) S.removeFromShipment(prev, oid);
    sh.orders.push(oid);
    o.shipmentId = sh.id;
    log(o, `Dodano do transportu ${sh.nr}${sh.orders.length > 1 ? ` (razem ${sh.orders.length} zamówienia)` : ''}`);
    if (!silent) S.syncShipment(sh);
  };
  S.removeFromShipment = (sh, oid) => {
    const o = S.order(oid);
    sh.orders = sh.orders.filter((x) => x !== oid);
    if (o) { o.shipmentId = null; o.transport = {}; log(o, `Usunięto z transportu ${sh.nr}`); }
    if (!sh.orders.length) S.data.shipments = S.data.shipments.filter((s) => s.id !== sh.id);
    else S.syncShipment(sh);
  };
  S.addOffer = (sh, f) => {
    f.id = 'f' + Date.now();
    sh.offers.push(f);
    S.shipOrders(sh).forEach((o) => log(o, `Oferta transportu (${sh.nr}): ${f.carrier}, ${U.money(f.price, f.cur)}`));
  };
  S.removeOffer = (sh, id) => {
    sh.offers = sh.offers.filter((f) => f.id !== id);
    if (sh.chosen === id) sh.chosen = null;
  };
  S.recordRequest = (sh, carrierIds) => {
    sh.requests.push({ at: U.now(), by: S.me().id, carriers: carrierIds });
    const names = carrierIds.map((id) => (S.data.carriers.find((c) => c.id === id) || {}).name).filter(Boolean).join(', ');
    S.shipOrders(sh).forEach((o) => log(o, `Wysłano zapytanie o transport (${sh.nr}) do: ${names}`));
  };
  // Zlecenie transportu (lub zmiana terminu załadunku, gdy transport już zlecony)
  S.chooseOffer = (sh, id, date, time, vehicle) => {
    const f = sh.offers.find((x) => x.id === id);
    const resched = sh.status === 'zlecony' && sh.chosen === id;
    sh.chosen = id;
    sh.loadDate = date;
    sh.loadTime = time;
    sh.vehicle = vehicle;
    sh.status = 'zlecony';
    const os = S.shipOrders(sh);
    for (const o of os) {
      if (o.stage === 'spakowane') setStage(o, 'transport');
      log(o, `${resched ? 'Zmiana terminu załadunku' : 'Zlecono transport'} ${sh.nr}: ${f.carrier}, załadunek ${U.fmt(date)} ${time}${vehicle ? ' (' + vehicle + ')' : ''}`);
    }
    S.syncShipment(sh);
    const nrs = os.map((o) => o.nr).join(', ');
    for (const by of [...new Set(os.map((o) => o.by))]) {
      S.notify(by, `${resched ? 'Zmiana terminu załadunku' : 'Transport zlecony'} (${sh.nr}): ${nrs} – ${f.carrier}, załadunek ${U.fmt(date)} o ${time}.`, shLink(sh), 'truck');
    }
    S.notify('dept:magazyn', `${resched ? 'Zmiana terminu! ' : ''}Załadunek ${sh.nr} (${nrs}): ${U.fmt(date)} o ${time}, ${f.carrier}${vehicle ? ' (' + vehicle + ')' : ''}.`, shLink(sh), 'truck');
  };
  S.markShipped = (sh) => {
    const os = S.shipOrders(sh);
    const unpaid = os.filter((o) => !o.payment.ok);
    if (unpaid.length) return `Nie można wysłać – brak płatności: ${unpaid.map((o) => o.nr).join(', ')}.`;
    sh.status = 'wyslany';
    sh.shippedAt = U.today();
    for (const o of os) {
      setStage(o, 'wyslane');
      log(o, `Towar wyjechał z zakładu (${sh.nr})`);
      S.notify(o.by, `${o.nr} wyjechało z zakładu (${o.buyer}) – ${sh.nr}.`, '#/zamowienie/' + o.id, 'truck');
    }
    S.syncShipment(sh);
    return null;
  };
  S.saveCarrier = (d) => {
    const c = d.id ? S.data.carriers.find((x) => x.id === d.id) : null;
    if (c) Object.assign(c, d);
    else S.data.carriers.push({ ...d, id: 'c' + Date.now() });
  };

  /* ---------- Akcje: serwis ---------- */
  S.setSvcDecision = (o, decision, free, note) => {
    const old = o.svc.decision;
    o.svc.decision = decision;
    o.svc.free = free;
    log(o, `Decyzja reklamacyjna: ${old || '—'} → ${decision}${free ? ' (bezpłatnie)' : ''}${note ? ' – ' + note : ''}`);
    if (decision === 'Uznana' && o.stage === 'potwierdzone') {
      S.notify('dept:produkcja', `Reklamacja ${o.svc.ref || o.nr} uznana – ${o.nr} (${o.buyer}) do realizacji.`, '#/zamowienie/' + o.id, 'wrench');
    }
  };
  S.markDone = (o) => {
    setStage(o, 'zrealizowane');
    log(o, o.delivery === 'MONTAŻ' ? 'Montaż zakończony – zamówienie zrealizowane' : 'Dostawa potwierdzona – zamówienie zrealizowane');
    // gotowa realizacja → sygnał dla marketingu (zdjęcia, zgoda klienta, referencje)
    if (o.kind === 'ZS' && !o.showcase) {
      o.showcase = { status: 'todo', asked: null, photos: '', consent: '', refLetter: '', channels: [], note: '' };
      S.notify('dept:marketing', `Nowa realizacja: ${o.nr} (${o.buyer}, ${o.city}) – zaplanuj zdjęcia i referencje.`, '#/marketing/realizacje', 'camera');
    }
  };
  S.setPayment = (o, ok, note) => {
    o.payment = { ok, note: ok ? '' : note };
    log(o, ok ? 'Płatność potwierdzona' : `Wstrzymano wysyłkę – ${note}`);
    if (ok && ['spakowane', 'transport'].includes(o.stage)) S.notify('dept:spedycja', `Płatność za ${o.nr} potwierdzona – można wysyłać.`, '#/zamowienie/' + o.id, 'money');
    if (!ok && S.stageIdx(o) >= 2) S.notify('dept:spedycja', `${o.nr}: brak płatności – nie wysyłać (${note}).`, '#/zamowienie/' + o.id, 'money');
  };
  S.setBomb = (o, on, note, penalty) => {
    o.bomb = on;
    o.bombNote = on ? note : '';
    o.penalty = on ? penalty : null;
    const pdesc = on && penalty && penalty.type !== 'none'
      ? ` · kara ${penalty.type === 'percent' ? penalty.rate + '% wartości' : U.money(penalty.rate)}/dzień${penalty.cap ? `, limit ${penalty.cap}%` : ''}`
      : '';
    log(o, on ? `Oznaczono jako BOMBA: ${note}${pdesc}` : 'Usunięto oznaczenie BOMBA');
    if (on) S.notify('dept:produkcja', `${o.nr} oznaczone jako BOMBA (${note}). Termin: ${U.fmt(o.due)}.`, '#/zamowienie/' + o.id, 'bomb');
  };
  S.addComment = (o, text, dept) => {
    const me = S.me();
    o.comments.push({ by: me.id, at: U.now(), text });
    log(o, 'Dodano komentarz');
    const short = text.length > 90 ? text.slice(0, 90) + '…' : text;
    if (dept) S.notify('dept:' + dept, `${me.name} w ${o.nr}: „${short}”`, '#/zamowienie/' + o.id, 'chat');
    if (o.by !== me.id) S.notify(o.by, `${me.name} w ${o.nr}: „${short}”`, '#/zamowienie/' + o.id, 'chat');
  };
  S.createOrder = (d) => {
    const o = {
      id: 'o' + Date.now(), nr: d.nr, by: S.me().id, buyer: d.buyer, country: d.country, city: d.city, delivery: d.delivery,
      orderDate: U.today(), xl: Number(d.xl), plan: Number(d.xl), due: d.due, montage: d.montage || null, invoice: null,
      stage: 'potwierdzone', bomb: !!d.bomb, bombNote: d.bomb ? d.bombNote || 'Ważne zamówienie' : '', value: Number(d.value || 0),
      penalty: d.bomb ? d.penalty || { type: 'none', rate: 0, cap: 0 } : null, hours: Number(d.hours || 0), pstage: 0, delays: [],
      payment: { ok: true, note: '' }, items: d.items, packages: [], packedAt: null, packedBy: null,
      kind: d.kind || 'ZS', svc: d.svc || null, picked: [], photos: [], shipmentId: null, transport: {},
      comments: [], history: [], stageDates: { potwierdzone: U.today() },
    };
    o.history.push({ at: U.now(), by: S.me().id, text: o.kind === 'RLS' ? `Utworzono zgłoszenie serwisowe (${o.svc.type})` : 'Utworzono zamówienie' });
    S.data.orders.unshift(o);
    if (o.kind === 'RLS' && d.stock) {
      // części z magazynu – od razu do kompletacji i pakowania
      o.pstage = U.PSTAGES.length;
      setStage(o, 'gotowe');
      o.history.push({ at: U.now(), by: S.me().id, text: 'Części z magazynu – przekazano do pakowania' });
      S.notify('dept:magazyn', `Serwis: ${o.nr} (${o.svc.type}) – części z magazynu do spakowania dla ${o.buyer}.`, '#/zamowienie/' + o.id, 'wrench');
    } else if (o.kind === 'RLS') {
      if (o.svc.type !== 'Reklamacja' || o.svc.decision === 'Uznana') S.notify('dept:produkcja', `Serwis: ${o.nr} (${o.svc.type}) do wykonania – ${o.buyer}, termin ${U.fmt(o.due)}.`, '#/zamowienie/' + o.id, 'wrench');
    } else {
      S.notify('dept:produkcja', `Nowe zamówienie ${o.nr} (${o.buyer}) – termin z XL: tydz. ${o.xl}${o.bomb ? ', BOMBA' : ''}.`, '#/zamowienie/' + o.id, o.bomb ? 'bomb' : 'list');
    }
    return o;
  };

  /* ---------- Akcje: zadania konstrukcyjne ---------- */
  const tlog = (t, text) => t.history.push({ at: U.now(), by: S.me().id, text });
  S.createTask = (d) => {
    const me = S.me();
    const t = {
      id: S.nextTaskId(), todo: d.todo, dev: d.dev, cat: d.cat, desc: d.desc, ref: d.ref || '', by: me.id,
      reqDept: me.title || U.DEPTS[me.dept].name, created: U.today(), expected: d.expected, assignee: d.assignee || null,
      planned: null, status: 'Nowe', priority: d.priority || 'Normalny', comments: [], history: [],
      code: d.code || '', est: Number(d.est) || ({ Wycena: 3, 'Karta techniczna': 6, Instrukcja: 6, Dokumentacja: 12, Rysunek: 4 }[d.todo] || 4),
      blocks: !!d.blocks, review: null, comarch: null,
    };
    tlog(t, 'Utworzono zadanie');
    S.data.tasks.push(t);
    const msg = `Nowe zadanie ${t.id} od ${me.name}: ${t.desc} (termin ${U.fmt(t.expected)}).`;
    S.notify(t.assignee || 'dept:konstrukcja', msg, '#/zadania/' + t.id, 'compass');
    const o = S.orderByNr(t.ref);
    if (o) log(o, `Zlecono zadanie konstrukcyjne ${t.id}: ${t.todo}${t.blocks ? ' – blokuje produkcję do czasu zakończenia' : ''}`);
    if (o && t.blocks) S.notify('dept:produkcja', `${o.nr} czeka na dokumentację: ${t.id} (${t.todo}), termin ${U.fmt(t.expected)}.`, '#/zamowienie/' + o.id, 'compass');
    return t;
  };

  /* ---------- Weryfikacja wyniku zadania przez zlecającego ---------- */
  S.canReview = (t) => { const me = S.me(); return !!me && (me.id === t.by || me.dept === 'zarzad'); };
  S.submitForReview = (t, note) => {
    const me = S.me();
    t.status = 'Do weryfikacji';
    t.review = { state: 'pending', by: me.id, at: U.now(), note: note || '' };
    tlog(t, `Przekazano do weryfikacji${note ? ': ' + note : ''}`);
    S.notify(t.by, `${t.id} gotowe do sprawdzenia (${me.name}): ${t.todo} – ${t.desc}${note ? ` · „${note}”` : ''}`, '#/zadania/' + t.id, 'check');
  };
  S.acceptTask = (t, note, comarch) => {
    const me = S.me();
    t.status = 'Zakończone';
    t.review = { state: 'accepted', by: me.id, at: U.now(), note: note || '' };
    if (t.todo === 'Wycena' && comarch) t.comarch = { by: me.id, at: U.now() };
    tlog(t, `Zaakceptowano${note ? ': ' + note : ''}${t.todo === 'Wycena' ? (comarch ? ' · koszt wpisany do Comarch' : ' · koszt jeszcze nie wpisany do Comarch') : ''}`);
    if (t.assignee && t.assignee !== me.id) S.notify(t.assignee, `${me.name} zaakceptował(a) ${t.id}${note ? `: „${note}”` : ''}.`, '#/zadania/' + t.id, 'check');
    const o = S.orderByNr(t.ref);
    if (o) log(o, `Zadanie konstrukcyjne ${t.id} zakończone`);
    if (o && t.blocks && !S.blockingTasks(o).length) {
      S.notify('dept:produkcja', `Dokumentacja gotowa: ${t.id} – ${o.nr} (${o.buyer}) nie czeka już na dział konstrukcyjny.`, '#/zamowienie/' + o.id, 'check');
      if (o.by !== me.id) S.notify(o.by, `${o.nr}: zakończono ${t.id} (${t.todo}) – produkcja odblokowana.`, '#/zamowienie/' + o.id, 'check');
    }
  };
  S.returnTask = (t, note) => {
    const me = S.me();
    t.status = 'Do poprawy';
    t.review = { state: 'returned', by: me.id, at: U.now(), note };
    tlog(t, `Zwrócono do poprawki: ${note}`);
    S.notify(t.assignee || 'dept:konstrukcja', `${me.name} zwrócił(a) ${t.id} do poprawki: „${note}”`, '#/zadania/' + t.id, 'alert');
  };
  S.setComarch = (t) => {
    t.comarch = { by: S.me().id, at: U.now() };
    tlog(t, 'Koszt z wyceny wpisany do Comarch');
  };
  // Zadania, na które czeka produkcja danego zamówienia
  S.blockingTasks = (o) => S.data.tasks.filter((t) => t.blocks && t.status !== 'Zakończone' && t.ref && t.ref.toLowerCase() === o.nr.toLowerCase());

  /* ---------- Biblioteka dokumentacji (linki do Dysku Google) ---------- */
  S.taskDocs = (t) => S.data.docs.filter((d) => d.taskId === t.id);
  S.addDoc = (d) => {
    const me = S.me();
    const doc = { id: 'd' + Date.now(), at: U.now(), by: me.id, client: false, taskId: null, ...d };
    S.data.docs.push(doc);
    const t = doc.taskId ? S.task(doc.taskId) : null;
    if (t) {
      tlog(t, `Dodano plik: ${doc.kind} – ${doc.name} (rev ${doc.ver})`);
      const to = me.id === t.by ? t.assignee || 'dept:konstrukcja' : t.by;
      S.notify(to, `${me.name} dodał(a) plik do ${t.id}: ${doc.name} (rev ${doc.ver}).`, '#/zadania/' + t.id, 'compass');
    }
    return doc;
  };
  S.removeDoc = (id) => { S.data.docs = S.data.docs.filter((d) => d.id !== id); };
  // Najnowsza wersja każdego dokumentu (ten sam kod + rodzaj + nazwa)
  S.latestDocs = (list) => {
    const m = {};
    for (const d of list) {
      const k = `${d.code}|${d.kind}|${d.name}`;
      if (!m[k] || String(d.ver).localeCompare(String(m[k].ver), 'pl', { numeric: true }) > 0) m[k] = d;
    }
    return Object.values(m);
  };
  S.docsForCodes = (codes) => S.latestDocs(S.data.docs.filter((d) => codes.includes(d.code) && d.kind !== 'Wycena'));

  /* ---------- Obciążenie konstruktorów ---------- */
  S.kCapacity = () => Number((S.data.settings || {}).kCapacity) || 32;
  // tydzień zadania: planowany termin, a gdy go brak – oczekiwany; zaległe liczą się do bieżącego tygodnia
  S.taskWeek = (t) => {
    const d = t.planned || t.expected;
    return d < U.weekMonday(U.curWeek()) ? U.curWeek() : U.isoWeek(d);
  };
  S.kLoad = (uid, w) => {
    const ts = S.data.tasks.filter((t) => ['Nowe', 'W toku', 'Do poprawy'].includes(t.status) && (uid === null ? !t.assignee : t.assignee === uid) && S.taskWeek(t) === w);
    return { h: ts.reduce((a, t) => a + (Number(t.est) || 0), 0), ts };
  };
  S.updateTask = (t, patch) => {
    const me = S.me();
    if (patch.status && patch.status !== t.status) {
      tlog(t, `Status: ${t.status} → ${patch.status}`);
      if (t.by !== me.id) S.notify(t.by, `${t.id}: status zmieniony na „${patch.status}” (${me.name}).`, '#/zadania/' + t.id, patch.status === 'Zakończone' ? 'check' : 'compass');
      t.status = patch.status;
    }
    if (patch.assignee !== undefined && (patch.assignee || null) !== t.assignee) {
      t.assignee = patch.assignee || null;
      tlog(t, t.assignee ? `Przypisano: ${S.user(t.assignee).name}` : 'Usunięto przypisanie');
      if (t.assignee && t.assignee !== me.id) S.notify(t.assignee, `Przypisano Ci zadanie ${t.id}: ${t.desc}`, '#/zadania/' + t.id, 'compass');
    }
    if (patch.est !== undefined && Number(patch.est) !== Number(t.est)) {
      tlog(t, `Szacowany czas: ${t.est} h → ${patch.est} h`);
      t.est = Number(patch.est);
    }
    if (patch.planned !== undefined && (patch.planned || null) !== t.planned) {
      t.planned = patch.planned || null;
      tlog(t, `Planowany termin realizacji: ${U.fmt(t.planned)}`);
      if (t.planned && t.planned > t.expected) S.notify(t.by, `${t.id}: planowany termin ${U.fmt(t.planned)} jest późniejszy niż oczekiwany (${U.fmt(t.expected)}).`, '#/zadania/' + t.id, 'alert');
    }
  };
  S.addTaskComment = (t, text) => {
    const me = S.me();
    t.comments.push({ by: me.id, at: U.now(), text });
    tlog(t, 'Dodano komentarz');
    const short = text.length > 90 ? text.slice(0, 90) + '…' : text;
    const to = me.id === t.by ? t.assignee || 'dept:konstrukcja' : t.by;
    S.notify(to, `${me.name} w ${t.id}: „${short}”`, '#/zadania/' + t.id, 'chat');
  };

  /* ================= Marketing ================= */
  S.mreq = (id) => (S.data.mreqs || []).find((r) => r.id === id);
  S.event = (id) => S.data.events.find((x) => x.id === id);
  S.nextMreqId = () => `MKT-${String(Math.max(0, ...S.data.mreqs.map((r) => Number(r.id.split('-')[1]) || 0)) + 1).padStart(3, '0')}`;
  S.mDays = (r) => U.diff(r.expected, U.today());
  S.mHealth = (r) => {
    if (r.status === 'Zakończone') return 'done';
    if (r.status === 'Do weryfikacji') return 'review';
    const d = S.mDays(r);
    return d < 0 ? 'late' : d <= 2 ? 'soon' : 'ok';
  };
  S.canReviewMk = (r) => { const me = S.me(); return !!me && (me.id === r.by || me.dept === 'zarzad'); };
  S.mreqsFor = (o) => (S.data.mreqs || []).filter((r) => r.ref && r.ref.toLowerCase() === o.nr.toLowerCase());

  // Typ klienta – w prototypie z nazwy i kraju; docelowo z kartoteki klienta w Comarch
  S.clientType = (o) => o.ctype || (o.country !== 'PL' ? 'Dystrybutor'
    : /^(GMINA|MIASTO|POWIAT|SZKOŁA|ZESPÓŁ SZKÓŁ|PRZEDSZKOLE MIEJSKIE)/i.test(o.buyer) ? 'Samorząd (JST)' : 'Firma / inwestor');
  // Wydarzenia i komunikaty, które zobaczy klient z danego kraju i typu (puste listy = wszyscy)
  S.eventsFor = (country, ctype) => {
    const t = U.today();
    return S.data.events
      .filter((x) => x.visible && (x.end || x.date) >= t && (!x.countries.length || x.countries.includes(country)) && (!x.segments.length || x.segments.includes(ctype)))
      .sort((a, b) => (a.type === 'Komunikat' ? 0 : 1) - (b.type === 'Komunikat' ? 0 : 1) || a.date.localeCompare(b.date));
  };
  // Wydarzenie widoczne za granicą bez wersji EN – klient zobaczy polski tekst
  S.needsEn = (x) => x.visible && !x.en && (!x.countries.length || x.countries.some((c) => c !== 'PL'));
  S.prepWho = (p) => (p.to.startsWith('dept:') ? U.DEPTS[p.to.slice(5)].name : S.user(p.to).name);
  S.canPrep = (p) => { const me = S.me(); return !!me && (S.can('events') || p.to === me.id || p.to === 'dept:' + me.dept); };
  S.prepMine = (p) => { const me = S.me(); return !!me && (p.to === me.id || p.to === 'dept:' + me.dept); };
  S.prepAll = () => S.data.events.flatMap((ev) => (ev.prep || []).map((p) => ({ ev, p })));

  // Przypomnienia marketingu (zlecenia, przygotowania, zdjęcia od klientów, cenniki)
  S.mkAutoNotifs = (t) => {
    const out = [];
    for (const r of S.data.mreqs || []) {
      const L = '#/marketing/' + r.id;
      if (r.status === 'Zakończone') continue;
      if (r.status === 'Do weryfikacji') { out.push({ id: `a-${r.id}-review-${t}`, to: r.by, text: `Czeka na Twoją akceptację: ${r.id} – ${r.title}`, link: L, kind: 'check' }); continue; }
      const d = S.mDays(r);
      if (d > 2) continue;
      const text = d < 0 ? `Zlecenie ${r.id} jest po terminie (${-d} dni): ${r.title}` : `Termin zlecenia ${r.id} mija ${U.relDays(d)}: ${r.title}`;
      out.push({ id: `a-${r.id}-${d < 0 ? 'late' : 'soon'}-${t}`, to: r.assignee || 'dept:marketing', text, link: L, kind: d < 0 ? 'alert' : 'clock' });
      out.push({ id: `a-${r.id}-req-${t}`, to: r.by, text: `Twoje zlecenie – ${text.charAt(0).toLowerCase()}${text.slice(1)}`, link: L, kind: d < 0 ? 'alert' : 'clock' });
    }
    for (const { ev, p } of S.prepAll()) {
      if (p.done) continue;
      const d = U.diff(p.due, t);
      if (d > 2) continue;
      out.push({ id: `a-prep-${ev.id}-${p.id}-${t}`, to: p.to, text: `${d < 0 ? `Po terminie (${-d} dni)` : `Termin ${U.relDays(d)}`}: ${p.text} – przygotowania do „${ev.title}”`, link: '#/marketing/kampanie', kind: d < 0 ? 'alert' : 'clock' });
      if (d < 0 && p.to !== ev.by) out.push({ id: `a-prep-o-${ev.id}-${p.id}-${t}`, to: ev.by, text: `${S.prepWho(p)} – po terminie: ${p.text} („${ev.title}”)`, link: '#/marketing/kampanie', kind: 'alert' });
    }
    for (const o of S.data.orders) {
      const sc = o.showcase;
      if (!sc || sc.status !== 'asked' || !sc.asked) continue;
      const n = U.diff(t, sc.asked.at);
      if (n >= 10) out.push({ id: `a-show-${o.id}-${t}`, to: o.by, text: `Marketing od ${n} dni czeka na zdjęcia z realizacji ${o.nr} (${o.buyer}) – poproś klienta o zdjęcia i zgodę na publikację.`, link: '#/zamowienie/' + o.id, kind: 'camera' });
    }
    for (const m of S.latestMats(S.data.materials || [])) {
      if (!m.validTo) continue;
      const d = U.diff(m.validTo, t);
      if (d > 45) continue;
      out.push({ id: `a-mat-${m.id}-${t}`, to: 'dept:marketing', link: '#/marketing/materialy', kind: 'file',
        text: d < 0 ? `${S.matLabel(m)} – ważność minęła ${U.fmt(m.validTo)} – handlowcy nie mają aktualnej wersji.` : `${S.matLabel(m)} traci ważność ${U.fmt(m.validTo)} (${U.relDays(d)}) – przygotuj nową wersję.` });
    }
    return out;
  };

  /* ---------- Zlecenia do marketingu ---------- */
  const mlog = (r, text) => r.history.push({ at: U.now(), by: S.me().id, text });
  const mlink = (r) => '#/marketing/' + r.id;
  S.createMreq = (d) => {
    const me = S.me();
    const r = {
      id: S.nextMreqId(), type: d.type, title: d.title, desc: d.desc || '', ref: d.ref || '', lang: d.lang || 'PL', by: me.id,
      created: U.today(), expected: d.expected, assignee: d.assignee || null, status: 'Nowe', priority: d.priority || 'Normalny',
      files: [], comments: [], history: [], review: null,
    };
    mlog(r, 'Utworzono zlecenie');
    S.data.mreqs.push(r);
    if (r.assignee !== me.id) S.notify(r.assignee || 'dept:marketing', `Nowe zlecenie ${r.id} od ${me.name}: ${r.title} (termin ${U.fmt(r.expected)}).`, mlink(r), 'megaphone');
    const o = S.orderByNr(r.ref);
    if (o) log(o, `Zlecono marketingowi ${r.id}: ${r.type}`);
    return r;
  };
  S.mUpdate = (r, patch) => {
    const me = S.me();
    if (patch.status && patch.status !== r.status) {
      mlog(r, `Status: ${r.status} → ${patch.status}`);
      if (r.by !== me.id) S.notify(r.by, `${r.id}: status zmieniony na „${patch.status}” (${me.name}).`, mlink(r), 'megaphone');
      r.status = patch.status;
    }
    if (patch.assignee !== undefined && (patch.assignee || null) !== r.assignee) {
      r.assignee = patch.assignee || null;
      mlog(r, r.assignee ? `Przypisano: ${S.user(r.assignee).name}` : 'Usunięto przypisanie');
      if (r.assignee && r.assignee !== me.id) S.notify(r.assignee, `Przypisano Ci zlecenie ${r.id}: ${r.title}`, mlink(r), 'megaphone');
    }
  };
  S.mSubmit = (r, note) => {
    const me = S.me();
    r.status = 'Do weryfikacji';
    r.review = { state: 'pending', by: me.id, at: U.now(), note: note || '' };
    mlog(r, `Przekazano do akceptacji${note ? ': ' + note : ''}`);
    S.notify(r.by, `${r.id} gotowe do akceptacji (${me.name}): ${r.title}${note ? ` – „${note}”` : ''}`, mlink(r), 'check');
  };
  S.mAccept = (r, note) => {
    const me = S.me();
    r.status = 'Zakończone';
    r.review = { state: 'accepted', by: me.id, at: U.now(), note: note || '' };
    mlog(r, `Zaakceptowano${note ? ': ' + note : ''}`);
    if (r.assignee && r.assignee !== me.id) S.notify(r.assignee, `${me.name} zaakceptował(a) ${r.id}${note ? `: „${note}”` : ''}.`, mlink(r), 'check');
    const o = S.orderByNr(r.ref);
    if (o) log(o, `Marketing: ${r.id} (${r.type}) gotowe`);
  };
  S.mReturn = (r, note) => {
    const me = S.me();
    r.status = 'Do poprawy';
    r.review = { state: 'returned', by: me.id, at: U.now(), note };
    mlog(r, `Zwrócono do poprawki: ${note}`);
    S.notify(r.assignee || 'dept:marketing', `${me.name} zwrócił(a) ${r.id} do poprawki: „${note}”`, mlink(r), 'alert');
  };
  S.mAddFile = (r, name, url, silent) => {
    const me = S.me();
    r.files.push({ id: 'mf' + Date.now(), name, url, at: U.now(), by: me.id });
    mlog(r, `Dodano plik: ${name}`);
    const to = me.id === r.by ? r.assignee || 'dept:marketing' : r.by;
    if (!silent && to !== me.id) S.notify(to, `${me.name} dodał(a) plik do ${r.id}: ${name}.`, mlink(r), 'file');
  };
  S.mRemoveFile = (r, fid) => {
    const f = r.files.find((x) => x.id === fid);
    r.files = r.files.filter((x) => x.id !== fid);
    if (f) mlog(r, `Usunięto link: ${f.name}`);
  };
  S.mComment = (r, text) => {
    const me = S.me();
    r.comments.push({ by: me.id, at: U.now(), text });
    mlog(r, 'Dodano komentarz');
    const short = text.length > 90 ? text.slice(0, 90) + '…' : text;
    const to = me.id === r.by ? r.assignee || 'dept:marketing' : r.by;
    S.notify(to, `${me.name} w ${r.id}: „${short}”`, mlink(r), 'chat');
  };

  /* ---------- Kampanie, wydarzenia, komunikaty ---------- */
  // Odpowiedzialny za punkt z szablonu: zadania marketingu – autor wydarzenia, pozostałe – cały dział
  const prepTo = (dept, me) => (dept === me.dept ? me.id : 'dept:' + dept);
  const notifyPrep = (ev, items) => {
    const me = S.me();
    const by = {};
    items.filter((p) => p.to !== me.id).forEach((p) => (by[p.to] = by[p.to] || []).push(p));
    for (const [to, ps] of Object.entries(by)) {
      S.notify(to, `Marketing – przygotowania do „${ev.title}” (${U.fmt(ev.date)}): ${ps.map((p) => `${p.text} do ${U.fmtShort(p.due)}`).join('; ')}.`, '#/marketing/kampanie', 'megaphone');
    }
  };
  S.createEvent = (d, tpl) => {
    const me = S.me();
    const ev = { id: 'e' + Date.now(), by: me.id, status: 'Planowane', countries: [], segments: [], en: null, prep: [], ...d };
    (U.PREP_TEMPLATES[tpl] || []).forEach(([text, dept, days], i) => {
      ev.prep.push({ id: 'p' + Date.now() + i, text, to: prepTo(dept, me), due: U.max(U.addDays(ev.date, -days), U.today()), done: null });
    });
    S.data.events.push(ev);
    if (ev.visible) S.notify('all', `Marketing: nowe ${ev.type === 'Komunikat' ? 'ogłoszenie' : 'wydarzenie'} „${ev.title}” (${U.fmt(ev.date)}).`, '#/marketing/kampanie', 'megaphone');
    notifyPrep(ev, ev.prep);
    return ev;
  };
  S.updateEvent = (ev, patch) => Object.assign(ev, patch);
  S.addPrep = (ev, text, to, due) => {
    const p = { id: 'p' + Date.now(), text, to, due, done: null };
    ev.prep.push(p);
    notifyPrep(ev, [p]);
    return p;
  };
  S.togglePrep = (ev, pid) => {
    const me = S.me();
    const p = ev.prep.find((x) => x.id === pid);
    p.done = p.done ? null : { by: me.id, at: U.now() };
    if (p.done && ev.by !== me.id) S.notify(ev.by, `${me.name}: gotowe – ${p.text} („${ev.title}”).`, '#/marketing/kampanie', 'check');
    return p;
  };
  S.removePrep = (ev, pid) => { ev.prep = ev.prep.filter((x) => x.id !== pid); };

  /* ---------- Bank tematów do newslettera ---------- */
  S.addTopic = (text) => {
    const me = S.me();
    const tp = { id: 'tp' + Date.now(), text, by: me.id, at: U.now(), eventId: null };
    S.data.topics.push(tp);
    if (me.dept !== 'marketing') S.notify('dept:marketing', `${me.name} zgłasza temat do newslettera: „${text}”.`, '#/marketing/kampanie', 'megaphone');
    return tp;
  };

  /* ---------- Realizacje: zdjęcia od klientów, zgody, referencje ---------- */
  const showCalc = (sc) => (sc.skip || sc.consent === 'none' ? 'skip' : sc.channels.length ? 'published' : sc.photos ? 'photos' : sc.asked ? 'asked' : 'todo');
  S.showAsk = (o) => {
    const me = S.me();
    o.showcase.asked = { by: me.id, at: U.now() };
    o.showcase.skip = false;
    o.showcase.status = showCalc(o.showcase);
    log(o, 'Marketing poprosił handlowca o zdjęcia z realizacji i zgodę klienta');
    if (o.by !== me.id) S.notify(o.by, `Marketing prosi: poproś klienta ${o.buyer} o zdjęcia z realizacji ${o.nr} i zgodę na publikację. Gotowa treść prośby jest na karcie zamówienia.`, '#/zamowienie/' + o.id, 'camera');
  };
  S.saveShowcase = (o, patch) => {
    const me = S.me();
    const sc = o.showcase;
    const before = { status: sc.status, photos: sc.photos };
    Object.assign(sc, patch);
    sc.status = showCalc(sc);
    const st = U.showStatus(sc.status).name;
    log(o, `Realizacja – marketing: ${st}${sc.consent ? ` · ${U.CONSENT[sc.consent].toLowerCase()}` : ''}${sc.channels.length ? ` · ${sc.channels.join(', ')}` : ''}`);
    if (sc.photos && !before.photos && me.dept !== 'marketing') S.notify('dept:marketing', `Zdjęcia z realizacji ${o.nr} (${o.buyer}) są na Dysku${sc.consent ? ` – ${U.CONSENT[sc.consent].toLowerCase()}` : ''}.`, '#/marketing/realizacje', 'camera');
    if (sc.status === 'published' && before.status !== 'published' && o.by !== me.id) S.notify(o.by, `Twoja realizacja ${o.nr} (${o.buyer}) opublikowana: ${sc.channels.join(', ')}.`, '#/zamowienie/' + o.id, 'star');
  };

  /* ---------- Materiały sprzedażowe ---------- */
  S.matKey = (m) => `${m.kind}|${m.name}|${m.lang}`;
  // np. „Cennik eksportowy EUR” (EN) zamiast Cennik „Cennik eksportowy EUR”
  S.matLabel = (m) => `${m.name.toLowerCase().startsWith(m.kind.toLowerCase()) ? '' : m.kind + ' '}„${m.name}”${m.lang ? ` (${m.lang})` : ''}`;
  S.latestMats = (list) => {
    const m = {};
    for (const x of list) { const k = S.matKey(x); if (!m[k] || x.at > m[k].at) m[k] = x; }
    return Object.values(m);
  };
  S.addMaterial = (d) => {
    const me = S.me();
    const prev = S.latestMats(S.data.materials).find((x) => S.matKey(x) === S.matKey(d));
    const m = { id: 'm' + Date.now(), at: U.now(), by: me.id, validTo: null, client: false, note: '', ...d };
    S.data.materials.push(m);
    const label = `${S.matLabel(m)}, wersja ${m.ver}`;
    const text = prev ? `Nowa wersja: ${label}. Poprzednia (${prev.ver}) jest nieaktualna – nie wysyłaj jej klientom.` : `Nowy materiał: ${label}.`;
    S.notify('dept:sprzedaz', text, '#/marketing/materialy', 'file');
    S.notify('dept:serwis', text, '#/marketing/materialy', 'file');
    return m;
  };
})();
