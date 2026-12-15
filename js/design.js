/* Panel NOVUM – dział konstrukcyjny: tablica zadań, obciążenie, akceptacja, biblioteka dokumentacji, blokady produkcji */
(function () {
  const e = U.esc;
  const I = U.icon;
  const C = U.C;
  const opt = (arr, cur) => arr.map((x) => `<option ${x === cur ? 'selected' : ''}>${e(x)}</option>`).join('');
  const KIND_FOR = { Wycena: 'Wycena', 'Karta techniczna': 'Karta techniczna', Instrukcja: 'Instrukcja', Dokumentacja: 'Dokumentacja', Rysunek: 'Rysunek' };
  const docLink = (d, label) => `<a class="doclink" href="${e(U.safeUrl(d.url))}" target="_blank" rel="noopener noreferrer" title="Otwórz na Dysku Google">${I('ext', 13)} ${label}</a>`;
  const level = (pct) => (pct > 100 ? { c: C.red, t: 'przeciążenie' } : pct >= 85 ? { c: C.gold, t: 'blisko limitu' } : { c: C.green, t: 'w normie' });

  /* ---------- Blokady produkcji i dokumenty na karcie zamówienia ---------- */
  V.blockWarn = (o) => {
    const ts = S.blockingTasks(o);
    if (!ts.length) return '';
    return `<div class="blkbox">${I('ban', 18)}<div><b>Czeka na dział konstrukcyjny</b>
      ${ts.map((t) => `<a href="#/zadania/${t.id}">${e(t.id)}</a> – ${e(t.todo)}: ${e(t.desc)} <span class="muted small">(${e(t.status)}, termin ${U.fmt(t.expected)}${t.assignee ? ', ' + e(S.user(t.assignee).name) : ''})</span>`).join('<br>')}</div></div>`;
  };
  V.blockBadge = (o) => {
    const ts = S.blockingTasks(o);
    return ts.length ? `<div class="noreason">${I('ban', 13)} czeka na ${ts.map((t) => e(t.id)).join(', ')}</div>` : '';
  };
  V.itemDocs = (o) => {
    const docs = S.docsForCodes(o.items.map((i) => i.code).filter(Boolean));
    if (!docs.length) return '';
    return `<div class="itemdocs"><span class="muted small">${I('file', 13)} Dokumentacja pozycji:</span>
      ${docs.map((d) => docLink(d, `${e(d.code)} – ${e(d.kind)} rev ${e(d.ver)}`)).join('')}</div>`;
  };

  /* ---------- Strona działu: zakładki ---------- */
  V.taskTabs = (cur) => `<nav class="tabs">
      <a href="#/zadania" class="${cur === 'board' ? 'on' : ''}">${I('layers', 16)} Tablica i obciążenie</a>
      <a href="#/zadania/lista" class="${cur === 'list' ? 'on' : ''}">${I('list', 16)} Lista zadań</a>
      <a href="#/zadania/biblioteka" class="${cur === 'lib' ? 'on' : ''}">${I('file', 16)} Biblioteka dokumentacji</a></nav>`;

  V.tasksPage = (sub) => {
    if (sub === 'lista') return V.taskTabs('list') + V.tasks();
    if (sub === 'biblioteka') return V.taskTabs('lib') + V.library();
    return V.taskTabs('board') + V.kLoadPanel() + V.taskBoard();
  };

  /* ---------- Obciążenie konstruktorów ---------- */
  V.kLoadPanel = () => {
    const cw = U.curWeek();
    const cap = S.kCapacity();
    const people = [...S.deptUsers('konstrukcja'), { id: null, name: 'Nieprzydzielone', dept: 'konstrukcja' }];
    const later = (uid) => S.data.tasks.filter((t) => ['Nowe', 'W toku', 'Do poprawy'].includes(t.status) && (uid === null ? !t.assignee : t.assignee === uid) && S.taskWeek(t) > cw + 1);
    const cell = (uid, w) => {
      const l = S.kLoad(uid, w);
      if (uid === null) return `<div class="kcell"><b>${U.num(l.h)} h</b><span class="muted small">${U.plural(l.ts.length, 'zadanie', 'zadania', 'zadań')} do przydzielenia</span>${chips(l.ts)}</div>`;
      const pct = Math.round((l.h / cap) * 100);
      const lv = level(pct);
      return `<div class="kcell"><div class="meter" style="--c:${lv.c}" title="${pct}% – ${lv.t}"><i style="width:${Math.min(100, pct)}%"></i></div>
        <span class="small"><b>${U.num(l.h)} / ${cap} h</b> · ${pct}%${pct > 100 ? ` <b class="late">▲ ${lv.t}</b>` : ''}</span>${chips(l.ts)}</div>`;
    };
    const chips = (ts) => `<div class="kchips">${ts.map((t) => `<a class="kchip" href="#/zadania/${t.id}" title="${e(t.desc)}">${e(t.id.replace('LZN26_', ''))} · ${t.est} h</a>`).join('')}</div>`;
    const rows = people.map((u) => {
      const lt = later(u.id);
      return `<div class="krow"><div class="kwho">${u.id ? V.av(u, 30) : `<span class="av" style="--c:${C.cream};width:30px;height:30px">?</span>`}<b>${e(u.name)}</b></div>
        ${cell(u.id, cw)}${cell(u.id, cw + 1)}
        <div class="kcell"><b>${U.num(lt.reduce((a, t) => a + t.est, 0))} h</b><span class="muted small">${U.plural(lt.length, 'zadanie', 'zadania', 'zadań')}</span></div></div>`;
    }).join('');
    return `<section class="card"><h3>${I('user', 18)} Obciążenie konstruktorów <span class="h-sub">szacowane godziny otwartych zadań wg planowanego (lub oczekiwanego) terminu · zaległe liczą się do bieżącego tygodnia</span>
        <span class="grow"></span><label class="lbl inline small">Godzin na zadania / tydzień${S.can('taskEdit') ? `<input class="inp xs num" type="number" min="1" value="${cap}" data-change="kCap">` : ` <b>${cap}</b>`}</label></h3>
      <div class="kgrid"><div class="khead"></div><div class="khead">Tydzień ${cw} <span class="muted">· bieżący</span></div><div class="khead">Tydzień ${cw + 1}</div><div class="khead">Później</div>${rows}</div></section>`;
  };

  /* ---------- Tablica zadań (przeciąganie między kolumnami) ---------- */
  V.taskBoard = () => {
    const f = UI.filters.board;
    const me = S.me();
    const kons = S.deptUsers('konstrukcja');
    const t0 = U.addDays(U.today(), -14);
    const list = S.data.tasks.filter((t) => (!f.mine || t.assignee === me.id || t.by === me.id) && (!f.who || (f.who === 'none' ? !t.assignee : t.assignee === f.who)));
    const cols = U.TASK_STATUS.map((s) => {
      let ts = list.filter((t) => t.status === s.k);
      if (s.k === 'Zakończone') ts = ts.filter((t) => ((t.review && t.review.at) || t.expected) >= t0 || (t.todo === 'Wycena' && !t.comarch));
      ts.sort((a, b) => (b.blocks && S.orderByNr(b.ref) ? 1 : 0) - (a.blocks && S.orderByNr(a.ref) ? 1 : 0) || (b.priority === 'Wysoki') - (a.priority === 'Wysoki') || a.expected.localeCompare(b.expected));
      const hours = ts.reduce((a, t) => a + (Number(t.est) || 0), 0);
      const hint = { Nowe: 'czeka na start', 'W toku': 'w pracy', 'Do poprawy': 'zwrócone przez zlecającego', 'Do weryfikacji': 'czeka na zlecającego', Zakończone: 'ostatnie 14 dni' }[s.k];
      return `<div class="col kcol" style="--c:${s.c}" data-drop="${s.k}"><div class="col-h"><b>${s.k}</b><span class="cnt2">${ts.length}</span><small>${hint}${s.k !== 'Zakończone' && hours ? ` · ${hours} h` : ''}</small></div>
        ${ts.map(V.taskCard).join('') || '<div class="muted small pad">—</div>'}</div>`;
    }).join('');
    return `
      <div class="toolbar">
        <label class="chk ${f.mine ? 'on' : ''}"><input type="checkbox" data-filter="board.mine" ${f.mine ? 'checked' : ''}>Moje (wykonuję lub zleciłem)</label>
        <select id="f-board-who" class="inp" data-filter="board.who"><option value="">Każdy konstruktor</option><option value="none" ${f.who === 'none' ? 'selected' : ''}>Nieprzydzielone</option>${kons.map((u) => `<option value="${u.id}" ${f.who === u.id ? 'selected' : ''}>${e(u.name)}</option>`).join('')}</select>
        <span class="muted small">${S.can('taskEdit') ? 'Przeciągnij kartę do innej kolumny. „Zakończone” i „Do poprawy” ustawia zlecający po sprawdzeniu wyniku.' : 'Kliknij kartę, aby zobaczyć szczegóły. Wyniki Twoich zleceń trafią do kolumny „Do weryfikacji”.'}</span>
        <span class="grow"></span>
        ${S.can('taskCreate') ? `<button class="btn btn-primary" data-act="modal" data-type="newTask">${I('plus', 16)} Nowe zadanie</button>` : ''}
      </div>
      <div class="board kboard">${cols}</div>`;
  };

  V.taskCard = (t) => {
    const h = S.taskHealth(t);
    const ord = S.orderByNr(t.ref);
    const docs = S.taskDocs(t).length;
    const drag = S.can('taskEdit') || S.canReview(t);
    return `<div class="tcard ${t.blocks && ord ? 'blk' : ''}" ${drag ? 'draggable="true"' : ''} data-drag-task="${t.id}" data-act="modal" data-type="task" data-id="${t.id}">
      <div class="tc-top"><b>${e(t.id)}</b>${V.pill(t.todo, U.DOC_COLORS[KIND_FOR[t.todo]] || C.yellow)}<span class="grow"></span><span class="due ${h}" title="Oczekiwany termin">${U.fmtShort(t.expected)}</span></div>
      <div class="tc-desc">${t.priority === 'Wysoki' ? '<span class="prio">!</span>' : ''}${e(t.desc)}</div>
      ${t.ref || (t.blocks && ord) ? `<div class="tc-meta">${t.ref ? `<span class="mono">${e(t.ref)}</span>` : ''}${ord && ord.bomb ? U.bomb(14) : ''}${t.blocks && ord ? `<span class="blk">${I('ban', 12)} blokuje produkcję</span>` : ''}</div>` : ''}
      ${t.status === 'Do poprawy' && t.review ? `<div class="tc-note ret">${I('undo', 12)} ${e(t.review.note)}</div>` : ''}
      ${t.status === 'Do weryfikacji' ? `<div class="tc-note rev">${I('check', 12)} czeka na: ${e(S.user(t.by).name)}</div>` : ''}
      ${t.status === 'Zakończone' && t.todo === 'Wycena' && !t.comarch ? `<div class="tc-note ret">${I('money', 12)} koszt jeszcze nie w Comarch</div>` : ''}
      <div class="tc-foot">${t.assignee ? `${V.av(S.user(t.assignee), 22)}<span>${e(S.user(t.assignee).name.split(' ')[0])}</span>` : '<span class="muted">nieprzydzielone</span>'}
        <span class="grow"></span><span title="Szacowany czas">${I('clock', 12)} ${t.est} h</span>${docs ? `<span title="Pliki">${I('file', 12)} ${docs}</span>` : ''}${t.comments.length ? `<span title="Komentarze">${I('chat', 12)} ${t.comments.length}</span>` : ''}</div>
    </div>`;
  };

  /* ---------- Biblioteka dokumentacji ---------- */
  V.library = () => {
    const f = UI.filters.lib;
    const q = f.q.trim().toLowerCase();
    const canE = S.can('taskEdit');
    const docs = S.data.docs.filter((d) => (!q || `${d.code} ${d.product} ${d.name}`.toLowerCase().includes(q)) && (!f.kind || d.kind === f.kind) && (!f.client || d.client));
    const codes = [...new Set(docs.map((d) => d.code))].sort((a, b) => a.localeCompare(b, 'pl', { numeric: true }));
    const groups = codes.map((code) => {
      const all = docs.filter((d) => d.code === code);
      const latest = S.latestDocs(all).sort((a, b) => U.DOC_KINDS.indexOf(a.kind) - U.DOC_KINDS.indexOf(b.kind));
      const rows = latest.map((d) => {
        const older = all.filter((x) => x.kind === d.kind && x.name === d.name && x.id !== d.id).sort((a, b) => String(b.ver).localeCompare(String(a.ver), 'pl', { numeric: true }));
        const t = d.taskId ? S.task(d.taskId) : null;
        return `<tr><td>${V.pill(d.kind, U.DOC_COLORS[d.kind] || C.yellow)}</td>
          <td><b>${e(d.name)}</b>${older.length ? `<details class="older"><summary>${U.plural(older.length, 'starsza wersja', 'starsze wersje', 'starszych wersji')}</summary>${older.map((x) => `<div>${docLink(x, `rev ${e(x.ver)}`)} <span class="muted small">${U.fmt(x.at)} · ${e(S.user(x.by).name)}</span></div>`).join('')}</details>` : ''}</td>
          <td class="c"><span class="rev">rev ${e(d.ver)}</span></td>
          <td>${canE ? `<button class="vtoggle ${d.client ? 'on' : ''}" data-act="docClient" data-id="${d.id}" title="Przełącz widoczność w portalu klienta">${I(d.client ? 'eye' : 'lock', 14)} ${d.client ? 'Dla klientów' : 'Wewnętrzny'}</button>` : `<span class="vtoggle ${d.client ? 'on' : ''}">${I(d.client ? 'eye' : 'lock', 14)} ${d.client ? 'Dla klientów' : 'Wewnętrzny'}</span>`}</td>
          <td class="small nowrap">${U.fmt(d.at)}<br><span class="muted">${e(S.user(d.by).name)}</span></td>
          <td class="small">${t ? `<a class="nr" href="#/zadania/${t.id}">${e(t.id)}</a>` : '<span class="muted">—</span>'}</td>
          <td class="r nowrap">${docLink(d, 'Otwórz')}${canE ? ` <button class="iconbtn sm" title="Usuń wpis (plik na Dysku zostaje)" data-act="docDel" data-id="${d.id}">${I('trash', 14)}</button>` : ''}</td></tr>`;
      }).join('');
      return `<section class="card flush libgroup"><h3 class="padh"><span class="cc">${e(code)}</span> ${e(all[0].product)} <span class="h-sub">${U.plural(latest.length, 'dokument', 'dokumenty', 'dokumentów')}</span></h3>
        <div class="tablewrap"><table class="tbl"><thead><tr><th>Rodzaj</th><th>Nazwa</th><th class="c">Wersja</th><th>Widoczność</th><th>Aktualizacja</th><th>Zadanie</th><th></th></tr></thead><tbody>${rows}</tbody></table></div></section>`;
    }).join('');
    return `
      <div class="info-banner">${I('file', 18)}<span>Pliki zostają na <b>Dysku Google</b> – panel trzyma do nich linki w jednym miejscu, uporządkowane wg kodu produktu i wersji. Dokumenty oznaczone „Dla klientów” pojawią się później w portalu klienta. Wskazówka: najlepiej trzymać pliki na <b>Dysku współdzielonym</b> firmy, żeby linki nie przestały działać, gdy ktoś odejdzie lub zmieni uprawnienia.</span></div>
      <div class="toolbar">
        <label class="field-search">${I('search', 16)}<input id="f-lib-q" data-filter="lib.q" value="${e(f.q)}" placeholder="Kod produktu, nazwa…"></label>
        <select id="f-lib-kind" class="inp" data-filter="lib.kind"><option value="">Każdy rodzaj</option>${U.DOC_KINDS.map((k) => `<option ${f.kind === k ? 'selected' : ''}>${k}</option>`).join('')}</select>
        <label class="chk ${f.client ? 'on' : ''}"><input type="checkbox" data-filter="lib.client" ${f.client ? 'checked' : ''}>${I('eye', 14)} Tylko dla klientów</label>
        <span class="grow"></span>
        ${canE ? `<button class="btn btn-primary" data-act="modal" data-type="doc">${I('plus', 16)} Dodaj dokument</button>` : ''}
      </div>
      ${groups || V.empty('Brak dokumentów dla wybranych filtrów.', 'search')}`;
  };

  /* ---------- Okna dialogowe ---------- */
  const foot = (label) => `<div class="mf full"><span class="grow"></span><button type="button" class="btn btn-ghost" data-act="closeModal">Anuluj</button><button class="btn btn-primary">${label}</button></div>`;
  const docFields = (d) => `
      <label>Rodzaj<select class="inp" name="kind">${opt(U.DOC_KINDS, d.kind)}</select></label>
      <label>Kod produktu<input class="inp" name="code" value="${e(d.code || '')}" list="pcodes2" required><datalist id="pcodes2">${[...new Set(S.data.docs.map((x) => x.code))].map((c) => `<option value="${e(c)}">`).join('')}</datalist></label>
      <label class="full">Nazwa dokumentu<input class="inp" name="name" value="${e(d.name || '')}" required placeholder="np. Rysunek złożeniowy – słupy"></label>
      <label>Wersja (rev)<input class="inp" name="ver" value="${e(d.ver || 'A')}" required></label>
      <label>Link z Dysku Google<input class="inp" type="url" name="url" required placeholder="https://drive.google.com/…"></label>
      <label class="full chkline"><input type="checkbox" name="client" ${d.client ? 'checked' : ''}> ${I('eye', 15)} Może być udostępniony klientom (karta techniczna, instrukcja, certyfikat)</label>`;

  const X = {};
  X.task = (m) => {
    const k = S.task(m.id);
    if (!k) return { title: 'Zadanie', body: V.empty('Nie znaleziono zadania') };
    const h = S.taskHealth(k);
    const d = S.taskDays(k);
    const ord = S.orderByNr(k.ref);
    const kons = S.deptUsers('konstrukcja');
    const canE = S.can('taskEdit');
    const canR = S.canReview(k);
    const docs = S.taskDocs(k);
    const rv = k.review;
    let banner = '';
    if (k.status === 'Do weryfikacji' && rv) {
      banner += `<div class="revbox">${I('check', 18)}<div><b>Wynik czeka na akceptację: ${e(S.user(k.by).name)}</b><small>${rv.note ? `„${e(rv.note)}” · ` : ''}przekazał(a) ${e(S.user(rv.by).name)}, ${U.fmtDT(rv.at)}</small></div>
        ${canR ? `<span class="grow"></span><button class="btn btn-ghost btn-sm" data-act="modal" data-type="ret" data-id="${k.id}">${I('undo', 14)} Zwróć do poprawki</button><button class="btn btn-primary btn-sm" data-act="modal" data-type="accept" data-id="${k.id}">${I('check', 14)} Akceptuj</button>` : ''}</div>`;
    }
    if (k.status === 'Do poprawy' && rv) banner += `<div class="warnbox">${I('undo', 18)}<span><b>Zwrócone do poprawki</b> przez ${e(S.user(rv.by).name)} (${U.fmtDT(rv.at)}): „${e(rv.note)}”</span></div>`;
    if (k.todo === 'Wycena' && k.status === 'Zakończone') {
      banner += k.comarch
        ? `<div class="note">${I('check', 14)} Koszt z wyceny wpisany do Comarch – ${e(S.user(k.comarch.by).name)}, ${U.fmtDT(k.comarch.at)}.</div>`
        : `<div class="warnbox">${I('money', 18)}<span><b>Wycena zaakceptowana – koszt nie jest jeszcze w Comarch.</b></span>${canR ? `<span class="grow"></span><button class="btn btn-primary btn-sm" data-act="comarchDone" data-id="${k.id}">Wpisano do Comarch</button>` : ''}</div>`;
    }
    if (k.blocks && ord && k.status !== 'Zakończone') banner += `<div class="blkbox">${I('ban', 18)}<div><b>Blokuje produkcję</b> <a class="nr" href="#/zamowienie/${ord.id}" data-act="closeAndGo" data-href="#/zamowienie/${ord.id}">${e(ord.nr)}</a> ${V.stagePill(ord)} ${ord.bomb ? U.bomb(14) : ''}<br><span class="small muted">Produkcja widzi „czeka na dokumentację”. Po akceptacji wyniku dostanie powiadomienie.</span></div></div>`;
    const editable = ['Nowe', 'W toku', 'Do poprawy'].includes(k.status);
    const statusOpts = [...new Set(['Nowe', 'W toku', k.status])].filter((s) => ['Nowe', 'W toku', 'Do poprawy'].includes(s));
    const edit = canE && editable
      ? `<form class="fg edit4" data-form="taskEdit" data-id="${k.id}">
          <label>Status<select class="inp" name="status">${opt(statusOpts, k.status)}</select></label>
          <label>Wykonawca<select class="inp" name="assignee"><option value="">— nieprzydzielone —</option>${kons.map((u) => `<option value="${u.id}" ${u.id === k.assignee ? 'selected' : ''}>${e(u.name)}</option>`).join('')}</select></label>
          <label>Planowany termin<input class="inp" type="date" name="planned" value="${k.planned || ''}"></label>
          <label>Szacowany czas (h)<input class="inp" type="number" min="0" step="0.5" name="est" value="${k.est}"></label>
          <div class="mf full"><button type="button" class="btn btn-primary btn-sm" data-act="modal" data-type="submitReview" data-id="${k.id}">${I('check', 14)} Przekaż do weryfikacji</button><span class="grow"></span><button class="btn btn-ghost btn-sm">Zapisz zmiany</button></div></form>`
      : canE ? '' : `<div class="note">${I('lock', 14)} Status i wykonawcę zmienia dział konstrukcyjny. Ty akceptujesz wynik, gdy zadanie trafi „Do weryfikacji”.</div>`;
    const files = docs.map((x) => `<li>${V.pill(x.kind, U.DOC_COLORS[x.kind] || C.yellow)} <b>${e(x.name)}</b> <span class="rev">rev ${e(x.ver)}</span> ${docLink(x, 'Otwórz')} <span class="muted small">${e(S.user(x.by).name)}, ${U.fmtDT(x.at)}</span></li>`).join('');
    const addFile = canE || canR
      ? `<details class="addfile" ${docs.length ? '' : 'open'}><summary>${I('plus', 14)} Dodaj link do pliku</summary>
          <form class="fg" data-form="addDoc" data-task="${k.id}">${docFields({ kind: KIND_FOR[k.todo] || 'Inne', code: k.code, name: '', ver: 'A' })}<div class="mf full"><span class="grow"></span><button class="btn btn-primary btn-sm">Dodaj</button></div></form></details>`
      : '';
    const cm = k.comments.map((c) => `<div class="cmt">${V.av(S.user(c.by), 28)}<div><div class="cmt-h"><b>${e(S.user(c.by).name)}</b> <small>${U.fmtDT(c.at)}</small></div><div>${e(c.text)}</div></div></div>`).join('') || '<div class="muted small pad">Brak komentarzy.</div>';
    const hist = k.history.slice().reverse().map((x) => `<li><span class="hdot" style="--c:${U.DEPTS[S.user(x.by).dept].c}"></span><div><b>${e(x.text)}</b><small>${e(S.user(x.by).name)} · ${U.fmtDT(x.at)}</small></div></li>`).join('');
    return {
      wide: true,
      title: `${e(k.id)} ${V.taskPill(k)}`,
      body: `${banner}
        <div class="task-desc">${k.priority === 'Wysoki' ? '<span class="prio">!</span>' : ''}${e(k.desc)}</div>
        <div class="kvs three">
          ${V.kv('Do wykonania', e(k.todo))}${V.kv('Kategoria', `${e(k.dev)} · ${e(k.cat)}`)}${V.kv('Kod produktu', e(k.code || '—'))}
          ${V.kv('Nr zamówienia / oferty', ord ? `<a class="nr" href="#/zamowienie/${ord.id}" data-act="closeAndGo" data-href="#/zamowienie/${ord.id}">${e(k.ref)}</a>` : e(k.ref || '—'))}
          ${V.kv('Osoba zlecająca', `${e(S.user(k.by).name)} <span class="muted">(${e(k.reqDept)})</span>`)}${V.kv('Priorytet', V.pill(k.priority, U.PRIORITY[k.priority]))}
          ${V.kv('Oczekiwany termin', `<span class="due ${h}">${U.fmt(k.expected)}</span> ${k.status !== 'Zakończone' ? `<span class="muted small">(${U.relDays(d)})</span>` : ''}`)}
          ${V.kv('Wykonawca', k.assignee ? e(S.user(k.assignee).name) : '<span class="muted">nieprzydzielone</span>')}${V.kv('Planowany termin · czas', `${k.planned ? U.fmt(k.planned) : '—'} · ${k.est} h`)}
        </div>
        ${edit}
        <h4>${I('file', 16)} Pliki (linki z Dysku Google)</h4>
        ${files ? `<ul class="files">${files}</ul>` : '<div class="muted small pad">Brak plików – konstruktor doda link do rysunku, karty lub wyceny.</div>'}
        ${addFile}
        <div class="grid g2">
          <div><h4>${I('chat', 16)} Komentarze</h4><div class="cmts">${cm}</div>
            <form class="cmt-form" data-form="taskComment" data-id="${k.id}"><textarea class="inp" name="text" rows="2" placeholder="Pytanie, uwaga…" required></textarea>
            <div class="cmt-actions"><span class="muted small">Powiadomi ${S.me().id === k.by ? 'wykonawcę' : 'zlecającego'}</span><button class="btn btn-primary btn-sm">Dodaj</button></div></form></div>
          <div><h4>${I('clock', 16)} Historia</h4><ul class="hist">${hist}</ul></div>
        </div>`,
    };
  };
  X.submitReview = (m) => {
    const k = S.task(m.id);
    const docs = S.taskDocs(k);
    return {
      title: `Przekaż do weryfikacji – ${e(k.id)}`,
      body: `<div class="task-desc">${e(k.desc)}</div>
        <form class="fg" data-form="submitReview" data-id="${k.id}">
          <label class="full">Krótko o wyniku (zobaczy zlecający)<textarea class="inp" name="note" rows="2" autofocus placeholder="${k.todo === 'Wycena' ? 'np. koszt materiałów ok. 6 200 zł, 14 rbh – szczegóły w pliku' : 'np. rysunki zaktualizowane, zmiana średnicy w poz. 3'}"></textarea></label>
          <div class="full small">${docs.length ? `${I('file', 14)} Załączone pliki: ${docs.map((x) => `${e(x.name)} (rev ${e(x.ver)})`).join(', ')}` : `${I('alert', 14)} Zadanie nie ma jeszcze pliku – możesz dodać link poniżej.`}</div>
          <label class="full">Link do pliku z wynikiem (opcjonalnie)<input class="inp" type="url" name="url" placeholder="https://drive.google.com/…"></label>
          <label class="full">Nazwa pliku<input class="inp" name="name" placeholder="${e(k.todo)} ${e(k.code || '')}"></label>
          <div class="note full">${I('bell', 14)} ${e(S.user(k.by).name)} dostanie powiadomienie i zaakceptuje wynik albo zwróci go do poprawki${k.todo === 'Wycena' ? '. Przy wycenie odhaczy też wpisanie kosztu do Comarch' : ''}.</div>
          ${foot('Przekaż')}</form>`,
    };
  };
  X.accept = (m) => {
    const k = S.task(m.id);
    return {
      title: `Akceptacja – ${e(k.id)}`,
      body: `<div class="task-desc">${e(k.desc)}</div>
        <form class="fg" data-form="accept" data-id="${k.id}">
          <label class="full">Komentarz (opcjonalnie)<input class="inp" name="note" autofocus></label>
          ${k.todo === 'Wycena' ? `<label class="full chkline"><input type="checkbox" name="comarch"> ${I('money', 15)} Koszt z wyceny wpisany do Comarch</label><div class="hint full">Jeśli wpiszesz koszt później, panel będzie o tym przypominał.</div>` : ''}
          ${k.blocks && S.orderByNr(k.ref) ? `<div class="note full">${I('ban', 14)} Po akceptacji produkcja dostanie informację, że ${e(k.ref)} nie czeka już na dokumentację.</div>` : ''}
          ${foot('Akceptuj')}</form>`,
    };
  };
  X.ret = (m) => {
    const k = S.task(m.id);
    return {
      title: `Zwróć do poprawki – ${e(k.id)}`,
      body: `<div class="task-desc">${e(k.desc)}</div>
        <form class="fg" data-form="ret" data-id="${k.id}">
          <label class="full">Co trzeba poprawić?<textarea class="inp" name="note" rows="3" required autofocus></textarea></label>
          <div class="note full">${I('bell', 14)} ${k.assignee ? e(S.user(k.assignee).name) : 'Dział konstrukcyjny'} dostanie powiadomienie, a zadanie wróci do kolumny „Do poprawy”.</div>
          ${foot('Zwróć')}</form>`,
    };
  };
  X.doc = () => ({
    title: 'Nowy dokument w bibliotece',
    body: `<form class="fg" data-form="addDoc">${docFields({ kind: 'Karta techniczna', code: '', name: '', ver: 'A', client: true })}${foot('Dodaj')}</form>`,
  });

  const baseModal = V.modal;
  V.modal = (m) => {
    if (!X[m.type]) return baseModal(m);
    const r = X[m.type](m);
    return `<div class="overlay"><div class="modal ${r.wide ? 'wide' : ''}" role="dialog" aria-modal="true">
      <div class="mh"><h2>${r.title}</h2><button class="iconbtn" data-act="closeModal" title="Zamknij">${I('x', 20)}</button></div>${r.body}</div></div>`;
  };
})();
