/* Panel NOVUM – routing, obsługa zdarzeń, start */
(function () {
  const UI = (window.UI = {
    filters: {
      orders: { q: '', stage: 'open', delivery: '', by: '', bomb: false, late: false, kind: '' },
      tasks: { q: '', status: 'open', assignee: '', mine: false, urgent: false },
      prod: { bomb: false },
      report: { period: 'all', measure: 'n' },
      board: { mine: false, who: '' },
      lib: { q: '', kind: '', client: false },
      svc: { type: '', open: true },
      mk: { mine: false, who: '' },
      show: { status: '', letter: false },
      mat: { q: '', kind: '', lang: '' },
    },
    sort: { orders: { k: 'score', d: -1 } },
    modal: null, notifOpen: false, meOpen: false, pack: [], clientOrder: null,
    sel: [], calWeek: 0, req: null, pick: [], photos: [],
    mkPrev: { country: 'PL', type: 'Samorząd (JST)' }, showLang: null,
  });

  const route = () => {
    const h = location.hash.replace(/^#\/?/, '');
    const [p, id, id2] = h.split('/');
    return { p: p || 'pulpit', id: id ? decodeURIComponent(id) : null, id2: id2 ? decodeURIComponent(id2) : null };
  };

  function render() {
    const ae = document.activeElement;
    const fid = ae && ae.id;
    let sel = null;
    try { if (fid && typeof ae.selectionStart === 'number') sel = [ae.selectionStart, ae.selectionEnd]; } catch (x) { /* np. input date */ }
    const app = document.getElementById('app');
    if (!S.me()) {
      app.innerHTML = V.login();
      document.title = 'Panel NOVUM – logowanie';
      return;
    }
    const r = route();
    if (r.p === 'etykiety') {
      // widok do druku – bez menu
      app.innerHTML = V.labels(r.id);
      document.title = 'Etykiety – Panel NOVUM';
      V.renderQR();
      return;
    }
    let page = r.p, title, sub, body;
    switch (r.p) {
      case 'zamowienia': title = 'Zamówienia'; sub = 'Sprzedaż i produkcja – wspólna lista zamiast wspólnego pliku'; body = V.orders(); break;
      case 'zamowienie': {
        const o = S.order(r.id);
        page = 'zamowienia'; title = o ? o.nr : 'Zamówienie'; sub = 'Karta zamówienia – wszystkie działy w jednym miejscu'; body = V.order(r.id); break;
      }
      case 'produkcja':
        if (r.id === 'raport') { title = 'Raport opóźnień'; sub = 'Powody przesunięć w planie produkcji i zamówienia opóźnione teraz'; body = V.delayReport(); }
        else { title = 'Plan produkcji'; sub = `Bieżący tydzień: ${U.curWeek()} · etapy produkcji, obciążenie i plan tygodniowy`; body = V.production(); }
        break;
      case 'magazyn': title = 'Magazyn – pakowanie'; sub = 'Kompletacja, wymiary palet i paczek, zdjęcia, etykiety – spedycja dostaje dane automatycznie'; body = V.warehouse(); break;
      case 'spedycja': {
        const sh = r.id === 'transport' && r.id2 ? S.shipment(r.id2) : null;
        title = sh ? `Transport ${sh.nr}` : r.id === 'kalendarz' ? 'Kalendarz załadunków' : r.id === 'przewoznicy' ? 'Przewoźnicy i ceny' : 'Spedycja – transport';
        sub = r.id === 'kalendarz' ? 'Kto, kiedy i o której przyjeżdża na rampę – widzi spedycja i magazyn' : 'Transporty zbiorcze, zapytania do przewoźników, oferty i załadunki';
        body = V.shipping(r.id, r.id2);
        break;
      }
      case 'serwis': title = 'Serwis i reklamacje'; sub = 'Części zamienne i reklamacje (zamówienia RLS) – ta sama ścieżka przez magazyn i spedycję'; body = V.service(); break;
      case 'zadania':
        title = r.id === 'biblioteka' ? 'Biblioteka dokumentacji' : 'Dział konstrukcyjny';
        sub = r.id === 'biblioteka' ? 'Rysunki, karty techniczne, instrukcje i wyceny – linki do Dysku Google wg kodu produktu' : 'Zadania, obciążenie konstruktorów, akceptacja wyników i blokady produkcji';
        body = V.tasksPage(r.id);
        break;
      case 'marketing': {
        const T = {
          kampanie: ['Kampanie i wydarzenia', 'Kalendarz, listy przygotowań dla działów, komunikaty dla klientów wg kraju i typu, tematy do newslettera'],
          realizacje: ['Realizacje i referencje', 'Zdjęcia od klientów, zgody na publikację, listy referencyjne do przetargów'],
          materialy: ['Materiały sprzedażowe', 'Katalogi, cenniki i prezentacje – zawsze aktualna wersja, linki do Dysku Google'],
        }[r.id] || ['Marketing', 'Zlecenia od działów: wizualizacje, prezentacje, ulotki, posty – z terminem i akceptacją wyniku'];
        [title, sub] = T;
        body = V.mkPage(r.id);
        break;
      }
      case 'klient': title = 'Portal klienta'; sub = 'Zarys – co zobaczy klient po zalogowaniu'; body = V.client(); break;
      default: page = 'pulpit'; title = 'Pulpit'; sub = ''; body = V.dashboard();
    }
    app.innerHTML = V.layout(page, U.esc(title), sub, body);
    document.title = `${title} – Panel NOVUM`;
    if (fid) {
      const el = document.getElementById(fid);
      if (el) {
        el.focus();
        if (sel) try { el.setSelectionRange(sel[0], sel[1]); } catch (x) { /* ignoruj */ }
      }
    }
  }

  function renderModal() {
    const root = document.getElementById('modal-root');
    root.innerHTML = UI.modal ? V.modal(UI.modal) : '';
    document.body.classList.toggle('modal-open', !!UI.modal);
    const f = root.querySelector('[autofocus]');
    if (f) f.focus();
  }
  function openModal(m) {
    UI.modal = m;
    if (m.type === 'pack') {
      const o = S.order(m.id);
      UI.pack = o.packages.length ? o.packages.map((p) => ({ ...p })) : [{ type: 'Paleta', l: 120, w: 80, h: '', kg: '' }];
      UI.pick = [...(o.picked || [])];
      UI.photos = [...(o.photos || [])];
    }
    if (m.type === 'request') {
      // domyślnie: przewoźnicy z e-mailem, którzy obsługują wszystkie kraje z transportu
      const sm = S.shipSummary(S.shipment(m.sid));
      UI.req = {
        lang: sm.countries.every((c) => c === 'PL') ? 'pl' : 'en',
        sel: S.data.carriers.filter((c) => c.email && sm.countries.every((x) => c.countries.includes(x))).map((c) => c.id),
      };
    }
    if (m.type === 'showcase') UI.showLang = null; // język prośby: wg kraju klienta
    renderModal();
  }
  // Zmiana adresu bez nowego wpisu w historii (w ramce udostępnionej strony może być zablokowana)
  const replaceHash = (h) => { try { history.replaceState(null, '', h); } catch (x) { /* ramka – adres zostaje */ } };
  function closeModal() {
    if (UI.modal && UI.modal.type === 'task' && /^#\/zadania\/./.test(location.hash)) replaceHash('#/zadania');
    if (UI.modal && UI.modal.type === 'mreq' && /^#\/marketing\/MKT-/.test(location.hash)) replaceHash('#/marketing');
    UI.modal = null;
    renderModal();
  }
  function toast(msg, kind) {
    const el = document.createElement('div');
    el.className = 'toast ' + (kind || '');
    el.textContent = msg;
    document.getElementById('toasts').appendChild(el);
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 400); }, 3800);
  }
  // Własne okno potwierdzenia zamiast confirm() – w udostępnionej stronie przeglądarka blokuje systemowe okienka
  let askResolve = null;
  function ask(msg, ok = 'Tak') {
    if (askResolve) askResolve(false);
    return new Promise((resolve) => {
      askResolve = resolve;
      const root = document.getElementById('confirm-root');
      root.innerHTML = `<div class="overlay ask-ov"><div class="modal ask" role="alertdialog" aria-modal="true" aria-labelledby="ask-t">
        <p id="ask-t">${U.esc(msg)}</p>
        <div class="mf"><span class="grow"></span><button type="button" class="btn btn-ghost" data-ask="0">Anuluj</button><button type="button" class="btn btn-primary" data-ask="1">${U.esc(ok)}</button></div></div></div>`;
      root.querySelector('[data-ask="1"]').focus();
    });
  }
  function closeAsk(v) {
    const r = askResolve;
    askResolve = null;
    document.getElementById('confirm-root').innerHTML = '';
    if (r) r(v);
  }
  function commit(msg, kind) {
    if (!S.save()) toast('Za mało miejsca w przeglądarce na zapis (prototyp) – usuń część zdjęć z pakowania.', 'err');
    render();
    if (UI.modal) renderModal();
    if (msg) toast(msg, kind);
  }
  function afterRoute() {
    const r = route();
    if (r.p === 'zadania' && r.id && S.task(r.id)) openModal({ type: 'task', id: r.id });
    if (r.p === 'marketing' && r.id && S.mreq(r.id)) openModal({ type: 'mreq', id: r.id });
  }
  function go(href) {
    UI.notifOpen = UI.meOpen = false;
    if (!href) return render();
    if (location.hash === href) { render(); afterRoute(); } else location.hash = href;
  }

  // Zamówienie czeka na dokumentację – produkcja może kontynuować, ale świadomie
  const blockedOk = async (o) => {
    const ts = S.blockingTasks(o);
    return !ts.length || ask(`${o.nr} czeka na dział konstrukcyjny: ${ts.map((t) => `${t.id} (${t.todo})`).join(', ')}. Kontynuować mimo to?`, 'Kontynuuj');
  };

  /* ---------- Akcje (kliknięcia) ---------- */
  const PACK_PRESETS = {
    eur: { type: 'Paleta', l: 120, w: 80, h: '', kg: '' },
    long: { type: 'Paleta', l: 300, w: 80, h: '', kg: '' },
    box: { type: 'Paczka', l: '', w: '', h: '', kg: '' },
    empty: { type: 'Paleta', l: '', w: '', h: '', kg: '' },
  };
  const ACT = {
    login: (d) => {
      S.data.currentUser = d.id;
      S.save();
      if (!location.hash || location.hash === '#/' || location.hash === '#') replaceHash('#/pulpit');
      render();
      afterRoute();
      toast(`Zalogowano jako ${S.me().name} (${U.DEPTS[S.me().dept].name})`);
    },
    logout: () => { S.data.currentUser = null; S.save(); UI.meOpen = false; UI.modal = null; renderModal(); render(); },
    resetDemo: async () => {
      UI.meOpen = false;
      render();
      if (!(await ask('Przywrócić dane demonstracyjne? Zmiany wprowadzone w prototypie zostaną usunięte.', 'Przywróć'))) return;
      S.reset(true);
      UI.meOpen = false;
      commit('Przywrócono dane demonstracyjne');
    },
    toggleNotifs: () => { UI.notifOpen = !UI.notifOpen; UI.meOpen = false; render(); },
    toggleMe: () => { UI.meOpen = !UI.meOpen; UI.notifOpen = false; render(); },
    readAll: () => { S.myNotifs().forEach((n) => S.markRead(n.id)); commit(); },
    openNotif: (d) => { S.markRead(d.id); S.save(); go(d.href); },
    nav: (d) => go(d.href),
    closeAndGo: (d) => { UI.modal = null; renderModal(); go(d.href); },
    sort: (d) => {
      const s = UI.sort.orders;
      if (s.k === d.k) s.d = -s.d;
      else { s.k = d.k; s.d = d.k === 'delay' ? -1 : 1; }
      render();
    },
    filterStage: (d) => { UI.filters.orders.stage = d.stage; go('#/zamowienia'); },
    modal: (d) => openModal({ type: d.type, id: d.id, fid: d.fid, ref: d.ref, sid: d.sid, cid: d.cid }),
    closeModal: () => closeModal(),
    startProd: async (d) => {
      const o = S.order(d.id);
      if (!(await blockedOk(o))) return;
      S.startProduction(o);
      commit('Produkcja rozpoczęta – handlowiec dostał powiadomienie');
    },
    markReady: (d) => { S.markReady(S.order(d.id)); commit('Gotowe – magazyn i handlowiec dostali powiadomienie'); },
    advance: async (d) => {
      const o = S.order(d.id);
      if (!(await blockedOk(o))) return;
      const name = U.PSTAGES[o.pstage || 0];
      S.advancePStage(o);
      commit(o.stage === 'gotowe' ? `Etap „${name}” zakończony – zamówienie gotowe, magazyn i handlowiec dostali powiadomienie` : `Etap „${name}” zakończony – teraz: ${U.PSTAGES[o.pstage]}`);
    },
    reportSet: (d) => { UI.filters.report[d.k] = d.v; render(); },
    ship: (d) => {
      const sh = S.shipment(d.sid);
      const err = S.markShipped(sh);
      if (err) return toast(err, 'err');
      commit(`${sh.nr} wysłany – ${sh.orders.length > 1 ? 'handlowcy dostali' : 'handlowiec dostał'} powiadomienie`);
    },
    done: (d) => { S.markDone(S.order(d.id)); commit('Zamówienie zrealizowane'); },
    delOffer: (d) => { S.removeOffer(S.shipment(d.sid), d.fid); commit('Usunięto ofertę'); },
    // Transport z jednego lub kilku zamówień ("sel" = zaznaczone na liście)
    newShip: (d) => {
      const ids = d.ids === 'sel' ? UI.sel.slice() : d.ids.split(',');
      if (!ids.length) return;
      const sh = S.createShipment(ids);
      UI.sel = [];
      S.save();
      go('#/spedycja/transport/' + sh.id);
      toast(`Utworzono transport ${sh.nr}${ids.length > 1 ? ` z ${ids.length} zamówień` : ''} – wyślij zapytanie do przewoźników`);
    },
    joinShip: (d) => {
      const sh = S.shipment(d.sid);
      S.addToShipment(sh, d.id);
      commit(`Dodano ${S.order(d.id).nr} do ${sh.nr} – oferty i koszt są teraz wspólne`);
    },
    rmFromShip: (d) => {
      const sh = S.shipment(d.sid);
      const nr = sh.nr;
      S.removeFromShipment(sh, d.id);
      if (!S.shipment(d.sid)) { S.save(); go('#/spedycja'); return toast(`Transport ${nr} rozwiązany – zamówienie wróciło na listę do zorganizowania`); }
      commit('Usunięto zamówienie z transportu');
    },
    calNav: (d) => { UI.calWeek = d.v === '0' ? 0 : UI.calWeek + Number(d.v); render(); },
    reqLang: (d) => { UI.req.lang = d.v; renderModal(); },
    reqCopy: () => {
      const ta = document.getElementById('reqText');
      const done = () => toast('Skopiowano treść zapytania');
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(ta.value).then(done, () => { ta.select(); document.execCommand('copy'); done(); });
      else { ta.select(); document.execCommand('copy'); done(); }
    },
    reqMark: () => {
      const sh = S.shipment(UI.modal.sid);
      S.recordRequest(sh, UI.req.sel.slice());
      UI.modal = null;
      renderModal();
      commit(`Zapisano: zapytanie do ${U.plural(UI.req.sel.length, 'przewoźnika', 'przewoźników', 'przewoźników')}`);
    },
    pickAll: () => { UI.pick = S.order(UI.modal.id).items.map((_, i) => i); renderModal(); },
    photoDel: (d) => { UI.photos.splice(Number(d.i), 1); renderModal(); },
    print: () => window.print(),
    comarchDone: (d) => { S.setComarch(S.task(d.id)); commit('Odnotowano: koszt wpisany do Comarch'); },
    docClient: (d) => {
      const x = S.data.docs.find((y) => y.id === d.id);
      x.client = !x.client;
      commit(x.client ? 'Dokument będzie widoczny dla klientów' : 'Dokument tylko wewnętrzny');
    },
    docDel: async (d) => {
      if (!(await ask('Usunąć wpis z biblioteki? Plik na Dysku Google zostaje bez zmian.', 'Usuń'))) return;
      S.removeDoc(d.id);
      commit('Usunięto wpis z biblioteki');
    },
    svcSet: (d) => { UI.filters.svc[d.k] = d.v; render(); },
    toggleEvent: (d) => {
      const x = S.data.events.find((ev) => ev.id === d.id);
      x.visible = !x.visible;
      commit(x.visible ? 'Wydarzenie będzie widoczne dla klientów' : 'Wydarzenie tylko wewnętrzne');
    },
    delEvent: async (d) => {
      if (!(await ask('Usunąć to wydarzenie razem z listą przygotowań?', 'Usuń'))) return;
      S.data.events = S.data.events.filter((ev) => ev.id !== d.id);
      S.data.topics.forEach((tp) => { if (tp.eventId === d.id) tp.eventId = null; });
      if (UI.modal && UI.modal.type === 'event') { UI.modal = null; renderModal(); }
      commit('Usunięto wydarzenie');
    },
    // Marketing
    showAsk: (d) => {
      const o = S.order(d.id);
      S.showAsk(o);
      commit(o.by === S.me().id ? 'Zapisano prośbę o zdjęcia' : `${S.user(o.by).name} dostał(a) prośbę o zdjęcia z realizacji`);
    },
    showLang: (d) => { UI.showLang = d.v; renderModal(); },
    showSet: (d) => { UI.filters.show.status = d.v; render(); },
    prepDel: async (d) => {
      const ev = S.event(d.ev);
      if (!(await ask('Usunąć ten punkt przygotowań?', 'Usuń'))) return;
      S.removePrep(ev, d.id);
      commit('Usunięto punkt');
    },
    topicDel: (d) => {
      S.data.topics = S.data.topics.filter((tp) => tp.id !== d.id);
      commit('Usunięto temat');
    },
    matClient: (d) => {
      const m = S.data.materials.find((x) => x.id === d.id);
      m.client = !m.client;
      commit(m.client ? 'Materiał może trafić do portalu klienta' : 'Materiał tylko wewnętrzny');
    },
    matDel: async (d) => {
      if (!(await ask('Usunąć wpis? Plik na Dysku Google zostaje bez zmian.', 'Usuń'))) return;
      S.data.materials = S.data.materials.filter((x) => x.id !== d.id);
      commit('Usunięto wpis');
    },
    mFileDel: async (d) => {
      if (!(await ask('Usunąć link do pliku? Plik na Dysku Google zostaje bez zmian.', 'Usuń'))) return;
      S.mRemoveFile(S.mreq(d.id), d.fid);
      commit('Usunięto link');
    },
    packAdd: (d) => {
      UI.pack.push({ ...PACK_PRESETS[d.preset] });
      renderModal();
      const i = UI.pack.length - 1;
      const el = document.getElementById(UI.pack[i].l ? `pk-${i}-h` : `pk-${i}-l`);
      if (el) el.focus();
    },
    packDel: (d) => { UI.pack.splice(Number(d.i), 1); renderModal(); },
    packSave: async (d) => {
      const o = S.order(d.id);
      const rows = UI.pack.filter((p) => p.l || p.w || p.h || p.kg);
      if (!rows.length) return toast('Dodaj przynajmniej jedną paletę lub paczkę.', 'err');
      const bad = rows.findIndex((p) => !(Number(p.l) > 0 && Number(p.w) > 0 && Number(p.h) > 0 && Number(p.kg) > 0));
      if (bad >= 0) return toast(`Uzupełnij wymiary i wagę w wierszu ${bad + 1}.`, 'err');
      const missing = o.items.length - UI.pick.length;
      if (missing > 0 && !(await ask(`Na liście kompletacyjnej nie odhaczono ${U.plural(missing, 'pozycji', 'pozycji', 'pozycji')}. Zapisać mimo to?`, 'Zapisz mimo to'))) return;
      const first = o.stage === 'gotowe';
      S.savePacking(o, rows.map((p) => ({ type: p.type, l: Number(p.l), w: Number(p.w), h: Number(p.h), kg: Number(p.kg) })), UI.pick.slice(), UI.photos.slice());
      UI.modal = null;
      renderModal();
      commit(first ? 'Spakowane – spedycja dostała wymiary. Etykiety wydrukujesz z karty zamówienia.' : 'Zapisano');
    },
  };

  // Zdjęcia z pakowania: zmniejszamy do ~900 px (JPEG), żeby zmieściły się w pamięci przeglądarki
  const resizeImage = (file) => new Promise((resolve) => {
    const rd = new FileReader();
    rd.onload = () => {
      const img = new Image();
      img.onload = () => {
        const k = Math.min(1, 900 / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * k);
        c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL('image/jpeg', 0.72));
      };
      img.onerror = () => resolve(null);
      img.src = rd.result;
    };
    rd.onerror = () => resolve(null);
    rd.readAsDataURL(file);
  });

  /* ---------- Zmiany w polach select (data-change) ---------- */
  const CHANGE = {
    setHours: (d, v) => {
      const o = S.order(d.id);
      const h = Math.max(0, Math.round(Number(v) || 0));
      if (h === o.hours) return;
      S.setHours(o, h);
      commit(`${o.nr}: pracochłonność ${h} h`);
    },
    capacity: (d, v) => {
      const c = Math.max(1, Math.round(Number(v) || 0));
      S.data.settings = S.data.settings || {};
      S.data.settings.capacity = c;
      commit(`Moce produkcji: ${c} h / tydzień`);
    },
    clientOrder: (d, v) => { UI.clientOrder = v; render(); },
    selOrder: (d, v, el) => {
      UI.sel = el.checked ? [...new Set([...UI.sel, d.id])] : UI.sel.filter((x) => x !== d.id);
      render();
    },
    addSelTo: (d, v) => {
      if (!v) return;
      const sh = S.shipment(v);
      UI.sel.forEach((id) => S.addToShipment(sh, id));
      const n = UI.sel.length;
      UI.sel = [];
      commit(`Dodano ${U.plural(n, 'zamówienie', 'zamówienia', 'zamówień')} do ${sh.nr}`);
    },
    addOrderTo: (d, v) => {
      if (!v) return;
      const sh = S.shipment(d.sid);
      S.addToShipment(sh, v);
      commit(`Dodano ${S.order(v).nr} do ${sh.nr} – koszt podzieli się wg wagi`);
    },
    reqCarrier: (d, v, el) => {
      UI.req.sel = el.checked ? [...new Set([...UI.req.sel, d.id])] : UI.req.sel.filter((x) => x !== d.id);
      renderModal();
    },
    pick: (d, v, el) => {
      const i = Number(d.i);
      UI.pick = el.checked ? [...new Set([...UI.pick, i])] : UI.pick.filter((x) => x !== i);
      renderModal();
    },
    photos: async (d, v, el) => {
      const files = [...el.files].slice(0, 6 - UI.photos.length);
      for (const f of files) {
        const url = await resizeImage(f);
        if (url) UI.photos.push(url);
      }
      renderModal();
    },
    kCap: (d, v) => {
      S.data.settings.kCapacity = Math.max(1, Math.round(Number(v) || 0));
      commit(`Czas konstruktora na zadania: ${S.data.settings.kCapacity} h / tydzień`);
    },
    slot: (d, v) => {
      S.data.settings.slot = Math.max(0, Math.round(Number(v) || 0));
      commit(`Minimalny odstęp między załadunkami: ${S.data.settings.slot} min`);
    },
    mkPrevC: (d, v) => { UI.mkPrev.country = v; render(); },
    mkPrevT: (d, v) => { UI.mkPrev.type = v; render(); },
    prepToggle: (d) => {
      const ev = S.event(d.ev);
      const p = S.togglePrep(ev, d.id);
      commit(p.done ? `Gotowe: ${p.text}${ev.by !== S.me().id ? ' – marketing dostał informację' : ''}` : `Cofnięto: ${p.text}`);
    },
    topicEvent: (d, v) => {
      const tp = S.data.topics.find((x) => x.id === d.id);
      tp.eventId = v || null;
      commit(v ? `Temat dodany do: ${S.event(v).title}` : 'Temat wrócił do banku');
    },
  };

  /* ---------- Formularze ---------- */
  const penaltyFrom = (fd) => ({
    type: fd.get('ptype') || 'none',
    rate: Math.max(0, Number(String(fd.get('prate') || '0').replace(',', '.')) || 0),
    cap: Math.max(0, Number(fd.get('pcap') || 0) || 0),
  });
  const FORMS = {
    comment: (fd, f) => {
      const text = String(fd.get('text') || '').trim();
      if (!text) return;
      const dept = fd.get('dept');
      S.addComment(S.order(f.dataset.id), text, dept);
      commit(dept ? `Komentarz dodany – ${U.DEPTS[dept].name} dostał powiadomienie` : 'Komentarz dodany');
    },
    newOrder: (fd) => {
      const nr = String(fd.get('nr')).trim();
      if (S.orderByNr(nr)) return toast('Zamówienie o takim numerze już istnieje.', 'err');
      const items = String(fd.get('items') || '').split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
        const m = l.match(/^(\d+)\s*[×xX*]\s*(.+)$/);
        return m ? { code: '', name: m[2], qty: Number(m[1]) } : { code: '', name: l, qty: 1 };
      });
      const o = S.createOrder({
        nr, buyer: String(fd.get('buyer')).trim(), country: fd.get('country'), city: String(fd.get('city') || '').trim(), delivery: fd.get('delivery'),
        due: fd.get('due'), xl: fd.get('xl'), montage: fd.get('montage'), value: fd.get('value'), items,
        bomb: fd.get('bomb') === 'on', bombNote: String(fd.get('bombNote') || '').trim(),
        hours: fd.get('hours'), penalty: penaltyFrom(fd),
      });
      UI.modal = null;
      renderModal();
      S.save();
      go('#/zamowienie/' + o.id);
      toast('Utworzono zamówienie – produkcja dostała powiadomienie');
    },
    offer: (fd, f) => {
      S.addOffer(S.shipment(f.dataset.sid), {
        carrier: String(fd.get('carrier')).trim(), price: Number(fd.get('price')), cur: fd.get('cur'), date: fd.get('date'),
        days: Number(fd.get('days') || 0), note: String(fd.get('note') || '').trim(),
      });
      UI.modal = null;
      renderModal();
      commit('Dodano ofertę transportu');
    },
    choose: async (fd, f) => {
      const sh = S.shipment(f.dataset.sid);
      const date = fd.get('date');
      const time = fd.get('time');
      const cf = S.conflicts(sh, date, time);
      if (cf.length && !(await ask(`Na rampie jest już załadunek: ${cf.map((x) => `${x.loadTime} (${x.nr})`).join(', ')}. Zapisać mimo to?`, 'Zapisz mimo to'))) return;
      const resched = sh.status === 'zlecony';
      S.chooseOffer(sh, f.dataset.fid, date, time, String(fd.get('vehicle') || '').trim());
      UI.modal = null;
      renderModal();
      commit(resched ? 'Zmieniono termin załadunku – magazyn i handlowcy dostali powiadomienie' : 'Transport zlecony – magazyn i handlowcy dostali powiadomienie');
    },
    carrier: (fd, f) => {
      S.saveCarrier({
        id: f.dataset.cid || undefined, name: String(fd.get('name')).trim(), email: String(fd.get('email') || '').trim(),
        countries: fd.getAll('countries'), note: String(fd.get('note') || '').trim(),
      });
      UI.modal = null;
      renderModal();
      commit('Zapisano przewoźnika');
    },
    svcDecision: (fd, f) => {
      S.setSvcDecision(S.order(f.dataset.id), fd.get('decision'), fd.get('free') === 'on', String(fd.get('note') || '').trim());
      UI.modal = null;
      renderModal();
      commit('Zapisano decyzję reklamacyjną');
    },
    newRls: (fd) => {
      const nr = String(fd.get('nr')).trim();
      if (S.orderByNr(nr)) return toast('Zamówienie o takim numerze już istnieje.', 'err');
      const type = fd.get('type');
      const items = String(fd.get('items') || '').split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
        const m = l.match(/^(\d+)\s*[×xX*]\s*(.+)$/);
        return m ? { code: '', name: m[2], qty: Number(m[1]) } : { code: '', name: l, qty: 1 };
      });
      const due = fd.get('due');
      const o = S.createOrder({
        kind: 'RLS', nr, buyer: String(fd.get('buyer')).trim(), country: fd.get('country'), city: String(fd.get('city') || '').trim(),
        delivery: fd.get('delivery'), due, xl: U.isoWeek(due), value: fd.get('value'), hours: 4, items: items.length ? items : [{ code: '', name: 'Do uzupełnienia', qty: 1 }],
        stock: fd.get('stock') === 'on' && !(type === 'Reklamacja' && fd.get('decision') === 'W analizie'),
        svc: {
          type, origNr: String(fd.get('origNr') || '').trim(), issue: String(fd.get('issue')).trim(), ref: String(fd.get('ref') || '').trim(),
          decision: type === 'Reklamacja' ? fd.get('decision') : null, free: fd.get('free') === 'on',
        },
      });
      UI.modal = null;
      renderModal();
      S.save();
      go('#/zamowienie/' + o.id);
      toast(o.stage === 'gotowe' ? `Utworzono ${o.nr} – magazyn dostał zlecenie spakowania` : `Utworzono ${o.nr}`);
    },
    payment: (fd, f) => {
      const ok = fd.get('ok') === '1';
      S.setPayment(S.order(f.dataset.id), ok, String(fd.get('note') || '').trim() || 'Brak płatności');
      UI.modal = null;
      renderModal();
      commit(ok ? 'Płatność potwierdzona' : 'Wysyłka wstrzymana – spedycja widzi ostrzeżenie');
    },
    shift: (fd, f) => {
      const o = S.order(f.dataset.id);
      const w = Number(fd.get('week'));
      const reason = fd.get('reason');
      const note = String(fd.get('note') || '').trim();
      if (w > o.plan && !reason) return toast('Przy przesunięciu na późniejszy tydzień podaj powód.', 'err');
      if (w === o.plan && !reason) return toast('Wybierz nowy tydzień albo podaj powód opóźnienia.', 'err');
      const old = o.plan;
      S.shiftOrder(o, w, reason, note);
      UI.modal = null;
      renderModal();
      commit(w > old ? `${o.nr} przesunięte na tydz. ${w} – handlowiec dostał powiadomienie z powodem` : w !== old ? `${o.nr}: plan – tydz. ${w}` : 'Zapisano powód opóźnienia – handlowiec dostał powiadomienie');
    },
    bomb: (fd, f) => {
      const on = fd.get('on') === 'on';
      S.setBomb(S.order(f.dataset.id), on, String(fd.get('note') || '').trim() || 'Ważne zamówienie', penaltyFrom(fd));
      UI.modal = null;
      renderModal();
      commit(on ? 'Oznaczono jako bombę – produkcja dostała powiadomienie' : 'Usunięto oznaczenie bomby');
    },
    newTask: (fd) => {
      const t = S.createTask({
        todo: fd.get('todo'), dev: fd.get('dev'), cat: fd.get('cat'), desc: String(fd.get('desc')).trim(), ref: String(fd.get('ref') || '').trim(),
        expected: fd.get('expected'), assignee: fd.get('assignee'), priority: fd.get('priority'),
        code: String(fd.get('code') || '').trim(), blocks: fd.get('blocks') === 'on' && !!S.orderByNr(String(fd.get('ref') || '').trim()),
      });
      UI.modal = null;
      renderModal();
      commit(`Utworzono ${t.id} – ${t.assignee ? S.user(t.assignee).name : 'dział konstrukcyjny'} dostał powiadomienie${t.blocks ? ', produkcja wie, że zamówienie czeka' : ''}`);
    },
    taskEdit: (fd, f) => {
      S.updateTask(S.task(f.dataset.id), { status: fd.get('status'), assignee: fd.get('assignee'), planned: fd.get('planned'), est: fd.get('est') });
      commit('Zapisano zmiany w zadaniu');
    },
    addDoc: (fd, f) => {
      const url = String(fd.get('url') || '').trim();
      if (U.safeUrl(url) === '#') return toast('Wklej pełny link zaczynający się od https://', 'err');
      const doc = S.addDoc({
        kind: fd.get('kind'), code: String(fd.get('code')).trim(), name: String(fd.get('name')).trim(), ver: String(fd.get('ver')).trim().toUpperCase(),
        url, client: fd.get('client') === 'on', taskId: f.dataset.task || null,
        product: (S.data.docs.find((d) => d.code === String(fd.get('code')).trim()) || {}).product || String(fd.get('code')).trim(),
      });
      if (!f.dataset.task) { UI.modal = null; renderModal(); }
      commit(`Dodano: ${doc.name} (rev ${doc.ver})${/drive\.google\.com|docs\.google\.com/.test(url) ? '' : ' – uwaga: link nie prowadzi do Dysku Google'}`);
    },
    submitReview: (fd, f) => {
      const t = S.task(f.dataset.id);
      const url = String(fd.get('url') || '').trim();
      if (url) {
        if (U.safeUrl(url) === '#') return toast('Wklej pełny link zaczynający się od https://', 'err');
        const kind = { Wycena: 'Wycena', 'Karta techniczna': 'Karta techniczna', Instrukcja: 'Instrukcja', Dokumentacja: 'Dokumentacja', Rysunek: 'Rysunek' }[t.todo] || 'Inne';
        // kolejna wersja względem plików tego samego rodzaju w zadaniu (A → B → C…)
        const vers = S.taskDocs(t).filter((d) => d.kind === kind).map((d) => String(d.ver).toUpperCase()).filter((v) => /^[A-Z]$/.test(v)).sort();
        const ver = vers.length ? String.fromCharCode(vers[vers.length - 1].charCodeAt(0) + 1) : 'A';
        S.addDoc({ kind, code: t.code || '—', name: String(fd.get('name') || '').trim() || `${t.todo} ${t.code || t.id}`, ver, url, taskId: t.id, product: (S.data.docs.find((d) => d.code === t.code) || {}).product || t.code || '—' });
      }
      S.submitForReview(t, String(fd.get('note') || '').trim());
      UI.modal = { type: 'task', id: t.id };
      commit(`${t.id} przekazane do weryfikacji – ${S.user(t.by).name} dostał(a) powiadomienie`);
    },
    accept: (fd, f) => {
      const t = S.task(f.dataset.id);
      S.acceptTask(t, String(fd.get('note') || '').trim(), fd.get('comarch') === 'on');
      UI.modal = { type: 'task', id: t.id };
      commit(`${t.id} zaakceptowane${t.blocks && S.orderByNr(t.ref) ? ' – produkcja odblokowana' : ''}`);
    },
    ret: (fd, f) => {
      const t = S.task(f.dataset.id);
      S.returnTask(t, String(fd.get('note') || '').trim());
      UI.modal = { type: 'task', id: t.id };
      commit(`${t.id} zwrócone do poprawki – wykonawca dostał powiadomienie`);
    },
    taskComment: (fd, f) => {
      const text = String(fd.get('text') || '').trim();
      if (!text) return;
      S.addTaskComment(S.task(f.dataset.id), text);
      commit('Komentarz dodany');
    },
    /* ----- Marketing ----- */
    newMreq: (fd) => {
      const r = S.createMreq({
        type: fd.get('type'), priority: fd.get('priority'), title: String(fd.get('title')).trim(), desc: String(fd.get('desc') || '').trim(),
        ref: String(fd.get('ref') || '').trim(), lang: fd.get('lang'), expected: fd.get('expected'), assignee: fd.get('assignee'),
      });
      UI.modal = null;
      renderModal();
      commit(`Utworzono ${r.id} – ${r.assignee ? S.user(r.assignee).name : 'marketing'} dostał powiadomienie`);
    },
    mreqEdit: (fd, f) => {
      S.mUpdate(S.mreq(f.dataset.id), { status: fd.get('status'), assignee: fd.get('assignee') });
      commit('Zapisano zmiany w zleceniu');
    },
    mSubmit: (fd, f) => {
      const r = S.mreq(f.dataset.id);
      const url = String(fd.get('url') || '').trim();
      if (url) {
        if (U.safeUrl(url) === '#') return toast('Wklej pełny link zaczynający się od https://', 'err');
        S.mAddFile(r, String(fd.get('name') || '').trim() || `${r.type} – ${r.id}`, url, true); // powiadomienie i tak pójdzie z przekazaniem
      }
      S.mSubmit(r, String(fd.get('note') || '').trim());
      UI.modal = { type: 'mreq', id: r.id };
      commit(`${r.id} przekazane do akceptacji – ${S.user(r.by).name} dostał(a) powiadomienie`);
    },
    mAccept: (fd, f) => {
      const r = S.mreq(f.dataset.id);
      S.mAccept(r, String(fd.get('note') || '').trim());
      UI.modal = { type: 'mreq', id: r.id };
      commit(`${r.id} zaakceptowane`);
    },
    mRet: (fd, f) => {
      const r = S.mreq(f.dataset.id);
      S.mReturn(r, String(fd.get('note') || '').trim());
      UI.modal = { type: 'mreq', id: r.id };
      commit(`${r.id} zwrócone do poprawki`);
    },
    mComment: (fd, f) => {
      const text = String(fd.get('text') || '').trim();
      if (!text) return;
      S.mComment(S.mreq(f.dataset.id), text);
      commit('Komentarz dodany');
    },
    mFile: (fd, f) => {
      const url = String(fd.get('url') || '').trim();
      if (U.safeUrl(url) === '#') return toast('Wklej pełny link zaczynający się od https://', 'err');
      S.mAddFile(S.mreq(f.dataset.id), String(fd.get('name')).trim(), url);
      commit('Dodano link do pliku');
    },
    newEvent: (fd) => {
      const ev = S.createEvent(eventFrom(fd), fd.get('tpl'));
      UI.modal = null;
      renderModal();
      const who = [...new Set(ev.prep.map((p) => p.to).filter((x) => x !== S.me().id))].map((to) => S.prepWho({ to }));
      commit(`Dodano: ${ev.title}${ev.prep.length ? ` – lista przygotowań (${ev.prep.length} pkt)${who.length ? `, powiadomienia: ${who.join(', ')}` : ''}` : ''}`);
    },
    eventEdit: (fd, f) => {
      S.updateEvent(S.event(f.dataset.id), eventFrom(fd));
      commit('Zapisano wydarzenie');
    },
    prepAdd: (fd, f) => {
      const ev = S.event(f.dataset.id);
      const p = S.addPrep(ev, String(fd.get('text')).trim(), fd.get('to'), fd.get('due'));
      const who = p.to.startsWith('dept:') ? `dział ${S.prepWho(p)} dostał` : `${S.prepWho(p)} dostał(a)`;
      commit(`Dodano punkt: ${p.text}${p.to !== S.me().id ? ` – ${who} powiadomienie` : ''}`);
    },
    topic: (fd) => {
      const text = String(fd.get('text') || '').trim();
      if (!text) return;
      S.addTopic(text);
      commit(S.me().dept === 'marketing' ? 'Dodano temat' : 'Dziękujemy – marketing dostał Twój temat');
    },
    showcase: (fd, f) => {
      const o = S.order(f.dataset.id);
      const photos = String(fd.get('photos') || '').trim();
      const refLetter = String(fd.get('refLetter') || '').trim();
      if ((photos && U.safeUrl(photos) === '#') || (refLetter && U.safeUrl(refLetter) === '#')) return toast('Wklej pełny link zaczynający się od https://', 'err');
      const patch = { photos, refLetter, consent: fd.get('consent') || '', note: String(fd.get('note') || '').trim() };
      if (S.can('events')) { patch.channels = fd.getAll('channels'); patch.skip = fd.get('skip') === 'on'; }
      if ((patch.channels || []).length && patch.consent === 'none') return toast('Klient nie zgodził się na publikację – odznacz kanały albo zmień zgodę.', 'err');
      S.saveShowcase(o, patch);
      commit(`Zapisano – status: ${U.showStatus(o.showcase.status).name}`);
    },
    mat: (fd) => {
      const url = String(fd.get('url') || '').trim();
      if (U.safeUrl(url) === '#') return toast('Wklej pełny link zaczynający się od https://', 'err');
      const m = S.addMaterial({
        kind: fd.get('kind'), name: String(fd.get('name')).trim(), lang: fd.get('lang') || '', ver: String(fd.get('ver')).trim(), url,
        validTo: fd.get('validTo') || null, client: fd.get('client') === 'on', note: String(fd.get('note') || '').trim(),
      });
      UI.modal = null;
      renderModal();
      commit(`Dodano: ${m.name} (${m.ver}) – sprzedaż i serwis dostali powiadomienie`);
    },
  };
  // Pola formularza wydarzenia → obiekt
  const eventFrom = (fd) => {
    const enTitle = String(fd.get('enTitle') || '').trim();
    return {
      title: String(fd.get('title')).trim(), type: fd.get('type'), status: fd.get('status'), date: fd.get('date'), end: fd.get('end') || '',
      place: String(fd.get('place') || '').trim(), desc: String(fd.get('desc') || '').trim(), visible: fd.get('visible') === 'on',
      countries: fd.getAll('countries'), segments: fd.getAll('segments'),
      en: enTitle ? { title: enTitle, desc: String(fd.get('enDesc') || '').trim() } : null,
    };
  };

  /* ---------- Nasłuchiwanie zdarzeń ---------- */
  document.addEventListener('click', (ev) => {
    // okno potwierdzenia ma pierwszeństwo przed wszystkim pod spodem
    if (askResolve) {
      const a = ev.target.closest('[data-ask]');
      if (a) closeAsk(a.dataset.ask === '1');
      else if (ev.target.classList.contains('ask-ov')) closeAsk(false);
      return;
    }
    if (ev.target.classList && ev.target.classList.contains('overlay')) return closeModal();
    const el = ev.target.closest('a[href], [data-act]');
    if ((UI.notifOpen || UI.meOpen) && !ev.target.closest('.dd-wrap')) {
      UI.notifOpen = UI.meOpen = false;
      if (!el) return render();
    }
    if (!el) return;
    if (!el.dataset.act) return; // zwykły link – niech zadziała nawigacja
    const fn = ACT[el.dataset.act];
    if (!fn) return;
    ev.preventDefault();
    fn(el.dataset, el, ev);
  });

  document.addEventListener('input', (ev) => {
    const el = ev.target;
    if (el.dataset.filter) {
      const [ns, key] = el.dataset.filter.split('.');
      UI.filters[ns][key] = el.type === 'checkbox' ? el.checked : el.value;
      render();
      return;
    }
    if (el.dataset.pack) {
      const [i, k] = el.dataset.pack.split('.');
      const p = UI.pack[Number(i)];
      p[k] = el.value;
      const cell = document.getElementById('pn-' + i);
      if (cell) cell.innerHTML = p.l && p.w && p.h && p.kg ? U.esc(U.packNote(p)) : '<span class="muted">…</span>';
      const sum = document.getElementById('packsum');
      if (sum) sum.innerHTML = V.packSumHtml();
    }
  });

  document.addEventListener('change', (ev) => {
    const el = ev.target;
    if (el.dataset.change && CHANGE[el.dataset.change]) CHANGE[el.dataset.change](el.dataset, el.value, el);
  });

  document.addEventListener('submit', (ev) => {
    const f = ev.target.closest('form[data-form]');
    if (!f) return;
    ev.preventDefault();
    const fn = FORMS[f.dataset.form];
    if (fn) fn(new FormData(f), f);
  });

  document.addEventListener('keydown', (ev) => {
    if (askResolve) {
      if (ev.key === 'Escape') { ev.preventDefault(); closeAsk(false); }
      return; // Enter i Tab działają na przyciskach okna potwierdzenia
    }
    if (ev.key === 'Escape') {
      if (UI.modal) return closeModal();
      if (UI.notifOpen || UI.meOpen) { UI.notifOpen = UI.meOpen = false; render(); }
    }
    if (ev.key === 'Enter' && ev.target.id === 'gsearch') {
      const q = ev.target.value.trim();
      if (!q) return;
      const exact = S.orderByNr(q);
      if (exact) return go('#/zamowienie/' + exact.id);
      if (/^mkt-?\d+$/i.test(q)) {
        const r = S.mreq('MKT-' + q.replace(/\D/g, '').padStart(3, '0'));
        if (r) return go('#/marketing/' + r.id);
      }
      if (/^lzn/i.test(q)) {
        const t = S.task(q.toUpperCase());
        if (t) return go('#/zadania/' + t.id);
        UI.filters.tasks.q = q;
        UI.filters.tasks.status = 'all';
        return go('#/zadania');
      }
      UI.filters.orders.q = q;
      UI.filters.orders.stage = 'all';
      go('#/zamowienia');
    }
  });

  /* ---------- Dymek z wartością na wykresach (hover i fokus klawiatury) ---------- */
  const tip = document.createElement('div');
  tip.className = 'ctip';
  tip.setAttribute('role', 'tooltip');
  document.body.appendChild(tip);
  const showTip = (el, x, y) => {
    tip.textContent = '';
    const v = document.createElement('b');
    v.textContent = el.dataset.tipV;
    tip.appendChild(v);
    for (const line of String(el.dataset.tipL || '').split('\n')) {
      const s = document.createElement('span');
      s.textContent = line;
      tip.appendChild(s);
    }
    tip.classList.add('on');
    const r = tip.getBoundingClientRect();
    let left = x + 14;
    let top = y + 14;
    if (left + r.width > window.innerWidth - 8) left = x - r.width - 14;
    if (top + r.height > window.innerHeight - 8) top = y - r.height - 14;
    tip.style.left = left + 'px';
    tip.style.top = top + 'px';
  };
  const hideTip = () => tip.classList.remove('on');
  document.addEventListener('pointermove', (ev) => {
    const el = ev.target.closest && ev.target.closest('[data-tip-v]');
    if (el) showTip(el, ev.clientX, ev.clientY);
    else hideTip();
  });
  document.addEventListener('focusin', (ev) => {
    const el = ev.target.closest && ev.target.closest('[data-tip-v]');
    if (!el) return hideTip();
    const r = el.getBoundingClientRect();
    showTip(el, r.left + r.width / 2, r.top + r.height / 2);
  });
  document.addEventListener('focusout', hideTip);

  /* ---------- Tablica zadań: przeciąganie kart między kolumnami ---------- */
  const dropTask = (id, status) => {
    const t = S.task(id);
    if (!t || t.status === status) return;
    if (status === 'Zakończone' || status === 'Do poprawy') {
      if (t.status !== 'Do weryfikacji') return toast('Najpierw konstruktor przekazuje wynik do weryfikacji.', 'err');
      if (!S.canReview(t)) return toast(`Akceptuje lub zwraca zlecający: ${S.user(t.by).name}.`, 'err');
      return openModal({ type: status === 'Zakończone' ? 'accept' : 'ret', id });
    }
    if (!S.can('taskEdit')) return toast('Status zmienia dział konstrukcyjny.', 'err');
    if (status === 'Do weryfikacji') return openModal({ type: 'submitReview', id });
    if (t.status === 'Do weryfikacji' || t.status === 'Zakończone') return toast('Zadanie czeka na decyzję zlecającego – nie można go cofnąć z tablicy.', 'err');
    S.updateTask(t, { status });
    commit(`${t.id}: ${status}`);
  };
  // Tablica zleceń marketingu – te same zasady co w dziale konstrukcyjnym
  const dropMk = (id, status) => {
    const r = S.mreq(id);
    if (!r || r.status === status) return;
    if (status === 'Zakończone' || status === 'Do poprawy') {
      if (r.status !== 'Do weryfikacji') return toast('Najpierw marketing przekazuje wynik do akceptacji.', 'err');
      if (!S.canReviewMk(r)) return toast(`Akceptuje lub zwraca zlecający: ${S.user(r.by).name}.`, 'err');
      return openModal({ type: status === 'Zakończone' ? 'mAccept' : 'mRet', id });
    }
    if (!S.can('mkEdit')) return toast('Status zmienia marketing.', 'err');
    if (status === 'Do weryfikacji') return openModal({ type: 'mSubmit', id });
    if (r.status === 'Do weryfikacji' || r.status === 'Zakończone') return toast('Zlecenie czeka na decyzję zlecającego – nie można go cofnąć z tablicy.', 'err');
    S.mUpdate(r, { status });
    commit(`${r.id}: ${status}`);
  };
  const DRAG = '[data-drag-task], [data-drag-mk]';
  document.addEventListener('dragstart', (ev) => {
    const el = ev.target.closest && ev.target.closest(DRAG);
    if (!el) return;
    ev.dataTransfer.setData('text/plain', el.dataset.dragTask ? 'task:' + el.dataset.dragTask : 'mk:' + el.dataset.dragMk);
    ev.dataTransfer.effectAllowed = 'move';
    el.classList.add('dragging');
  });
  document.addEventListener('dragend', (ev) => {
    const el = ev.target.closest && ev.target.closest(DRAG);
    if (el) el.classList.remove('dragging');
    document.querySelectorAll('[data-drop].over').forEach((x) => x.classList.remove('over'));
  });
  document.addEventListener('dragover', (ev) => {
    const col = ev.target.closest && ev.target.closest('[data-drop]');
    if (!col) return;
    ev.preventDefault();
    document.querySelectorAll('[data-drop].over').forEach((x) => x !== col && x.classList.remove('over'));
    col.classList.add('over');
  });
  document.addEventListener('drop', (ev) => {
    const col = ev.target.closest && ev.target.closest('[data-drop]');
    if (!col) return;
    ev.preventDefault();
    col.classList.remove('over');
    const [kind, id] = String(ev.dataTransfer.getData('text/plain')).split(':');
    if (col.dataset.board === 'mk') { if (kind === 'mk') dropMk(id, col.dataset.drop); }
    else if (kind === 'task') dropTask(id, col.dataset.drop);
  });

  window.addEventListener('hashchange', () => {
    hideTip();
    UI.notifOpen = UI.meOpen = false;
    if (UI.modal) { UI.modal = null; renderModal(); }
    render();
    window.scrollTo(0, 0);
    afterRoute();
  });

  S.load();
  render();
  afterRoute();
})();
