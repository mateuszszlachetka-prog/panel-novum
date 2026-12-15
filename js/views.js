/* Panel NOVUM – widoki (strony) */
(function () {
  const V = (window.V = {});
  const e = U.esc;
  const I = U.icon;
  const C = U.C;

  /* ---------- Małe klocki ---------- */
  V.pill = (text, c, extra = '') => `<span class="pill ${extra}" style="--c:${c}">${e(text)}</span>`;
  V.stagePill = (o) => V.pill(U.STAGE_SHORT[o.stage], U.stage(o.stage).c);
  V.taskPill = (t) => V.pill(t.status, U.taskStatus(t.status).c);
  V.av = (u, size = 30) => {
    const c = U.DEPTS[u.dept] ? U.DEPTS[u.dept].c : C.navy;
    return `<span class="av" style="--c:${c};color:${U.textOn(c)};width:${size}px;height:${size}px;font-size:${Math.round(size * 0.38)}px" title="${e(u.name)}">${e(U.initials(u.name))}</span>`;
  };
  V.deptPill = (d) => V.pill(U.DEPTS[d].name, U.DEPTS[d].c);
  V.dot = (o) => {
    const h = S.health(o);
    const c = h === 'late' ? C.red : h === 'risk' ? C.gold : C.green;
    const t = h === 'late' ? 'Po terminie' : h === 'risk' ? 'Zagrożone opóźnieniem' : 'W terminie';
    return `<span class="hdot" style="--c:${c}" title="${t}"></span>`;
  };
  V.nr = (o) => `<a class="nr" href="#/zamowienie/${o.id}">${e(o.nr)}</a>${o.bomb ? ' ' + U.bomb(18, o.bombNote) : ''}`;
  V.delay = (o) => {
    const d = S.delay(o);
    if (S.lateNow(o)) return `<span class="late" title="Liczone od piątku tyg. ${o.xl} z XL (${U.fmt(S.xlFriday(o))})">${d}</span>`;
    if (d > 0 && o.stage !== 'zrealizowane') return `<span class="frozen" title="Produkcja zakończona ${d} dni po piątku tyg. ${o.xl} – opóźnienie zamrożone">${d}</span>`;
    if (S.planSlip(o)) return `<span class="risk" title="Plan produkcji (tydz. ${o.plan}) jest później niż termin z XL (tydz. ${o.xl})">zagrożone</span>`;
    return '<span class="muted">—</span>';
  };
  V.score = (o) => {
    const s = S.score(o);
    if (s.label) return `<span class="score done">${e(s.label)}</span>`;
    const tip = s.parts.length ? s.parts.map((p) => `${p[0]}: +${p[1]}`).join('\n') : 'Brak czynników podnoszących priorytet';
    return `<span class="score" title="Priorytet ${s.total}\n${e(tip)}">${s.total}</span>`;
  };
  V.penaltyBox = (o) => {
    const p = S.penalty(o);
    if (!o.bomb) return '';
    if (!p) return `<div class="penbox none">${U.bomb(18)}<div><b>Bomba bez kar umownych</b><small>${e(o.bombNote)}</small></div></div>`;
    const rate = o.penalty.type === 'percent' ? `${String(o.penalty.rate).replace('.', ',')}% wartości = ${U.money(p.perDay)}/dzień` : `${U.money(p.perDay)}/dzień`;
    return `<div class="penbox ${p.forecast > 0 ? 'hot' : ''}">${U.bomb(20)}
      <div class="pen-main"><b>Kary umowne</b><small>${e(rate)}${o.penalty.cap ? ` · limit ${o.penalty.cap}% (${U.money(p.capAmt)})` : ''} · termin umowny ${U.fmt(o.due)}</small></div>
      <div class="pen-num"><small>${p.done ? 'Naliczone' : 'Na dziś'}</small><b>${U.money(p.now)}</b><span>${p.daysNow} dni po terminie</span></div>
      ${p.done ? '' : `<div class="pen-num fc"><small>Prognoza</small><b>${U.money(p.forecast)}</b><span>${p.daysFc ? `${p.daysFc} dni – przewid. dostawa ${U.fmt(S.eta(o))}` : 'w terminie'}${p.capped ? ' · osiągnięty limit' : ''}</span></div>`}
    </div>`;
  };
  V.pbar = (o) => {
    const k = Math.min(o.pstage || 0, U.PSTAGES.length);
    return `<div class="pbar" title="Etapy produkcji: ${U.PSTAGES.map((s, i) => `${i < k ? '✓' : i === k ? '▶' : '·'} ${s}`).join(', ')}">${U.PSTAGES.map((s, i) => `<i class="${i < k ? 'ok' : i === k && o.stage === 'produkcja' ? 'cur' : ''}"></i>`).join('')}</div>`;
  };
  V.empty = (text, icon = 'check') => `<div class="empty">${I(icon, 22)}<span>${e(text)}</span></div>`;
  V.kv = (label, value, mode) => {
    const tag = mode === 'lock'
      ? `<span class="vis lock" title="Tylko wewnętrzne – klient tego nie zobaczy">${I('lock', 12)}</span>`
      : mode === 'eye' ? `<span class="vis eye" title="Widoczne dla klienta w portalu">${I('eye', 12)}</span>` : '';
    return `<div class="kv"><span>${e(label)}${tag}</span><b>${value}</b></div>`;
  };
  V.country = (o) => `<span class="cc" title="${e(U.COUNTRIES[o.country] || o.country)}">${e(o.country)}</span>`;
  const NK = {
    bomb: [null, C.navy], alert: ['alert', C.red], clock: ['clock', C.orange], box: ['box', C.lime], truck: ['truck', C.green],
    factory: ['factory', C.orange], compass: ['compass', C.purple], chat: ['chat', C.gold], money: ['money', C.red],
    check: ['check', C.green], megaphone: ['megaphone', C.red], list: ['list', C.gold], bell: ['bell', C.yellow], wrench: ['wrench', C.yellow],
    camera: ['camera', C.lime], file: ['file', C.gold], star: ['star', C.gold],
  };
  V.nIcon = (kind) => {
    const k = NK[kind] || NK.bell;
    if (kind === 'bomb') return `<span class="nic" style="--c:${C.cream}">${U.bomb(18)}</span>`;
    return `<span class="nic" style="--c:${k[1]};color:${U.textOn(k[1])}">${I(k[0], 16)}</span>`;
  };

  /* ---------- Układ ---------- */
  const NAV = [
    { h: 'pulpit', name: 'Pulpit', ic: 'home', c: C.cream },
    { h: 'zamowienia', name: 'Zamówienia', ic: 'list', c: C.gold, dept: 'sprzedaz', badge: () => S.data.orders.filter(S.lateNow).length, bt: 'opóźnione (po piątku tyg. z XL)' },
    { h: 'serwis', name: 'Serwis i reklamacje', ic: 'wrench', c: C.yellow, dept: 'serwis', badge: () => S.data.orders.filter((o) => o.kind === 'RLS' && o.svc && o.svc.decision === 'W analizie').length, bt: 'reklamacje w analizie' },
    { h: 'produkcja', name: 'Plan produkcji', ic: 'factory', c: C.orange, dept: 'produkcja', badge: () => S.data.orders.filter((o) => ['potwierdzone', 'produkcja'].includes(o.stage) && o.plan < U.curWeek()).length, bt: 'zaległe względem planu' },
    { h: 'magazyn', name: 'Magazyn – pakowanie', ic: 'box', c: C.lime, dept: 'magazyn', badge: () => S.data.orders.filter((o) => o.stage === 'gotowe').length, bt: 'do spakowania' },
    { h: 'spedycja', name: 'Spedycja – transport', ic: 'truck', c: C.green, dept: 'spedycja', badge: () => S.data.orders.filter((o) => o.stage === 'spakowane').length, bt: 'czeka na transport' },
    { h: 'zadania', name: 'Zadania konstrukcyjne', ic: 'compass', c: C.purple, dept: 'konstrukcja', badge: () => S.data.tasks.filter((t) => ['late', 'soon'].includes(S.taskHealth(t))).length, bt: 'pilne / po terminie' },
    { h: 'marketing', name: 'Marketing', ic: 'megaphone', c: C.red, dept: 'marketing', badge: () => S.data.mreqs.filter((r) => ['late', 'soon'].includes(S.mHealth(r))).length + S.prepAll().filter(({ p }) => !p.done && p.due < U.today()).length, bt: 'pilne zlecenia i zaległe przygotowania' },
  ];

  V.layout = (page, title, sub, body) => {
    const me = S.me();
    const nav = NAV.map((n) => {
      const b = n.badge ? n.badge() : 0;
      const own = n.dept === me.dept;
      return `<a href="#/${n.h}" class="${page === n.h ? 'active' : ''}">
        <span class="ico" style="--c:${n.c};color:${U.textOn(n.c)}">${I(n.ic, 17)}</span>
        <span class="nl">${n.name}${own ? '<em>Twój dział</em>' : ''}</span>
        ${b ? `<span class="nb" title="${b} – ${n.bt}">${b}</span>` : ''}</a>`;
    }).join('');
    const unread = S.unreadCount();
    return `<div class="shell">
      <aside class="side">
        <a class="logo" href="#/pulpit" title="Pulpit"><img src="assets/logo-t.png" alt="NOVUM"></a>
        <div class="side-sub">Panel firmowy</div>
        <nav class="nav">${nav}</nav>
        <div class="side-foot">
          <a href="#/klient" class="${page === 'klient' ? 'active' : ''}"><span class="ico" style="--c:${C.cream};color:${C.navy}">${I('globe', 17)}</span><span class="nl">Portal klienta<em>zarys – wkrótce</em></span></a>
          <div class="proto">Prototyp v0.5 · dane demonstracyjne</div>
        </div>
      </aside>
      <div class="main">
        <header class="top">
          <div class="ttl"><h1>${title}</h1>${sub ? `<div class="sub">${sub}</div>` : ''}</div>
          <label class="gsearch">${I('search', 17)}<input id="gsearch" placeholder="Szukaj: nr zamówienia, klient, LZN, MKT…" autocomplete="off"></label>
          <div class="dd-wrap">
            <button class="iconbtn" data-act="toggleNotifs" title="Powiadomienia">${I('bell', 20)}${unread ? `<span class="cnt">${unread > 99 ? '99+' : unread}</span>` : ''}</button>
            ${UI.notifOpen ? V.notifPanel() : ''}
          </div>
          <div class="dd-wrap">
            <button class="mechip" data-act="toggleMe">${V.av(me, 34)}<span><b>${e(me.name)}</b><small>${e(me.title)}</small></span></button>
            ${UI.meOpen ? `<div class="dropdown menu">
              <div class="menu-head">${V.deptPill(me.dept)}</div>
              <button data-act="logout">${I('user', 16)} Zmień osobę (demo)</button>
              <button data-act="resetDemo">${I('reset', 16)} Przywróć dane demonstracyjne</button>
              <button data-act="logout">${I('logout', 16)} Wyloguj</button>
            </div>` : ''}
          </div>
        </header>
        <main class="page">${body}</main>
      </div>
    </div>`;
  };

  V.notifPanel = () => {
    const list = S.myNotifs().slice(0, 40);
    return `<div class="dropdown notif">
      <div class="dd-head"><b>Powiadomienia</b>${list.length ? '<button class="linkbtn" data-act="readAll">Oznacz wszystkie jako przeczytane</button>' : ''}</div>
      ${list.length ? list.map((n) => `<button class="nitem ${S.isRead(n) ? '' : 'unread'}" data-act="openNotif" data-id="${e(n.id)}" data-href="${e(n.link || '')}">
          ${V.nIcon(n.kind)}<span><span class="nt">${e(n.text)}</span><span class="nm">${n.auto ? 'Przypomnienie automatyczne · ' : ''}${U.fmtDT(n.at)}</span></span></button>`).join('') : V.empty('Brak powiadomień')}
      <div class="dd-foot">W wersji docelowej powiadomienia mogą też trafiać na e-mail lub Teams.</div>
    </div>`;
  };

  /* ---------- Logowanie (demo) ---------- */
  V.login = () => {
    const groups = ['sprzedaz', 'serwis', 'produkcja', 'konstrukcja', 'marketing', 'magazyn', 'spedycja', 'zarzad'].map((d) => {
      const us = S.deptUsers(d);
      return `<div class="lg-group"><div class="lg-dept"><span class="hdot" style="--c:${U.DEPTS[d].c}"></span>${U.DEPTS[d].name}</div>
        <div class="lg-users">${us.map((u) => `<button class="lg-user" data-act="login" data-id="${u.id}">${V.av(u, 30)}<span><b>${e(u.name)}</b><small>${e(u.title)}</small></span></button>`).join('')}</div></div>`;
    }).join('');
    return `<div class="login">
      <div class="login-art"><img src="assets/kids.png" alt=""></div>
      <div class="login-panel"><div class="login-card">
        <img class="login-logo" src="assets/logo-t.png" alt="NOVUM">
        <div class="hand big">Witaj w Panelu NOVUM!</div>
        <p class="muted">Jedno miejsce dla wszystkich działów zamiast wielu plików. W wersji docelowej logujesz się kontem ze strony novum4kids.pl. W prototypie wybierz osobę, żeby zobaczyć panel jej oczami:</p>
        <p class="muted small">Dane są demonstracyjne. Zmiany zapisują się tylko w Twojej przeglądarce – każdy oglądający ma własną kopię, a menu osoby (prawy górny róg) pozwala przywrócić stan początkowy.</p>
        <div class="lg-list">${groups}</div>
      </div></div>
    </div>`;
  };

  /* ---------- Pulpit ---------- */
  const kpi = (label, value, c, sub, href) =>
    `<a class="card kpi" style="--c:${c}" ${href ? `href="${href}"` : ''}><div class="v">${value}</div><div class="l">${label}</div>${sub ? `<div class="s">${sub}</div>` : ''}</a>`;

  V.dashboard = () => {
    const me = S.me();
    const d = me.dept;
    const t = U.today();
    const cw = U.curWeek();
    const O = S.data.orders;
    const open = O.filter(S.isOpen);
    const inProd = (o) => ['potwierdzone', 'produkcja'].includes(o.stage);
    const late = open.filter(S.lateNow);
    const bombsRisk = open.filter((o) => o.bomb && S.atRisk(o));
    const penSum = (list) => list.reduce((a, o) => a + ((S.penalty(o) || {}).forecast || 0), 0);
    const penAll = penSum(open);
    const toPack = O.filter((o) => o.stage === 'gotowe');
    const waitT = O.filter((o) => o.stage === 'spakowane');
    const ordered = O.filter((o) => o.stage === 'transport');
    const tOpen = S.data.tasks.filter((x) => x.status !== 'Zakończone');
    const tLate = tOpen.filter((x) => S.taskDays(x) < 0 && x.status !== 'Do weryfikacji');
    const tSoon = tOpen.filter((x) => S.taskDays(x) >= 0 && S.taskDays(x) <= 2);
    const evUp = S.data.events.filter((x) => (x.end || x.date) >= t).sort((a, b) => a.date.localeCompare(b.date));

    let K;
    if (d === 'sprzedaz') {
      const mine = open.filter((o) => o.by === me.id);
      K = [
        kpi('Moje zamówienia w realizacji', mine.length, C.gold, `wszystkich w firmie: ${open.length}`, '#/zamowienia'),
        kpi('Moje opóźnione', mine.filter(S.lateNow).length, C.red, 'po piątku tygodnia z XL', '#/zamowienia'),
        kpi('Bomby zagrożone', bombsRisk.length, C.orange, penAll ? `prognoza kar: ${U.money(penAll)}` : 'przetargi / kary umowne', '#/zamowienia'),
        kpi('Wstrzymane – brak płatności', open.filter((o) => !o.payment.ok).length, C.purple, 'spedycja nie wyśle', '#/spedycja'),
      ];
    } else if (d === 'produkcja') {
      const ld = S.weekLoad(cw, true);
      K = [
        kpi('Opóźnione (po piątku XL)', late.length, C.red, 'licznik dni rośnie', '#/produkcja'),
        kpi(`Obciążenie tyg. ${cw}`, `${Math.round((ld.h / S.capacity()) * 100)}%`, C.orange, `${U.num(ld.h)} h z ${U.num(S.capacity())} h mocy`, '#/produkcja'),
        kpi('Opóźnienia bez powodu', late.filter((o) => !o.delays.length).length, C.gold, 'uzupełnij powód', '#/produkcja/raport'),
        kpi('Bomby w produkcji', O.filter((o) => o.bomb && inProd(o)).length, C.purple, 'nie mogą się opóźnić', '#/produkcja'),
      ];
    } else if (d === 'magazyn') {
      K = [
        kpi('Do spakowania', toPack.length, C.lime, 'gotowe z produkcji', '#/magazyn'),
        kpi('Bomby do spakowania', toPack.filter((o) => o.bomb).length, C.red, 'pakuj w pierwszej kolejności', '#/magazyn'),
        kpi('Załadunki dziś i jutro', ordered.filter((o) => U.diff(o.transport.loadDate, t) <= 1).length, C.green, 'zlecone przez spedycję', '#/magazyn'),
        kpi('Spakowane w tym tygodniu', O.filter((o) => o.packedAt && U.isoWeek(o.packedAt) === cw).length, C.gold, `tydzień ${cw}`, '#/magazyn'),
      ];
    } else if (d === 'spedycja') {
      K = [
        kpi('Czeka na transport', waitT.length, C.green, 'spakowane przez magazyn', '#/spedycja'),
        kpi('Bez transportu i ofert', waitT.filter((o) => { const sh = S.shipmentOf(o); return !sh || !sh.offers.length; }).length, C.orange, 'trzeba zapytać przewoźników', '#/spedycja'),
        kpi('Załadunki w tym tygodniu', ordered.filter((o) => U.isoWeek(o.transport.loadDate) === cw).length, C.gold, `tydzień ${cw}`, '#/spedycja'),
        kpi('Wstrzymane – brak płatności', waitT.concat(ordered).filter((o) => !o.payment.ok).length, C.red, 'nie wysyłać', '#/spedycja'),
      ];
    } else if (d === 'serwis') {
      const rls = O.filter((o) => o.kind === 'RLS');
      const rOpen = rls.filter(S.isOpen);
      K = [
        kpi('Otwarte reklamacje', rOpen.filter((o) => o.svc.type === 'Reklamacja').length, C.yellow, '', '#/serwis'),
        kpi('Reklamacje w analizie', rOpen.filter((o) => o.svc.decision === 'W analizie').length, C.gold, 'czekają na decyzję', '#/serwis'),
        kpi('Części zamienne w realizacji', rOpen.filter((o) => o.svc.type === 'Części zamienne').length, C.orange, '', '#/serwis'),
        kpi('Po terminie', rOpen.filter((o) => !S.isShipped(o) && o.due < t).length, C.red, 'termin dla klienta minął', '#/serwis'),
      ];
    } else if (d === 'konstrukcja') {
      K = [
        kpi('Moje otwarte zadania', tOpen.filter((x) => x.assignee === me.id).length, C.purple, `w dziale: ${tOpen.length}`, '#/zadania'),
        kpi('Po terminie', tLate.length, C.red, 'oczekiwana data minęła', '#/zadania'),
        kpi('Blokują produkcję', tOpen.filter((x) => x.blocks && S.orderByNr(x.ref)).length, C.orange, 'zamówienia czekają na dokumentację', '#/zadania'),
        kpi('Czeka na akceptację', tOpen.filter((x) => x.status === 'Do weryfikacji').length, C.gold, `do poprawy: ${tOpen.filter((x) => x.status === 'Do poprawy').length}`, '#/zadania'),
      ];
    } else if (d === 'marketing') {
      const mOpen = S.data.mreqs.filter((r) => r.status !== 'Zakończone');
      const prepOpen = S.prepAll().filter(({ p }) => !p.done);
      const shows = O.filter((o) => o.showcase && ['todo', 'asked', 'photos'].includes(o.showcase.status));
      K = [
        kpi('Otwarte zlecenia', mOpen.length, C.red, `po terminie: ${mOpen.filter((r) => S.mHealth(r) === 'late').length} · moje: ${mOpen.filter((r) => r.assignee === me.id).length}`, '#/marketing'),
        kpi('Przygotowania do kampanii', prepOpen.length, C.gold, `po terminie: ${prepOpen.filter(({ p }) => p.due < t).length}`, '#/marketing/kampanie'),
        kpi('Realizacje do obsłużenia', shows.length, C.lime, `czekamy na zdjęcia od klientów: ${shows.filter((o) => o.showcase.status === 'asked').length}`, '#/marketing/realizacje'),
        kpi('Nadchodzące wydarzenia', evUp.length, C.purple, `widoczne dla klientów: ${evUp.filter((x) => x.visible).length}`, '#/marketing/kampanie'),
      ];
    } else {
      K = [
        kpi('Zamówienia w realizacji', open.length, C.gold, '', '#/zamowienia'),
        kpi('Opóźnione', late.length, C.red, 'po piątku tygodnia z XL', '#/zamowienia'),
        kpi('Bomby zagrożone', bombsRisk.length, C.orange, 'przetargi / kary umowne', '#/zamowienia'),
        kpi('Prognozowane kary', U.money(penAll), C.purple, 'jeśli terminy się nie poprawią', '#/zamowienia'),
      ];
    }

    // Wymaga uwagi
    const A = [];
    const oItem = (o, text, c) => A.push({ c, icon: o.bomb ? U.bomb(18) : I('alert', 16), text, sub: `${o.buyer} · termin ${U.fmt(o.due)}`, href: '#/zamowienie/' + o.id });
    const tItem = (x) => {
      const dd = S.taskDays(x);
      A.push({ c: dd < 0 ? C.red : C.orange, icon: I(dd < 0 ? 'alert' : 'clock', 16), text: `${x.id} – ${x.todo}: ${x.desc}`, sub: `${dd < 0 ? `po terminie ${-dd} dni` : 'termin ' + U.relDays(dd)} · ${x.assignee ? S.user(x.assignee).name : 'nieprzydzielone'}`, href: '#/zadania/' + x.id });
    };
    if (['sprzedaz', 'zarzad', 'produkcja'].includes(d)) {
      bombsRisk.forEach((o) => {
        const p = S.penalty(o);
        oItem(o, `Bomba ${S.lateNow(o) ? `opóźniona o ${S.delay(o)} dni` : 'zagrożona opóźnieniem'}: ${o.nr}${p && p.forecast ? ` · prognoza kary ${U.money(p.forecast)}` : ''}`, C.red);
      });
    }
    if (d === 'sprzedaz') {
      late.filter((o) => o.by === me.id && !o.bomb).forEach((o) => oItem(o, `Opóźnione o ${S.delay(o)} dni: ${o.nr}`, C.orange));
      open.filter((o) => !o.payment.ok).forEach((o) => oItem(o, `Brak płatności – wysyłka wstrzymana: ${o.nr}`, C.purple));
      tOpen.filter((x) => x.by === me.id && x.status === 'Do weryfikacji').forEach((x) => A.push({ c: C.gold, icon: I('check', 16), text: `Czeka na Twoją akceptację: ${x.id} – ${x.todo}`, sub: `${x.desc} · ${x.assignee ? S.user(x.assignee).name : ''}`, href: '#/zadania/' + x.id }));
      S.data.tasks.filter((x) => x.by === me.id && x.status === 'Zakończone' && x.todo === 'Wycena' && !x.comarch).forEach((x) => A.push({ c: C.red, icon: I('money', 16), text: `Wpisz koszt do Comarch: ${x.id} – ${x.desc}`, sub: 'wycena zaakceptowana', href: '#/zadania/' + x.id }));
      tOpen.filter((x) => x.by === me.id && ['late', 'soon'].includes(S.taskHealth(x))).forEach(tItem);
    }
    if (d === 'produkcja') {
      late.filter((o) => !o.bomb && !o.delays.length).forEach((o) => oItem(o, `Opóźnione o ${S.delay(o)} dni bez podanego powodu: ${o.nr}`, C.gold));
      late.filter((o) => !o.bomb && o.delays.length).sort((a, b) => S.delay(b) - S.delay(a)).forEach((o) => oItem(o, `Opóźnione o ${S.delay(o)} dni (tydz. XL ${o.xl} → plan ${o.plan}): ${o.nr}`, C.orange));
    }
    if (d === 'magazyn') {
      toPack.slice().sort((a, b) => b.bomb - a.bomb || a.due.localeCompare(b.due)).forEach((o) => oItem(o, `Do spakowania: ${o.nr}`, o.bomb ? C.red : C.lime));
      ordered.filter((o) => U.diff(o.transport.loadDate, t) <= 1).forEach((o) => A.push({ c: C.green, icon: I('truck', 16), text: `Załadunek ${U.relDays(U.diff(o.transport.loadDate, t))} o ${o.transport.loadTime}: ${o.nr}`, sub: `${S.carrier(o)} · ${o.transport.vehicle || 'nr auta –'}`, href: '#/zamowienie/' + o.id }));
    }
    if (d === 'spedycja') {
      waitT.slice().sort((a, b) => a.due.localeCompare(b.due)).forEach((o) => oItem(o, `${o.payment.ok ? 'Szukaj transportu' : 'WSTRZYMANE (płatność)'}: ${o.nr} – ${U.COUNTRIES[o.country]}`, o.payment.ok ? C.green : C.red));
    }
    if (d === 'konstrukcja' || d === 'zarzad') tOpen.filter((x) => S.taskHealth(x) !== 'ok').sort((a, b) => a.expected.localeCompare(b.expected)).forEach(tItem);
    if (d === 'serwis') {
      O.filter((o) => o.kind === 'RLS' && S.isOpen(o) && o.svc.decision === 'W analizie').forEach((o) => A.push({ c: C.gold, icon: I('wrench', 16), text: `Reklamacja w analizie: ${o.svc.ref || o.nr} – ${o.svc.issue}`, sub: `${o.buyer} · dotyczy ${o.svc.origNr || '—'}`, href: '#/zamowienie/' + o.id }));
      O.filter((o) => o.kind === 'RLS' && S.isOpen(o) && !S.isShipped(o) && o.due < t).forEach((o) => oItem(o, `Po terminie: ${o.nr} (${o.svc.type})`, C.red));
    }
    // Marketing: zlecenia, przygotowania, realizacje
    const mItem = (r, text, c, icon) => A.push({ c, icon: I(icon, 16), text, sub: `${r.type} · termin ${U.fmt(r.expected)} · ${r.assignee ? S.user(r.assignee).name : 'nieprzydzielone'}`, href: '#/marketing/' + r.id });
    const pItem = ({ ev, p }) => {
      const dd = U.diff(p.due, t);
      A.push({ c: dd < 0 ? C.red : C.orange, icon: I(dd < 0 ? 'alert' : 'clock', 16), text: `${p.text} – „${ev.title}”`, sub: `${S.prepWho(p)} · ${dd < 0 ? `po terminie ${-dd} dni` : 'termin ' + U.relDays(dd)} · przygotowania marketingu`, href: '#/marketing/kampanie' });
    };
    if (d === 'marketing') {
      S.data.mreqs.filter((r) => ['late', 'soon'].includes(S.mHealth(r))).sort((a, b) => a.expected.localeCompare(b.expected))
        .forEach((r) => mItem(r, `${S.mHealth(r) === 'late' ? 'Po terminie' : 'Pilne'}: ${r.id} – ${r.title}`, S.mHealth(r) === 'late' ? C.red : C.orange, S.mHealth(r) === 'late' ? 'alert' : 'clock'));
      S.data.mreqs.filter((r) => r.status === 'Nowe' && !r.assignee && S.mHealth(r) === 'ok').forEach((r) => mItem(r, `Nieprzydzielone: ${r.id} – ${r.title}`, C.purple, 'megaphone'));
      S.prepAll().filter(({ p }) => !p.done && U.diff(p.due, t) <= 2).sort((a, b) => a.p.due.localeCompare(b.p.due)).forEach(pItem);
      O.filter((o) => o.showcase && o.showcase.status === 'todo').forEach((o) => A.push({ c: C.lime, icon: I('camera', 16), text: `Nowa realizacja: ${o.nr} – poproś o zdjęcia`, sub: `${o.buyer} · ${o.city} · zakończone ${U.fmt(o.stageDates.zrealizowane)}`, href: '#/marketing/realizacje' }));
    } else {
      // każdy dział: punkty przygotowań przypisane do mnie lub mojego działu (najbliższy tydzień)
      S.prepAll().filter(({ p }) => !p.done && S.prepMine(p) && U.diff(p.due, t) <= 7).sort((a, b) => a.p.due.localeCompare(b.p.due)).forEach(pItem);
    }
    if (d === 'sprzedaz' || d === 'serwis') {
      O.filter((o) => o.by === me.id && o.showcase && o.showcase.status === 'asked').forEach((o) => A.push({ c: C.lime, icon: I('camera', 16), text: `Marketing prosi o zdjęcia z realizacji: ${o.nr}`, sub: `${o.buyer} · poproś klienta o zdjęcia i zgodę – treść prośby jest gotowa`, href: '#/zamowienie/' + o.id }));
      S.data.mreqs.filter((r) => r.by === me.id && r.status === 'Do weryfikacji').forEach((r) => mItem(r, `Czeka na Twoją akceptację: ${r.id} – ${r.title}`, C.gold, 'check'));
    }

    const attention = A.slice(0, 7).map((a) => `<a class="att" href="${a.href}" style="--c:${a.c}"><span class="att-ic">${a.icon}</span><span><b>${e(a.text)}</b><small>${e(a.sub)}</small></span>${I('arrow', 16)}</a>`).join('');

    // Przepływ zamówień
    const pipe = U.STAGES.map((s, i) => {
      const n = O.filter((o) => o.stage === s.k).length;
      return `<a class="pstep" style="--c:${s.c}" data-act="filterStage" data-stage="${s.k}" href="#/zamowienia">
        <span class="pn">${n}</span><span class="pl">${e(U.STAGE_SHORT[s.k])}</span>
        <span class="po">${s.owner ? 'piłka: ' + U.DEPTS[s.owner].name : 'zakończone'}</span></a>${i < U.STAGES.length - 1 ? `<span class="parrow">${I('arrow', 16)}</span>` : ''}`;
    }).join('');

    // Ostatnie zdarzenia
    const feed = [
      ...O.flatMap((o) => o.history.map((h) => ({ ...h, ref: o.nr, href: '#/zamowienie/' + o.id }))),
      ...S.data.tasks.flatMap((x) => x.history.map((h) => ({ ...h, ref: x.id, href: '#/zadania/' + x.id }))),
      ...S.data.mreqs.flatMap((x) => x.history.map((h) => ({ ...h, ref: x.id, href: '#/marketing/' + x.id }))),
    ].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 8)
      .map((h) => `<a class="feed" href="${h.href}">${V.av(S.user(h.by), 28)}<span><b>${e(S.user(h.by).name)}</b> ${e(h.text)} <span class="ref">${e(h.ref)}</span><small>${U.fmtDT(h.at)}</small></span></a>`).join('');

    const events = evUp.slice(0, 4).map((x) => V.eventMini(x)).join('') || V.empty('Brak zaplanowanych wydarzeń', 'calendar');

    return `
      <section class="hello card">
        <div class="hello-txt"><div class="hand">Cześć, ${e(me.name.split(' ')[0])}!</div>
          <div class="hello-sub">${U.fmtLong(t)} · tydzień ${cw}</div>
          <div class="hello-dept">${V.deptPill(me.dept)}<span class="muted">${e(me.title)}</span></div></div>
        <div class="hello-art" aria-hidden="true"><span class="sh arch"></span><span class="sh circ"></span><span class="sh bar"></span><span class="sh sunc">${U.sun(44)}</span>
          <span class="rays"><i></i><i></i><i></i></span></div>
      </section>
      <div class="grid g4">${K.join('')}</div>
      <section class="card">
        <h3>${I('arrow', 18)} Przepływ zamówienia przez działy <span class="h-sub">jedno zamówienie, jeden rekord – każdy dział dopisuje swoją część, nikt nic nie przepisuje</span></h3>
        <div class="pipe">${pipe}</div>
      </section>
      <div class="grid g-dash">
        <section class="card"><h3>${I('alert', 18)} Wymaga Twojej uwagi</h3>${attention || V.empty('Wszystko pod kontrolą – nic pilnego.')}</section>
        <div class="stack">
          <section class="card"><h3>${I('clock', 18)} Ostatnie zdarzenia</h3>${feed}</section>
          <section class="card"><h3>${I('calendar', 18)} Nadchodzące wydarzenia</h3>${events}</section>
        </div>
      </div>`;
  };

  V.eventMini = (x) => {
    const d = U.parse(x.date);
    return `<a class="evmini" href="#/marketing/kampanie"><span class="evdate" style="--c:${U.EVENT_TYPES[x.type]};color:${U.textOn(U.EVENT_TYPES[x.type])}"><b>${d.getDate()}</b>${U.MONTHS_SHORT[d.getMonth()]}</span>
      <span><b>${e(x.title)}</b><small>${e(x.type)} · ${x.visible ? 'widoczne dla klientów' : 'wewnętrzne'}</small></span></a>`;
  };

  /* ---------- Zamówienia: lista ---------- */
  V.filterOrders = () => {
    const f = UI.filters.orders;
    const q = f.q.trim().toLowerCase();
    let list = S.data.orders.filter((o) => {
      if (q && !(o.nr.toLowerCase().includes(q) || o.buyer.toLowerCase().includes(q) || o.city.toLowerCase().includes(q))) return false;
      if (f.stage === 'open' && !S.isOpen(o)) return false;
      if (f.stage !== 'open' && f.stage !== 'all' && o.stage !== f.stage) return false;
      if (f.delivery && o.delivery !== f.delivery) return false;
      if (f.by && o.by !== f.by) return false;
      if (f.bomb && !o.bomb) return false;
      if (f.late && !S.atRisk(o)) return false;
      if (f.kind && o.kind !== f.kind) return false;
      return true;
    });
    const s = UI.sort.orders;
    const val = {
      score: (o) => S.scoreVal(o) * 1000 + S.delay(o),
      nr: (o) => o.nr, buyer: (o) => o.buyer, due: (o) => o.due, delay: (o) => (S.lateNow(o) ? 100000 : 0) + S.delay(o) * 10 + (S.atRisk(o) ? 1 : 0),
      plan: (o) => o.plan, stage: (o) => S.stageIdx(o), by: (o) => S.user(o.by).login, delivery: (o) => o.delivery, country: (o) => o.country,
    }[s.k] || ((o) => o.due);
    list.sort((a, b) => {
      const x = val(a), y = val(b);
      return (x > y ? 1 : x < y ? -1 : 0) * s.d;
    });
    return list;
  };

  V.orders = () => {
    const f = UI.filters.orders;
    const list = V.filterOrders();
    const s = UI.sort.orders;
    const th = (k, label, cls = '') => `<th class="${cls} ${k ? 'sortable' : ''}" ${k ? `data-act="sort" data-k="${k}"` : ''}>${label}${s.k === k ? (s.d > 0 ? ' ▲' : ' ▼') : ''}</th>`;
    const sales = S.data.users.filter((u) => u.dept === 'sprzedaz');
    const rows = list.map((o) => `<tr class="click" data-act="nav" data-href="#/zamowienie/${o.id}">
        <td>${V.dot(o)}</td>
        <td class="c">${V.score(o)}</td>
        <td>${V.stagePill(o)}</td>
        <td class="nowrap">${V.nr(o)}</td>
        <td class="creator">${e(S.user(o.by).login)}</td>
        <td class="buyer">${e(o.buyer)}</td>
        <td>${V.country(o)}</td>
        <td class="nowrap small">${e(o.delivery)}</td>
        <td class="small">${U.MONTHS[U.parse(U.weekFriday(o.plan)).getMonth()]}</td>
        <td class="c">${o.xl}</td>
        <td class="c"><b class="${o.plan > o.xl ? 'warnc' : ''}" title="${o.plan > o.xl ? `Plan produkcji o ${o.plan - o.xl} tyg. później niż termin z XL` : ''}">${o.plan}</b></td>
        <td class="nowrap">${U.fmt(o.due)}</td>
        <td class="nowrap">${o.montage ? U.fmt(o.montage) : '<span class="muted">brak</span>'}</td>
        <td class="c">${V.delay(o)}</td>
      </tr>`).join('');
    const stageOpts = [['open', 'W realizacji (otwarte)'], ['all', 'Wszystkie'], ...U.STAGES.map((x) => [x.k, x.name])]
      .map(([k, n]) => `<option value="${k}" ${f.stage === k ? 'selected' : ''}>${n}</option>`).join('');
    return `
      <div class="toolbar">
        <label class="field-search">${I('search', 16)}<input id="f-orders-q" data-filter="orders.q" value="${e(f.q)}" placeholder="Nr zamówienia, nabywca, miasto…"></label>
        <select id="f-orders-stage" class="inp" data-filter="orders.stage">${stageOpts}</select>
        <select id="f-orders-delivery" class="inp" data-filter="orders.delivery"><option value="">Każdy rodzaj dostawy</option>${U.DELIVERY.map((x) => `<option ${f.delivery === x ? 'selected' : ''}>${x}</option>`).join('')}</select>
        <select id="f-orders-by" class="inp" data-filter="orders.by"><option value="">Każdy handlowiec</option>${sales.map((u) => `<option value="${u.id}" ${f.by === u.id ? 'selected' : ''}>${e(u.name)}</option>`).join('')}</select>
        <select id="f-orders-kind" class="inp" data-filter="orders.kind"><option value="">Zamówienia ZS i serwis RLS</option><option value="ZS" ${f.kind === 'ZS' ? 'selected' : ''}>Tylko zamówienia ZS</option><option value="RLS" ${f.kind === 'RLS' ? 'selected' : ''}>Tylko serwis RLS</option></select>
        <label class="chk ${f.bomb ? 'on' : ''}"><input type="checkbox" data-filter="orders.bomb" ${f.bomb ? 'checked' : ''}>${U.bomb(16)} Tylko bomby</label>
        <label class="chk ${f.late ? 'on' : ''}"><input type="checkbox" data-filter="orders.late" ${f.late ? 'checked' : ''}><span class="hdot" style="--c:${C.red}"></span>Opóźnione / zagrożone</label>
        <span class="grow"></span>
        ${S.can('orderCreate') ? `<button class="btn btn-primary" data-act="modal" data-type="newOrder">${I('plus', 16)} Nowe zamówienie</button>` : ''}
      </div>
      <div class="legend">
        <span><span class="hdot" style="--c:${C.green}"></span> w terminie</span><span><span class="hdot" style="--c:${C.gold}"></span> zagrożone (plan później niż XL)</span>
        <span><span class="hdot" style="--c:${C.red}"></span> opóźnione – liczone od piątku tyg. z XL</span><span class="frozen">12</span><span class="muted">= opóźnienie zamrożone po zakończeniu produkcji</span>
        <span>${U.bomb(15)} bomba – przetarg / kary</span><span><span class="score">9</span> scoring = priorytet (najedź, by zobaczyć wyliczenie)</span></div>
      <div class="card flush"><div class="tablewrap"><table class="tbl">
        <thead><tr>${th('', '')}${th('score', 'Scoring', 'c')}${th('stage', 'Etap')}${th('nr', 'Nr zamówienia')}${th('by', 'Twórca')}${th('buyer', 'Nazwa nabywcy')}${th('country', 'Kraj')}${th('delivery', 'Rodzaj dostawy')}${th('', 'Mies. prod.')}${th('', 'Tydz. XL', 'c')}${th('plan', 'Tydz. plan', 'c')}${th('due', 'Termin')}${th('', 'Plan. montaż')}${th('delay', 'Opóźn. (dni)', 'c')}</tr></thead>
        <tbody>${rows || `<tr><td colspan="14">${V.empty('Brak zamówień dla wybranych filtrów', 'search')}</td></tr>`}</tbody>
      </table></div></div>
      <div class="foot-note">${list.length} z ${S.data.orders.length} zamówień · kliknij wiersz, aby otworzyć kartę zamówienia</div>`;
  };

  /* ---------- Zamówienie: karta ---------- */
  V.stepper = (o) => {
    const idx = S.stageIdx(o);
    return `<div class="steps">${U.STAGES.map((s, i) => {
      const st = i < idx || (i === idx && s.k === 'zrealizowane') ? 'done' : i === idx ? 'cur' : '';
      return `<div class="step ${st}" style="--c:${s.c}"><span class="sdot">${st === 'done' ? I('check', 16) : i + 1}</span>
        <span class="sl">${e(U.STAGE_SHORT[s.k])}</span><span class="sd">${o.stageDates[s.k] ? U.fmt(o.stageDates[s.k]) : s.owner && i >= idx ? U.DEPTS[s.owner].name : ''}</span></div>`;
    }).join('')}</div>`;
  };

  V.order = (id) => {
    const o = S.order(id);
    if (!o) return V.empty('Nie znaleziono zamówienia', 'search');
    const idx = S.stageIdx(o);
    const me = S.me();
    const sum = U.packSum(o.packages);
    const sh = S.shipmentOf(o);

    // Główna akcja zależna od działu i etapu
    const act = [];
    if (S.can('production') && o.stage === 'potwierdzone') act.push(`<button class="btn btn-primary" data-act="startProd" data-id="${o.id}">${I('play', 16)} Rozpocznij produkcję</button>`);
    if (S.can('production') && o.stage === 'produkcja') act.push(`<button class="btn btn-primary" data-act="advance" data-id="${o.id}">${I('check', 16)} Zakończ etap: ${e(U.PSTAGES[o.pstage || 0])}</button>`);
    if (S.can('packing') && o.stage === 'gotowe') act.push(`<button class="btn btn-primary" data-act="modal" data-type="pack" data-id="${o.id}">${I('box', 16)} Spakuj i wpisz wymiary</button>`);
    if (S.can('transport') && o.stage === 'spakowane' && !sh) act.push(`<button class="btn btn-primary" data-act="newShip" data-ids="${o.id}">${I('truck', 16)} Utwórz transport</button>`);
    if (S.can('transport') && o.stage === 'spakowane' && sh) act.push(`<a class="btn btn-primary" href="#/spedycja/transport/${sh.id}">${I('truck', 16)} Transport ${e(sh.nr)}</a>`);
    if (S.can('transport') && o.stage === 'transport' && sh) act.push(`<button class="btn btn-primary" data-act="ship" data-sid="${sh.id}">${I('truck', 16)} Oznacz jako wysłane${sh.orders.length > 1 ? ` (${sh.orders.length} zam.)` : ''}</button>`);
    if (S.canSales(o) && o.stage === 'wyslane') act.push(`<button class="btn btn-primary" data-act="done" data-id="${o.id}">${I('check', 16)} ${o.delivery === 'MONTAŻ' ? 'Montaż zakończony' : 'Dostawa potwierdzona'}</button>`);
    if (o.packages.length) act.push(`<a class="btn btn-ghost" href="#/etykiety/${o.id}">${I('printer', 16)} Etykiety</a>`);

    const salesEdit = S.canSales(o);
    const prodEdit = S.can('production') && idx <= 1;

    const items = o.items.map((it) => `<tr><td class="mono">${e(it.code)}</td><td>${e(it.name)}</td><td class="c">${it.qty}</td></tr>`).join('');

    const packRows = o.packages.map((p, i) => `<tr><td>${i + 1}</td><td>${e(p.type)}</td><td class="c">${p.l} × ${p.w} × ${p.h}</td><td class="c">${U.num(p.kg)}</td><td class="mono">${e(U.packNote(p))}</td></tr>`).join('');
    const packCard = idx < 2
      ? V.empty('Magazyn wpisze wymiary po zakończeniu produkcji.', 'box')
      : !o.packages.length
        ? `${V.empty('Gotowe – czeka na spakowanie.', 'box')}${S.can('packing') ? `<button class="btn btn-primary" data-act="modal" data-type="pack" data-id="${o.id}">${I('box', 16)} Spakuj</button>` : ''}`
        : `<table class="tbl mini"><thead><tr><th>#</th><th>Typ</th><th class="c">Dł × szer × wys (cm)</th><th class="c">Waga (kg)</th><th>Zapis jak w pliku</th></tr></thead><tbody>${packRows}</tbody></table>
           <div class="sumrow">Razem: <b>${sum.n} szt.</b>, <b>${U.num(sum.kg)} kg</b> · spakował(a) ${e(S.user(o.packedBy).name)}, ${U.fmtDT(o.packedAt)}
           ${S.can('packing') && idx <= 4 ? `<button class="btn btn-ghost btn-sm" data-act="modal" data-type="pack" data-id="${o.id}">${I('edit', 14)} Popraw wymiary</button>` : ''}</div>
           ${V.packExtras(o)}`;

    const transCard = idx < 3
      ? V.empty('Pojawi się u spedycji automatycznie, gdy magazyn spakuje zamówienie.', 'truck')
      : V.orderTransport(o);

    const tasks = S.data.tasks.filter((t) => t.ref && t.ref.toLowerCase() === o.nr.toLowerCase());
    const taskList = tasks.map((t) => `<a class="trow" href="#/zadania/${t.id}"><b>${t.id}</b><span>${e(t.todo)} – ${e(t.desc)}</span>${V.taskPill(t)}</a>`).join('') || V.empty('Brak zadań dla tego zamówienia.', 'compass');

    const comments = o.comments.map((c) => `<div class="cmt">${V.av(S.user(c.by), 28)}<div><div class="cmt-h"><b>${e(S.user(c.by).name)}</b> <small>${U.fmtDT(c.at)}</small></div><div>${e(c.text)}</div></div></div>`).join('') || '<div class="muted small pad">Brak komentarzy. Pisz tutaj zamiast maili – zostaje w historii zamówienia.</div>';
    const deptOpts = Object.entries(U.DEPTS).filter(([k]) => k !== me.dept && k !== 'zarzad').map(([k, v]) => `<option value="${k}">${v.name}</option>`).join('');

    const hist = o.history.slice().reverse().map((h) => `<li><span class="hdot" style="--c:${U.DEPTS[S.user(h.by).dept].c}"></span><div><b>${e(h.text)}</b><small>${e(S.user(h.by).name)} · ${U.fmtDT(h.at)}</small></div></li>`).join('');

    const sc = S.score(o);
    const k = Math.min(o.pstage || 0, U.PSTAGES.length);
    const psteps = `<div class="psteps">${U.PSTAGES.map((s, i) => `<div class="pst ${i < k ? 'ok' : i === k && o.stage === 'produkcja' ? 'cur' : ''}"><span>${i < k ? I('check', 12) : i + 1}</span>${e(s)}</div>`).join('')}</div>`;
    const slips = o.delays.length
      ? `<h4>${I('alert', 15)} Przesunięcia i powody</h4><ul class="slips">${o.delays.slice().reverse().map((x) => `<li><span class="wk">${x.from}${x.to !== x.from ? ` → ${x.to}` : ''}</span><div><b>${e(x.reason)}</b>${x.note ? ` – ${e(x.note)}` : ''}<small>${e(S.user(x.by).name)} · ${U.fmtDT(x.at)}</small></div></li>`).join('')}</ul>`
      : S.lateNow(o) ? `<div class="warnbox">${I('alert', 16)}<span><b>Brak podanego powodu opóźnienia.</b> Produkcja powinna go uzupełnić.</span></div>` : '';
    const scoreBox = sc.label ? '' : `<div class="scorebox"><div><span class="score">${sc.total}</span> <b>Scoring – priorytet</b></div>
      <ul>${sc.parts.map((p) => `<li><span>${e(p[0])}</span><b>+${p[1]}</b></li>`).join('') || '<li><span class="muted">Brak czynników podnoszących priorytet</span></li>'}</ul></div>`;

    return `
      <a class="back" href="#/zamowienia">${I('back', 16)} Wszystkie zamówienia</a>
      <section class="card ohead">
        <div class="oh-main">
          <div class="oh-nr">${V.score(o)} ${e(o.nr)} ${o.bomb ? `<span class="bombtag">${U.bomb(20)} BOMBA</span>` : ''} ${V.stagePill(o)}</div>
          <div class="oh-buyer">${e(o.buyer)} <span class="muted">· ${e(o.city)}, ${e(U.COUNTRIES[o.country] || o.country)} · ${e(o.delivery)}</span></div>
          ${o.bomb ? `<div class="bombnote">${e(o.bombNote)}</div>` : ''}
        </div>
        <div class="oh-act">
          <button class="btn btn-ghost" data-act="modal" data-type="client" data-id="${o.id}">${I('eye', 16)} Podgląd klienta</button>
          ${act.join('')}
        </div>
        ${V.stepper(o)}
      </section>
      <div class="vis-legend"><span class="vis eye">${I('eye', 12)}</span> widoczne dla klienta w przyszłym portalu <span class="vis lock">${I('lock', 12)}</span> tylko wewnętrzne</div>
      <div class="grid g-order">
        <div class="stack">
          ${o.kind === 'RLS' ? V.serviceCard(o) : ''}
          <section class="card dept-card" style="--c:${o.kind === 'RLS' ? C.yellow : C.gold}"><h3>${I('list', 18)} ${o.kind === 'RLS' ? 'Serwis – dane zamówienia' : 'Sprzedaż – dane zamówienia'}</h3>
            <div class="kvs two">
              ${V.kv('Handlowiec', e(S.user(o.by).name))}
              ${V.kv('Data zamówienia', U.fmt(o.orderDate), 'eye')}
              ${V.kv('Uzgodniony termin', U.fmt(o.due), 'eye')}
              ${V.kv('Przewidywana dostawa', `${U.fmt(S.eta(o))}${S.atRisk(o) ? ` <span class="late">(+${U.diff(S.eta(o), o.due)} dni)</span>` : ''}`, 'eye')}
              ${V.kv('Plan. data montażu', o.montage ? U.fmt(o.montage) : 'brak', 'eye')}
              ${V.kv('Data fakturowania', o.invoice ? U.fmt(o.invoice) : '—', 'lock')}
              ${V.kv('Wartość netto', U.money(o.value), 'lock')}
              ${V.kv('Płatność', o.payment.ok ? V.pill('OK', C.green) : V.pill('Brak płatności', C.red), 'lock')}
            </div>
            ${V.penaltyBox(o)}
            ${salesEdit ? `<div class="btnrow"><button class="btn btn-ghost btn-sm" data-act="modal" data-type="payment" data-id="${o.id}">${I('money', 14)} Płatność</button>
              <button class="btn btn-ghost btn-sm" data-act="modal" data-type="bomb" data-id="${o.id}">${U.bomb(14)} ${o.bomb ? 'Edytuj bombę' : 'Oznacz jako bombę'}</button></div>` : ''}
            <table class="tbl mini"><thead><tr><th>Kod</th><th>Pozycja</th><th class="c">Ilość</th></tr></thead><tbody>${items}</tbody></table>
            ${V.itemDocs(o)}
          </section>
          <section class="card dept-card" style="--c:${C.lime}"><h3>${I('box', 18)} Magazyn – pakowanie</h3>${packCard}</section>
          <section class="card dept-card" style="--c:${C.green}"><h3>${I('truck', 18)} Spedycja – transport</h3>${transCard}</section>
        </div>
        <div class="stack">
          <section class="card dept-card" style="--c:${C.orange}"><h3>${I('factory', 18)} Produkcja</h3>
            ${V.blockWarn(o)}
            ${psteps}
            <div class="kvs two">
              ${V.kv('Tydz. z XL', `${o.xl} <span class="muted small">(piątek ${U.fmtShort(S.xlFriday(o))})</span>`, 'lock')}
              ${V.kv('Tydz. z planu', `<b class="${o.plan > o.xl ? 'warnc' : ''}">${o.plan}</b> <span class="muted small">(${U.MONTHS[U.parse(U.weekFriday(o.plan)).getMonth()].toLowerCase()})</span>`, 'lock')}
              ${V.kv('Opóźnienie (dni)', `${V.delay(o)} <span class="muted small">${S.lateNow(o) ? 'rośnie codziennie' : S.delay(o) > 0 ? 'zamrożone' : ''}</span>`)}
              ${V.kv('Pracochłonność', `${U.num(o.hours)} h${S.inProd(o) ? ` <span class="muted small">· zostało ${U.num(S.remainingHours(o))} h</span>` : ''}`, 'lock')}
            </div>
            ${scoreBox}
            ${slips}
            ${prodEdit ? `<div class="btnrow">
                ${o.stage === 'produkcja' ? `<button class="btn btn-primary btn-sm" data-act="advance" data-id="${o.id}">${I('check', 14)} Zakończ etap: ${e(U.PSTAGES[k])}</button>` : `<button class="btn btn-primary btn-sm" data-act="startProd" data-id="${o.id}">${I('play', 14)} Rozpocznij produkcję</button>`}
                <button class="btn btn-ghost btn-sm" data-act="modal" data-type="shift" data-id="${o.id}">${I('calendar', 14)} Przesuń / podaj powód</button>
              </div>
              <label class="lbl inline">Pracochłonność (h)<input class="inp xs num" type="number" min="0" value="${o.hours}" data-change="setHours" data-id="${o.id}"></label>` : ''}
          </section>
          <section class="card dept-card" style="--c:${C.purple}"><h3>${I('compass', 18)} Zadania konstrukcyjne</h3>${taskList}
            ${S.can('taskCreate') ? `<button class="btn btn-ghost btn-sm" data-act="modal" data-type="newTask" data-ref="${e(o.nr)}">${I('plus', 14)} Zleć zadanie</button>` : ''}</section>
          ${V.orderMk(o)}
          <section class="card"><h3>${I('chat', 18)} Komentarze <span class="vis lock">${I('lock', 12)}</span></h3>
            <div class="cmts">${comments}</div>
            <form class="cmt-form" data-form="comment" data-id="${o.id}">
              <textarea class="inp" name="text" rows="2" placeholder="Napisz komentarz…" required></textarea>
              <div class="cmt-actions"><select class="inp" name="dept"><option value="">Powiadom dział…</option>${deptOpts}</select><button class="btn btn-primary btn-sm">Dodaj</button></div>
            </form></section>
          <section class="card"><h3>${I('clock', 18)} Historia</h3><ul class="hist">${hist}</ul></section>
        </div>
      </div>`;
  };

  /* ---------- Plan produkcji ---------- */
  V.prodTabs = (cur) => `<nav class="tabs">
      <a href="#/produkcja" class="${cur === 'board' ? 'on' : ''}">${I('factory', 16)} Tablica i obciążenie</a>
      <a href="#/produkcja/raport" class="${cur === 'report' ? 'on' : ''}">${I('alert', 16)} Raport opóźnień</a></nav>`;

  const loadLevel = (pct) => (pct > 100 ? { c: C.red, t: 'przeciążenie' } : pct >= 85 ? { c: C.gold, t: 'blisko limitu' } : { c: C.green, t: 'w normie' });

  // Wykres obciążenia: jedna seria (godziny do wykonania w tygodniu) + linia mocy produkcyjnych
  V.loadChart = () => {
    const cw = U.curWeek();
    const cap = S.capacity();
    const weeks = Array.from({ length: 8 }, (_, k) => cw + k).map((w) => ({ w, ...S.weekLoad(w, true) }));
    const W = 760, H = 240, L = 46, R = 74, T = 26, B = 42;
    const maxV = Math.max(cap * 1.2, ...weeks.map((x) => x.h * 1.12));
    const step = maxV <= 600 ? 100 : maxV <= 1200 ? 200 : 500;
    const top = Math.ceil(maxV / step) * step;
    const y = (v) => T + (H - T - B) * (1 - v / top);
    const slot = (W - L - R) / weeks.length;
    const bw = 24;
    let g = '';
    for (let v = 0; v <= top; v += step) {
      g += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" class="gl"/><text x="${L - 8}" y="${y(v) + 4}" class="tick" text-anchor="end">${U.num(v)}</text>`;
    }
    const bars = weeks.map((x, i) => {
      const cx = L + slot * i + slot / 2;
      const x0 = cx - bw / 2;
      const y0 = y(x.h);
      const hgt = y(0) - y0;
      const r = Math.min(4, hgt);
      const pct = Math.round((x.h / cap) * 100);
      const path = x.h > 0 ? `<path class="bar" d="M${x0} ${y(0)}V${y0 + r}Q${x0} ${y0} ${x0 + r} ${y0}H${x0 + bw - r}Q${x0 + bw} ${y0} ${x0 + bw} ${y0 + r}V${y(0)}Z"/>` : '';
      const over = pct > 100 ? `<text x="${cx}" y="${y0 - 8}" text-anchor="middle" class="over"><tspan class="warn-ic">▲</tspan> ${pct}%</text>` : '';
      const lbl = `tydz. ${x.w}\n${pct}% mocy (${U.num(cap)} h) · ${loadLevel(pct).t}\n${U.plural(x.n, 'zamówienie', 'zamówienia', 'zamówień')}${x.bombs ? `, w tym ${U.plural(x.bombs, 'bomba', 'bomby', 'bomb')}` : ''}${x.backlogH ? `\nw tym zaległości: ${U.num(x.backlogH)} h` : ''}`;
      return `<g class="bar-g" tabindex="0" data-tip-v="${U.num(x.h)} h" data-tip-l="${e(lbl)}">
        <rect class="hit" x="${L + slot * i + 2}" y="${T}" width="${slot - 4}" height="${H - T - B}"/>${path}${over}
        <text x="${cx}" y="${H - B + 17}" text-anchor="middle" class="xl">tydz. ${x.w}</text>
        <text x="${cx}" y="${H - B + 31}" text-anchor="middle" class="xs">${i === 0 ? 'bieżący' : U.fmtShort(U.weekMonday(x.w))}</text></g>`;
    }).join('');
    const capLine = `<line x1="${L}" x2="${W - R}" y1="${y(cap)}" y2="${y(cap)}" class="cap"/><text x="${W - R + 8}" y="${y(cap) - 2}" class="caplbl">moce</text><text x="${W - R + 8}" y="${y(cap) + 13}" class="caplbl b">${U.num(cap)} h</text>`;
    const table = weeks.map((x) => {
      const pct = Math.round((x.h / cap) * 100);
      return `<tr><td>tydz. ${x.w}</td><td class="c">${U.num(x.h)} h</td><td class="c">${pct}%</td><td class="c">${x.n}</td><td class="c">${x.bombs}</td><td>${e(loadLevel(pct).t)}</td></tr>`;
    }).join('');
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Obciążenie produkcji w godzinach na najbliższe 8 tygodni">${g}${capLine}${bars}<line x1="${L}" x2="${W - R}" y1="${y(0)}" y2="${y(0)}" class="axis"/></svg>
      <details class="tview"><summary>Pokaż jako tabelę</summary><table class="tbl mini"><thead><tr><th>Tydzień</th><th class="c">Do wykonania</th><th class="c">% mocy</th><th class="c">Zamówień</th><th class="c">Bomb</th><th>Ocena</th></tr></thead><tbody>${table}</tbody></table></details>`;
  };

  V.production = () => {
    const cw = U.curWeek();
    const cap = S.capacity();
    const f = UI.filters.prod;
    const canP = S.can('production');
    const list = S.data.orders.filter((o) => S.inProd(o) && (!f.bomb || o.bomb));
    const cols = [
      { t: 'Zaległe', sub: `plan przed tyg. ${cw}`, test: (o) => o.plan < cw, c: C.red },
      ...[0, 1, 2, 3].map((k) => ({ w: cw + k, t: `Tydzień ${cw + k}`, sub: `${U.fmtShort(U.weekMonday(cw + k))}–${U.fmtShort(U.weekFriday(cw + k))}${k === 0 ? ' · bieżący' : ''}`, test: (o) => o.plan === cw + k, c: k === 0 ? C.gold : C.orange })),
      { t: 'Później', sub: `od tyg. ${cw + 4}`, test: (o) => o.plan > cw + 3, c: C.purple },
    ];
    const card = (o) => {
      const k = Math.min(o.pstage || 0, U.PSTAGES.length);
      const dl = V.delay(o);
      const btn = canP
        ? o.stage === 'potwierdzone'
          ? `<button class="btn btn-sm btn-ghost" data-act="startProd" data-id="${o.id}">${I('play', 13)} Start</button>`
          : `<button class="btn btn-sm btn-primary" data-act="advance" data-id="${o.id}" title="Zakończ etap ${e(U.PSTAGES[k])}">${I('check', 13)} ${e(U.PSTAGES[k])}</button>`
        : '';
      const shift = canP ? `<button class="btn btn-sm btn-ghost" data-act="modal" data-type="shift" data-id="${o.id}">${I('calendar', 13)} Przesuń</button>` : '';
      return `<div class="ocard ${o.bomb ? 'is-bomb' : ''}" style="--c:${U.stage(o.stage).c}">
        <div class="oc-top">${V.score(o)}${V.nr(o)}${dl.includes('muted') ? '' : `<span class="oc-delay">${dl}</span>`}</div>
        <div class="oc-buyer">${e(o.buyer)}</div>
        ${V.pbar(o)}
        ${V.blockBadge(o)}
        <div class="oc-meta"><span>${o.stage === 'produkcja' ? `etap: <b>${e(U.PSTAGES[k])}</b>` : 'czeka na start'}</span><span>${U.num(S.remainingHours(o))} h</span><span>XL ${o.xl}</span></div>
        ${S.lateNow(o) && !o.delays.length ? `<div class="noreason">${I('alert', 13)} brak powodu opóźnienia</div>` : ''}
        ${btn || shift ? `<div class="oc-act">${btn}${shift}</div>` : ''}
      </div>`;
    };
    const board = cols.map((c) => {
      const os = list.filter(c.test).sort((a, b) => b.bomb - a.bomb || S.scoreVal(b) - S.scoreVal(a));
      let meter = '';
      if (c.w) {
        const ld = S.weekLoad(c.w, false);
        const pct = Math.round((ld.h / cap) * 100);
        const lv = loadLevel(pct);
        meter = `<div class="meter" style="--c:${lv.c}" title="${pct}% mocy – ${lv.t}"><i style="width:${Math.min(100, pct)}%"></i></div><small class="mtxt">${U.num(ld.h)} / ${U.num(cap)} h · ${pct}%${pct > 100 ? ` <b class="late">▲ ${lv.t}</b>` : ''}</small>`;
      } else {
        const hrs = os.reduce((a, o) => a + S.remainingHours(o), 0);
        meter = `<small class="mtxt">${U.num(hrs)} h do wykonania</small>`;
      }
      return `<div class="col" style="--c:${c.c}"><div class="col-h"><b>${c.t}</b><span class="cnt2">${os.length}</span><small>${c.sub}</small>${meter}</div>${os.map(card).join('') || '<div class="muted small pad">—</div>'}</div>`;
    }).join('');
    return `
      ${V.prodTabs('board')}
      <section class="card">
        <h3>${I('factory', 18)} Obciążenie produkcji – 8 tygodni <span class="h-sub">godziny pracy pozostałe do wykonania · bieżący tydzień zawiera zaległości</span></h3>
        <div class="loadwrap">
          <div class="loadchart">${V.loadChart()}</div>
          <div class="loadside">
            <label class="lbl">Moce produkcji (h / tydzień)${S.can('production') ? `<input class="inp" type="number" min="1" step="10" value="${cap}" data-change="capacity">` : `<b>${U.num(cap)} h</b>`}</label>
            <p class="hint">Pracochłonność zamówienia = suma godzin z pozycji (do ustawienia w karcie zamówienia). Po każdym zakończonym etapie zostaje mniej godzin.</p>
            <p class="hint">Etapy: ${U.PSTAGES.map(e).join(' → ')}</p>
          </div>
        </div>
      </section>
      <div class="toolbar">
        <label class="chk ${f.bomb ? 'on' : ''}"><input type="checkbox" data-filter="prod.bomb" ${f.bomb ? 'checked' : ''}>${U.bomb(16)} Tylko bomby</label>
        <span class="muted">W kolumnie: najpierw bomby, potem wg scoringu. ${canP ? 'Przesunięcie na późniejszy tydzień wymaga podania powodu – handlowiec dostaje powiadomienie.' : 'Podgląd – planem zarządza produkcja.'}</span>
      </div>
      <div class="board">${board}</div>`;
  };

  /* ---------- Raport opóźnień ---------- */
  V.delayReport = () => {
    const f = UI.filters.report;
    const t = U.today();
    const from = f.period === 'all' ? '0000' : U.addDays(t, -Number(f.period));
    const entries = S.data.orders.flatMap((o) => o.delays.map((d) => ({ ...d, o }))).filter((x) => x.at.slice(0, 10) >= from).sort((a, b) => b.at.localeCompare(a.at));
    const by = U.DELAY_REASONS.map((r) => {
      const xs = entries.filter((x) => x.reason === r);
      return { r, n: xs.length, weeks: xs.reduce((a, x) => a + Math.max(0, x.to - x.from), 0), orders: new Set(xs.map((x) => x.o.nr)).size };
    }).filter((x) => x.n);
    const key = f.measure === 'weeks' ? 'weeks' : 'n';
    by.sort((a, b) => b[key] - a[key] || b.n - a.n);
    const maxV = Math.max(1, ...by.map((x) => x[key]));
    const unit = key === 'weeks' ? 'tyg.' : '×';
    const totalWeeks = entries.reduce((a, x) => a + Math.max(0, x.to - x.from), 0);
    const lateNow = S.data.orders.filter(S.lateNow).sort((a, b) => S.delay(b) - S.delay(a));
    const noReason = lateNow.filter((o) => !o.delays.length);
    const bars = by.map((x) => `<div class="hb-row" tabindex="0" data-tip-v="${key === 'weeks' ? `${x.weeks} tyg.` : U.plural(x.n, 'przesunięcie', 'przesunięcia', 'przesunięć')}" data-tip-l="${e(`${x.r}\n${U.plural(x.n, 'przesunięcie', 'przesunięcia', 'przesunięć')} · ${x.weeks} tyg. łącznie · ${U.plural(x.orders, 'zamówienie', 'zamówienia', 'zamówień')}`)}">
        <span class="hb-l">${e(x.r)}</span><span class="hb-track"><i style="width:${Math.max(2, (x[key] / maxV) * 100)}%"></i><b>${x[key]} ${unit}</b></span></div>`).join('');
    const rows = entries.map((x) => `<tr class="click" data-act="nav" data-href="#/zamowienie/${x.o.id}"><td class="nowrap">${U.fmt(x.at)}</td><td class="nowrap">${V.nr(x.o)}</td><td class="buyer">${e(x.o.buyer)}</td>
        <td class="c nowrap">${x.from}${x.to !== x.from ? ` → <b>${x.to}</b>` : ''}</td><td>${e(x.reason)}</td><td class="small">${e(x.note || '—')}</td><td class="small">${e(S.user(x.by).name)}</td></tr>`).join('');
    const periodBtns = [['30', '30 dni'], ['90', '90 dni'], ['all', 'Wszystko']].map(([k, n]) => `<button class="seg ${f.period === k ? 'on' : ''}" data-act="reportSet" data-k="period" data-v="${k}">${n}</button>`).join('');
    const measureBtns = [['n', 'Liczba przesunięć'], ['weeks', 'Tygodnie przesunięcia']].map(([k, n]) => `<button class="seg ${key === k ? 'on' : ''}" data-act="reportSet" data-k="measure" data-v="${k}">${n}</button>`).join('');
    const top = by[0];
    return `
      ${V.prodTabs('report')}
      <div class="toolbar"><div class="segs">${periodBtns}</div><span class="grow"></span><span class="muted small">Powód podaje produkcja przy każdym przesunięciu na późniejszy tydzień.</span></div>
      <div class="grid g4 small-kpi">
        ${kpi('Przesunięć w okresie', entries.length, C.orange, '')}
        ${kpi('Tygodni przesunięcia łącznie', totalWeeks, C.purple, '')}
        ${kpi('Najczęstszy powód', top ? top.n + '×' : '—', C.gold, top ? top.r : '')}
        ${kpi('Opóźnione teraz', lateNow.length, C.red, noReason.length ? `${noReason.length} bez podanego powodu` : 'wszystkie z powodem')}
      </div>
      <div class="grid g-rep">
        <section class="card"><h3>${I('alert', 18)} Co najczęściej opóźnia produkcję <span class="grow"></span><span class="segs sm">${measureBtns}</span></h3>
          ${by.length ? `<div class="hbars">${bars}</div>` : V.empty('Brak przesunięć w wybranym okresie.')}</section>
        <section class="card"><h3>${I('clock', 18)} Opóźnione teraz</h3>
          ${lateNow.map((o) => `<div class="lrow">${V.score(o)}<span>${V.nr(o)}<small>${e(o.buyer)} · ${o.delays.length ? e(o.delays[o.delays.length - 1].reason) : '<b class="late">brak powodu</b>'}</small></span><span class="late">${S.delay(o)} dni</span>
            ${S.can('production') && !o.delays.length ? `<button class="btn btn-sm btn-primary" data-act="modal" data-type="shift" data-id="${o.id}">Podaj powód</button>` : ''}</div>`).join('') || V.empty('Nic nie jest opóźnione.')}
        </section>
      </div>
      <section class="card flush"><h3 class="padh">${I('list', 18)} Wszystkie przesunięcia <span class="h-sub">${entries.length} wpisów</span></h3>
        <div class="tablewrap"><table class="tbl"><thead><tr><th>Data</th><th>Zamówienie</th><th>Nabywca</th><th class="c">Tydz. z → na</th><th>Powód</th><th>Notatka</th><th>Kto</th></tr></thead>
        <tbody>${rows || `<tr><td colspan="7">${V.empty('Brak wpisów.')}</td></tr>`}</tbody></table></div></section>`;
  };

  /* ---------- Magazyn i spedycja: zob. js/logistics.js ---------- */
  V.kpi = kpi;

  /* ---------- Zadania konstrukcyjne ---------- */
  V.filterTasks = () => {
    const f = UI.filters.tasks;
    const me = S.me();
    const q = f.q.trim().toLowerCase();
    return S.data.tasks.filter((t) => {
      if (q && !(t.id.toLowerCase().includes(q) || t.desc.toLowerCase().includes(q) || (t.ref || '').toLowerCase().includes(q))) return false;
      if (f.status === 'open' && t.status === 'Zakończone') return false;
      if (f.status !== 'open' && f.status !== 'all' && t.status !== f.status) return false;
      if (f.assignee === 'none' && t.assignee) return false;
      if (f.assignee && f.assignee !== 'none' && t.assignee !== f.assignee) return false;
      if (f.mine && t.assignee !== me.id && t.by !== me.id) return false;
      if (f.urgent && !['late', 'soon'].includes(S.taskHealth(t))) return false;
      return true;
    }).sort((a, b) => (a.status === 'Zakończone') - (b.status === 'Zakończone') || a.expected.localeCompare(b.expected));
  };

  V.tasks = () => {
    const f = UI.filters.tasks;
    const list = V.filterTasks();
    const all = S.data.tasks;
    const open = all.filter((t) => t.status !== 'Zakończone');
    const kons = S.deptUsers('konstrukcja');
    const rows = list.map((t) => {
      const h = S.taskHealth(t);
      const o = S.orderByNr(t.ref);
      return `<tr class="click" data-act="modal" data-type="task" data-id="${t.id}">
        <td class="nowrap"><b>${t.id}</b></td><td>${e(t.todo)}</td><td class="small">${e(t.dev)}</td><td class="small">${e(t.cat)}</td>
        <td class="desc">${t.priority === 'Wysoki' ? `<span class="prio" title="Priorytet wysoki">!</span>` : ''}${e(t.desc)}${t.comments.length ? ` <span class="muted small">${I('chat', 12)} ${t.comments.length}</span>` : ''}</td>
        <td class="nowrap small">${o ? `<a class="nr" href="#/zamowienie/${o.id}">${e(t.ref)}</a>` : e(t.ref || '—')}</td>
        <td class="small">${e(S.user(t.by).name)}<br><span class="muted">${e(t.reqDept)}</span></td>
        <td class="nowrap">${U.fmt(t.created)}</td>
        <td class="nowrap"><span class="due ${h}">${U.fmt(t.expected)}</span></td>
        <td class="small">${t.assignee ? e(S.user(t.assignee).name) : '<span class="muted">nieprzydzielone</span>'}</td>
        <td class="nowrap">${t.planned ? U.fmt(t.planned) : '—'}</td>
        <td>${V.taskPill(t)}</td></tr>`;
    }).join('');
    const stOpts = [['open', 'Otwarte'], ['all', 'Wszystkie'], ...U.TASK_STATUS.map((s) => [s.k, s.k])].map(([k, n]) => `<option value="${k}" ${f.status === k ? 'selected' : ''}>${n}</option>`).join('');
    const asOpts = `<option value="">Każdy wykonawca</option><option value="none" ${f.assignee === 'none' ? 'selected' : ''}>Nieprzydzielone</option>` + kons.map((u) => `<option value="${u.id}" ${f.assignee === u.id ? 'selected' : ''}>${e(u.name)}</option>`).join('');
    return `
      <div class="grid g4 small-kpi">
        ${kpi('Otwarte zadania', open.length, C.purple, '')}
        ${kpi('Po terminie', open.filter((t) => S.taskDays(t) < 0).length, C.red, '')}
        ${kpi('Termin ≤ 2 dni', open.filter((t) => S.taskHealth(t) === 'soon').length, C.orange, 'przypomnienie automatyczne')}
        ${kpi('Nieprzydzielone', open.filter((t) => !t.assignee).length, C.gold, '')}
      </div>
      <div class="toolbar">
        <label class="field-search">${I('search', 16)}<input id="f-tasks-q" data-filter="tasks.q" value="${e(f.q)}" placeholder="LZN, opis, nr zamówienia…"></label>
        <select id="f-tasks-status" class="inp" data-filter="tasks.status">${stOpts}</select>
        <select id="f-tasks-assignee" class="inp" data-filter="tasks.assignee">${asOpts}</select>
        <label class="chk ${f.mine ? 'on' : ''}"><input type="checkbox" data-filter="tasks.mine" ${f.mine ? 'checked' : ''}>Moje</label>
        <label class="chk ${f.urgent ? 'on' : ''}"><input type="checkbox" data-filter="tasks.urgent" ${f.urgent ? 'checked' : ''}><span class="hdot" style="--c:${C.red}"></span>Pilne / po terminie</label>
        <span class="grow"></span>
        ${S.can('taskCreate') ? `<button class="btn btn-primary" data-act="modal" data-type="newTask">${I('plus', 16)} Nowe zadanie</button>` : ''}
      </div>
      <div class="card flush"><div class="tablewrap"><table class="tbl">
        <thead><tr><th>Nr</th><th>Do wykonania</th><th>Kategoria urządzenia</th><th>Kategoria zadania</th><th>Opis</th><th>Nr zam. / oferty</th><th>Osoba zlecająca</th><th>Data zlecenia</th><th>Oczekiwany termin</th><th>Wykonawca</th><th>Plan. termin</th><th>Status</th></tr></thead>
        <tbody>${rows || `<tr><td colspan="12">${V.empty('Brak zadań dla wybranych filtrów', 'search')}</td></tr>`}</tbody>
      </table></div></div>
      <div class="foot-note">Zamiast maila z kodem zadania: dział konstrukcyjny dostaje powiadomienie w panelu, a 2 dni przed terminem i po terminie przypomnienie przychodzi automatycznie do wykonawcy i zlecającego.</div>`;
  };

  /* ---------- Portal klienta (zarys) ---------- */
  V.clientCard = (o) => {
    const ci = U.stage(o.stage).client;
    const s = U.packSum(o.packages);
    const eta = S.eta(o);
    const delayed = eta > o.due && !S.isShipped(o);
    return `<div class="cportal">
      <div class="cp-head"><img src="assets/logo-t.png" alt="NOVUM"><span>Moje zamówienia</span></div>
      <div class="cp-title">Zamówienie <b>${e(o.nr)}</b></div>
      <div class="cp-steps">${U.CLIENT_STEPS.map((n, i) => `<div class="cp-step ${i < ci || (i === ci && i === 4) ? 'done' : i === ci ? 'cur' : ''}"><span class="sdot">${i < ci || (i === ci && i === 4) ? I('check', 14) : i + 1}</span><span>${n}</span></div>`).join('')}</div>
      <div class="cp-grid">
        <div><small>Status</small><b>${U.CLIENT_STEPS[ci]}</b></div>
        <div><small>${S.isShipped(o) ? 'Termin' : 'Przewidywana dostawa'}</small><b>${U.fmt(S.isShipped(o) ? o.due : U.max(eta, o.due))}</b>${delayed ? '<span class="cp-warn">termin zaktualizowany</span>' : ''}</div>
        <div><small>${o.delivery === 'MONTAŻ' ? 'Planowany montaż' : 'Rodzaj dostawy'}</small><b>${o.delivery === 'MONTAŻ' ? (o.montage ? U.fmt(o.montage) : 'do ustalenia') : e(o.delivery.toLowerCase())}</b></div>
        <div><small>Przesyłka</small><b>${s.n ? `${s.n} szt., ${U.num(s.kg)} kg` : '—'}</b></div>
        ${o.transport.loadDate && ci >= 2 ? `<div><small>Data wysyłki</small><b>${U.fmt(o.transport.shippedAt || o.transport.loadDate)}</b></div>` : ''}
      </div>
      <div class="cp-items">${o.items.map((i) => `<span>${i.qty}× ${e(i.name)}</span>`).join('')}</div>
    </div>`;
  };
  V.hiddenList = () => `<ul class="hidden-list">
      <li>${I('lock', 13)} wartość zamówienia i płatności</li><li>${I('lock', 13)} komentarze wewnętrzne i historia</li>
      <li>${I('lock', 13)} oferty i ceny przewoźników, nr pojazdu</li><li>${I('lock', 13)} oznaczenie „bomba”, tygodnie produkcji z XL i planu</li>
      <li>${I('lock', 13)} zadania konstrukcyjne, dane innych klientów</li></ul>`;

  V.client = () => {
    const sel = UI.clientOrder || S.data.orders.find((o) => o.stage === 'spakowane').id;
    const o = S.order(sel) || S.data.orders[0];
    return `
      <div class="grid g-cl">
        <section class="card"><h3>${I('globe', 18)} Portal klienta – zarys (dopracujemy na końcu)</h3>
          <p>Klient loguje się tym samym kontem co na stronie i widzi <b>tylko swoje</b> zamówienia, w uproszczonej formie. Serwer wysyła mu wyłącznie pola oznaczone ikoną ${I('eye', 13)} – reszta w ogóle nie opuszcza firmy.</p>
          <label class="lbl">Podejrzyj zamówienie jako klient<select class="inp" data-change="clientOrder">${S.data.orders.map((x) => `<option value="${x.id}" ${x.id === o.id ? 'selected' : ''}>${e(x.nr)} – ${e(x.buyer)}</option>`).join('')}</select></label>
          <h4>Czego klient nie zobaczy</h4>${V.hiddenList()}
          <h4>Dodatkowo na dashboardzie klienta</h4>
          <ul class="plain"><li>aktualności z modułu Marketing – tylko te skierowane do kraju i typu klienta (obok),</li><li>katalogi, ulotki i prezentacje oznaczone „Dla klientów”,</li><li>dokumenty: karty techniczne, instrukcje, certyfikaty (z działu konstrukcyjnego),</li><li>zgłoszenie serwisowe / reklamacja (link do obecnego systemu),</li><li>opiekun handlowy i kontakt.</li></ul>
        </section>
        <div class="stack">
          <section class="card cp-wrap">${V.clientCard(o)}</section>
          <section class="card"><h3>${I('megaphone', 18)} Aktualności dla tego klienta <span class="h-sub">${e(U.COUNTRIES[o.country] || o.country)} · ${e(S.clientType(o))}${o.country !== 'PL' ? ' · wersja EN' : ''}</span></h3>
            <div class="client-mini">${S.eventsFor(o.country, S.clientType(o)).map((x) => V.cEvent(x, o.country !== 'PL')).join('') || V.empty('Brak aktualności dla tego klienta.', 'calendar')}</div></section>
        </div>
      </div>`;
  };
})();
