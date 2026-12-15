/* Panel NOVUM – narzędzia, stałe i ikony */
(function () {
  const U = (window.U = {});

  // Panel otwarty w ramce (np. udostępniony link) – przeglądarka blokuje tam m.in. drukowanie i confirm()
  U.embedded = (() => { try { return window.self !== window.top; } catch (e) { return true; } })();

  U.pad = (n) => String(n).padStart(2, '0');
  U.iso = (d) => `${d.getFullYear()}-${U.pad(d.getMonth() + 1)}-${U.pad(d.getDate())}`;
  U.parse = (s) => {
    if (!s) return null;
    const [y, m, d] = s.slice(0, 10).split('-').map(Number);
    return new Date(y, m - 1, d);
  };
  U.today = () => U.iso(new Date());
  U.now = () => {
    const d = new Date();
    return `${U.iso(d)}T${U.pad(d.getHours())}:${U.pad(d.getMinutes())}`;
  };
  U.addDays = (s, n) => {
    const d = U.parse(s);
    d.setDate(d.getDate() + n);
    return U.iso(d);
  };
  U.diff = (a, b) => Math.round((U.parse(a) - U.parse(b)) / 86400000); // a - b (dni)
  U.min = (a, b) => (a < b ? a : b);
  U.max = (a, b) => (a > b ? a : b);

  U.MONTHS = ['Styczeń', 'Luty', 'Marzec', 'Kwiecień', 'Maj', 'Czerwiec', 'Lipiec', 'Sierpień', 'Wrzesień', 'Październik', 'Listopad', 'Grudzień'];
  U.MONTHS_GEN = ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'];
  U.MONTHS_SHORT = ['sty', 'lut', 'mar', 'kwi', 'maj', 'cze', 'lip', 'sie', 'wrz', 'paź', 'lis', 'gru'];
  U.DAYS = ['Niedziela', 'Poniedziałek', 'Wtorek', 'Środa', 'Czwartek', 'Piątek', 'Sobota'];

  U.fmt = (s) => {
    if (!s) return '—';
    const d = U.parse(s);
    return `${U.pad(d.getDate())}.${U.pad(d.getMonth() + 1)}.${d.getFullYear()}`;
  };
  U.fmtShort = (s) => {
    if (!s) return '—';
    const d = U.parse(s);
    return `${U.pad(d.getDate())}.${U.pad(d.getMonth() + 1)}`;
  };
  U.fmtDT = (s) => {
    if (!s) return '—';
    const t = s.length > 10 ? s.slice(11, 16) : '';
    return `${U.fmt(s)}${t ? ' ' + t : ''}`;
  };
  U.fmtLong = (s) => {
    const d = U.parse(s);
    return `${U.DAYS[d.getDay()]}, ${d.getDate()} ${U.MONTHS_GEN[d.getMonth()]} ${d.getFullYear()}`;
  };
  U.relDays = (n) => {
    if (n === 0) return 'dziś';
    if (n === 1) return 'jutro';
    if (n === -1) return 'wczoraj';
    return n > 0 ? `za ${n} dni` : `${-n} dni temu`;
  };
  U.isoWeek = (s) => {
    const d = U.parse(s);
    const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    const day = t.getUTCDay() || 7;
    t.setUTCDate(t.getUTCDate() + 4 - day);
    const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
    return Math.ceil(((t - y0) / 86400000 + 1) / 7);
  };
  U.weekMonday = (w, year) => {
    year = year || U.parse(U.today()).getFullYear();
    const jan4 = new Date(year, 0, 4);
    const day = jan4.getDay() || 7;
    const mon = new Date(year, 0, 4 - day + 1);
    mon.setDate(mon.getDate() + (w - 1) * 7);
    return U.iso(mon);
  };
  U.weekFriday = (w, y) => U.addDays(U.weekMonday(w, y), 4);
  U.curWeek = () => U.isoWeek(U.today());

  U.esc = (s) =>
    String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  U.num = (n) => Number(n || 0).toLocaleString('pl-PL');
  U.money = (n, cur = 'zł') => `${Number(n || 0).toLocaleString('pl-PL', { maximumFractionDigits: 0 })} ${cur}`;
  // Odmiana: U.plural(5, 'bomba', 'bomby', 'bomb') → "5 bomb"
  U.plural = (n, one, few, many) => {
    const a = Math.abs(n) % 100, b = a % 10;
    const w = n === 1 ? one : b >= 2 && b <= 4 && (a < 12 || a > 14) ? few : many;
    return `${n} ${w}`;
  };
  U.initials = (name) =>
    name
      .split(' ')
      .map((x) => x[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();

  /* ---------- Słowniki ---------- */
  U.C = {
    navy: '#24195D', gold: '#FDC300', yellow: '#FEEC01', orange: '#F77F2B', red: '#E94F24',
    lime: '#C2CE0F', green: '#3D8161', purple: '#A978B3', cream: '#FFF4D4',
  };
  U.textOn = (c) => (c === U.C.navy || c === U.C.green ? '#fff' : U.C.navy);

  U.DEPTS = {
    sprzedaz: { name: 'Sprzedaż', c: U.C.gold },
    produkcja: { name: 'Produkcja', c: U.C.orange },
    konstrukcja: { name: 'Dział konstrukcyjny', c: U.C.purple },
    marketing: { name: 'Marketing', c: U.C.red },
    magazyn: { name: 'Magazyn', c: U.C.lime },
    spedycja: { name: 'Spedycja', c: U.C.green },
    serwis: { name: 'Serwis', c: U.C.yellow },
    zarzad: { name: 'Zarząd', c: U.C.navy },
  };

  // Etapy zamówienia – "owner" = dział, który w tym etapie ma piłkę
  U.STAGES = [
    { k: 'potwierdzone', name: 'Potwierdzone', c: U.C.purple, owner: 'produkcja', client: 0 },
    { k: 'produkcja', name: 'W produkcji', c: U.C.orange, owner: 'produkcja', client: 1 },
    { k: 'gotowe', name: 'Gotowe do pakowania', c: U.C.lime, owner: 'magazyn', client: 1 },
    { k: 'spakowane', name: 'Spakowane – czeka na transport', c: U.C.yellow, owner: 'spedycja', client: 2 },
    { k: 'transport', name: 'Transport zlecony', c: U.C.gold, owner: 'spedycja', client: 2 },
    { k: 'wyslane', name: 'Wysłane', c: U.C.green, owner: 'sprzedaz', client: 3 },
    { k: 'zrealizowane', name: 'Zrealizowane', c: U.C.navy, owner: null, client: 4 },
  ];
  U.STAGE_SHORT = {
    potwierdzone: 'Potwierdzone', produkcja: 'W produkcji', gotowe: 'Gotowe', spakowane: 'Spakowane',
    transport: 'Transport zlecony', wyslane: 'Wysłane', zrealizowane: 'Zrealizowane',
  };
  U.stage = (k) => U.STAGES.find((s) => s.k === k);
  U.CLIENT_STEPS = ['Przyjęte', 'W produkcji', 'Spakowane', 'W drodze', 'Dostarczone'];

  U.DELIVERY = ['MONTAŻ', 'WYSYŁKA KRAJ', 'WYSYŁKA EXPORT', 'ODBIÓR WŁASNY'];
  U.COUNTRIES = { PL: 'Polska', LV: 'Łotwa', LT: 'Litwa', EE: 'Estonia', FR: 'Francja', IT: 'Włochy', SK: 'Słowacja', DE: 'Niemcy', CZ: 'Czechy' };
  U.CARRIERS = ['Bałtyk Cargo', 'EuroDroga Spedycja', 'TransAlpina', 'Kontynent Logistics', 'Trans-Las Mazury', 'Transport własny NOVUM'];
  U.CURRENCIES = ['EUR', 'PLN', 'USD'];
  U.SVC_TYPES = ['Części zamienne', 'Reklamacja'];
  U.SVC_DECISIONS = { 'W analizie': U.C.gold, Uznana: U.C.green, Odrzucona: U.C.red };
  // Metry ładowne (LDM): powierzchnia ładunku / szerokość naczepy 2,4 m
  U.ldm = (packs) => Math.round((packs.reduce((a, p) => a + (Number(p.l) * Number(p.w)) / 10000, 0) / 2.4) * 10) / 10;
  U.minutes = (t) => { const [h, m] = String(t || '0:0').split(':').map(Number); return h * 60 + (m || 0); };

  U.TASK_TODO = ['Wycena', 'Karta techniczna', 'Instrukcja', 'Dokumentacja', 'Rysunek'];
  U.TASK_DEV = ['Jednorazowa realizacja', 'Modyfikacja', 'Istniejące urządzenie'];
  U.TASK_CAT = ['Przetarg', 'Zapytanie ofertowe', 'Zamówienie', 'Aktualizacja', 'Niezgodność'];
  U.TASK_STATUS = [
    { k: 'Nowe', c: U.C.purple },
    { k: 'W toku', c: U.C.orange },
    { k: 'Do poprawy', c: U.C.red },
    { k: 'Do weryfikacji', c: U.C.gold },
    { k: 'Zakończone', c: U.C.green },
  ];
  U.DOC_KINDS = ['Karta techniczna', 'Instrukcja', 'Rysunek', 'Dokumentacja', 'Wycena', 'Certyfikat', 'Inne'];
  U.DOC_COLORS = { 'Karta techniczna': U.C.green, Instrukcja: U.C.gold, Rysunek: U.C.purple, Dokumentacja: U.C.orange, Wycena: U.C.red, Certyfikat: U.C.lime, Inne: U.C.yellow };
  // tylko linki http(s) – zabezpieczenie przed wklejeniem np. „javascript:…”
  U.safeUrl = (u) => (/^https?:\/\//i.test(String(u || '').trim()) ? String(u).trim() : '#');
  U.taskStatus = (k) => U.TASK_STATUS.find((s) => s.k === k) || U.TASK_STATUS[0];
  U.PRIORITY = { Niski: U.C.lime, Normalny: U.C.yellow, Wysoki: U.C.red };

  // Etapy produkcji (do potwierdzenia z produkcją – łatwo zmienić)
  U.PSTAGES = ['Materiał', 'Obróbka', 'Spawanie', 'Malowanie', 'Kompletacja'];
  U.DELAY_REASONS = [
    'Brak materiału / opóźniona dostawa',
    'Moce produkcyjne / kolejka',
    'Zmiana w zamówieniu (klient)',
    'Czeka na dokumentację konstrukcyjną',
    'Awaria maszyny',
    'Jakość – poprawki',
    'Wstrzymane przez sprzedaż / klienta',
    'Inne',
  ];
  U.PENALTY_TYPES = { percent: '% wartości za dzień', fixed: 'kwota za dzień', none: 'bez kar – tylko ważny termin' };

  /* ---------- Marketing ---------- */
  U.EVENT_TYPES = { Wydarzenie: U.C.purple, Targi: U.C.orange, Webinar: U.C.green, Newsletter: U.C.gold, Promocja: U.C.red, Premiera: U.C.lime, Szkolenie: U.C.navy, Komunikat: U.C.yellow };
  U.EVENT_STATUS = { Planowane: U.C.purple, 'W przygotowaniu': U.C.gold, Opublikowane: U.C.green };
  // Typy klientów do kierowania wydarzeń i komunikatów (razem z krajem)
  U.CLIENT_TYPES = ['Dystrybutor', 'Samorząd (JST)', 'Firma / inwestor', 'Architekt / projektant'];
  U.LANGS = ['PL', 'EN', 'DE', 'FR', 'IT', 'LT', 'LV', 'EE', 'SK', 'CZ'];
  // Zlecenia do marketingu (od handlowców i innych działów)
  U.MK_TYPES = { Wizualizacja: U.C.purple, Prezentacja: U.C.green, 'Materiał drukowany': U.C.orange, 'Post / social media': U.C.red, 'Zdjęcia / film': U.C.lime, 'Tłumaczenie': U.C.gold, Inne: U.C.yellow };
  // Realizacje: zdjęcia od klientów, zgody, referencje, publikacja
  U.SHOW_STATUS = [
    { k: 'todo', name: 'Nowa realizacja', c: U.C.purple },
    { k: 'asked', name: 'Prośba u handlowca', c: U.C.gold },
    { k: 'photos', name: 'Mamy zdjęcia', c: U.C.green },
    { k: 'published', name: 'Opublikowane', c: U.C.navy },
    { k: 'skip', name: 'Pomijamy', c: U.C.red },
  ];
  U.showStatus = (k) => U.SHOW_STATUS.find((s) => s.k === k) || U.SHOW_STATUS[0];
  U.CONSENT = { full: 'Zgoda – z nazwą klienta i miejscowością', anon: 'Zgoda – bez nazwy klienta', none: 'Brak zgody na publikację' };
  U.CHANNELS = ['Strona www', 'Facebook', 'Instagram', 'LinkedIn', 'Katalog', 'Newsletter'];
  // Materiały sprzedażowe
  U.MAT_KINDS = { Katalog: U.C.gold, Cennik: U.C.red, Prezentacja: U.C.green, Ulotka: U.C.orange, Zdjęcia: U.C.lime, 'Wzór oferty': U.C.purple, 'Logo i identyfikacja': U.C.navy };
  // Szablony przygotowań: [co, kto (dział), ile dni przed wydarzeniem]
  U.PREP_TEMPLATES = {
    Targi: [['Decyzja o udziale i budżet', 'zarzad', 100], ['Rezerwacja stoiska', 'marketing', 90], ['Projekt stoiska i grafiki', 'marketing', 30], ['Lista klientów do zaproszenia', 'sprzedaz', 28], ['Urządzenie na stoisko', 'produkcja', 21], ['Katalogi i ulotki – druk', 'marketing', 14], ['Zaproszenia do klientów', 'sprzedaz', 14], ['Transport na targi', 'spedycja', 7]],
    Newsletter: [['Tematy od działów', 'marketing', 10], ['Lista odbiorców ze zgodą na newsletter', 'sprzedaz', 7], ['Teksty i zdjęcia', 'marketing', 5], ['Tłumaczenie EN', 'marketing', 3], ['Akceptacja zarządu', 'zarzad', 2], ['Wysyłka', 'marketing', 0]],
    Webinar: [['Temat i prowadzący', 'sprzedaz', 21], ['Zaproszenia', 'marketing', 14], ['Prezentacja', 'marketing', 5], ['Próba techniczna', 'marketing', 1]],
    Premiera: [['Zdjęcia produktów', 'marketing', 30], ['Karty techniczne', 'konstrukcja', 21], ['Ceny', 'zarzad', 14], ['Materiały dla handlowców', 'marketing', 7]],
  };

  /* ---------- Paczki ---------- */
  U.packNote = (p) => `${p.l}/${p.w}/${p.h}-${U.num(p.kg)}${p.type === 'Paczka' ? ' paczka' : p.type === 'Luzem' ? ' luzem' : ''}`;
  U.packSum = (packs) => ({ n: packs.length, kg: packs.reduce((a, p) => a + Number(p.kg || 0), 0) });

  /* ---------- Ikony ---------- */
  const P = {
    home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    list: '<path d="M9 6h12M9 12h12M9 18h12"/><circle cx="4.5" cy="6" r="1.2"/><circle cx="4.5" cy="12" r="1.2"/><circle cx="4.5" cy="18" r="1.2"/>',
    factory: '<path d="M3 21V10l6 4v-4l6 4V5h6v16z"/><path d="M7 17h2M12 17h2M17 17h1"/>',
    box: '<path d="M3 7.5l9-4.5 9 4.5v9L12 21l-9-4.5z"/><path d="M3 7.5l9 4.5 9-4.5M12 12v9"/>',
    truck: '<path d="M2 6h12v10H2z"/><path d="M14 9.5h4l3 3.5v3h-7"/><circle cx="6" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
    compass: '<circle cx="12" cy="4.5" r="1.8"/><path d="M11 6.2L5 21M13 6.2L19 21M7.6 14.5h8.8"/>',
    megaphone: '<path d="M3 10v4h3l8 5V5L6 10z"/><path d="M17.5 8.5a5 5 0 010 7"/>',
    bell: '<path d="M18 16v-5a6 6 0 10-12 0v5l-2 2h16z"/><path d="M10 21h4"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20.5 20.5L16 16"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    eye: '<path d="M1.5 12S5.5 5 12 5s10.5 7 10.5 7-4 7-10.5 7S1.5 12 1.5 12z"/><circle cx="12" cy="12" r="3"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7.5a4 4 0 018 0V11"/>',
    check: '<path d="M5 12.5l4.5 4.5L19.5 7"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2.2"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0116 0"/>',
    logout: '<path d="M15 4h4v16h-4M10 17l5-5-5-5M15 12H3"/>',
    chat: '<path d="M20.5 12a8.5 8.5 0 01-12.3 7.6L3 21l1.5-5A8.5 8.5 0 1120.5 12z"/>',
    alert: '<path d="M12 3.5l9.5 17h-19z"/><path d="M12 10v4.5M12 17.5v.3"/>',
    back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    reset: '<path d="M3.5 12a8.5 8.5 0 103-6.5L3.5 8"/><path d="M3.5 3.5V8H8"/>',
    play: '<path d="M7 4.5l12 7.5-12 7.5z"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    money: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.8"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
    flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
    star: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9 6.8 19.6l1-5.8L3.5 9.7l5.9-.8z"/>',
    wrench: '<path d="M14.7 6.3a4.2 4.2 0 00-5.6 5.4L3.5 17.3l3.2 3.2 5.6-5.6a4.2 4.2 0 005.4-5.6l-2.6 2.6-2.7-.5-.5-2.7z"/>',
    printer: '<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M6 14h12v7H6z"/>',
    camera: '<path d="M3 8h4l2-3h6l2 3h4v12H3z"/><circle cx="12" cy="13.5" r="3.8"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 7l8.5 6 8.5-6"/>',
    copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V3H3v13h5"/>',
    file: '<path d="M6 3h8l5 5v13H6z"/><path d="M14 3v5h5"/>',
    ban: '<circle cx="12" cy="12" r="9"/><path d="M5.7 5.7l12.6 12.6"/>',
    ext: '<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v6H4V6h6"/>',
    undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 010 12h-3"/>',
    chevL: '<path d="M15 5l-7 7 7 7"/>',
    chevR: '<path d="M9 5l7 7-7 7"/>',
  };
  U.icon = (name, size = 18) =>
    `<svg class="i" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] || ''}</svg>`;

  U.bomb = (size = 18, title = 'Ważne zamówienie (przetarg / kary umowne)') =>
    `<svg class="bomb" width="${size}" height="${size}" viewBox="0 0 24 24" role="img" aria-label="${U.esc(title)}"><title>${U.esc(title)}</title>` +
    `<circle cx="10" cy="14.5" r="7" fill="#24195D"/><path d="M14.6 9.2l2.3-2.3" stroke="#24195D" stroke-width="3" stroke-linecap="round"/>` +
    `<path d="M17.4 6.3c.8-1.8 2.4-2.3 3.6-1.4" stroke="#24195D" stroke-width="1.4" fill="none" stroke-linecap="round"/>` +
    `<circle cx="21" cy="4.3" r="2" fill="#FDC300"/><circle cx="7.4" cy="11.6" r="1.7" fill="#fff" opacity=".45"/></svg>`;

  U.sun = (size = 40, color = '#FDC300') => {
    let rays = '';
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4 - Math.PI / 8;
      const r1 = 12.5, r2 = 18;
      rays += `<path d="M${(20 + r1 * Math.cos(a)).toFixed(1)} ${(20 + r1 * Math.sin(a)).toFixed(1)}L${(20 + r2 * Math.cos(a)).toFixed(1)} ${(20 + r2 * Math.sin(a)).toFixed(1)}"/>`;
    }
    return `<svg class="sun" width="${size}" height="${size}" viewBox="0 0 40 40" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" aria-hidden="true">
      <circle cx="20" cy="20" r="8.5"/><path d="M16 21.5q4 3.6 8 0"/><path d="M16.8 17.2v.1M23.2 17.2v.1" stroke-width="2.6"/>${rays}</svg>`;
  };
})();
