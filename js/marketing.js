/* Panel NOVUM – marketing: zlecenia od działów, kampanie i wydarzenia z listą przygotowań,
   realizacje (zdjęcia od klientów, zgody, referencje) i materiały sprzedażowe */
(function () {
  const e = U.esc;
  const I = U.icon;
  const C = U.C;
  const opt = (arr, cur) => arr.map((x) => `<option ${x === cur ? 'selected' : ''}>${e(x)}</option>`).join('');
  const ext = (url, label, title) => `<a class="doclink" href="${e(U.safeUrl(url))}" target="_blank" rel="noopener noreferrer" title="${e(title || 'Otwórz na Dysku Google')}">${I('ext', 13)} ${label}</a>`;
  const foot = (label, extra = '') => `<div class="mf full">${extra}<span class="grow"></span><button type="button" class="btn btn-ghost" data-act="closeModal">Anuluj</button><button class="btn btn-primary">${label}</button></div>`;
  const STATUS_LABEL = { 'Do weryfikacji': 'Do akceptacji' };
  const dueCls = (due, done) => { if (done) return 'done'; const d = U.diff(due, U.today()); return d < 0 ? 'late' : d <= 2 ? 'soon' : ''; };
  const chips = (name, all, cur, labels) => `<div class="cchecks">${all.map((k) => `<label class="chk"><input type="checkbox" name="${name}" value="${e(k)}" ${cur.includes(k) ? 'checked' : ''}>${e(labels ? labels(k) : k)}</label>`).join('')}</div>`;
  const whoOpts = (cur) => `<optgroup label="Działy">${Object.entries(U.DEPTS).map(([k, v]) => `<option value="dept:${k}" ${cur === 'dept:' + k ? 'selected' : ''}>${e(v.name)}</option>`).join('')}</optgroup>
    <optgroup label="Osoby">${S.data.users.filter((u) => u.id !== 'u-admin').map((u) => `<option value="${u.id}" ${cur === u.id ? 'selected' : ''}>${e(u.name)} – ${e(U.DEPTS[u.dept].name)}</option>`).join('')}</optgroup>`;
  const audience = (x) => {
    const cs = x.countries.length ? x.countries.map((c) => `<span class="cc" title="${e(U.COUNTRIES[c] || c)}">${e(c)}</span>`).join(' ') : 'wszystkie kraje';
    const ss = x.segments.length ? x.segments.map(e).join(', ') : 'wszyscy klienci';
    return `${cs} · ${ss}`;
  };

  V.mPill = (r) => V.pill(STATUS_LABEL[r.status] || r.status, U.taskStatus(r.status).c);

  /* ---------- Zakładki ---------- */
  V.mkTabs = (cur) => `<nav class="tabs">
      <a href="#/marketing" class="${cur === 'board' ? 'on' : ''}">${I('layers', 16)} Zlecenia</a>
      <a href="#/marketing/kampanie" class="${cur === 'camp' ? 'on' : ''}">${I('calendar', 16)} Kampanie i wydarzenia</a>
      <a href="#/marketing/realizacje" class="${cur === 'show' ? 'on' : ''}">${I('camera', 16)} Realizacje i referencje</a>
      <a href="#/marketing/materialy" class="${cur === 'mat' ? 'on' : ''}">${I('file', 16)} Materiały sprzedażowe</a></nav>`;
  V.mkPage = (sub) => {
    if (sub === 'kampanie') return V.mkTabs('camp') + V.mkCampaigns();
    if (sub === 'realizacje') return V.mkTabs('show') + V.mkShowcase();
    if (sub === 'materialy') return V.mkTabs('mat') + V.mkMaterials();
    return V.mkTabs('board') + V.mkBoard();
  };

  /* ---------- Zlecenia: tablica ---------- */
  V.mkBoard = () => {
    const f = UI.filters.mk;
    const me = S.me();
    const mk = S.deptUsers('marketing');
    const t0 = U.addDays(U.today(), -14);
    const list = S.data.mreqs.filter((r) => (!f.mine || r.assignee === me.id || r.by === me.id) && (!f.who || (f.who === 'none' ? !r.assignee : r.assignee === f.who)));
    const cols = U.TASK_STATUS.map((s) => {
      let rs = list.filter((r) => r.status === s.k);
      if (s.k === 'Zakończone') rs = rs.filter((r) => ((r.review && r.review.at) || r.expected) >= t0);
      rs.sort((a, b) => (b.priority === 'Wysoki') - (a.priority === 'Wysoki') || a.expected.localeCompare(b.expected));
      const hint = { Nowe: 'czeka na start', 'W toku': 'w pracy', 'Do poprawy': 'zwrócone przez zlecającego', 'Do weryfikacji': 'czeka na zlecającego', Zakończone: 'ostatnie 14 dni' }[s.k];
      return `<div class="col kcol" style="--c:${s.c}" data-drop="${s.k}" data-board="mk"><div class="col-h"><b>${STATUS_LABEL[s.k] || s.k}</b><span class="cnt2">${rs.length}</span><small>${hint}</small></div>
        ${rs.map(V.mCard).join('') || '<div class="muted small pad">—</div>'}</div>`;
    }).join('');
    const open = (r) => !['Zakończone', 'Do weryfikacji'].includes(r.status);
    const loads = mk.map((u) => {
      const rs = S.data.mreqs.filter((r) => r.assignee === u.id && open(r));
      const late = rs.filter((r) => S.mHealth(r) === 'late').length;
      return `<span class="mload">${V.av(u, 26)}<span><b>${e(u.name)}</b><small>${U.plural(rs.length, 'otwarte zlecenie', 'otwarte zlecenia', 'otwartych zleceń')}${late ? ` · <span class="late">${late} po terminie</span>` : ''}</small></span></span>`;
    }).join('');
    const free = S.data.mreqs.filter((r) => !r.assignee && open(r)).length;
    return `
      <div class="toolbar">
        <label class="chk ${f.mine ? 'on' : ''}"><input type="checkbox" data-filter="mk.mine" ${f.mine ? 'checked' : ''}>Moje (wykonuję lub zleciłem)</label>
        <select id="f-mk-who" class="inp" data-filter="mk.who"><option value="">Każdy w marketingu</option><option value="none" ${f.who === 'none' ? 'selected' : ''}>Nieprzydzielone</option>${mk.map((u) => `<option value="${u.id}" ${f.who === u.id ? 'selected' : ''}>${e(u.name)}</option>`).join('')}</select>
        <span class="muted small">${S.can('mkEdit') ? 'Przeciągnij kartę do innej kolumny. „Zakończone” i „Do poprawy” ustawia zlecający.' : 'Wizualizacja, prezentacja, ulotka, post – zamów tutaj zamiast mailem. Gotowy wynik wróci do Ciebie do akceptacji.'}</span>
        <span class="grow"></span>
        ${S.can('mkCreate') ? `<button class="btn btn-primary" data-act="modal" data-type="newMreq">${I('plus', 16)} Nowe zlecenie</button>` : ''}
      </div>
      <div class="mloads">${loads}${free ? `<span class="mload"><span class="av" style="--c:${C.cream};width:26px;height:26px">?</span><span><b>Nieprzydzielone</b><small>${U.plural(free, 'zlecenie', 'zlecenia', 'zleceń')}</small></span></span>` : ''}</div>
      <div class="board kboard">${cols}</div>`;
  };

  V.mCard = (r) => {
    const h = S.mHealth(r);
    const ord = S.orderByNr(r.ref);
    const drag = S.can('mkEdit') || S.canReviewMk(r);
    return `<div class="tcard" style="--c:${U.MK_TYPES[r.type] || C.yellow}" ${drag ? 'draggable="true"' : ''} data-drag-mk="${r.id}" data-act="modal" data-type="mreq" data-id="${r.id}">
      <div class="tc-top"><b>${e(r.id)}</b>${V.pill(r.type, U.MK_TYPES[r.type] || C.yellow)}<span class="grow"></span><span class="due ${h}" title="Termin">${U.fmtShort(r.expected)}</span></div>
      <div class="tc-desc">${r.priority === 'Wysoki' ? '<span class="prio">!</span>' : ''}${e(r.title)}</div>
      <div class="tc-meta"><span class="lang" title="Język">${e(r.lang)}</span>${r.ref ? `<span class="mono">${e(r.ref)}</span>` : ''}${ord && ord.bomb ? U.bomb(14) : ''}<span>od ${e(S.user(r.by).name)}</span></div>
      ${r.status === 'Do poprawy' && r.review ? `<div class="tc-note ret">${I('undo', 12)} ${e(r.review.note)}</div>` : ''}
      ${r.status === 'Do weryfikacji' ? `<div class="tc-note rev">${I('check', 12)} czeka na: ${e(S.user(r.by).name)}</div>` : ''}
      <div class="tc-foot">${r.assignee ? `${V.av(S.user(r.assignee), 22)}<span>${e(S.user(r.assignee).name.split(' ')[0])}</span>` : '<span class="muted">nieprzydzielone</span>'}
        <span class="grow"></span>${r.files.length ? `<span title="Pliki">${I('file', 12)} ${r.files.length}</span>` : ''}${r.comments.length ? `<span title="Komentarze">${I('chat', 12)} ${r.comments.length}</span>` : ''}</div>
    </div>`;
  };

  /* ---------- Kampanie i wydarzenia ---------- */
  // Wydarzenie oczami klienta (wersja EN dla klientów spoza Polski, jeśli jest)
  V.cEvent = (x, en) => {
    const d = U.parse(x.date);
    const c = U.EVENT_TYPES[x.type];
    const tr = en && x.en ? x.en : null;
    return `<div class="evmini"><span class="evdate" style="--c:${c};color:${U.textOn(c)}"><b>${d.getDate()}</b>${U.MONTHS_SHORT[d.getMonth()]}</span>
      <span><b>${e(tr ? tr.title : x.title)}</b><small>${e(tr ? tr.desc : x.desc)}</small>${en && !x.en ? '<small class="warnc">(brak wersji EN – klient widzi tekst po polsku)</small>' : ''}</span></div>`;
  };

  V.mkCampaigns = () => {
    const t = U.today();
    const me = S.me();
    const canE = S.can('events');
    const evs = S.data.events.slice().sort((a, b) => a.date.localeCompare(b.date));
    const up = evs.filter((x) => (x.end || x.date) >= t);
    const past = evs.filter((x) => (x.end || x.date) < t);
    const byMonth = {};
    up.forEach((x) => { const k = x.date.slice(0, 7); (byMonth[k] = byMonth[k] || []).push(x); });
    const evCard = (x) => {
      const d = U.parse(x.date);
      const c = U.EVENT_TYPES[x.type];
      const n = x.prep.length;
      const done = x.prep.filter((p) => p.done).length;
      const late = x.prep.filter((p) => !p.done && p.due < t).length;
      const next = x.prep.filter((p) => !p.done).sort((a, b) => a.due.localeCompare(b.due))[0];
      const pct = n ? Math.round((done / n) * 100) : 0;
      return `<div class="evcard mk" data-act="modal" data-type="event" data-id="${x.id}">
        <span class="evdate big" style="--c:${c};color:${U.textOn(c)}"><b>${d.getDate()}</b>${U.MONTHS_SHORT[d.getMonth()]}</span>
        <div class="ev-body"><div class="ev-top"><b>${e(x.title)}</b></div>
          <div class="ev-meta">${V.pill(x.type, c)}${V.pill(x.status, U.EVENT_STATUS[x.status] || C.purple)}<span>${x.end ? `${U.fmt(x.date)} – ${U.fmt(x.end)}` : U.fmt(x.date)}</span>${x.place ? `<span>· ${e(x.place)}</span>` : ''}</div>
          <div class="aud">${x.visible ? `${I('eye', 13)} <span>${audience(x)}</span>${x.en ? '<span class="lang">PL</span><span class="lang">EN</span>' : '<span class="lang">PL</span>'}` : `${I('lock', 13)} <span>tylko wewnętrzne</span>`}</div>
          ${S.needsEn(x) ? `<div class="enwarn">${I('globe', 13)} Brak wersji EN – klienci zagraniczni zobaczą tekst po polsku</div>` : ''}
          ${n ? `<div class="prepmini"><div class="meter" style="--c:${late ? C.red : C.green}"><i style="width:${pct}%"></i></div>
            <span class="small">Przygotowania <b>${done}/${n}</b>${late ? ` · <b class="late">${late} po terminie</b>` : ''}${next ? ` · następne: ${e(next.text)} (${e(S.prepWho(next))}, ${U.fmtShort(next.due)})` : ''}</span></div>` : ''}
        </div>
        <div class="ev-vis">${canE ? `<button class="vtoggle ${x.visible ? 'on' : ''}" data-act="toggleEvent" data-id="${x.id}" title="Przełącz widoczność dla klientów">${I(x.visible ? 'eye' : 'lock', 15)} ${x.visible ? 'Widoczne dla klientów' : 'Tylko wewnętrzne'}</button>` : ''}</div>
      </div>`;
    };
    const months = Object.entries(byMonth).map(([k, xs]) => `<div class="month-h">${U.MONTHS[Number(k.slice(5)) - 1]} ${k.slice(0, 4)}</div>${xs.map(evCard).join('')}`).join('');

    // Podgląd klienta wg kraju i typu
    const pv = UI.mkPrev;
    const seen = S.eventsFor(pv.country, pv.type);
    const preview = `<section class="card"><h3>${I('eye', 18)} Tak zobaczy to klient</h3>
      <div class="prevsel"><select class="inp" data-change="mkPrevC" aria-label="Kraj klienta">${Object.entries(U.COUNTRIES).map(([k, v]) => `<option value="${k}" ${pv.country === k ? 'selected' : ''}>${k} – ${e(v)}</option>`).join('')}</select>
        <select class="inp" data-change="mkPrevT" aria-label="Typ klienta">${opt(U.CLIENT_TYPES, pv.type)}</select></div>
      <div class="client-mini">${seen.map((x) => V.cEvent(x, pv.country !== 'PL')).join('') || V.empty('Nic nie jest skierowane do tego klienta.', 'calendar')}</div>
      <div class="hint">Klient widzi tylko to, co jest skierowane do jego kraju i typu. Klienci spoza Polski widzą wersję angielską.</div></section>`;

    // Przygotowania: marketing widzi wszystkie najbliższe, inni – swoje
    const items = S.prepAll().filter(({ p }) => !p.done && (canE ? p.due <= U.addDays(t, 7) : S.prepMine(p))).sort((a, b) => a.p.due.localeCompare(b.p.due));
    const more = items.length - 6;
    const prepCard = `<section class="card"><h3>${I('check', 18)} ${canE ? 'Przygotowania – najbliższy tydzień' : 'Twoje zadania w przygotowaniach'}</h3>
      ${items.slice(0, 6).map(({ ev, p }) => `<label class="preprow"><input type="checkbox" data-change="prepToggle" data-ev="${ev.id}" data-id="${p.id}" ${S.canPrep(p) ? '' : 'disabled'}>
        <span><b>${e(p.text)}</b><small>${e(ev.title)} · ${e(S.prepWho(p))}</small></span><span class="due ${dueCls(p.due)}">${U.fmtShort(p.due)}</span></label>`).join('') || V.empty(canE ? 'Nic pilnego w przygotowaniach.' : 'Marketing nie prosił Cię o nic w przygotowaniach.')}
      ${more > 0 ? `<div class="muted small pad">…i jeszcze ${U.plural(more, 'punkt', 'punkty', 'punktów')} – szczegóły w oknie każdego wydarzenia.</div>` : ''}</section>`;

    // Bank tematów do newslettera
    const nls = up.filter((x) => x.type === 'Newsletter');
    const topics = S.data.topics.slice().sort((a, b) => (a.eventId ? 1 : 0) - (b.eventId ? 1 : 0) || b.at.localeCompare(a.at));
    const topicCard = `<section class="card"><h3>${I('mail', 18)} Tematy do newslettera <span class="h-sub">zgłasza każdy dział</span></h3>
      <form class="topic-form" data-form="topic"><input id="topic-in" class="inp" name="text" required placeholder="np. nowy certyfikat, ciekawa realizacja, nowy produkt…"><button class="btn btn-primary btn-sm">Zgłoś</button></form>
      <ul class="topics">${topics.map((tp) => {
        const ev = tp.eventId ? S.event(tp.eventId) : null;
        return `<li><div class="grow"><b>${e(tp.text)}</b><small>${e(S.user(tp.by).name)} · ${U.fmt(tp.at)}</small></div>
          ${canE ? `<select class="inp xs" data-change="topicEvent" data-id="${tp.id}" aria-label="Wydanie newslettera"><option value="">— do wykorzystania —</option>${nls.map((x) => `<option value="${x.id}" ${tp.eventId === x.id ? 'selected' : ''}>${e(U.fmtShort(x.date))} ${e(x.title.slice(0, 28))}…</option>`).join('')}</select>`
            : ev ? V.pill(`w newsletterze ${U.fmtShort(ev.date)}`, C.gold) : '<span class="muted small">czeka</span>'}
          ${canE || tp.by === me.id ? `<button class="iconbtn sm" title="Usuń temat" data-act="topicDel" data-id="${tp.id}">${I('trash', 14)}</button>` : ''}</li>`;
      }).join('') || V.empty('Brak zgłoszonych tematów.', 'mail')}</ul></section>`;

    return `
      <div class="toolbar"><span class="muted">Kampanie, wydarzenia i komunikaty dla klientów. Każde ma listę przygotowań – działy dostają powiadomienia i przypomnienia o swoich punktach.</span><span class="grow"></span>
        ${canE ? `<button class="btn btn-primary" data-act="modal" data-type="newEvent">${I('plus', 16)} Nowe wydarzenie / komunikat</button>` : ''}</div>
      <div class="grid g-mk">
        <section class="card"><h3>${I('calendar', 18)} Nadchodzące</h3>${months || V.empty('Brak zaplanowanych wydarzeń.', 'calendar')}
          ${past.length ? `<details class="past"><summary>Minione (${past.length})</summary>${past.map(evCard).join('')}</details>` : ''}</section>
        <div class="stack">${prepCard}${preview}${topicCard}</div>
      </div>`;
  };

  /* ---------- Realizacje i referencje ---------- */
  V.mkShowcase = () => {
    const f = UI.filters.show;
    const all = S.data.orders.filter((o) => o.showcase).sort((a, b) => String(b.stageDates.zrealizowane || '').localeCompare(String(a.stageDates.zrealizowane || '')));
    const n = (k) => all.filter((o) => o.showcase.status === k).length;
    const seg = (k, label, cnt) => `<button class="seg ${f.status === k ? 'on' : ''}" data-act="showSet" data-v="${k}">${label} <b>${cnt}</b></button>`;
    const list = all.filter((o) => (!f.status || o.showcase.status === f.status) && (!f.letter || o.showcase.refLetter));
    const canM = S.can('events');
    const rows = list.map((o) => {
      const sc = o.showcase;
      const st = U.showStatus(sc.status);
      const asked = sc.status === 'asked' && sc.asked ? `<small class="${U.diff(U.today(), sc.asked.at) >= 10 ? 'late' : 'muted'}">prośba ${U.relDays(-U.diff(U.today(), sc.asked.at))}</small>` : '';
      return `<tr>
        <td class="nowrap">${V.nr(o)}<br><small class="muted">zakończone ${U.fmt(o.stageDates.zrealizowane)}</small></td>
        <td><b>${e(o.buyer)}</b><br><span class="muted small">${e(o.city)}, ${e(U.COUNTRIES[o.country] || o.country)} · ${e(S.clientType(o))}</span></td>
        <td class="small">${o.items.map((i) => `${i.qty}× ${e(i.name)}`).join(', ')}</td>
        <td class="r mono">${U.money(o.value)}</td>
        <td>${V.pill(st.name, st.c)}<br>${asked}</td>
        <td class="small">${sc.consent ? e(U.CONSENT[sc.consent]) : '<span class="muted">—</span>'}</td>
        <td class="nowrap">${sc.photos ? ext(sc.photos, 'Zdjęcia') : '<span class="muted">—</span>'}${sc.refLetter ? `<br>${ext(sc.refLetter, 'List ref.')}` : ''}</td>
        <td class="small">${sc.channels.map((c) => `<span class="chan">${e(c)}</span>`).join(' ') || '<span class="muted">—</span>'}</td>
        <td class="r"><button class="btn btn-ghost btn-sm" data-act="modal" data-type="showcase" data-id="${o.id}">${canM || S.canSales(o) ? 'Obsłuż' : 'Szczegóły'}</button></td></tr>`;
    }).join('');
    return `
      <div class="info-banner">${I('camera', 18)}<span>Gdy handlowiec oznaczy zamówienie jako zrealizowane, marketing dostaje sygnał. Zdjęcia i zgodę na publikację <b>zdobywa handlowiec od klienta</b> (gotowa treść prośby jest w oknie realizacji), a marketing publikuje i zaznacza gdzie. <b>Listy referencyjne</b> zbierają się tu do kolejnych przetargów.</span></div>
      <div class="toolbar"><div class="segs">${seg('', 'Wszystkie', all.length)}${U.SHOW_STATUS.map((s) => seg(s.k, s.name, n(s.k))).join('')}</div>
        <label class="chk ${f.letter ? 'on' : ''}"><input type="checkbox" data-filter="show.letter" ${f.letter ? 'checked' : ''}>${I('file', 14)} Z listem referencyjnym</label></div>
      <div class="card flush"><div class="tablewrap"><table class="tbl">
        <thead><tr><th>Zamówienie</th><th>Klient</th><th>Urządzenia</th><th class="r">Wartość</th><th>Status</th><th>Zgoda klienta</th><th>Pliki</th><th>Opublikowano</th><th></th></tr></thead>
        <tbody>${rows || `<tr><td colspan="9">${V.empty('Brak realizacji dla wybranych filtrów.', 'search')}</td></tr>`}</tbody></table></div></div>
      <div class="foot-note">Zdjęcia zostają na Dysku Google – panel trzyma link do folderu. Prosimy o zdjęcia bez rozpoznawalnych osób (RODO); dzieci tylko za pisemną zgodą opiekunów.</div>`;
  };

  // Treść prośby do klienta o zdjęcia i zgodę (handlowiec kopiuje do maila)
  V.showText = (o, lang) => {
    const me = S.me();
    const jst = S.clientType(o) === 'Samorząd (JST)';
    if (lang === 'en') {
      return [
        `Subject: Photos of the playground – ${o.city}`, '',
        'Dear Sir or Madam,', '',
        `Thank you for working with us on the playground in ${o.city} (order ${o.nr}).`,
        'We would be grateful for a few photos of the finished playground – ideally on a sunny day and without recognisable people.', '',
        'Please also let us know if we may show this project on our website and social media:',
        `– with the name ${o.buyer} and the location,`, '– or without naming the client.', '',
        'You can simply reply to this e-mail with the photos.', '',
        'Kind regards,', me.name, 'NOVUM',
      ].join('\n');
    }
    return [
      `Temat: Prośba o zdjęcia placu zabaw – ${o.city}`, '',
      'Dzień dobry,', '',
      `dziękujemy za współpracę przy realizacji placu zabaw w miejscowości ${o.city} (zamówienie ${o.nr}).`,
      'Bylibyśmy wdzięczni za kilka zdjęć gotowego placu – najlepiej w słoneczny dzień i bez rozpoznawalnych osób.', '',
      'Prosimy też o informację, czy możemy pokazać tę realizację na naszej stronie i w mediach społecznościowych:',
      `– z nazwą ${o.buyer} i miejscowością,`, '– czy bez podawania nazwy.', '',
      ...(jst ? ['Jeśli to możliwe, prosimy także o list referencyjny – pomaga nam w kolejnych przetargach.', ''] : []),
      'Zdjęcia można przesłać w odpowiedzi na tę wiadomość.', '',
      'Z pozdrowieniami', me.name, 'NOVUM',
    ].join('\n');
  };

  /* ---------- Materiały sprzedażowe ---------- */
  V.mkMaterials = () => {
    const f = UI.filters.mat;
    const q = f.q.trim().toLowerCase();
    const t = U.today();
    const canE = S.can('events');
    const all = S.data.materials.filter((m) => (!q || `${m.name} ${m.kind} ${m.note}`.toLowerCase().includes(q)) && (!f.kind || m.kind === f.kind) && (!f.lang || m.lang === f.lang || !m.lang));
    const latest = S.latestMats(all);
    const validity = (m) => {
      if (!m.validTo) return '<span class="muted">—</span>';
      const d = U.diff(m.validTo, t);
      if (d < 0) return `<span class="due late">nieważny od ${U.fmt(m.validTo)}</span>`;
      return `<span class="due ${d <= 45 ? 'soon' : 'done'}">ważny do ${U.fmt(m.validTo)}</span>`;
    };
    const groups = Object.keys(U.MAT_KINDS).map((kind) => {
      const li = (m) => (m.lang ? U.LANGS.indexOf(m.lang) : 99); // PL, EN, DE… a „bez tekstu” na końcu
      const ls = latest.filter((m) => m.kind === kind).sort((a, b) => a.name.localeCompare(b.name, 'pl') || li(a) - li(b));
      if (!ls.length) return '';
      const rows = ls.map((m) => {
        const older = all.filter((x) => S.matKey(x) === S.matKey(m) && x.id !== m.id).sort((a, b) => b.at.localeCompare(a.at));
        return `<tr><td><b>${e(m.name)}</b>${m.note ? `<br><small class="muted">${e(m.note)}</small>` : ''}
            ${older.length ? `<details class="older"><summary>${U.plural(older.length, 'starsza wersja', 'starsze wersje', 'starszych wersji')} – nie wysyłać</summary>${older.map((x) => `<div><s class="muted">${e(x.ver)}</s> ${ext(x.url, 'archiwum')} <span class="muted small">${U.fmt(x.at)}</span>${canE ? ` <button class="iconbtn sm" title="Usuń wpis" data-act="matDel" data-id="${x.id}">${I('trash', 13)}</button>` : ''}</div>`).join('')}</details>` : ''}</td>
          <td class="c">${m.lang ? `<span class="lang">${e(m.lang)}</span>` : '<span class="muted small">bez tekstu</span>'}</td>
          <td class="c"><span class="rev">${e(m.ver)}</span></td>
          <td>${validity(m)}</td>
          <td>${canE ? `<button class="vtoggle ${m.client ? 'on' : ''}" data-act="matClient" data-id="${m.id}" title="Przełącz widoczność w portalu klienta">${I(m.client ? 'eye' : 'lock', 14)} ${m.client ? 'Dla klientów' : 'Wewnętrzny'}</button>` : `<span class="vtoggle ${m.client ? 'on' : ''}">${I(m.client ? 'eye' : 'lock', 14)} ${m.client ? 'Dla klientów' : 'Wewnętrzny'}</span>`}</td>
          <td class="small nowrap">${U.fmt(m.at)}<br><span class="muted">${e(S.user(m.by).name)}</span></td>
          <td class="r nowrap">${ext(m.url, 'Otwórz')}${canE ? ` <button class="btn btn-ghost btn-sm" data-act="modal" data-type="mat" data-id="${m.id}" title="Dodaj nową wersję – poprzednia trafi do archiwum">${I('plus', 13)} Nowa wersja</button> <button class="iconbtn sm" title="Usuń wpis (plik na Dysku zostaje)" data-act="matDel" data-id="${m.id}">${I('trash', 14)}</button>` : ''}</td></tr>`;
      }).join('');
      return `<section class="card flush libgroup"><h3 class="padh">${V.pill(kind, U.MAT_KINDS[kind])} <span class="h-sub">${U.plural(ls.length, 'materiał', 'materiały', 'materiałów')}</span></h3>
        <div class="tablewrap"><table class="tbl"><thead><tr><th>Nazwa</th><th class="c">Język</th><th class="c">Wersja</th><th>Ważność</th><th>Widoczność</th><th>Aktualizacja</th><th></th></tr></thead><tbody>${rows}</tbody></table></div></section>`;
    }).join('');
    return `
      <div class="info-banner">${I('file', 18)}<span>Jedno miejsce na katalogi, cenniki i prezentacje. Na liście jest zawsze <b>aktualna wersja</b>, starsze są schowane i oznaczone „nie wysyłać”. Po dodaniu nowej wersji sprzedaż i serwis dostają powiadomienie. Pliki zostają na <b>Dysku Google</b>.</span></div>
      <div class="toolbar">
        <label class="field-search">${I('search', 16)}<input id="f-mat-q" data-filter="mat.q" value="${e(f.q)}" placeholder="Nazwa materiału…"></label>
        <select id="f-mat-kind" class="inp" data-filter="mat.kind"><option value="">Każdy rodzaj</option>${Object.keys(U.MAT_KINDS).map((k) => `<option ${f.kind === k ? 'selected' : ''}>${k}</option>`).join('')}</select>
        <select id="f-mat-lang" class="inp" data-filter="mat.lang"><option value="">Każdy język</option>${U.LANGS.map((k) => `<option ${f.lang === k ? 'selected' : ''}>${k}</option>`).join('')}</select>
        <span class="grow"></span>
        ${canE ? `<button class="btn btn-primary" data-act="modal" data-type="mat">${I('plus', 16)} Dodaj materiał</button>` : ''}
      </div>
      ${groups || V.empty('Brak materiałów dla wybranych filtrów.', 'search')}`;
  };

  /* ---------- Karta zamówienia: sekcja Marketing ---------- */
  V.orderMk = (o) => {
    const rs = S.mreqsFor(o);
    const sc = o.showcase;
    const list = rs.map((r) => `<a class="trow" href="#/marketing/${r.id}"><b>${e(r.id)}</b><span>${e(r.type)} – ${e(r.title)}</span>${V.mPill(r)}</a>`).join('');
    let show = '';
    if (sc) {
      const st = U.showStatus(sc.status);
      const mine = o.by === S.me().id && sc.status === 'asked';
      show = `<div class="showbox ${mine ? 'hot' : ''}">${I('camera', 18)}<div class="grow"><b>Realizacja: ${e(st.name)}</b>
        <small>${mine ? 'Marketing prosi o zdjęcia i zgodę klienta – skopiuj gotową treść prośby. ' : ''}${sc.consent ? e(U.CONSENT[sc.consent]) : 'zgoda klienta: brak informacji'}${sc.channels.length ? ` · opublikowano: ${sc.channels.map(e).join(', ')}` : ''}</small>
        <div class="showlinks">${sc.photos ? ext(sc.photos, 'Zdjęcia') : ''}${sc.refLetter ? ext(sc.refLetter, 'List referencyjny') : ''}</div></div>
        <button class="btn btn-ghost btn-sm" data-act="modal" data-type="showcase" data-id="${o.id}">${I('camera', 14)} Zdjęcia i referencje</button></div>`;
    }
    return `<section class="card dept-card" style="--c:${C.red}"><h3>${I('megaphone', 18)} Marketing</h3>${show}
      ${list || (sc ? '' : V.empty('Brak zleceń dla marketingu.', 'megaphone'))}
      ${S.can('mkCreate') ? `<button class="btn btn-ghost btn-sm" data-act="modal" data-type="newMreq" data-ref="${e(o.nr)}">${I('plus', 14)} Zleć marketingowi</button>` : ''}</section>`;
  };

  /* ================= Okna dialogowe ================= */
  const X = {};

  X.newMreq = (m) => {
    const mk = S.deptUsers('marketing');
    return {
      title: 'Nowe zlecenie dla marketingu',
      body: `<form class="fg" data-form="newMreq">
        <label>Co przygotować<select class="inp" name="type">${opt(Object.keys(U.MK_TYPES), 'Wizualizacja')}</select></label>
        <label>Priorytet<select class="inp" name="priority">${opt(Object.keys(U.PRIORITY), 'Normalny')}</select></label>
        <label class="full">Tytuł<input class="inp" name="title" required autofocus placeholder="np. Wizualizacja do przetargu – Gmina Słoneczna Polana"></label>
        <label class="full">Opis – co ma powstać, format, gdzie trafi<textarea class="inp" name="desc" rows="3" placeholder="np. 2 widoki, podkład z mapy działki w załączniku, strefy bezpieczeństwa"></textarea></label>
        <label>Nr zamówienia, oferty lub przetargu<input class="inp" name="ref" list="ordernrs-mk" value="${e(m.ref || '')}"><datalist id="ordernrs-mk">${S.data.orders.map((x) => `<option value="${e(x.nr)}">`).join('')}</datalist></label>
        <label>Język<select class="inp" name="lang">${opt(U.LANGS, 'PL')}</select></label>
        <label>Termin<input class="inp" type="date" name="expected" value="${U.addDays(U.today(), 7)}" required></label>
        <label>Wykonawca<select class="inp" name="assignee"><option value="">Marketing przydzieli</option>${mk.map((u) => `<option value="${u.id}">${e(u.name)} – ${e(u.title)}</option>`).join('')}</select></label>
        <div class="note full">${I('bell', 14)} Zamiast maila: marketing dostanie powiadomienie, a 2 dni przed terminem przypomnienie. Gotowy plik wróci do Ciebie do akceptacji.</div>
        ${foot('Zleć')}</form>`,
    };
  };

  X.mreq = (m) => {
    const r = S.mreq(m.id);
    if (!r) return { title: 'Zlecenie', body: V.empty('Nie znaleziono zlecenia') };
    const h = S.mHealth(r);
    const d = S.mDays(r);
    const ord = S.orderByNr(r.ref);
    const mk = S.deptUsers('marketing');
    const canE = S.can('mkEdit');
    const canR = S.canReviewMk(r);
    const rv = r.review;
    let banner = '';
    if (r.status === 'Do weryfikacji' && rv) {
      banner += `<div class="revbox">${I('check', 18)}<div><b>Wynik czeka na akceptację: ${e(S.user(r.by).name)}</b><small>${rv.note ? `„${e(rv.note)}” · ` : ''}przekazał(a) ${e(S.user(rv.by).name)}, ${U.fmtDT(rv.at)}</small></div>
        ${canR ? `<span class="grow"></span><button class="btn btn-ghost btn-sm" data-act="modal" data-type="mRet" data-id="${r.id}">${I('undo', 14)} Zwróć do poprawki</button><button class="btn btn-primary btn-sm" data-act="modal" data-type="mAccept" data-id="${r.id}">${I('check', 14)} Akceptuj</button>` : ''}</div>`;
    }
    if (r.status === 'Do poprawy' && rv) banner += `<div class="warnbox">${I('undo', 18)}<span><b>Zwrócone do poprawki</b> przez ${e(S.user(rv.by).name)} (${U.fmtDT(rv.at)}): „${e(rv.note)}”</span></div>`;
    if (r.status === 'Zakończone' && rv) banner += `<div class="note">${I('check', 14)} Zaakceptowane – ${e(S.user(rv.by).name)}, ${U.fmtDT(rv.at)}${rv.note ? `: „${e(rv.note)}”` : ''}.</div>`;
    const editable = ['Nowe', 'W toku', 'Do poprawy'].includes(r.status);
    const statusOpts = [...new Set(['Nowe', 'W toku', r.status])].filter((s) => ['Nowe', 'W toku', 'Do poprawy'].includes(s));
    const edit = canE && editable
      ? `<form class="fg edit3" data-form="mreqEdit" data-id="${r.id}">
          <label>Status<select class="inp" name="status">${opt(statusOpts, r.status)}</select></label>
          <label>Wykonawca<select class="inp" name="assignee"><option value="">— nieprzydzielone —</option>${mk.map((u) => `<option value="${u.id}" ${u.id === r.assignee ? 'selected' : ''}>${e(u.name)}</option>`).join('')}</select></label>
          <div class="mf"><button class="btn btn-ghost btn-sm">Zapisz</button></div>
          <div class="mf full"><button type="button" class="btn btn-primary btn-sm" data-act="modal" data-type="mSubmit" data-id="${r.id}">${I('check', 14)} Przekaż do akceptacji</button></div></form>`
      : canE || !editable ? '' : `<div class="note">${I('lock', 14)} Status i wykonawcę zmienia marketing. Ty akceptujesz wynik, gdy zlecenie trafi „Do akceptacji”.</div>`;
    const files = r.files.map((x) => `<li>${I('file', 14)} <b>${e(x.name)}</b> ${ext(x.url, 'Otwórz')} <span class="muted small">${e(S.user(x.by).name)}, ${U.fmtDT(x.at)}</span>${canE ? `<button class="iconbtn sm" title="Usuń link" data-act="mFileDel" data-id="${r.id}" data-fid="${x.id}">${I('trash', 13)}</button>` : ''}</li>`).join('');
    const addFile = canE || canR
      ? `<details class="addfile" ${r.files.length ? '' : 'open'}><summary>${I('plus', 14)} Dodaj link do pliku</summary>
          <form class="fg" data-form="mFile" data-id="${r.id}">
            <label>Nazwa pliku<input class="inp" name="name" required placeholder="np. Wizualizacja – widok 1.pdf"></label>
            <label>Link z Dysku Google<input class="inp" type="url" name="url" required placeholder="https://drive.google.com/…"></label>
            <div class="mf full"><span class="grow"></span><button class="btn btn-primary btn-sm">Dodaj</button></div></form></details>`
      : '';
    const cm = r.comments.map((c) => `<div class="cmt">${V.av(S.user(c.by), 28)}<div><div class="cmt-h"><b>${e(S.user(c.by).name)}</b> <small>${U.fmtDT(c.at)}</small></div><div>${e(c.text)}</div></div></div>`).join('') || '<div class="muted small pad">Brak komentarzy.</div>';
    const hist = r.history.slice().reverse().map((x) => `<li><span class="hdot" style="--c:${U.DEPTS[S.user(x.by).dept].c}"></span><div><b>${e(x.text)}</b><small>${e(S.user(x.by).name)} · ${U.fmtDT(x.at)}</small></div></li>`).join('');
    return {
      wide: true,
      title: `${e(r.id)} ${V.mPill(r)}`,
      body: `${banner}
        <div class="task-desc">${r.priority === 'Wysoki' ? '<span class="prio">!</span>' : ''}${e(r.title)}${r.desc ? `<div class="small muted mdesc">${e(r.desc)}</div>` : ''}</div>
        <div class="kvs three">
          ${V.kv('Co przygotować', V.pill(r.type, U.MK_TYPES[r.type] || C.yellow))}${V.kv('Język', `<span class="lang">${e(r.lang)}</span>`)}
          ${V.kv('Nr zamówienia / oferty', ord ? `<a class="nr" href="#/zamowienie/${ord.id}" data-act="closeAndGo" data-href="#/zamowienie/${ord.id}">${e(r.ref)}</a>` : e(r.ref || '—'))}
          ${V.kv('Zlecający', `${e(S.user(r.by).name)} <span class="muted">(${e(U.DEPTS[S.user(r.by).dept].name)})</span>`)}${V.kv('Data zlecenia', U.fmt(r.created))}
          ${V.kv('Termin', `<span class="due ${h}">${U.fmt(r.expected)}</span> ${r.status !== 'Zakończone' ? `<span class="muted small">(${U.relDays(d)})</span>` : ''}`)}
          ${V.kv('Priorytet', V.pill(r.priority, U.PRIORITY[r.priority]))}${V.kv('Wykonawca', r.assignee ? e(S.user(r.assignee).name) : '<span class="muted">nieprzydzielone</span>')}
        </div>
        ${edit}
        <h4>${I('file', 16)} Pliki (linki z Dysku Google)</h4>
        ${files ? `<ul class="files">${files}</ul>` : '<div class="muted small pad">Brak plików – marketing doda link do projektu.</div>'}
        ${addFile}
        <div class="grid g2">
          <div><h4>${I('chat', 16)} Komentarze</h4><div class="cmts">${cm}</div>
            <form class="cmt-form" data-form="mComment" data-id="${r.id}"><textarea class="inp" name="text" rows="2" placeholder="Pytanie, uwaga…" required></textarea>
            <div class="cmt-actions"><span class="muted small">Powiadomi ${S.me().id === r.by ? 'wykonawcę' : 'zlecającego'}</span><button class="btn btn-primary btn-sm">Dodaj</button></div></form></div>
          <div><h4>${I('clock', 16)} Historia</h4><ul class="hist">${hist}</ul></div>
        </div>`,
    };
  };
  X.mSubmit = (m) => {
    const r = S.mreq(m.id);
    return {
      title: `Przekaż do akceptacji – ${e(r.id)}`,
      body: `<div class="task-desc">${e(r.title)}</div>
        <form class="fg" data-form="mSubmit" data-id="${r.id}">
          <label class="full">Krótko o wyniku (zobaczy zlecający)<textarea class="inp" name="note" rows="2" autofocus placeholder="np. dwie wersje kolorystyczne, PDF do druku i PNG do maila"></textarea></label>
          <div class="full small">${r.files.length ? `${I('file', 14)} Załączone pliki: ${r.files.map((x) => e(x.name)).join(', ')}` : `${I('alert', 14)} Zlecenie nie ma jeszcze pliku – możesz dodać link poniżej.`}</div>
          <label>Link do pliku (opcjonalnie)<input class="inp" type="url" name="url" placeholder="https://drive.google.com/…"></label>
          <label>Nazwa pliku<input class="inp" name="name" placeholder="${e(r.type)} – ${e(r.id)}"></label>
          <div class="note full">${I('bell', 14)} ${e(S.user(r.by).name)} dostanie powiadomienie i zaakceptuje wynik albo zwróci go do poprawki.</div>
          ${foot('Przekaż')}</form>`,
    };
  };
  X.mAccept = (m) => {
    const r = S.mreq(m.id);
    return {
      title: `Akceptacja – ${e(r.id)}`,
      body: `<div class="task-desc">${e(r.title)}</div>
        <form class="fg" data-form="mAccept" data-id="${r.id}">
          <label class="full">Komentarz (opcjonalnie)<input class="inp" name="note" autofocus></label>
          ${foot('Akceptuj')}</form>`,
    };
  };
  X.mRet = (m) => {
    const r = S.mreq(m.id);
    return {
      title: `Zwróć do poprawki – ${e(r.id)}`,
      body: `<div class="task-desc">${e(r.title)}</div>
        <form class="fg" data-form="mRet" data-id="${r.id}">
          <label class="full">Co trzeba poprawić?<textarea class="inp" name="note" rows="3" required autofocus></textarea></label>
          <div class="note full">${I('bell', 14)} ${r.assignee ? e(S.user(r.assignee).name) : 'Marketing'} dostanie powiadomienie, a zlecenie wróci do kolumny „Do poprawy”.</div>
          ${foot('Zwróć')}</form>`,
    };
  };

  // Pola wydarzenia (nowe i edycja)
  const eventFields = (x) => `
      <label class="full">Tytuł<input class="inp" name="title" value="${e(x.title || '')}" required ${x.id ? '' : 'autofocus'}></label>
      <label>Typ<select class="inp" name="type">${opt(Object.keys(U.EVENT_TYPES), x.type || 'Wydarzenie')}</select></label>
      <label>Status<select class="inp" name="status">${opt(Object.keys(U.EVENT_STATUS), x.status || 'Planowane')}</select></label>
      <label>Data<input class="inp" type="date" name="date" value="${x.date || U.addDays(U.today(), 30)}" required></label>
      <label>Data końca (opcjonalnie)<input class="inp" type="date" name="end" value="${x.end || ''}"></label>
      <label class="full">Miejsce<input class="inp" name="place" value="${e(x.place || '')}" placeholder="online / Szczytno / e-mail…"></label>
      <label class="full">Opis<textarea class="inp" name="desc" rows="2">${e(x.desc || '')}</textarea></label>
      <label class="full chkline"><input type="checkbox" name="visible" ${x.visible !== false ? 'checked' : ''}> ${I('eye', 16)} Widoczne dla klientów w ich portalu</label>
      <div class="full"><div class="small"><b>Kraje klientów</b> <span class="muted">– nic nie zaznaczone = wszystkie kraje</span></div>${chips('countries', Object.keys(U.COUNTRIES), x.countries || [])}</div>
      <div class="full"><div class="small"><b>Typ klienta</b> <span class="muted">– nic nie zaznaczone = wszyscy</span></div>${chips('segments', U.CLIENT_TYPES, x.segments || [])}</div>
      <label>Tytuł po angielsku<input class="inp" name="enTitle" value="${e(x.en ? x.en.title : '')}" placeholder="dla klientów spoza Polski"></label>
      <label>Opis po angielsku<input class="inp" name="enDesc" value="${e(x.en ? x.en.desc : '')}"></label>`;

  X.newEvent = () => ({
    title: 'Nowe wydarzenie / komunikat',
    wide: true,
    body: `<form class="fg" data-form="newEvent">${eventFields({})}
      <label class="full">Lista przygotowań z szablonu<select class="inp" name="tpl"><option value="">Bez listy – dodam punkty sam</option>${Object.entries(U.PREP_TEMPLATES).map(([k, v]) => `<option value="${k}">${e(k)} – ${v.map((p) => p[0].toLowerCase()).slice(0, 3).join(', ')}…</option>`).join('')}</select></label>
      <div class="note full">${I('bell', 14)} Działy z listy przygotowań dostaną powiadomienie ze swoimi punktami i terminami (liczonymi od daty wydarzenia), a 2 dni przed terminem przypomnienie. Terminy zmienisz w oknie wydarzenia.</div>
      ${foot('Dodaj')}</form>`,
  });

  X.event = (m) => {
    const x = S.event(m.id);
    if (!x) return { title: 'Wydarzenie', body: V.empty('Nie znaleziono wydarzenia') };
    const canE = S.can('events');
    const t = U.today();
    const c = U.EVENT_TYPES[x.type];
    const rows = x.prep.slice().sort((a, b) => a.due.localeCompare(b.due)).map((p) => `<tr class="${p.done ? 'pdone' : ''}">
        <td><input type="checkbox" data-change="prepToggle" data-ev="${x.id}" data-id="${p.id}" ${p.done ? 'checked' : ''} ${S.canPrep(p) ? '' : 'disabled'} aria-label="Gotowe: ${e(p.text)}"></td>
        <td><b>${e(p.text)}</b></td><td class="small">${e(S.prepWho(p))}</td>
        <td><span class="due ${dueCls(p.due, p.done)}">${U.fmt(p.due)}</span></td>
        <td class="small muted">${p.done ? `${e(S.user(p.done.by).name)}, ${U.fmtDT(p.done.at)}` : U.relDays(U.diff(p.due, t))}</td>
        <td>${canE ? `<button class="iconbtn sm" title="Usuń punkt" data-act="prepDel" data-ev="${x.id}" data-id="${p.id}">${I('trash', 13)}</button>` : ''}</td></tr>`).join('');
    const tps = S.data.topics.filter((tp) => tp.eventId === x.id);
    const info = canE
      ? `<form class="fg" data-form="eventEdit" data-id="${x.id}">${eventFields(x)}
          <div class="mf full"><button type="button" class="btn btn-ghost btn-sm" data-act="delEvent" data-id="${x.id}">${I('trash', 14)} Usuń wydarzenie</button><span class="grow"></span><button class="btn btn-primary btn-sm">Zapisz zmiany</button></div></form>`
      : `<div class="kvs two">${V.kv('Termin', x.end ? `${U.fmt(x.date)} – ${U.fmt(x.end)}` : U.fmt(x.date))}${V.kv('Miejsce', e(x.place || '—'))}
          ${V.kv('Dla kogo', x.visible ? audience(x) : 'tylko wewnętrzne')}${V.kv('Status', e(x.status))}</div><p>${e(x.desc)}</p>`;
    return {
      wide: true,
      title: `${e(x.title)} ${V.pill(x.type, c)}`,
      body: `${S.needsEn(x) ? `<div class="warnbox">${I('globe', 18)}<span><b>Brak wersji EN.</b> Wydarzenie jest widoczne dla klientów spoza Polski – zobaczą tekst po polsku.</span></div>` : ''}
        <h4>${I('check', 16)} Przygotowania <span class="h-sub">${x.prep.filter((p) => p.done).length}/${x.prep.length} gotowe · każdy odhacza swoje punkty</span></h4>
        ${rows ? `<div class="tablewrap"><table class="tbl mini preptbl"><thead><tr><th></th><th>Co</th><th>Kto</th><th>Termin</th><th>Stan</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>` : '<div class="muted small pad">Brak punktów przygotowań.</div>'}
        ${canE ? `<form class="fg prepadd" data-form="prepAdd" data-id="${x.id}">
            <label>Co<input class="inp" name="text" required placeholder="np. urządzenie na stoisko"></label>
            <label>Kto<select class="inp" name="to">${whoOpts('dept:sprzedaz')}</select></label>
            <label>Termin<input class="inp" type="date" name="due" value="${U.min(U.addDays(t, 7), x.date)}" required></label>
            <div class="mf"><button class="btn btn-primary btn-sm">${I('plus', 14)} Dodaj punkt</button></div></form>` : ''}
        ${x.type === 'Newsletter' ? `<h4>${I('mail', 16)} Tematy w tym wydaniu</h4>${tps.length ? `<ul class="plain">${tps.map((tp) => `<li>${e(tp.text)} <span class="muted small">– ${e(S.user(tp.by).name)}</span></li>`).join('')}</ul>` : '<div class="muted small pad">Przypisz tematy z banku tematów (zakładka Kampanie).</div>'}` : ''}
        <h4>${I('edit', 16)} Szczegóły</h4>${info}`,
    };
  };

  X.showcase = (m) => {
    const o = S.order(m.id);
    const sc = o.showcase;
    const canM = S.can('events');
    const canS = S.canSales(o);
    const lang = UI.showLang || (o.country === 'PL' ? 'pl' : 'en');
    const st = U.showStatus(sc.status);
    const steps = ['todo', 'asked', 'photos', 'published'];
    const si = steps.indexOf(sc.status);
    const txt = V.showText(o, lang);
    const [subj, ...rest] = txt.split('\n');
    const mailto = `mailto:?subject=${encodeURIComponent(subj.replace(/^(Temat|Subject): /, ''))}&body=${encodeURIComponent(rest.join('\n').trim())}`;
    return {
      wide: true,
      title: `Realizacja – ${e(o.nr)} ${V.pill(st.name, st.c)}`,
      body: `<div class="ctxbox"><div><small>Klient</small><b>${e(o.buyer)}</b></div><div><small>Miejsce</small><b>${e(o.city)}, ${e(U.COUNTRIES[o.country] || o.country)}</b></div>
          <div><small>Typ klienta</small><b>${e(S.clientType(o))}</b></div><div><small>Zakończone</small><b>${U.fmt(o.stageDates.zrealizowane)}</b></div><div><small>Handlowiec</small><b>${e(S.user(o.by).name)}</b></div></div>
        ${sc.status !== 'skip' ? `<div class="psteps s4">${steps.map((k, i) => `<div class="pst ${i < si || (i === si && k === 'published') ? 'ok' : i === si ? 'cur' : ''}"><span>${i < si || (i === si && k === 'published') ? I('check', 12) : i + 1}</span>${e(U.showStatus(k).name)}</div>`).join('')}</div>` : ''}
        ${canM && sc.status === 'todo' ? `<div class="revbox">${I('camera', 18)}<div><b>Nowa realizacja – poprosić o zdjęcia?</b><small>Handlowiec (${e(S.user(o.by).name)}) dostanie powiadomienie z gotową treścią prośby do klienta.</small></div><span class="grow"></span><button class="btn btn-primary btn-sm" data-act="showAsk" data-id="${o.id}">${I('mail', 14)} Poproś handlowca</button></div>` : ''}
        ${sc.asked ? `<div class="note">${I('mail', 14)} Prośba do handlowca: ${e(S.user(sc.asked.by).name)}, ${U.fmtDT(sc.asked.at)}.</div>` : ''}
        ${canM || canS ? `<h4>${I('mail', 16)} Prośba do klienta <span class="h-sub">skopiuj do maila – zdjęcia i zgodę zdobywa handlowiec</span></h4>
          <div class="segs sm"><button class="seg ${lang === 'pl' ? 'on' : ''}" data-act="showLang" data-v="pl">Polski</button><button class="seg ${lang === 'en' ? 'on' : ''}" data-act="showLang" data-v="en">English</button></div>
          <textarea id="reqText" class="inp reqtext" rows="10" aria-label="Treść prośby do klienta">${e(txt)}</textarea>
          <div class="btnrow"><button class="btn btn-ghost btn-sm" data-act="reqCopy">${I('copy', 14)} Kopiuj treść</button><a class="btn btn-ghost btn-sm" href="${e(mailto)}">${I('mail', 14)} Otwórz w programie pocztowym</a></div>` : ''}
        <h4>${I('camera', 16)} Zdjęcia, zgoda i referencje</h4>
        ${canM || canS ? `<form class="fg" data-form="showcase" data-id="${o.id}">
            <label>Folder ze zdjęciami (Dysk Google)<input class="inp" type="url" name="photos" value="${e(sc.photos)}" placeholder="https://drive.google.com/…"></label>
            <label>Zgoda klienta<select class="inp" name="consent"><option value="">— brak informacji —</option>${Object.entries(U.CONSENT).map(([k, v]) => `<option value="${k}" ${sc.consent === k ? 'selected' : ''}>${e(v)}</option>`).join('')}</select></label>
            <label class="full">List referencyjny – skan (do przetargów)<input class="inp" type="url" name="refLetter" value="${e(sc.refLetter)}" placeholder="https://drive.google.com/…"></label>
            <div class="full"><div class="small"><b>Gdzie opublikowano</b>${canM ? '' : ' <span class="muted">– zaznacza marketing</span>'}</div>${canM ? chips('channels', U.CHANNELS, sc.channels) : `<div class="showlinks">${sc.channels.map((c) => `<span class="chan">${e(c)}</span>`).join(' ') || '<span class="muted small">jeszcze nigdzie</span>'}</div>`}</div>
            <label class="full">Notatka<input class="inp" name="note" value="${e(sc.note || '')}" placeholder="np. zdjęcia od Wydziału Inwestycji, 14 szt."></label>
            ${canM ? `<label class="full chkline"><input type="checkbox" name="skip" ${sc.status === 'skip' && sc.consent !== 'none' ? 'checked' : ''}> Pomijamy tę realizację (nie nadaje się do publikacji)</label>` : ''}
            ${foot('Zapisz')}</form>`
        : `<div class="kvs two">${V.kv('Zgoda klienta', sc.consent ? e(U.CONSENT[sc.consent]) : '—')}${V.kv('Opublikowano', sc.channels.map(e).join(', ') || '—')}</div>
           <div class="showlinks">${sc.photos ? ext(sc.photos, 'Zdjęcia') : ''}${sc.refLetter ? ext(sc.refLetter, 'List referencyjny') : ''}</div>`}`,
    };
  };

  X.mat = (m) => {
    const base = m.id ? S.data.materials.find((x) => x.id === m.id) : null;
    const d = base || { kind: 'Katalog', name: '', lang: 'PL', client: true };
    return {
      title: base ? `Nowa wersja – ${e(base.name)}${base.lang ? ` (${e(base.lang)})` : ''}` : 'Nowy materiał sprzedażowy',
      body: `<form class="fg" data-form="mat">
        <label>Rodzaj<select class="inp" name="kind">${opt(Object.keys(U.MAT_KINDS), d.kind)}</select></label>
        <label>Język<select class="inp" name="lang"><option value="" ${d.lang === '' ? 'selected' : ''}>bez tekstu (zdjęcia, logo)</option>${U.LANGS.map((k) => `<option ${d.lang === k ? 'selected' : ''}>${k}</option>`).join('')}</select></label>
        <label class="full">Nazwa<input class="inp" name="name" value="${e(d.name)}" required ${base ? '' : 'autofocus'} placeholder="np. Katalog główny"></label>
        <label>Wersja<input class="inp" name="ver" required ${base ? 'autofocus' : ''} placeholder="${base ? `poprzednia: ${e(base.ver)}` : 'np. 2027'}"></label>
        <label>Ważny do (cenniki)<input class="inp" type="date" name="validTo"></label>
        <label class="full">Link z Dysku Google<input class="inp" type="url" name="url" required placeholder="https://drive.google.com/…"></label>
        <label class="full">Notatka<input class="inp" name="note" value="${e(base ? base.note : '')}"></label>
        <label class="full chkline"><input type="checkbox" name="client" ${d.client ? 'checked' : ''}> ${I('eye', 15)} Może trafić do portalu klienta (katalog, ulotka, prezentacja)</label>
        <div class="note full">${I('bell', 14)} ${base ? 'Poprzednia wersja trafi do archiwum z oznaczeniem „nie wysyłać”. ' : ''}Sprzedaż i serwis dostaną powiadomienie.</div>
        ${foot('Dodaj')}</form>`,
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
