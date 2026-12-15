/* Panel NOVUM – magazyn, spedycja (transporty zbiorcze, zapytania, kalendarz, przewoźnicy), etykiety, serwis */
(function () {
  const e = U.esc;
  const I = U.icon;
  const C = U.C;
  const opt = (arr, cur) => arr.map((x) => `<option ${x === cur ? 'selected' : ''}>${e(x)}</option>`).join('');
  const kg = (n) => `${U.num(n)} kg`;
  const SHIP_ST = {
    szuka: { t: 'Szukamy przewoźnika', c: C.yellow },
    zlecony: { t: 'Zlecony', c: C.gold },
    wyslany: { t: 'Wysłany', c: C.green },
  };
  V.shipStatus = (sh) => V.pill(SHIP_ST[sh.status].t, SHIP_ST[sh.status].c);
  const payWarn = (os) => {
    const un = os.filter((o) => !o.payment.ok);
    return un.length ? `<div class="warnbox">${I('money', 16)}<span><b>Brak płatności – nie wysyłać:</b> ${un.map((o) => `${e(o.nr)} (${e(o.payment.note)})`).join('; ')}</span></div>` : '';
  };
  const dest = (o) => `${V.country(o)} ${e(o.city)}`;

  /* ---------- Dodatki do karty zamówienia ---------- */
  V.packExtras = (o) => {
    const n = o.items.length;
    const p = (o.picked || []).length;
    const ph = o.photos || [];
    return `<div class="pextra">
      ${n ? V.pill(`Kompletacja: ${p}/${n} pozycji`, p >= n ? C.green : C.gold) : ''}
      ${ph.length ? `<div class="thumbs">${ph.map((src, i) => `<a href="${src}" target="_blank" rel="noopener" title="Zdjęcie ${i + 1}"><img src="${src}" alt="Zdjęcie z pakowania ${i + 1}"></a>`).join('')}</div>` : `<span class="muted small">${I('camera', 14)} brak zdjęć z pakowania</span>`}
    </div>`;
  };

  V.orderTransport = (o) => {
    const sh = S.shipmentOf(o);
    const warn = !o.payment.ok ? `<div class="warnbox">${I('money', 18)}<span><b>Brak płatności – nie wysyłać.</b> ${e(o.payment.note)}</span></div>` : '';
    if (!sh) {
      return `${warn}${V.empty('Spedycja nie utworzyła jeszcze transportu.', 'truck')}
        ${S.can('transport') && o.stage === 'spakowane' ? `<button class="btn btn-primary btn-sm" data-act="newShip" data-ids="${o.id}">${I('truck', 14)} Utwórz transport</button>` : ''}`;
    }
    const ch = S.chosenOffer(sh);
    const others = S.shipOrders(sh).filter((x) => x.id !== o.id);
    const asked = sh.requests.reduce((a, r) => a + r.carriers.length, 0);
    return `${warn}
      <div class="shipline">${I('layers', 16)} <a class="nr" href="#/spedycja/transport/${sh.id}">${e(sh.nr)}</a> ${V.shipStatus(sh)}
        ${others.length ? `<span class="muted small">razem z: ${others.map((x) => `<a href="#/zamowienie/${x.id}">${e(x.nr)}</a>`).join(', ')}</span>` : ''}</div>
      <div class="kvs two">
        ${V.kv('Załadunek', sh.status !== 'szuka' && sh.loadDate ? `${U.fmt(sh.loadDate)} ${e(sh.loadTime)}` : '—', 'eye')}
        ${V.kv('Przewoźnik', ch ? e(ch.carrier) : `szukamy · ${U.plural(sh.offers.length, 'oferta', 'oferty', 'ofert')}`, 'lock')}
        ${V.kv('Pojazd / nr zlecenia', e(sh.vehicle || '—'), 'lock')}
        ${V.kv(others.length ? 'Koszt – udział tego zamówienia' : 'Koszt transportu', ch ? `${U.money(o.transport.cost, ch.cur)}${others.length ? ` <span class="muted small">z ${U.money(ch.price, ch.cur)} (wg wagi)</span>` : ''}` : '—', 'lock')}
        ${V.kv('Zapytania do przewoźników', asked ? U.plural(asked, 'przewoźnik', 'przewoźników', 'przewoźników') : '—', 'lock')}
        ${V.kv('Wysłano', sh.shippedAt ? U.fmt(sh.shippedAt) : '—', 'eye')}
      </div>
      <a class="btn btn-ghost btn-sm" href="#/spedycja/transport/${sh.id}">${I('arrow', 14)} Otwórz transport</a>`;
  };

  V.serviceCard = (o) => {
    const s = o.svc;
    const orig = S.orderByNr(s.origNr);
    const rek = s.type === 'Reklamacja';
    return `<section class="card dept-card" style="--c:${C.yellow}"><h3>${I('wrench', 18)} ${e(s.type)} ${s.ref ? `<span class="h-sub">${e(s.ref)}</span>` : ''}</h3>
      <div class="task-desc">${e(s.issue || '—')}</div>
      <div class="kvs two">
        ${V.kv('Dotyczy zamówienia', orig ? `<a class="nr" href="#/zamowienie/${orig.id}">${e(s.origNr)}</a>` : e(s.origNr || '—'))}
        ${V.kv('Prowadzi', e(S.user(o.by).name))}
        ${rek ? V.kv('Decyzja', V.pill(s.decision || 'W analizie', U.SVC_DECISIONS[s.decision] || C.gold), 'eye') : V.kv('Źródło części', o.stageDates.produkcja ? 'produkcja' : 'magazyn')}
        ${rek ? V.kv('Koszt', s.free ? 'po stronie NOVUM (bezpłatnie)' : 'płatne przez klienta', 'lock') : V.kv('Wartość', U.money(o.value), 'lock')}
      </div>
      ${rek && S.can('service') ? `<button class="btn btn-ghost btn-sm" data-act="modal" data-type="svcDecision" data-id="${o.id}">${I('edit', 14)} Decyzja reklamacyjna</button>` : ''}
    </section>`;
  };

  /* ---------- Magazyn ---------- */
  V.warehouse = () => {
    const t = U.today();
    const toPack = S.data.orders.filter((o) => o.stage === 'gotowe').sort((a, b) => b.bomb - a.bomb || a.due.localeCompare(b.due));
    const loads = S.data.shipments.filter((s) => s.status === 'zlecony').sort((a, b) => (a.loadDate + a.loadTime).localeCompare(b.loadDate + b.loadTime));
    const packed = S.data.orders.filter((o) => o.packedAt).sort((a, b) => b.packedAt.localeCompare(a.packedAt)).slice(0, 12);
    const cards = toPack.map((o) => `<div class="wcard ${o.bomb ? 'is-bomb' : ''}">
        <div class="wc-main"><div class="oc-top">${V.nr(o)}${o.kind === 'RLS' ? V.pill(o.svc.type, C.yellow) : ''}${S.delay(o) ? `<span class="oc-delay">${V.delay(o)} dni</span>` : ''}</div>
          <div class="oc-buyer">${e(o.buyer)} <span class="muted">· ${e(o.city)}, ${e(o.country)}</span></div>
          <div class="small muted">${e(o.delivery)} · termin ${U.fmt(o.due)} · ${U.plural(o.items.length, 'pozycja', 'pozycje', 'pozycji')} do skompletowania: ${o.items.map((i) => `${i.qty}× ${e(i.name)}`).join(', ')}</div></div>
        ${S.can('packing') ? `<button class="btn btn-primary" data-act="modal" data-type="pack" data-id="${o.id}">${I('box', 16)} Spakuj</button>` : ''}
      </div>`).join('') || V.empty('Nic do spakowania.', 'box');
    const loadRows = loads.map((sh) => {
      const dd = U.diff(sh.loadDate, t);
      const sm = S.shipSummary(sh);
      const cf = S.conflicts(sh);
      return `<a class="load ${cf.length ? 'conflict' : ''}" href="#/spedycja/transport/${sh.id}"><span class="ld ${dd <= 1 ? 'soon' : ''}"><b>${U.fmtShort(sh.loadDate)}</b>${e(sh.loadTime)}</span>
        <span><b>${e(sh.nr)}</b> ${sm.bombs ? U.bomb(14) : ''} <span class="muted small">${sm.os.map((o) => e(o.nr)).join(', ')}</span>
        <small>${e((S.chosenOffer(sh) || {}).carrier || '—')} · ${e(sh.vehicle || '—')} · ${sm.n} szt., ${kg(sm.kg)}${cf.length ? ` · <b class="late">kolizja na rampie z ${cf.map((x) => `${e(x.nr)} ${e(x.loadTime)}`).join(', ')}</b>` : ''}</small></span>
        <span class="muted small">${U.relDays(dd)}</span></a>`;
    }).join('') || V.empty('Brak zaplanowanych załadunków.', 'truck');
    const rows = packed.map((o) => `<tr class="click" data-act="nav" data-href="#/zamowienie/${o.id}"><td class="nowrap">${U.fmt(o.packedAt)}</td><td class="nowrap">${V.nr(o)}</td><td class="buyer">${e(o.buyer)}</td>
        <td class="mono dims">${o.packages.map((p) => e(U.packNote(p))).join('<br>')}</td><td class="c">${U.num(U.packSum(o.packages).kg)}</td>
        <td class="c">${(o.photos || []).length ? `${I('camera', 14)} ${o.photos.length}` : '<span class="muted">—</span>'}</td><td>${V.stagePill(o)}</td>
        <td class="r"><a class="btn btn-ghost btn-sm" href="#/etykiety/${o.id}">${I('printer', 14)} Etykiety</a></td></tr>`).join('');
    return `
      <div class="grid g-wh">
        <section class="card"><h3>${I('box', 18)} Do spakowania <span class="cnt2">${toPack.length}</span><span class="h-sub">gotowe z produkcji i części serwisowe z magazynu</span></h3>${cards}</section>
        <section class="card"><h3>${I('truck', 18)} Najbliższe załadunki<span class="grow"></span><a class="btn btn-ghost btn-sm" href="#/spedycja/kalendarz">${I('calendar', 14)} Kalendarz</a></h3>${loadRows}</section>
      </div>
      <section class="card flush"><h3 class="padh">${I('list', 18)} Ostatnio spakowane <span class="h-sub">to samo, co dziś w pliku magazynu – ale spedycja widzi to od razu</span></h3>
        <div class="tablewrap"><table class="tbl"><thead><tr><th>Data zapakowania</th><th>Nr zam.</th><th>Nabywca</th><th>Wymiary palet/paczek (dł/szer/wys – waga kg)</th><th class="c">Razem kg</th><th class="c">Zdjęcia</th><th>Etap</th><th></th></tr></thead><tbody>${rows}</tbody></table></div></section>`;
  };

  /* ---------- Spedycja ---------- */
  V.shipTabs = (cur) => `<nav class="tabs">
      <a href="#/spedycja" class="${cur === 'list' ? 'on' : ''}">${I('truck', 16)} Transporty</a>
      <a href="#/spedycja/kalendarz" class="${cur === 'cal' ? 'on' : ''}">${I('calendar', 16)} Kalendarz załadunków</a>
      <a href="#/spedycja/przewoznicy" class="${cur === 'car' ? 'on' : ''}">${I('user', 16)} Przewoźnicy i ceny</a></nav>`;

  const offerTable = (sh, compact) => {
    if (!sh.offers.length) return V.empty(sh.requests.length ? 'Zapytanie wysłane – czekamy na oferty.' : 'Brak ofert – wyślij zapytanie do przewoźników.', 'mail');
    const canT = S.can('transport');
    const best = Math.min(...sh.offers.filter((f) => f.price > 0).map((f) => f.price));
    return `<table class="tbl mini"><thead><tr><th>Przewoźnik</th><th>Cena</th><th>Załadunek</th><th class="c">Czas</th><th></th></tr></thead><tbody>
      ${sh.offers.map((f) => `<tr class="${f.id === sh.chosen ? 'chosen' : ''}">
        <td><b>${e(f.carrier)}</b>${f.note && !compact ? `<small class="muted d">${e(f.note)}</small>` : ''}</td>
        <td class="nowrap">${U.money(f.price, f.cur)}${f.price === best && sh.offers.length > 1 ? ' <span class="best">najtańsza</span>' : ''}</td>
        <td class="nowrap">${U.fmt(f.date)}</td><td class="c">${f.days} dni</td>
        <td class="r">${f.id === sh.chosen ? V.pill('Wybrana', C.green) : canT && sh.status === 'szuka'
          ? `<button class="btn btn-sm btn-primary" data-act="modal" data-type="choose" data-sid="${sh.id}" data-fid="${f.id}">Zleć</button> <button class="iconbtn sm" title="Usuń ofertę" data-act="delOffer" data-sid="${sh.id}" data-fid="${f.id}">${I('trash', 15)}</button>` : ''}</td></tr>`).join('')}
      </tbody></table>`;
  };

  V.shipCard = (sh) => {
    const sm = S.shipSummary(sh);
    const t = U.today();
    const canT = S.can('transport');
    const asked = sh.requests.length ? sh.requests[sh.requests.length - 1] : null;
    return `<div class="scard ${sm.payOk ? '' : 'blocked'} ${sm.bombs ? 'is-bomb' : ''}">
      <div class="sc-head"><div><a class="nr big" href="#/spedycja/transport/${sh.id}">${e(sh.nr)}</a> ${V.shipStatus(sh)}
        <div class="oc-buyer">${sm.buyers.map(e).join(' · ')}</div></div>
        <div class="sc-dest">${sm.countries.map((c) => `<span class="cc big">${e(c)}</span>`).join('')}<span>${sm.cities.map(e).join(', ')}<small>${U.plural(sm.os.length, 'zamówienie', 'zamówienia', 'zamówień')}</small></span></div></div>
      ${payWarn(sm.os)}
      <div class="sc-grid">
        <div><small>Najbliższy termin</small><b class="${sm.due && U.diff(sm.due, t) < 4 ? 'late' : ''}">${U.fmt(sm.due)}</b><span class="muted small">${sm.due ? U.relDays(U.diff(sm.due, t)) : ''}</span></div>
        <div><small>Ładunek</small><b>${sm.n} szt. · ${kg(sm.kg)}</b><span class="muted small">ok. ${String(sm.ldm).replace('.', ',')} LDM</span></div>
        <div><small>Zapytania</small><b>${asked ? U.plural(asked.carriers.length, 'przewoźnik', 'przewoźników', 'przewoźników') : 'nie wysłano'}</b><span class="muted small">${asked ? U.fmtDT(asked.at) : ''}</span></div>
        <div class="wide"><small>Zamówienia i wymiary</small>${sm.os.map((o) => `<span class="mono"><a href="#/zamowienie/${o.id}">${e(o.nr)}</a>: ${o.packages.map((p) => e(U.packNote(p))).join(' · ')}</span>`).join('<br>')}</div>
      </div>
      ${offerTable(sh, true)}
      <div class="btnrow">${canT ? `<button class="btn btn-primary btn-sm" data-act="modal" data-type="request" data-sid="${sh.id}">${I('mail', 14)} Zapytanie do przewoźników</button>
        <button class="btn btn-ghost btn-sm" data-act="modal" data-type="offer" data-sid="${sh.id}">${I('plus', 14)} Dodaj ofertę</button>` : ''}
        <a class="btn btn-ghost btn-sm" href="#/spedycja/transport/${sh.id}">Szczegóły ${I('arrow', 14)}</a></div>
    </div>`;
  };

  // Propozycje łączenia: ten sam klient lub ten sam kraj docelowy (zamówienia spakowane, bez transportu)
  V.mergeSuggestions = (free) => {
    const out = [];
    const used = new Set();
    const group = (key, label) => {
      const m = {};
      free.forEach((o) => { if (!used.has(o.id)) (m[key(o)] = m[key(o)] || []).push(o); });
      Object.values(m).filter((g) => g.length > 1).forEach((g) => { g.forEach((o) => used.add(o.id)); out.push({ g, why: label(g[0]) }); });
    };
    group((o) => o.buyer, (o) => `ten sam klient: ${o.buyer}`);
    group((o) => o.country, (o) => `ten sam kierunek: ${U.COUNTRIES[o.country] || o.country}`);
    return out;
  };

  V.shipping = (sub, id) => {
    if (sub === 'kalendarz') return V.shipTabs('cal') + V.calendar();
    if (sub === 'przewoznicy') return V.shipTabs('car') + V.carriers();
    if (sub === 'transport' && id) return V.shipTabs('list') + V.shipDetail(id);
    const t = U.today();
    const canT = S.can('transport');
    const free = S.data.orders.filter((o) => o.stage === 'spakowane' && !o.shipmentId).sort((a, b) => a.due.localeCompare(b.due));
    const searching = S.data.shipments.filter((s) => s.status === 'szuka');
    const ordered = S.data.shipments.filter((s) => s.status === 'zlecony').sort((a, b) => (a.loadDate + a.loadTime).localeCompare(b.loadDate + b.loadTime));
    const sent = S.data.shipments.filter((s) => s.status === 'wyslany' && s.shippedAt && U.diff(t, s.shippedAt) <= 14).sort((a, b) => b.shippedAt.localeCompare(a.shippedAt));
    const sel = UI.sel.filter((x) => free.some((o) => o.id === x));
    const sugg = V.mergeSuggestions(free);
    const freeCards = free.map((o) => {
      const s = U.packSum(o.packages);
      const dd = U.diff(o.due, t);
      const on = sel.includes(o.id);
      return `<div class="fcard ${on ? 'on' : ''} ${o.payment.ok ? '' : 'blocked'}">
        ${canT ? `<label class="fsel" title="Zaznacz do wspólnego transportu"><input type="checkbox" data-change="selOrder" data-id="${o.id}" ${on ? 'checked' : ''}></label>` : ''}
        <div class="fmain"><div class="oc-top">${V.nr(o)}${o.kind === 'RLS' ? V.pill(o.svc.type, C.yellow) : ''}</div>
          <div class="oc-buyer">${e(o.buyer)}</div>
          <div class="small">${dest(o)} · ${e(o.delivery)} · termin <b class="${dd < S.buffer(o) ? 'late' : ''}">${U.fmt(o.due)}</b> (${U.relDays(dd)})</div>
          <div class="small mono">${s.n} szt. · ${kg(s.kg)} · ${o.packages.map((p) => e(U.packNote(p))).join(' · ')}</div>
          ${o.payment.ok ? '' : `<div class="noreason">${I('money', 13)} brak płatności – nie wysyłać</div>`}</div>
        ${canT ? `<button class="btn btn-sm btn-ghost" data-act="newShip" data-ids="${o.id}">${I('truck', 13)} Transport</button>` : ''}
      </div>`;
    }).join('') || V.empty('Wszystkie spakowane zamówienia mają już transport.', 'check');
    // Pojedyncze zamówienie, które może dołączyć do transportu szukającego przewoźnika w tym samym kierunku
    const grouped = new Set(sugg.flatMap((x) => x.g.map((o) => o.id)));
    const joins = free.filter((o) => !grouped.has(o.id)).map((o) => ({ o, sh: searching.find((s) => S.shipSummary(s).countries.includes(o.country)) })).filter((x) => x.sh);
    const suggHtml = canT && (sugg.length || joins.length) ? `<div class="sugg">${sugg.map((x) => {
      const packs = x.g.flatMap((o) => o.packages);
      return `<div class="sugg-row">${I('layers', 18)}<span><b>Propozycja łączenia – ${e(x.why)}</b><small>${x.g.map((o) => `${e(o.nr)} (${e(o.city)})`).join(' + ')} · ${U.packSum(packs).n} szt., ${kg(U.packSum(packs).kg)}, ok. ${String(U.ldm(packs)).replace('.', ',')} LDM</small></span>
        <button class="btn btn-primary btn-sm" data-act="newShip" data-ids="${x.g.map((o) => o.id).join(',')}">Połącz w jeden transport</button></div>`;
    }).join('')}${joins.map((x) => {
      const sm = S.shipSummary(x.sh);
      return `<div class="sugg-row">${I('layers', 18)}<span><b>Dołącz ${e(x.o.nr)} do ${e(x.sh.nr)} – ten sam kierunek: ${e(U.COUNTRIES[x.o.country] || x.o.country)}</b><small>${e(x.o.buyer)} (${e(x.o.city)}) + ${sm.buyers.map(e).join(', ')} (${sm.cities.map(e).join(', ')}) · transport jeszcze szuka przewoźnika</small></span>
        <button class="btn btn-primary btn-sm" data-act="joinShip" data-sid="${x.sh.id}" data-id="${x.o.id}">Dołącz</button></div>`;
    }).join('')}</div>` : '';
    const selBar = canT && free.length ? `<div class="selbar"><span>${sel.length ? `Zaznaczono: <b>${sel.length}</b>` : 'Zaznacz zamówienia, które mają jechać razem'}</span>
        <button class="btn btn-primary btn-sm" data-act="newShip" data-ids="sel" ${sel.length ? '' : 'disabled'}>${I('layers', 14)} Utwórz wspólny transport</button>
        ${searching.length ? `<select class="inp xs" data-change="addSelTo" ${sel.length ? '' : 'disabled'}><option value="">Dodaj zaznaczone do transportu…</option>${searching.map((s) => `<option value="${s.id}">${e(s.nr)} – ${S.shipSummary(s).buyers.map(e).join(', ')}</option>`).join('')}</select>` : ''}</div>` : '';
    const oRows = ordered.map((sh) => {
      const sm = S.shipSummary(sh);
      const ch = S.chosenOffer(sh);
      const cf = S.conflicts(sh);
      return `<tr class="${cf.length ? 'conflict' : ''}"><td class="nowrap"><b>${U.fmt(sh.loadDate)}</b> ${e(sh.loadTime)}${cf.length ? ` <span class="late small" title="Kolizja na rampie">▲ kolizja</span>` : ''}</td>
        <td class="nowrap"><a class="nr" href="#/spedycja/transport/${sh.id}">${e(sh.nr)}</a>${sm.bombs ? ' ' + U.bomb(15) : ''}</td>
        <td class="small">${sm.os.map((o) => `<a href="#/zamowienie/${o.id}">${e(o.nr)}</a>`).join('<br>')}</td><td class="small">${sm.cities.map(e).join('<br>')}</td>
        <td>${e(ch ? ch.carrier : '—')}</td><td class="mono">${e(sh.vehicle || '—')}</td><td class="nowrap">${ch ? U.money(ch.price, ch.cur) : '—'}</td>
        <td class="r">${canT ? `<button class="btn btn-sm ${sm.payOk ? 'btn-primary' : 'btn-ghost'}" data-act="ship" data-sid="${sh.id}">${I('truck', 14)} Wysłane</button>` : ''}</td></tr>`;
    }).join('');
    const sRows = sent.map((sh) => {
      const sm = S.shipSummary(sh);
      const ch = S.chosenOffer(sh);
      return `<tr class="click" data-act="nav" data-href="#/spedycja/transport/${sh.id}"><td>${U.fmt(sh.shippedAt)}</td><td class="nowrap"><a class="nr" href="#/spedycja/transport/${sh.id}">${e(sh.nr)}</a></td>
        <td class="small">${sm.os.map((o) => e(o.nr)).join(', ')}</td><td class="small">${sm.cities.map(e).join(', ')}</td><td>${e(ch ? ch.carrier : '—')}</td><td class="nowrap">${ch ? U.money(ch.price, ch.cur) : '—'}</td></tr>`;
    }).join('');
    return `
      ${V.shipTabs('list')}
      <div class="info-banner">${I('arrow', 18)}<span>Spakowane zamówienia trafiają tu <b>automatycznie</b> z wymiarami i wagą. Kilka zamówień możesz połączyć w <b>jeden transport</b> – oferty, załadunek i koszt są wtedy wspólne, a koszt dzieli się na zamówienia według wagi.</span></div>
      <section class="card"><h3>${I('box', 18)} Spakowane – do zorganizowania <span class="cnt2">${free.length}</span></h3>${suggHtml}${selBar}<div class="fcards">${freeCards}</div></section>
      <section class="card"><h3>${I('mail', 18)} Szukamy przewoźnika <span class="cnt2">${searching.length}</span></h3><div class="scards">${searching.map(V.shipCard).join('') || V.empty('Brak transportów w trakcie szukania.', 'check')}</div></section>
      <section class="card flush"><h3 class="padh">${I('calendar', 18)} Zlecone – załadunki <span class="cnt2">${ordered.length}</span><span class="grow"></span><a class="btn btn-ghost btn-sm" href="#/spedycja/kalendarz">${I('calendar', 14)} Kalendarz</a></h3>
        <div class="tablewrap"><table class="tbl"><thead><tr><th>Załadunek</th><th>Transport</th><th>Zamówienia</th><th>Dokąd</th><th>Przewoźnik</th><th>Pojazd / zlecenie</th><th>Koszt</th><th></th></tr></thead>
        <tbody>${oRows || `<tr><td colspan="8">${V.empty('Brak zleconych transportów.', 'truck')}</td></tr>`}</tbody></table></div></section>
      <section class="card flush"><h3 class="padh">${I('check', 18)} Wysłane w ostatnich 14 dniach</h3>
        <div class="tablewrap"><table class="tbl"><thead><tr><th>Wysłano</th><th>Transport</th><th>Zamówienia</th><th>Dokąd</th><th>Przewoźnik</th><th>Koszt</th></tr></thead><tbody>${sRows}</tbody></table></div></section>`;
  };

  V.shipDetail = (id) => {
    const sh = S.shipment(id);
    if (!sh) return V.empty('Nie znaleziono transportu (mógł zostać rozwiązany).', 'search');
    const sm = S.shipSummary(sh);
    const ch = S.chosenOffer(sh);
    const canT = S.can('transport');
    const free = S.data.orders.filter((o) => o.stage === 'spakowane' && !o.shipmentId);
    const cf = sh.status === 'zlecony' ? S.conflicts(sh) : [];
    const hist = [...new Set(sm.countries)].map((c) => {
      const h = S.priceHistory(c).filter((x) => x.nr !== sh.nr);
      return h.length ? `<div class="phist"><b>${e(U.COUNTRIES[c] || c)}:</b> ${h.map((x) => `${e(x.carrier)} ${U.money(x.price, x.cur)} <span class="muted">(${e(x.nr)}, ${U.fmtShort(x.date)}, ${x.summary.n} szt.)</span>`).join(' · ')}</div>` : '';
    }).join('');
    const rows = sm.os.map((o) => `<tr><td class="nowrap">${V.nr(o)}</td><td class="buyer">${e(o.buyer)}</td><td class="nowrap">${dest(o)}</td>
        <td class="mono dims">${o.packages.map((p) => e(U.packNote(p))).join('<br>')}</td><td class="c">${U.num(U.packSum(o.packages).kg)}</td>
        <td class="nowrap">${U.fmt(o.due)}</td><td>${o.payment.ok ? V.pill('OK', C.green) : V.pill('Brak płatności', C.red)}</td>
        <td class="nowrap">${o.transport.cost != null && ch ? U.money(o.transport.cost, ch.cur) : '—'}</td>
        <td class="r">${canT && sh.status === 'szuka' ? `<button class="iconbtn sm" title="Usuń z transportu" data-act="rmFromShip" data-sid="${sh.id}" data-id="${o.id}">${I('x', 15)}</button>` : ''}</td></tr>`).join('');
    const reqs = sh.requests.slice().reverse().map((r) => `<li>${U.fmtDT(r.at)} – ${e(S.user(r.by).name)}: ${r.carriers.map((cid) => e((S.data.carriers.find((c) => c.id === cid) || {}).name || cid)).join(', ')}</li>`).join('');
    const acts = [];
    if (canT && sh.status === 'szuka') {
      acts.push(`<button class="btn btn-primary" data-act="modal" data-type="request" data-sid="${sh.id}">${I('mail', 16)} Zapytanie do przewoźników</button>`);
      acts.push(`<button class="btn btn-ghost" data-act="modal" data-type="offer" data-sid="${sh.id}">${I('plus', 16)} Dodaj ofertę</button>`);
    }
    if (canT && sh.status === 'zlecony') {
      acts.push(`<button class="btn btn-ghost" data-act="modal" data-type="choose" data-sid="${sh.id}" data-fid="${sh.chosen}">${I('calendar', 16)} Zmień termin załadunku</button>`);
      acts.push(`<button class="btn btn-primary" data-act="ship" data-sid="${sh.id}">${I('truck', 16)} Oznacz jako wysłany</button>`);
    }
    return `
      <a class="back" href="#/spedycja">${I('back', 16)} Wszystkie transporty</a>
      <section class="card ohead">
        <div class="oh-main"><div class="oh-nr">${I('layers', 22)} ${e(sh.nr)} ${V.shipStatus(sh)} ${sm.bombs ? `<span class="bombtag">${U.bomb(18)} BOMBA</span>` : ''}</div>
          <div class="oh-buyer">${sm.buyers.map(e).join(' · ')} <span class="muted">· ${sm.cities.map(e).join(', ')}</span></div></div>
        <div class="oh-act">${acts.join('')}</div>
      </section>
      ${payWarn(sm.os)}
      ${cf.length ? `<div class="warnbox">${I('alert', 16)}<span><b>Kolizja na rampie:</b> ${cf.map((x) => `${e(x.nr)} o ${e(x.loadTime)}`).join(', ')} – odstęp mniejszy niż ${S.data.settings.slot} min.</span></div>` : ''}
      <div class="grid g4 small-kpi">
        ${V.kpi('Zamówień w transporcie', sm.os.length, C.green, sm.os.length > 1 ? 'transport zbiorczy' : '')}
        ${V.kpi('Ładunek', `${sm.n} szt.`, C.lime, `${kg(sm.kg)} · ok. ${String(sm.ldm).replace('.', ',')} LDM`)}
        ${V.kpi('Najbliższy termin', U.fmtShort(sm.due), C.orange, sm.due ? U.relDays(U.diff(sm.due, U.today())) : '')}
        ${V.kpi('Koszt', ch ? U.money(ch.price, ch.cur) : '—', C.gold, ch ? e(ch.carrier) : `${U.plural(sh.offers.length, 'oferta', 'oferty', 'ofert')}`)}
      </div>
      <section class="card flush"><h3 class="padh">${I('list', 18)} Zamówienia w transporcie
          ${canT && sh.status === 'szuka' && free.length ? `<span class="grow"></span><select class="inp xs" data-change="addOrderTo" data-sid="${sh.id}"><option value="">+ Dodaj spakowane zamówienie…</option>${free.map((o) => `<option value="${o.id}">${e(o.nr)} – ${e(o.buyer)} (${e(o.country)})</option>`).join('')}</select>` : ''}</h3>
        <div class="tablewrap"><table class="tbl"><thead><tr><th>Nr zam.</th><th>Nabywca</th><th>Dokąd</th><th>Wymiary (dł/szer/wys – kg)</th><th class="c">kg</th><th>Termin</th><th>Płatność</th><th>Udział w koszcie</th><th></th></tr></thead><tbody>${rows}</tbody></table></div></section>
      <div class="grid g2">
        <section class="card"><h3>${I('money', 18)} Oferty przewoźników</h3>${offerTable(sh, false)}
          ${hist ? `<h4>${I('clock', 15)} Ostatnie zlecone ceny na ten kierunek</h4>${hist}` : ''}</section>
        <section class="card"><h3>${I('truck', 18)} Załadunek</h3>
          <div class="kvs two">${V.kv('Data i godzina', sh.loadDate && sh.status !== 'szuka' ? `${U.fmt(sh.loadDate)} ${e(sh.loadTime)}` : '—')}${V.kv('Przewoźnik', e(ch ? ch.carrier : '—'))}${V.kv('Pojazd / nr zlecenia', e(sh.vehicle || '—'))}${V.kv('Wysłano', sh.shippedAt ? U.fmt(sh.shippedAt) : '—')}</div>
          <h4>${I('mail', 15)} Wysłane zapytania</h4>${reqs ? `<ul class="plain small">${reqs}</ul>` : '<div class="muted small">Jeszcze nie wysłano zapytań.</div>'}
          <div class="hint">Utworzono ${U.fmtDT(sh.createdAt)} · ${e(S.user(sh.by).name)}</div></section>
      </div>`;
  };

  /* ---------- Kalendarz załadunków ---------- */
  V.calendar = () => {
    const t = U.today();
    const mon = U.addDays(U.weekMonday(U.curWeek()), UI.calWeek * 7);
    const wk = U.isoWeek(mon);
    const days = [0, 1, 2, 3, 4, 5].map((k) => U.addDays(mon, k));
    const slot = Number(S.data.settings.slot) || 60;
    const canT = S.can('transport');
    const cols = days.map((d) => {
      const loads = S.loadsOn(d);
      const dt = U.parse(d);
      const cards = loads.map((sh) => {
        const sm = S.shipSummary(sh);
        const ch = S.chosenOffer(sh);
        const cf = sh.status === 'zlecony' ? S.conflicts(sh) : [];
        return `<a class="calcard ${sh.status} ${cf.length ? 'conflict' : ''}" href="#/spedycja/transport/${sh.id}">
          <div class="cc-time">${e(sh.loadTime)}${sh.status === 'wyslany' ? ' · wysłany' : ''}${sm.bombs ? ' ' + U.bomb(14) : ''}</div>
          <b>${e(sh.nr)}</b><span>${e(ch ? ch.carrier : '—')} · ${e(sh.vehicle || '—')}</span>
          <span class="muted">${sm.cities.map(e).join(', ')}</span>
          <span class="muted">${sm.os.map((o) => e(o.nr)).join(', ')} · ${sm.n} szt., ${kg(sm.kg)}</span>
          ${cf.length ? `<span class="late">▲ kolizja z ${cf.map((x) => e(x.loadTime)).join(', ')}</span>` : ''}</a>`;
      }).join('');
      return `<div class="calcol ${d === t ? 'today' : ''} ${dt.getDay() === 6 ? 'sat' : ''}"><div class="cal-h"><b>${U.DAYS[dt.getDay()]}</b><span>${U.fmtShort(d)}</span>${loads.length ? `<span class="cnt2">${loads.length}</span>` : ''}</div>${cards || '<div class="muted small pad">—</div>'}</div>`;
    }).join('');
    return `
      <div class="toolbar">
        <div class="segs"><button class="seg" data-act="calNav" data-v="-1" title="Poprzedni tydzień">${I('chevL', 14)}</button><button class="seg ${UI.calWeek === 0 ? 'on' : ''}" data-act="calNav" data-v="0">Bieżący tydzień</button><button class="seg" data-act="calNav" data-v="1" title="Następny tydzień">${I('chevR', 14)}</button></div>
        <b>Tydzień ${wk}</b><span class="muted">${U.fmt(days[0])} – ${U.fmt(days[5])}</span><span class="grow"></span>
        <label class="lbl inline small">Minimalny odstęp między załadunkami na rampie (min)${canT ? `<input class="inp xs num" type="number" min="0" step="15" value="${slot}" data-change="slot">` : ` <b>${slot}</b>`}</label>
      </div>
      <div class="calgrid">${cols}</div>
      <div class="foot-note">Kalendarz widzą spedycja i magazyn. Kolizja = dwa załadunki w odstępie krótszym niż ustawiony. Zmiana terminu: otwórz transport → „Zmień termin załadunku” – magazyn dostaje powiadomienie.</div>`;
  };

  /* ---------- Przewoźnicy ---------- */
  V.carriers = () => {
    const canT = S.can('transport');
    const rows = S.data.carriers.map((c) => {
      const done = S.data.shipments.filter((s) => s.chosen && (S.chosenOffer(s) || {}).carrier === c.name);
      const last = done.slice().sort((a, b) => (b.loadDate || '').localeCompare(a.loadDate || ''))[0];
      const lo = last ? S.chosenOffer(last) : null;
      return `<tr><td><b>${e(c.name)}</b>${c.note ? `<small class="muted d">${e(c.note)}</small>` : ''}</td><td class="small">${c.email ? e(c.email) : '<span class="muted">—</span>'}</td>
        <td>${c.countries.map((x) => `<span class="cc">${e(x)}</span>`).join(' ')}</td><td class="c">${done.length}</td>
        <td class="small">${lo ? `${U.money(lo.price, lo.cur)} <span class="muted">(${e(last.nr)})</span>` : '—'}</td>
        <td class="r">${canT ? `<button class="iconbtn sm" title="Edytuj" data-act="modal" data-type="carrier" data-cid="${c.id}">${I('edit', 15)}</button>` : ''}</td></tr>`;
    }).join('');
    const countries = Object.keys(U.COUNTRIES).map((cc) => ({ cc, h: S.priceHistory(cc) })).filter((x) => x.h.length);
    const hist = countries.map((x) => `<div class="phist"><span class="cc">${e(x.cc)}</span> <b>${e(U.COUNTRIES[x.cc])}</b><ul class="plain small">${x.h.map((h) => `<li>${U.fmt(h.date)} · ${e(h.carrier)} · <b>${U.money(h.price, h.cur)}</b> · ${h.summary.n} szt., ${kg(h.summary.kg)} · ${e(h.nr)}</li>`).join('')}</ul></div>`).join('');
    return `
      <div class="toolbar"><span class="muted">Baza przewoźników do zapytań ofertowych. Ceny pochodzą z wcześniej zleconych transportów.</span><span class="grow"></span>
        ${canT ? `<button class="btn btn-primary" data-act="modal" data-type="carrier">${I('plus', 16)} Dodaj przewoźnika</button>` : ''}</div>
      <div class="grid g-mk">
        <section class="card flush"><h3 class="padh">${I('user', 18)} Przewoźnicy</h3><div class="tablewrap"><table class="tbl"><thead><tr><th>Przewoźnik</th><th>E-mail do zapytań</th><th>Kraje</th><th class="c">Zleceń</th><th>Ostatnia cena</th><th></th></tr></thead><tbody>${rows}</tbody></table></div></section>
        <section class="card"><h3>${I('money', 18)} Ostatnie ceny wg kierunku</h3>${hist || V.empty('Brak historii.')}</section>
      </div>`;
  };

  /* ---------- Zapytanie do przewoźników ---------- */
  V.requestText = (sh, lang) => {
    const sm = S.shipSummary(sh);
    const me = S.me();
    const from = S.data.settings.loadAddress;
    const ready = U.today();
    const L = lang === 'en';
    const lines = [];
    lines.push(L ? 'Hello,' : 'Dzień dobry,', '');
    lines.push(L ? 'Please send us your best offer for the following transport:' : 'prosimy o ofertę na poniższy transport:', '');
    lines.push(`${L ? 'Loading' : 'Załadunek'}: ${from}`);
    lines.push(`${L ? 'Ready for loading from' : 'Gotowe do załadunku od'}: ${U.fmt(ready)}`);
    for (const o of sm.os) {
      lines.push('');
      lines.push(`${L ? 'Delivery' : 'Rozładunek'}: ${o.city}, ${L ? o.country : U.COUNTRIES[o.country] || o.country} – ${L ? 'latest' : 'najpóźniej'} ${U.fmt(o.due)}`);
      for (const p of o.packages) lines.push(`  - ${L ? (p.type === 'Paczka' ? 'Parcel' : p.type === 'Luzem' ? 'Loose' : 'Pallet') : p.type} ${p.l} × ${p.w} × ${p.h} cm, ${U.num(p.kg)} kg`);
    }
    lines.push('');
    lines.push(L
      ? `Total: ${sm.n} pcs, ${U.num(sm.kg)} kg, approx. ${sm.ldm} LDM. Non-stackable unless agreed.`
      : `Razem: ${sm.n} szt., ${U.num(sm.kg)} kg, ok. ${String(sm.ldm).replace('.', ',')} LDM. Ładunek niepiętrowalny, chyba że ustalimy inaczej.`);
    lines.push(L ? 'Loading by forklift from our warehouse. Please state if unloading requires a tail-lift or crane (HDS).' : 'Załadunek wózkiem widłowym. Prosimy o informację, czy rozładunek wymaga windy lub HDS.');
    lines.push('');
    lines.push(L ? 'Please quote: price (EUR / PLN / USD), proposed loading date and transit time.' : 'Prosimy o: cenę (EUR / PLN / USD), proponowany termin załadunku i czas dostawy.');
    lines.push(`${L ? 'Reference' : 'Nr referencyjny'}: ${sh.nr}`);
    lines.push('', L ? 'Best regards,' : 'Pozdrawiamy,', me.name, L ? 'Logistics – NOVUM' : 'Spedycja – NOVUM');
    return lines.join('\n');
  };
  V.requestSubject = (sh, lang) => {
    const sm = S.shipSummary(sh);
    return lang === 'en'
      ? `Transport request ${sh.nr}: Szczytno (PL) → ${sm.cities.join(', ')}, ${sm.n} pcs / ${sm.kg} kg`
      : `Zapytanie o transport ${sh.nr}: Szczytno → ${sm.cities.join(', ')}, ${sm.n} szt. / ${sm.kg} kg`;
  };

  /* ---------- Serwis i reklamacje ---------- */
  V.service = () => {
    const f = UI.filters.svc;
    const t = U.today();
    const all = S.data.orders.filter((o) => o.kind === 'RLS');
    const list = all.filter((o) => (!f.type || o.svc.type === f.type) && (!f.open || S.isOpen(o)))
      .sort((a, b) => (a.svc.decision === 'W analizie' ? -1 : 0) - (b.svc.decision === 'W analizie' ? -1 : 0) || a.due.localeCompare(b.due));
    const open = all.filter(S.isOpen);
    const doneT = all.filter((o) => o.stageDates.wyslane).map((o) => U.diff(o.stageDates.wyslane, o.orderDate));
    const avg = doneT.length ? Math.round(doneT.reduce((a, x) => a + x, 0) / doneT.length) : null;
    const rows = list.map((o) => {
      const orig = S.orderByNr(o.svc.origNr);
      const late = !S.isShipped(o) && o.due < t;
      return `<tr class="click" data-act="nav" data-href="#/zamowienie/${o.id}">
        <td class="nowrap">${V.nr(o)}</td><td>${V.pill(o.svc.type, o.svc.type === 'Reklamacja' ? C.red : C.yellow)}</td><td class="nowrap small">${e(o.svc.ref || '—')}</td>
        <td class="buyer">${e(o.buyer)}</td><td class="nowrap small">${orig ? `<a class="nr" href="#/zamowienie/${orig.id}">${e(o.svc.origNr)}</a>` : e(o.svc.origNr || '—')}</td>
        <td class="desc small">${e(o.svc.issue)}</td>
        <td>${o.svc.type === 'Reklamacja' ? V.pill(o.svc.decision || 'W analizie', U.SVC_DECISIONS[o.svc.decision] || C.gold) : '<span class="muted">—</span>'}</td>
        <td>${V.stagePill(o)}</td><td class="nowrap"><span class="${late ? 'late' : ''}">${U.fmt(o.due)}</span></td><td class="small">${e(S.user(o.by).name)}</td></tr>`;
    }).join('');
    const seg = (k, v, n) => `<button class="seg ${f[k] === v ? 'on' : ''}" data-act="svcSet" data-k="${k}" data-v="${v}">${n}</button>`;
    return `
      <div class="grid g4 small-kpi">
        ${V.kpi('Otwarte reklamacje', open.filter((o) => o.svc.type === 'Reklamacja').length, C.red, '')}
        ${V.kpi('W analizie', open.filter((o) => o.svc.decision === 'W analizie').length, C.gold, 'czekają na decyzję')}
        ${V.kpi('Części zamienne w realizacji', open.filter((o) => o.svc.type === 'Części zamienne').length, C.yellow, '')}
        ${V.kpi('Średni czas do wysyłki', avg === null ? '—' : `${avg} dni`, C.green, 'od zgłoszenia')}
      </div>
      <div class="toolbar">
        <div class="segs">${seg('type', '', 'Wszystkie')}${seg('type', 'Reklamacja', 'Reklamacje')}${seg('type', 'Części zamienne', 'Części zamienne')}</div>
        <label class="chk ${f.open ? 'on' : ''}"><input type="checkbox" data-filter="svc.open" ${f.open ? 'checked' : ''}>Tylko otwarte</label>
        <span class="grow"></span>
        ${S.can('service') ? `<button class="btn btn-primary" data-act="modal" data-type="newRls">${I('plus', 16)} Nowe zgłoszenie / części</button>` : ''}
      </div>
      <div class="card flush"><div class="tablewrap"><table class="tbl">
        <thead><tr><th>Nr RLS</th><th>Typ</th><th>Nr reklamacji</th><th>Klient</th><th>Dotyczy zamówienia</th><th>Opis</th><th>Decyzja</th><th>Etap</th><th>Termin</th><th>Prowadzi</th></tr></thead>
        <tbody>${rows || `<tr><td colspan="10">${V.empty('Brak zgłoszeń dla wybranych filtrów.', 'search')}</td></tr>`}</tbody></table></div></div>
      <div class="foot-note">Zamówienia RLS przechodzą tę samą ścieżkę co zwykłe: produkcja (jeśli trzeba coś wykonać) albo od razu magazyn (części z magazynu) → pakowanie → spedycja. W przyszłości: zgłoszenie reklamacji przez klienta w portalu.</div>`;
  };

  /* ---------- Etykiety na palety (druk 150 × 100 mm) ---------- */
  V.labels = (id) => {
    const o = S.order(id);
    if (!o) return V.empty('Nie znaleziono zamówienia', 'search');
    const sh = S.shipmentOf(o);
    const n = o.packages.length;
    const url = `${location.origin}${location.pathname}#/zamowienie/${o.id}`;
    const labels = o.packages.map((p, i) => `<div class="label">
        <div class="lb-top"><img src="assets/logo-t.png" alt="NOVUM"><div class="lb-count">${e(p.type)} <b>${i + 1}/${n}</b></div></div>
        <div class="lb-nr">${e(o.nr)}</div>
        <div class="lb-buyer">${e(o.buyer)}</div>
        <div class="lb-dest"><span class="lb-cc">${e(o.country)}</span>${e(o.city)}</div>
        <div class="lb-row"><div><small>Wymiary</small><b>${p.l} × ${p.w} × ${p.h} cm</b></div><div><small>Waga</small><b>${U.num(p.kg)} kg</b></div><div><small>Spakowano</small><b>${U.fmt(o.packedAt)}</b></div></div>
        <div class="lb-foot"><div>${sh ? `Transport <b>${e(sh.nr)}</b>${sh.loadDate && sh.status !== 'szuka' ? `<br>Załadunek ${U.fmtShort(sh.loadDate)} ${e(sh.loadTime)}` : ''}` : ''}
          ${o.bomb ? '<div class="lb-urgent">PILNE – TERMIN UMOWNY</div>' : ''}${o.kind === 'RLS' ? `<div class="lb-urgent svc">${e(o.svc.type.toUpperCase())}</div>` : ''}</div>
          <div class="qr" data-qr="${e(url)}"></div></div>
      </div>`).join('');
    return `<div class="labels-page">
      <div class="lp-bar"><a class="btn btn-ghost" href="#/zamowienie/${o.id}">${I('back', 16)} Wróć</a><b>Etykiety – ${e(o.nr)}</b><span class="muted">${U.plural(n, 'etykieta', 'etykiety', 'etykiet')} · format 150 × 100 mm · kod QR otwiera kartę zamówienia</span><span class="grow"></span>
        ${U.embedded ? '<span class="lp-note">Drukowanie działa w panelu uruchomionym w firmie – w udostępnionym podglądzie przeglądarka je blokuje.</span>' : `<button class="btn btn-primary" data-act="print">${I('printer', 16)} Drukuj</button>`}</div>
      <div class="labels">${labels || V.empty('Zamówienie nie ma jeszcze wpisanych palet/paczek.', 'box')}</div></div>`;
  };
  V.renderQR = () => {
    document.querySelectorAll('.qr[data-qr]').forEach((el) => {
      if (typeof window.qrcode !== 'function') { el.textContent = 'QR'; el.classList.add('noqr'); return; }
      const q = window.qrcode(0, 'M');
      q.addData(el.dataset.qr);
      q.make();
      el.innerHTML = q.createSvgTag({ cellSize: 3, margin: 0, scalable: true });
    });
  };

  /* ---------- Okna dialogowe: transport, pakowanie, serwis ---------- */
  const foot = (label) => `<div class="mf full"><span class="grow"></span><button type="button" class="btn btn-ghost" data-act="closeModal">Anuluj</button><button class="btn btn-primary">${label}</button></div>`;
  const ctx = (sm) => `<div class="ctxbox"><div><small>Dokąd</small><b>${sm.cities.map(e).join(', ')}</b></div><div><small>Najbliższy termin</small><b>${U.fmt(sm.due)}</b></div>
      <div><small>Ładunek</small><b>${sm.n} szt., ${kg(sm.kg)}, ok. ${String(sm.ldm).replace('.', ',')} LDM</b></div>
      <div class="wide"><small>Wymiary</small><span class="mono">${sm.os.map((o) => o.packages.map((p) => e(U.packNote(p))).join(' · ')).join(' · ') || '—'}</span></div></div>`;
  const histHint = (sm) => sm.countries.map((c) => {
    const h = S.priceHistory(c);
    return h.length ? `<div class="phist small"><b>Ostatnie ceny – kierunek ${e(U.COUNTRIES[c] || c)}:</b>${h.slice(0, 3).map((x) => `${e(x.carrier)} ${U.money(x.price, x.cur)} (${x.summary.n} szt.)`).join(' · ')}</div>` : '';
  }).join('');

  const X = {};
  X.offer = (m) => {
    const sh = S.shipment(m.sid);
    const sm = S.shipSummary(sh);
    return {
      title: `Oferta transportu – ${e(sh.nr)}`,
      body: `${ctx(sm)}${histHint(sm)}
        <form class="fg" data-form="offer" data-sid="${sh.id}">
          <label class="full">Przewoźnik<input class="inp" name="carrier" list="carriers" required autofocus><datalist id="carriers">${S.data.carriers.map((c) => `<option value="${e(c.name)}">`).join('')}</datalist></label>
          <label>Cena<input class="inp" type="number" name="price" min="0" step="0.01" required></label>
          <label>Waluta<select class="inp" name="cur">${opt(U.CURRENCIES, sm.countries.every((c) => c === 'PL') ? 'PLN' : 'EUR')}</select></label>
          <label>Proponowany załadunek<input class="inp" type="date" name="date" value="${U.addDays(U.today(), 1)}" required></label>
          <label>Czas dostawy (dni)<input class="inp" type="number" name="days" min="0" value="3"></label>
          <label class="full">Uwagi<input class="inp" name="note" placeholder="np. wymaga rozładunku HDS"></label>
          ${foot('Dodaj ofertę')}</form>`,
    };
  };
  X.choose = (m) => {
    const sh = S.shipment(m.sid);
    const f = sh.offers.find((x) => x.id === m.fid) || S.chosenOffer(sh);
    const sm = S.shipSummary(sh);
    const resched = sh.status === 'zlecony';
    const date = resched ? sh.loadDate : f.date;
    const day = S.loadsOn(date).filter((x) => x.id !== sh.id);
    return {
      title: `${resched ? 'Zmiana terminu załadunku' : 'Zlecenie transportu'} – ${e(sh.nr)}`,
      body: `${sm.payOk ? '' : `<div class="warnbox">${I('money', 18)}<span><b>Brak płatności w części zamówień.</b> Możesz zlecić transport, ale wysyłka będzie zablokowana do potwierdzenia płatności.</span></div>`}
        <div class="ctxbox"><div><small>Przewoźnik</small><b>${e(f.carrier)}</b></div><div><small>Cena</small><b>${U.money(f.price, f.cur)}</b></div><div><small>Zamówienia</small><b>${sm.os.map((o) => e(o.nr)).join(', ')}</b></div></div>
        <div class="dayloads small"><b>Inne załadunki ${U.fmt(date)}:</b> ${day.length ? day.map((x) => `${e(x.loadTime)} ${e(x.nr)}`).join(' · ') : 'brak – rampa wolna'}</div>
        <form class="fg" data-form="choose" data-sid="${sh.id}" data-fid="${f.id}">
          <label>Data załadunku<input class="inp" type="date" name="date" value="${date}" required></label>
          <label>Godzina<input class="inp" type="time" name="time" value="${resched ? sh.loadTime : '08:00'}" required></label>
          <label class="full">Nr rejestracyjny / nr zlecenia<input class="inp" name="vehicle" value="${e(sh.vehicle || '')}" placeholder="np. NO 2684T" autofocus></label>
          <div class="note full">${I('box', 14)} Magazyn dostanie powiadomienie z datą i godziną załadunku, handlowcy – informację o transporcie. Załadunek pojawi się w kalendarzu.</div>
          ${foot(resched ? 'Zapisz nowy termin' : 'Zleć transport')}</form>`,
    };
  };
  X.request = (m) => {
    const sh = S.shipment(m.sid);
    const sm = S.shipSummary(sh);
    const r = UI.req;
    const text = V.requestText(sh, r.lang);
    const subj = V.requestSubject(sh, r.lang);
    const chosen = S.data.carriers.filter((c) => r.sel.includes(c.id));
    const mailto = `mailto:?bcc=${encodeURIComponent(chosen.map((c) => c.email).filter(Boolean).join(','))}&subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(text)}`;
    const list = S.data.carriers.map((c) => {
      const covers = sm.countries.every((x) => c.countries.includes(x));
      return `<label class="carr ${covers ? '' : 'dim'}"><input type="checkbox" data-change="reqCarrier" data-id="${c.id}" ${r.sel.includes(c.id) ? 'checked' : ''} ${c.email ? '' : 'disabled'}>
        <span><b>${e(c.name)}</b><small>${c.email ? e(c.email) : 'brak e-maila'} · ${c.countries.join(', ')}${covers ? '' : ' · nie obsługuje tego kierunku'}</small></span></label>`;
    }).join('');
    return {
      wide: true,
      title: `Zapytanie o transport – ${e(sh.nr)}`,
      body: `<div class="req-grid">
          <div><h4>Przewoźnicy (${chosen.length})</h4><div class="carrs">${list}</div>
            <h4>Język zapytania</h4><div class="segs"><button class="seg ${r.lang === 'pl' ? 'on' : ''}" data-act="reqLang" data-v="pl">Polski</button><button class="seg ${r.lang === 'en' ? 'on' : ''}" data-act="reqLang" data-v="en">English</button></div>
            ${histHint(sm)}</div>
          <div><h4>Treść (możesz edytować)</h4><div class="small muted">Temat: ${e(subj)}</div><textarea class="inp reqtext" id="reqText" rows="17">${e(text)}</textarea>
            <div class="btnrow"><button class="btn btn-ghost btn-sm" data-act="reqCopy">${I('copy', 14)} Kopiuj treść</button>
              <a class="btn btn-ghost btn-sm" href="${e(mailto)}">${I('mail', 14)} Otwórz w programie pocztowym</a>
              <span class="grow"></span><button class="btn btn-primary btn-sm" data-act="reqMark" ${chosen.length ? '' : 'disabled'}>${I('check', 14)} Zapisz jako wysłane</button></div>
            <div class="hint">Przewoźnicy dostają zapytanie w ukrytej kopii (UDW). Po zapisaniu transport pokazuje, do kogo i kiedy wysłano zapytanie – oferty wpisujesz przyciskiem „Dodaj ofertę”.</div></div>
        </div>`,
    };
  };
  X.carrier = (m) => {
    const c = m.cid ? S.data.carriers.find((x) => x.id === m.cid) : { name: '', email: '', countries: ['PL'], note: '' };
    return {
      title: m.cid ? `Przewoźnik – ${e(c.name)}` : 'Nowy przewoźnik',
      body: `<form class="fg" data-form="carrier" data-cid="${m.cid || ''}">
        <label class="full">Nazwa<input class="inp" name="name" value="${e(c.name)}" required autofocus></label>
        <label class="full">E-mail do zapytań<input class="inp" type="email" name="email" value="${e(c.email)}"></label>
        <div class="full"><div class="small"><b>Obsługiwane kraje</b></div><div class="cchecks">${Object.entries(U.COUNTRIES).map(([k, v]) => `<label class="chk ${c.countries.includes(k) ? 'on' : ''}"><input type="checkbox" name="countries" value="${k}" ${c.countries.includes(k) ? 'checked' : ''}>${k} – ${e(v)}</label>`).join('')}</div></div>
        <label class="full">Uwagi<input class="inp" name="note" value="${e(c.note)}"></label>
        ${foot('Zapisz')}</form>`,
    };
  };
  X.pack = (m) => {
    const o = S.order(m.id);
    const n = o.items.length;
    const done = UI.pick.length;
    return {
      wide: true,
      title: `Pakowanie – ${e(o.nr)}`,
      body: `<p class="muted">${e(o.buyer)} · ${e(o.city)}, ${e(U.COUNTRIES[o.country] || o.country)} · ${e(o.delivery)} · termin ${U.fmt(o.due)}</p>
        <h4>${I('check', 16)} 1. Lista kompletacyjna <span class="muted small">(${done}/${n})</span><span class="grow"></span><button class="btn btn-ghost btn-sm" data-act="pickAll">Zaznacz wszystko</button></h4>
        <div class="picklist">${o.items.map((it, i) => `<label class="pick ${UI.pick.includes(i) ? 'on' : ''}"><input type="checkbox" data-change="pick" data-i="${i}" ${UI.pick.includes(i) ? 'checked' : ''}>
          <span class="mono">${e(it.code || '—')}</span><span>${e(it.name)}</span><b>${it.qty} szt.</b></label>`).join('')}</div>
        <h4>${I('box', 16)} 2. Palety i paczki</h4>
        <div class="presets"><span class="muted small">Dodaj:</span>
          <button class="btn btn-ghost btn-sm" data-act="packAdd" data-preset="eur">Paleta EUR 120×80</button>
          <button class="btn btn-ghost btn-sm" data-act="packAdd" data-preset="long">Paleta 300×80</button>
          <button class="btn btn-ghost btn-sm" data-act="packAdd" data-preset="box">Paczka</button>
          <button class="btn btn-ghost btn-sm" data-act="packAdd" data-preset="empty">Pusty wiersz</button></div>
        <table class="tbl mini packtbl"><thead><tr><th>Typ</th><th>Dł. (cm)</th><th>Szer. (cm)</th><th>Wys. (cm)</th><th>Waga (kg)</th><th>Zapis jak w pliku</th><th></th></tr></thead>
          <tbody>${UI.pack.map(V.packRow).join('')}</tbody></table>
        <div class="sumrow" id="packsum">${V.packSumHtml()}</div>
        <h4>${I('camera', 16)} 3. Zdjęcia spakowanego towaru <span class="muted small">(opcjonalnie, do 6 – przydają się przy reklamacjach)</span></h4>
        <div class="photos">${UI.photos.map((src, i) => `<div class="ph"><img src="${src}" alt="Zdjęcie ${i + 1}"><button class="iconbtn sm" data-act="photoDel" data-i="${i}" title="Usuń zdjęcie">${I('x', 14)}</button></div>`).join('')}
          ${UI.photos.length < 6 ? `<label class="ph add">${I('camera', 22)}<span>Dodaj zdjęcia</span><input type="file" accept="image/*" multiple data-change="photos" hidden></label>` : ''}</div>
        <div class="note">${I('truck', 14)} Po zapisaniu zamówienie od razu trafia do spedycji z wymiarami, a handlowiec dostaje powiadomienie. Etykiety na palety wydrukujesz z karty zamówienia lub listy „Ostatnio spakowane”.</div>
        <div class="mf"><span class="grow"></span><button class="btn btn-ghost" data-act="closeModal">Anuluj</button>
          <button class="btn btn-primary" data-act="packSave" data-id="${o.id}">${I('check', 16)} ${o.stage === 'gotowe' ? 'Zapisz i oznacz jako spakowane' : 'Zapisz'}</button></div>`,
    };
  };
  X.svcDecision = (m) => {
    const o = S.order(m.id);
    return {
      title: `Decyzja reklamacyjna – ${e(o.svc.ref || o.nr)}`,
      body: `<div class="task-desc">${e(o.svc.issue)}</div>
        <form class="fg" data-form="svcDecision" data-id="${o.id}">
          <label>Decyzja<select class="inp" name="decision">${opt(Object.keys(U.SVC_DECISIONS), o.svc.decision || 'W analizie')}</select></label>
          <label class="chkline" style="align-self:end"><input type="checkbox" name="free" ${o.svc.free ? 'checked' : ''}> Bezpłatnie (koszt po stronie NOVUM)</label>
          <label class="full">Uzasadnienie / notatka<input class="inp" name="note" placeholder="np. uszkodzenie w transporcie – protokół szkody"></label>
          <div class="note full">${I('eye', 14)} Decyzja będzie widoczna dla klienta w portalu. Uznana reklamacja wymagająca wykonania trafia do produkcji.</div>
          ${foot('Zapisz decyzję')}</form>`,
    };
  };
  X.newRls = () => {
    const t = U.today();
    const mm = t.slice(5, 7);
    const yy = t.slice(0, 4);
    const nums = S.data.orders.filter((x) => x.nr.startsWith('RLS-') && x.nr.includes(`/${mm}/${yy}/`)).map((x) => Number(x.nr.split('/')[0].replace(/\D/g, '')) || 0);
    const nr = `RLS-${Math.max(0, ...nums) + 1}/${mm}/${yy}/PLA`;
    const buyers = [...new Set(S.data.orders.map((o) => o.buyer))];
    return {
      title: 'Nowe zgłoszenie serwisowe',
      body: `<form class="fg" data-form="newRls">
        <label>Rodzaj<select class="inp" name="type">${opt(U.SVC_TYPES, 'Reklamacja')}</select></label>
        <label>Nr zamówienia serwisowego<input class="inp" name="nr" value="${nr}" required></label>
        <label class="full">Klient<input class="inp" name="buyer" list="buyers" required autofocus><datalist id="buyers">${buyers.map((b) => `<option value="${e(b)}">`).join('')}</datalist></label>
        <label>Kraj<select class="inp" name="country">${Object.entries(U.COUNTRIES).map(([k, v]) => `<option value="${k}">${k} – ${v}</option>`).join('')}</select></label>
        <label>Miasto<input class="inp" name="city"></label>
        <label>Dotyczy zamówienia<input class="inp" name="origNr" list="ordernrs2" placeholder="ZS-…"><datalist id="ordernrs2">${S.data.orders.filter((o) => o.kind !== 'RLS').map((o) => `<option value="${e(o.nr)}">`).join('')}</datalist></label>
        <label>Nr reklamacji (jeśli dotyczy)<input class="inp" name="ref" placeholder="REK-…/${yy}"></label>
        <label class="full">Opis usterki / czego dotyczy<textarea class="inp" name="issue" rows="2" required></textarea></label>
        <label class="full">Pozycje – jedna w linii, np. „2 × Łańcuch do huśtawki”<textarea class="inp" name="items" rows="2"></textarea></label>
        <label>Rodzaj dostawy<select class="inp" name="delivery">${opt(U.DELIVERY, 'WYSYŁKA KRAJ')}</select></label>
        <label>Termin dla klienta<input class="inp" type="date" name="due" value="${U.addDays(t, 10)}" required></label>
        <label>Wartość (zł, 0 = bezpłatnie)<input class="inp" type="number" name="value" min="0" value="0"></label>
        <label>Decyzja (reklamacja)<select class="inp" name="decision">${opt(Object.keys(U.SVC_DECISIONS), 'W analizie')}</select></label>
        <label class="full chkline"><input type="checkbox" name="stock" checked> Części dostępne w magazynie – od razu do pakowania (bez produkcji)</label>
        <label class="full chkline"><input type="checkbox" name="free"> Bezpłatnie (koszt po stronie NOVUM)</label>
        ${foot('Utwórz zgłoszenie')}</form>`,
    };
  };

  const baseModal = V.modal;
  V.modal = (m) => {
    if (!X[m.type]) return baseModal(m);
    const r = X[m.type](m);
    return `<div class="overlay"><div class="modal ${r.wide ? 'wide' : ''}" role="dialog" aria-modal="true">
      <div class="mh"><h2>${r.title}</h2><button class="iconbtn" data-act="closeModal" title="Zamknij">${I('x', 20)}</button></div>${r.body}</div></div>`;
  };
})();
