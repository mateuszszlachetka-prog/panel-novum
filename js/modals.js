/* Panel NOVUM – okna dialogowe */
(function () {
  const e = U.esc;
  const I = U.icon;
  const C = U.C;
  const opt = (arr, cur) => arr.map((x) => `<option ${x === cur ? 'selected' : ''}>${e(x)}</option>`).join('');
  const foot = (label, extra = '') => `<div class="mf full">${extra}<span class="grow"></span><button type="button" class="btn btn-ghost" data-act="closeModal">Anuluj</button><button class="btn btn-primary">${label}</button></div>`;

  V.packRow = (p, i) => `<tr>
      <td><select class="inp xs" data-pack="${i}.type">${opt(['Paleta', 'Paczka', 'Luzem'], p.type)}</select></td>
      ${['l', 'w', 'h', 'kg'].map((k) => `<td><input class="inp xs num" type="number" min="0" step="1" data-pack="${i}.${k}" value="${e(p[k])}" id="pk-${i}-${k}"></td>`).join('')}
      <td class="mono" id="pn-${i}">${p.l && p.w && p.h && p.kg ? e(U.packNote(p)) : '<span class="muted">…</span>'}</td>
      <td><button class="iconbtn sm" data-act="packDel" data-i="${i}" title="Usuń wiersz">${I('trash', 15)}</button></td></tr>`;
  V.penaltyFields = (p) => `
      <label>Kary umowne<select class="inp" name="ptype">${Object.entries(U.PENALTY_TYPES).map(([k, v]) => `<option value="${k}" ${p.type === k ? 'selected' : ''}>${e(v)}</option>`).join('')}</select></label>
      <label>Stawka (% lub zł za dzień)<input class="inp" type="number" step="0.01" min="0" name="prate" value="${p.rate}"></label>
      <label>Limit kary (% wartości, 0 = bez limitu)<input class="inp" type="number" step="1" min="0" name="pcap" value="${p.cap}"></label>`;
  V.packSumHtml = () => {
    const s = U.packSum(UI.pack);
    return `Razem: <b>${s.n} szt.</b> · <b>${U.num(s.kg)} kg</b>`;
  };

  V.modal = (m) => {
    let title = '';
    let body = '';
    let wide = false;
    const o = m.id ? S.order(m.id) : null;
    const t = U.today();

    switch (m.type) {
      case 'newOrder': {
        const mm = t.slice(5, 7);
        const yy = t.slice(0, 4);
        const nums = S.data.orders.filter((x) => x.nr.includes(`/${mm}/${yy}/`)).map((x) => Number(x.nr.split('/')[0].replace(/\D/g, '')) || 0);
        const nr = `ZS-${Math.max(0, ...nums) + 1}/${mm}/${yy}/PLA`;
        title = 'Nowe zamówienie';
        body = `<form class="fg" data-form="newOrder">
          <label>Nr zamówienia<input class="inp" name="nr" value="${nr}" required></label>
          <label>Rodzaj dostawy<select class="inp" name="delivery">${opt(U.DELIVERY, 'MONTAŻ')}</select></label>
          <label class="full">Nazwa nabywcy<input class="inp" name="buyer" required autofocus placeholder="np. GMINA ZIELONA DOLINA"></label>
          <label>Kraj<select class="inp" name="country">${Object.entries(U.COUNTRIES).map(([k, v]) => `<option value="${k}">${k} – ${v}</option>`).join('')}</select></label>
          <label>Miasto<input class="inp" name="city"></label>
          <label>Uzgodniony termin dostawy<input class="inp" type="date" name="due" required value="${U.addDays(t, 42)}"></label>
          <label>Tydzień produkcji z XL<input class="inp" type="number" name="xl" min="1" max="53" value="${U.curWeek() + 3}" required></label>
          <label>Plan. data montażu<input class="inp" type="date" name="montage"></label>
          <label>Wartość netto (zł)<input class="inp" type="number" name="value" min="0"></label>
          <label>Pracochłonność (h)<input class="inp" type="number" name="hours" min="0" value="40"></label>
          <label class="full">Pozycje – jedna w linii, np. „2 × Zestaw Milo 3”<textarea class="inp" name="items" rows="3"></textarea></label>
          <label class="full chkline"><input type="checkbox" name="bomb"> ${U.bomb(16)} Bomba – przetarg / kary umowne (nie może się opóźnić)</label>
          <label class="full">Powód (dla bomby)<input class="inp" name="bombNote" placeholder="np. Przetarg – kary 0,2% wartości za dzień"></label>
          ${V.penaltyFields({ type: 'percent', rate: 0.2, cap: 20 })}
          <div class="note full">${I('arrow', 14)} W wersji docelowej zamówienia przychodzą automatycznie z Comarch ERP XL – formularz jest tylko na potrzeby prototypu.</div>
          ${foot('Utwórz zamówienie')}</form>`;
        break;
      }
      // okna pakowania, ofert i zlecenia transportu: js/logistics.js
      case 'payment': {
        title = `Płatność – ${e(o.nr)}`;
        body = `<form class="fg" data-form="payment" data-id="${o.id}">
          <label class="full chkline"><input type="radio" name="ok" value="1" ${o.payment.ok ? 'checked' : ''}> ${V.pill('OK', C.green)} Płatność w porządku – można wysyłać</label>
          <label class="full chkline"><input type="radio" name="ok" value="0" ${o.payment.ok ? '' : 'checked'}> ${V.pill('Brak płatności', C.red)} Wstrzymaj wysyłkę</label>
          <label class="full">Notatka dla spedycji<input class="inp" name="note" value="${e(o.payment.note || 'Brak płatności pozostałej kwoty – czekamy na przelew')}"></label>
          <div class="note full">${I('lock', 14)} Informacja wewnętrzna – klient jej nie zobaczy.</div>
          ${foot('Zapisz')}</form>`;
        break;
      }
      case 'bomb': {
        title = `Bomba – ${e(o.nr)}`;
        const p = o.penalty || { type: 'percent', rate: 0.2, cap: 20 };
        body = `<form class="fg" data-form="bomb" data-id="${o.id}">
          <label class="full chkline"><input type="checkbox" name="on" ${o.bomb ? 'checked' : ''}> ${U.bomb(18)} Ważne zamówienie – nie może się opóźnić</label>
          <label class="full">Powód<input class="inp" name="note" value="${e(o.bombNote || 'Przetarg – kary umowne')}"></label>
          ${V.penaltyFields(p)}
          <div class="note full">${I('money', 14)} Kara liczona od terminu umownego (${U.fmt(o.due)}) od wartości ${U.money(o.value)}. Panel pokazuje karę „na dziś” i prognozę wg przewidywanej dostawy. Bomby są zawsze na górze listy w produkcji i magazynie.</div>
          ${foot('Zapisz')}</form>`;
        break;
      }
      case 'shift': {
        title = `Przesunięcie / powód opóźnienia – ${e(o.nr)}`;
        const cw = U.curWeek();
        const weeks = [];
        for (let w = Math.min(o.plan, cw) - 1; w <= Math.max(o.plan, cw) + 8; w++) weeks.push(w);
        body = `<div class="ctxbox"><div><small>Tydz. z XL</small><b>${o.xl} (piątek ${U.fmtShort(S.xlFriday(o))})</b></div><div><small>Obecny plan</small><b>tydz. ${o.plan}</b></div>
            <div><small>Opóźnienie</small><b class="${S.lateNow(o) ? 'late' : ''}">${S.delay(o)} dni</b></div></div>
          <form class="fg" data-form="shift" data-id="${o.id}">
            <label>Nowy tydzień produkcji<select class="inp" name="week">${weeks.map((w) => `<option value="${w}" ${w === o.plan ? 'selected' : ''}>tydz. ${w} (${U.fmtShort(U.weekMonday(w))}–${U.fmtShort(U.weekFriday(w))})${w === o.plan ? ' – bez zmian' : ''}</option>`).join('')}</select></label>
            <label>Powód opóźnienia<select class="inp" name="reason" autofocus><option value="">— wybierz —</option>${U.DELAY_REASONS.map((r) => `<option>${e(r)}</option>`).join('')}</select></label>
            <label class="full">Notatka (opcjonalnie)<input class="inp" name="note" placeholder="np. profile dotrą w tyg. 48"></label>
            <div class="note full">${I('bell', 14)} Przesunięcie na późniejszy tydzień wymaga powodu. Handlowiec dostaje powiadomienie z nowym terminem${o.bomb ? ' i prognozą kary' : ''}, a powód trafia do raportu opóźnień.</div>
            ${foot('Zapisz')}</form>`;
        break;
      }
      case 'newTask': {
        title = 'Nowe zadanie dla działu konstrukcyjnego';
        const kons = S.deptUsers('konstrukcja');
        body = `<form class="fg" data-form="newTask">
          <label>Do wykonania<select class="inp" name="todo">${opt(U.TASK_TODO, 'Wycena')}</select></label>
          <label>Priorytet<select class="inp" name="priority">${opt(Object.keys(U.PRIORITY), 'Normalny')}</select></label>
          <label>Kategoria urządzenia<select class="inp" name="dev">${opt(U.TASK_DEV, 'Istniejące urządzenie')}</select></label>
          <label>Kategoria zadania<select class="inp" name="cat">${opt(U.TASK_CAT, m.ref ? 'Zamówienie' : 'Zapytanie ofertowe')}</select></label>
          <label class="full">Opis<textarea class="inp" name="desc" rows="3" required autofocus placeholder="np. 6503 Zestaw Milo 3 – słupy na nitonakrętki"></textarea></label>
          <label>Nr zamówienia lub oferty<input class="inp" name="ref" list="ordernrs" value="${e(m.ref || '')}"><datalist id="ordernrs">${S.data.orders.map((x) => `<option value="${e(x.nr)}">`).join('')}</datalist></label>
          <label>Kod produktu (opcjonalnie)<input class="inp" name="code" list="pcodes" placeholder="np. 6503"><datalist id="pcodes">${[...new Set(S.data.docs.map((d) => d.code))].map((c) => `<option value="${e(c)}">`).join('')}</datalist></label>
          <label>Oczekiwana data zakończenia<input class="inp" type="date" name="expected" value="${U.addDays(t, 7)}" required></label>
          <label>Wykonawca<select class="inp" name="assignee"><option value="">Dział konstrukcyjny przydzieli</option>${kons.map((u) => `<option value="${u.id}">${e(u.name)}</option>`).join('')}</select></label>
          <label class="full chkline"><input type="checkbox" name="blocks" ${m.ref ? 'checked' : ''}> ${I('ban', 15)} Blokuje produkcję tego zamówienia – produkcja zobaczy „czeka na dokumentację”</label>
          <div class="note full">${I('bell', 14)} Zamiast maila z kodem zadania: dział konstrukcyjny dostanie powiadomienie w panelu. Przypomnienia o terminie (2 dni przed i po terminie) przychodzą automatycznie, a gotowy wynik wróci do Ciebie do akceptacji.</div>
          ${foot('Zleć zadanie')}</form>`;
        break;
      }
      // okno zadania (akceptacja, pliki, obciążenie): js/design.js
      // okna marketingu (zlecenia, wydarzenia, realizacje, materiały): js/marketing.js
      case 'client': {
        title = `Podgląd klienta – ${e(o.nr)}`;
        wide = true;
        body = `<div class="grid g-cl2"><div class="cp-wrap">${V.clientCard(o)}</div>
          <div><h4>Czego klient nie zobaczy</h4>${V.hiddenList()}<p class="muted small">Zarys – portal klienta dopracujemy na końcu. Ważne założenie: ukryte dane w ogóle nie są wysyłane do przeglądarki klienta.</p></div></div>`;
        break;
      }
      default:
        return '';
    }
    return `<div class="overlay"><div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true">
      <div class="mh"><h2>${title}</h2><button class="iconbtn" data-act="closeModal" title="Zamknij">${I('x', 20)}</button></div>${body}</div></div>`;
  };
})();
