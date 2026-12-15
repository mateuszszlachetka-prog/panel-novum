/* Panel NOVUM – dane demonstracyjne.
   Osoby, klienci i przewoźnicy są fikcyjni. Numeracja (ZS-/LZN26_) i układ danych wzorowane na plikach firmy.
   W wersji docelowej zamówienia będą pobierane z Comarch ERP XL. */
(function () {
  const Y = 2026;
  const SEED = { v: 8 };
  // capacity – moce produkcji (h/tydz.), slot – minimalny odstęp między załadunkami na rampie (min),
  // kCapacity – godzin pracy konstruktora na zadania w tygodniu
  SEED.settings = { capacity: 400, loadAddress: 'NOVUM Sp. z o.o., Szczytno (PL)', slot: 60, kCapacity: 32 };

  SEED.users = [
    { id: 'u-admin', name: 'Administrator', login: 'ADMIN', dept: 'zarzad', title: 'Zarząd / administrator' },
    { id: 'u-ak', name: 'Anna Kowalska', login: 'AKOWALSKA', dept: 'sprzedaz', title: 'Sprzedaż Kontrakt' },
    { id: 'u-pw', name: 'Piotr Wiśniewski', login: 'PWISNIEWSKI', dept: 'sprzedaz', title: 'Sprzedaż Export' },
    { id: 'u-mz', name: 'Monika Zając', login: 'MZAJAC', dept: 'sprzedaz', title: 'Sprzedaż Przetarg' },
    { id: 'u-tz', name: 'Tomasz Zieliński', login: 'TZIELINSKI', dept: 'produkcja', title: 'Kierownik produkcji' },
    { id: 'u-kl', name: 'Karol Lewandowski', login: 'KLEWANDOWSKI', dept: 'konstrukcja', title: 'Konstruktor' },
    { id: 'u-ed', name: 'Ewa Dąbrowska', login: 'EDABROWSKA', dept: 'konstrukcja', title: 'Konstruktor' },
    { id: 'u-mw', name: 'Magda Wójcik', login: 'MWOJCIK', dept: 'marketing', title: 'Marketing' },
    { id: 'u-ns', name: 'Natalia Sowa', login: 'NSOWA', dept: 'marketing', title: 'Grafik / DTP' },
    { id: 'u-jk', name: 'Jan Kamiński', login: 'JKAMINSKI', dept: 'magazyn', title: 'Magazynier' },
    { id: 'u-os', name: 'Ola Szymańska', login: 'OSZYMANSKA', dept: 'spedycja', title: 'Spedytor' },
    { id: 'u-pk', name: 'Paweł Krawczyk', login: 'PKRAWCZYK', dept: 'serwis', title: 'Serwis – części zamienne' },
    { id: 'u-km', name: 'Kinga Mazur', login: 'KMAZUR', dept: 'serwis', title: 'Serwis – reklamacje' },
  ];

  // [kod, nazwa, szacowana pracochłonność w godzinach na sztukę]
  const PRODUCTS = [
    ['60001MP-C', 'Zestaw Urbi 1', 64], ['6503', 'Zestaw Milo 3', 48], ['6508', 'Zestaw Milo 8', 72],
    ['42550-A', 'Zestaw sprawnościowy Quadro Simple', 36], ['12432MPN', 'Huśtawka wahadłowa podwójna', 14],
    ['3542', 'Karuzela tarczowa z siedziskami', 18], ['7213EPZ', 'Zjeżdżalnia wolnostojąca', 22],
    ['3824MA2', 'Piaskownica z daszkiem', 10], ['15288', 'Ławka parkowa z oparciem', 3], ['15293', 'Kosz na śmieci 50 l', 1.5],
    ['30159EPZK', 'Statek piracki', 120], ['SW-04', 'Zestaw Street Workout', 30], ['18203', 'Orbitrek zewnętrzny', 6],
    ['TE-210', 'Zestaw Terra 2', 56], ['DP-AG1', 'Psi park – zestaw agility', 40], ['5377', 'Bujak sprężynowy Konik', 4],
  ];
  const PACKS = [
    [120, 80, 130, 205], [300, 80, 150, 310], [140, 120, 130, 205], [220, 190, 140, 720],
    [90, 90, 185, 62], [350, 80, 150, 260], [320, 90, 50, 210], [140, 90, 90, 230],
  ];
  const STAGE_KEYS = ['potwierdzone', 'produkcja', 'gotowe', 'spakowane', 'transport', 'wyslane', 'zrealizowane'];
  const TODAY = '2026-11-25';
  const clampT = (s) => (s > TODAY ? TODAY : s);

  SEED.orders = [];
  let idx = 0;

  function add(o) {
    idx++;
    const i = idx;
    const ord = {
      id: 'o' + i,
      nr: o.nr, by: o.by, buyer: o.buyer, country: o.country || 'PL', city: o.city || '', delivery: o.delivery,
      orderDate: o.ordered, xl: o.xl, plan: o.plan, due: o.due, montage: o.montage || null, invoice: o.invoice || null,
      stage: o.stage, bomb: !!o.bomb, bombNote: o.bomb ? o.bomb.note : '', penalty: o.bomb ? { ...o.bomb.pen } : null,
      value: o.value ?? 20000 + ((i * 7919) % 180000),
      payment: o.pay ? { ok: false, note: o.pay } : { ok: true, note: '' },
      items: o.items || [0, 1, 2].slice(0, 1 + (i % 3)).map((j) => {
        const p = PRODUCTS[(i * 5 + j * 3) % PRODUCTS.length];
        return { code: p[0], name: p[1], qty: 1 + ((i + j) % 3), h: p[2] };
      }),
      hours: 0, pstage: 0, delays: [],
      kind: o.kind || 'ZS', svc: o.svc || null, picked: [], photos: [], shipmentId: null, _ship: o.ship || null,
      packages: [], packedAt: null, packedBy: null,
      transport: { offers: [], chosen: null, loadDate: null, loadTime: '', vehicle: '', shippedAt: null },
      comments: o.comments || [], history: [], stageDates: {},
    };
    const si = STAGE_KEYS.indexOf(o.stage);
    // pracochłonność: z pozycji, ale nie mniej niż szacunek z wartości (ok. 1 h na 2 tys. zł)
    ord.hours = Math.max(Math.round(ord.items.reduce((a, it) => a + it.qty * (it.h || 0), 0)), Math.round(ord.value / 2000));
    ord.pstage = si >= 2 ? 5 : si === 1 ? 1 + (i % 4) : 0;

    // Daty etapów (wyliczone z planu produkcji, nie później niż "dziś")
    const sd = {};
    sd.potwierdzone = U.addDays(o.ordered, 2);
    // o.stock – części wydawane z magazynu (serwis), bez etapu produkcji
    if (si >= 1 && !o.stock) sd.produkcja = clampT(U.max(U.addDays(U.weekMonday(o.plan, Y), -7), U.addDays(sd.potwierdzone, 3)));
    if (si >= 2) sd.gotowe = o.stock ? clampT(U.addDays(o.ordered, 3)) : clampT(U.weekFriday(o.plan, Y) > TODAY ? U.addDays(TODAY, -1) : U.weekFriday(o.plan, Y));
    if (si >= 3) sd.spakowane = clampT(U.addDays(sd.gotowe, 2));
    if (si >= 4) sd.transport = clampT(U.addDays(sd.spakowane, 1));
    if (si >= 5) sd.wyslane = clampT(o.shipped || U.addDays(sd.transport, 2));
    if (si >= 6) sd.zrealizowane = clampT(U.addDays(sd.wyslane, 3));
    Object.assign(sd, o.dates || {});
    ord.stageDates = sd;

    // Pakowanie
    if (si >= 3) {
      ord.packages = (o.packs || [0, 1, 2].slice(0, 1 + (i % 3)).map((j) => PACKS[(i + j * 3) % PACKS.length])).map((p) => ({
        type: p[4] || 'Paleta', l: p[0], w: p[1], h: p[2], kg: p[3],
      }));
      ord.packedAt = sd.spakowane + 'T13:' + U.pad((i * 7) % 60);
      ord.packedBy = 'u-jk';
    }

    // Transport
    if (o.offers) ord.transport.offers = o.offers.map((f, k) => ({ id: 'f' + i + '-' + k, carrier: f[0], price: f[1], cur: f[2] || 'PLN', date: f[3], days: f[4] || 2, note: f[5] || '' }));
    if (si >= 4) {
      if (!ord.transport.offers.length) {
        const own = o.delivery === 'MONTAŻ';
        const c1 = own ? 'Transport własny NOVUM' : U.CARRIERS[i % 5];
        ord.transport.offers = [
          { id: 'f' + i + '-0', carrier: c1, price: own ? 0 : 1800 + (i * 137) % 2400, cur: o.country === 'PL' ? 'PLN' : 'EUR', date: U.addDays(sd.transport, 1), days: own ? 1 : 3, note: own ? 'Auto + ekipa montażowa' : '' },
        ];
        if (!own) ord.transport.offers.push({ id: 'f' + i + '-1', carrier: U.CARRIERS[(i + 2) % 5], price: 2300 + (i * 91) % 1900, cur: o.country === 'PL' ? 'PLN' : 'EUR', date: U.addDays(sd.transport, 2), days: 4, note: '' });
      }
      ord.transport.chosen = o.chosen || ord.transport.offers[0].id;
      const ch = ord.transport.offers.find((f) => f.id === ord.transport.chosen);
      ord.transport.loadDate = o.loadDate || (si >= 5 ? sd.wyslane : ch.date);
      ord.transport.loadTime = o.loadTime || '08:00';
      ord.transport.vehicle = o.vehicle || ['NSZ 4512K', 'WGM 77PL3', 'NO 2684T', 'GD 1R88X', 'WX 5520C'][i % 5];
    }
    if (si >= 5) ord.transport.shippedAt = sd.wyslane;

    // Historia
    const H = (date, by, text, t) => ord.history.push({ at: `${date}T${t || '09:' + U.pad((i * 13) % 60)}`, by, text });
    H(o.ordered, o.by, 'Utworzono zamówienie (import z Comarch ERP XL)', '08:15');
    H(sd.potwierdzone, o.by, 'Zamówienie potwierdzone z klientem');
    if (sd.produkcja) H(sd.produkcja, 'u-tz', `Rozpoczęto produkcję – plan: tydz. ${o.plan}`, '07:30');
    if (sd.gotowe) H(sd.gotowe, o.stock ? 'u-jk' : 'u-tz', o.stock ? 'Części skompletowane z magazynu – gotowe do spakowania' : 'Produkcja zakończona – gotowe do spakowania', '14:00');
    if (sd.spakowane) {
      const s = U.packSum(ord.packages);
      H(sd.spakowane, 'u-jk', `Spakowano: ${s.n} szt., ${U.num(s.kg)} kg`, ord.packedAt.slice(11));
    }
    if (sd.transport) {
      const ch = ord.transport.offers.find((f) => f.id === ord.transport.chosen);
      H(sd.transport, 'u-os', `Zlecono transport: ${ch.carrier}, załadunek ${U.fmt(ord.transport.loadDate)} ${ord.transport.loadTime}`, '11:20');
    }
    if (sd.wyslane) H(sd.wyslane, 'u-os', 'Towar wyjechał z zakładu', '08:40');
    if (sd.zrealizowane) H(sd.zrealizowane, o.by, o.delivery === 'MONTAŻ' ? 'Montaż zakończony – protokół odbioru podpisany' : 'Dostawa potwierdzona przez klienta', '16:10');
    for (const c of ord.comments) H(c.at.slice(0, 10), c.by, 'Dodano komentarz', c.at.slice(11));
    ord.history.sort((a, b) => a.at.localeCompare(b.at));

    SEED.orders.push(ord);
  }

  const B1 = { note: 'Przetarg – kary umowne 0,2% wartości za każdy dzień opóźnienia', pen: { type: 'percent', rate: 0.2, cap: 20 } };
  const B2 = { note: 'Przetarg – kara 500 zł/dzień, termin nieprzekraczalny', pen: { type: 'fixed', rate: 500, cap: 10 } };
  const B3 = { note: 'Budżet obywatelski – odbiór musi nastąpić przed końcem roku', pen: { type: 'none', rate: 0, cap: 0 } };

  // ---- Zamówienia ----
  add({ nr: 'ZS-277/04/2026/PLA', by: 'u-mz', buyer: 'GMINA ZIELONA DOLINA', city: 'Zielona Dolina', delivery: 'MONTAŻ', ordered: '2026-04-29', xl: 38, plan: 43, due: '2026-11-16', montage: '2026-11-16', invoice: '2026-11-20', stage: 'zrealizowane', bomb: B1, value: 186400, dates: { wyslane: '2026-11-13', zrealizowane: '2026-11-17' } });
  add({ nr: 'ZS-175/07/2026/PLA', by: 'u-mz', buyer: 'MIASTO JASNOGRÓD', city: 'Jasnogród', delivery: 'MONTAŻ', ordered: '2026-07-16', xl: 38, plan: 42, due: '2026-10-26', montage: '2026-10-26', stage: 'zrealizowane', bomb: B1, value: 242900, dates: { wyslane: '2026-10-22', zrealizowane: '2026-10-27' } });
  add({ nr: 'ZS-305/07/2026/PLA', by: 'u-pw', buyer: 'Récré Soleil SARL', country: 'FR', city: 'Lyon', delivery: 'WYSYŁKA EXPORT', ordered: '2026-07-31', xl: 39, plan: 46, due: '2026-12-04', stage: 'spakowane', packs: [[320, 90, 90, 830], [140, 140, 180, 95], [140, 90, 90, 230]], offers: [['EuroDroga Spedycja', 1450, 'EUR', '2026-11-27', 4], ['TransAlpina', 1320, 'EUR', '2026-11-30', 5, 'Wymaga rozładunku przez klienta']] });
  add({ nr: 'ZS-4/08/2026/MET', by: 'u-ak', buyer: 'BAJKOWY ŚWIAT SPÓŁKA Z O.O.', city: 'Łódź', delivery: 'WYSYŁKA KRAJ', ordered: '2026-08-10', xl: 41, plan: 49, due: '2026-10-09', stage: 'produkcja', comments: [
    { by: 'u-ak', at: '2026-11-18T10:05', text: 'Klient pyta o nowy termin – proszę o informację z produkcji.' },
    { by: 'u-tz', at: '2026-11-18T13:40', text: 'Brak profili od dostawcy, dostawa materiału w tyg. 48. Realizacja przesunięta na tydz. 49.' },
  ] });
  add({ nr: 'ZS-151/08/2026/PLA', by: 'u-mz', buyer: 'GMINA KWIETNE POLE', city: 'Kwietne Pole', delivery: 'MONTAŻ', ordered: '2026-08-19', xl: 42, plan: 44, due: '2026-11-02', montage: '2026-11-02', invoice: '2026-11-04', stage: 'zrealizowane', bomb: B1, dates: { wyslane: '2026-10-30', zrealizowane: '2026-11-03' } });
  add({ nr: 'ZS-26/08/2026/PLA', by: 'u-ak', buyer: 'BAJKOWY ŚWIAT SPÓŁKA Z O.O.', city: 'Łódź', delivery: 'WYSYŁKA KRAJ', ordered: '2026-08-19', xl: 42, plan: 47, due: '2026-10-16', stage: 'gotowe' });
  add({ nr: 'ZS-174/07/2026/PLA', by: 'u-mz', buyer: 'GMINA MIASTO SOSNOWY BÓR', city: 'Sosnowy Bór', delivery: 'MONTAŻ', ordered: '2026-07-16', xl: 42, plan: 43, due: '2026-10-26', montage: '2026-10-26', invoice: '2026-11-20', stage: 'zrealizowane', bomb: B1, dates: { wyslane: '2026-10-23', zrealizowane: '2026-10-27' } });
  add({ nr: 'ZS-124/08/2026/PLA', by: 'u-mz', buyer: 'GMINA BRZOZOWY GAJ', city: 'Brzozowy Gaj', delivery: 'MONTAŻ', ordered: '2026-08-17', xl: 42, plan: 46, due: '2026-11-30', montage: '2026-11-27', stage: 'transport', bomb: B2, loadDate: '2026-11-26', loadTime: '07:30', vehicle: 'NSZ 4512K' });
  add({ nr: 'ZS-163/08/2026/PLA', by: 'u-mz', buyer: 'GMINA MALINOWE WZGÓRZE', city: 'Malinowe Wzgórze', delivery: 'MONTAŻ', ordered: '2026-08-20', xl: 42, plan: 45, due: '2026-11-20', montage: '2026-11-24', stage: 'wyslane', bomb: B1, shipped: '2026-11-23' });
  add({ nr: 'ZS-5/08/2026/MET', by: 'u-ak', buyer: 'BAJKOWY ŚWIAT SPÓŁKA Z O.O.', city: 'Łódź', delivery: 'WYSYŁKA KRAJ', ordered: '2026-08-10', xl: 42, plan: 49, due: '2026-10-16', stage: 'produkcja' });
  add({ nr: 'ZS-6/08/2026/MET', by: 'u-ak', buyer: 'BAJKOWY ŚWIAT SPÓŁKA Z O.O.', city: 'Łódź', delivery: 'WYSYŁKA KRAJ', ordered: '2026-08-10', xl: 42, plan: 50, due: '2026-10-16', stage: 'potwierdzone' });
  add({ nr: 'ZS-227/07/2026/PLA', by: 'u-pw', buyer: 'Rotaļu Sēta SIA', country: 'LV', city: 'Ryga', delivery: 'WYSYŁKA EXPORT', ordered: '2026-07-22', xl: 46, plan: 47, due: '2026-12-02', stage: 'gotowe' });
  add({ nr: 'ZS-295/07/2026/PLA', by: 'u-pw', buyer: 'Parc et Jeux SAS', country: 'FR', city: 'Bordeaux', delivery: 'WYSYŁKA EXPORT', ordered: '2026-07-28', xl: 46, plan: 48, due: '2026-12-04', stage: 'produkcja' });
  add({ nr: 'ZS-334/07/2026/PLA', by: 'u-pw', buyer: 'Giochi Verdi S.r.l.', country: 'IT', city: 'Mediolan', delivery: 'WYSYŁKA EXPORT', ordered: '2026-07-30', xl: 47, plan: 47, due: '2026-12-01', stage: 'spakowane', packs: [[300, 80, 150, 310]], dates: { spakowane: '2026-11-24' } });
  add({ nr: 'ZS-301/09/2026/PLA', by: 'u-pw', buyer: 'Giochi Verdi S.r.l.', country: 'IT', city: 'Mediolan', delivery: 'WYSYŁKA EXPORT', ordered: '2026-09-12', xl: 49, plan: 50, due: '2026-12-18', stage: 'potwierdzone' });
  add({ nr: 'ZS-321/07/2026/PLA', by: 'u-pw', buyer: 'Mänguväljak OÜ', country: 'EE', city: 'Tallinn', delivery: 'WYSYŁKA EXPORT', ordered: '2026-07-25', xl: 46, plan: 47, due: '2026-11-30', stage: 'transport', packs: [[180, 180, 30, 55, 'Paczka'], [360, 50, 50, 100, 'Paczka']], offers: [['Trans-Las Mazury', 980, 'EUR', '2026-11-26', 3], ['Bałtyk Cargo', 1100, 'EUR', '2026-11-27', 3]], loadDate: '2026-11-26', loadTime: '08:00', vehicle: 'NO 2684T', ship: 'UNA' });
  add({ nr: 'ZS-74/08/2026/PLA', by: 'u-pw', buyer: 'Mänguväljak OÜ', country: 'EE', city: 'Tallinn', delivery: 'WYSYŁKA EXPORT', ordered: '2026-08-05', xl: 47, plan: 47, due: '2026-11-30', stage: 'transport', packs: [[240, 120, 170, 460]], offers: [['Trans-Las Mazury', 980, 'EUR', '2026-11-26', 3], ['Bałtyk Cargo', 1100, 'EUR', '2026-11-27', 3]], loadDate: '2026-11-26', loadTime: '08:00', vehicle: 'NO 2684T', ship: 'UNA' });
  add({ nr: 'ZS-31/08/2026/PLA', by: 'u-pw', buyer: 'Žaidimų Kiemas UAB', country: 'LT', city: 'Kowno', delivery: 'WYSYŁKA EXPORT', ordered: '2026-08-12', xl: 47, plan: 47, due: '2026-12-05', stage: 'spakowane', packs: [[330, 90, 200, 240]] });
  add({ nr: 'ZS-277/09/2026/PLA', by: 'u-pw', buyer: 'Aktyvus Parkas UAB', country: 'LT', city: 'Wilno', delivery: 'WYSYŁKA EXPORT', ordered: '2026-09-08', xl: 47, plan: 47, due: '2026-12-03', stage: 'spakowane', pay: 'Brak płatności pozostałej kwoty – czekamy na przelew', packs: [[310, 90, 80, 340], [150, 60, 130, 120]], offers: [['Bałtyk Cargo', 690, 'EUR', '2026-11-27', 2], ['Trans-Las Mazury', 640, 'EUR', '2026-11-28', 2]], comments: [
    { by: 'u-pw', at: '2026-11-24T09:10', text: 'Klient potwierdził, że przelew wyjdzie do piątku. Do tego czasu proszę nie wysyłać.' },
  ] });
  add({ nr: 'ZS-280/07/2026/PLA', by: 'u-pw', buyer: 'Žaidimų Kiemas UAB', country: 'LT', city: 'Kowno', delivery: 'WYSYŁKA EXPORT', ordered: '2026-07-20', xl: 45, plan: 46, due: '2026-11-20', stage: 'wyslane', packs: [[320, 90, 50, 210]], shipped: '2026-11-19' });
  add({ nr: 'ZS-243/09/2026/PLA', by: 'u-pw', buyer: 'Žaidimų Kiemas UAB', country: 'LT', city: 'Kowno', delivery: 'WYSYŁKA EXPORT', ordered: '2026-09-19', xl: 48, plan: 49, due: '2026-12-11', stage: 'produkcja' });
  add({ nr: 'ZS-91/10/2026/PLA', by: 'u-ak', buyer: 'SPÓŁDZIELNIA MIESZKANIOWA „POD KLONAMI”', city: 'Jasnogród', delivery: 'MONTAŻ', ordered: '2026-10-14', xl: 49, plan: 50, due: '2026-12-15', stage: 'produkcja' });
  add({ nr: 'ZS-112/10/2026/PLA', by: 'u-mz', buyer: 'GMINA LEŚNA PRZYSTAŃ', city: 'Leśna Przystań', delivery: 'MONTAŻ', ordered: '2026-10-20', xl: 48, plan: 49, due: '2026-12-04', montage: '2026-12-07', stage: 'produkcja', bomb: B2, value: 154300 });
  add({ nr: 'ZS-140/10/2026/PLA', by: 'u-ak', buyer: 'PRZEDSZKOLE MIEJSKIE NR 5', city: 'Leśna Przystań', delivery: 'WYSYŁKA KRAJ', ordered: '2026-10-28', xl: 49, plan: 49, due: '2026-12-10', stage: 'potwierdzone' });
  add({ nr: 'ZS-190/08/2026/PLA', by: 'u-ak', buyer: 'Osiedle Klonowe Developer Sp. z o.o.', city: 'Gdańsk', delivery: 'WYSYŁKA KRAJ', ordered: '2026-08-21', xl: 47, plan: 47, due: '2026-11-30', stage: 'gotowe', value: 312000 });
  add({ nr: 'ZS-14/09/2026/PLA', by: 'u-pw', buyer: 'Detské Ihrisko s.r.o.', country: 'SK', city: 'Bratysława', delivery: 'WYSYŁKA EXPORT', ordered: '2026-09-02', xl: 47, plan: 48, due: '2026-12-07', stage: 'gotowe' });
  add({ nr: 'ZS-128/09/2026/PLA', by: 'u-mz', buyer: 'GMINA JAGODOWA ŁĄKA', city: 'Jagodowa Łąka', delivery: 'MONTAŻ', ordered: '2026-09-14', xl: 46, plan: 47, due: '2026-12-01', montage: '2026-11-30', stage: 'spakowane', bomb: B3, packs: [[300, 80, 170, 120], [120, 80, 140, 120], [330, 80, 105, 300]] });
  add({ nr: 'ZS-60/11/2026/PLA', by: 'u-ak', buyer: 'GMINA TĘCZOWO', city: 'Tęczowo', delivery: 'MONTAŻ', ordered: '2026-11-05', xl: 51, plan: 51, due: '2027-03-31', stage: 'potwierdzone' });

  // ---- Serwis: części zamienne i reklamacje (zamówienia RLS-) ----
  const SC = (type, origNr, issue, extra) => ({ type, origNr, issue, ref: '', decision: type === 'Reklamacja' ? 'W analizie' : null, free: false, ...extra });
  add({ nr: 'RLS-23/11/2026/PLA', kind: 'RLS', by: 'u-pk', buyer: 'GMINA ZIELONA DOLINA', city: 'Zielona Dolina', delivery: 'WYSYŁKA KRAJ', ordered: '2026-11-16', xl: 48, plan: 48, due: '2026-11-27', stage: 'spakowane', stock: true, value: 1840,
    items: [{ code: '12432-L', name: 'Łańcuch do huśtawki (kpl.)', qty: 2, h: 0.5 }, { code: '12432-S', name: 'Siedzisko kołyska', qty: 1, h: 0.5 }], packs: [[80, 60, 40, 12, 'Paczka']],
    svc: SC('Części zamienne', 'ZS-277/04/2026/PLA', 'Części po przeglądzie rocznym placu zabaw') });
  add({ nr: 'RLS-32/11/2026/PLA', kind: 'RLS', by: 'u-km', buyer: 'MIASTO JASNOGRÓD', city: 'Jasnogród', delivery: 'MONTAŻ', ordered: '2026-11-18', xl: 49, plan: 49, due: '2026-12-09', stage: 'produkcja', value: 0,
    items: [{ code: 'HDPE-PW-19', name: 'Panel HDPE wieży (wymiana)', qty: 1, h: 6 }],
    svc: SC('Reklamacja', 'ZS-175/07/2026/PLA', 'Pęknięty panel HDPE w wieży zestawu – zgłoszenie klienta ze zdjęciami', { ref: 'REK-041/2026', decision: 'Uznana', free: true }) });
  add({ nr: 'RLS-35/11/2026/PLA', kind: 'RLS', by: 'u-pk', buyer: 'Rotaļu Sēta SIA', country: 'LV', city: 'Ryga', delivery: 'WYSYŁKA EXPORT', ordered: '2026-11-21', xl: 48, plan: 48, due: '2026-12-04', stage: 'gotowe', stock: true, value: 2650,
    items: [{ code: 'SW-04-U', name: 'Uchwyty do Street Workout', qty: 6, h: 0.2 }, { code: 'SR-M10', name: 'Zestaw śrub M10 ocynk', qty: 4, h: 0 }],
    svc: SC('Części zamienne', 'ZS-227/07/2026/PLA', 'Dodatkowe uchwyty do zestawu') });
  add({ nr: 'RLS-28/11/2026/PLA', kind: 'RLS', by: 'u-km', buyer: 'GMINA MALINOWE WZGÓRZE', city: 'Malinowe Wzgórze', delivery: 'WYSYŁKA KRAJ', ordered: '2026-11-12', xl: 47, plan: 47, due: '2026-11-21', stage: 'wyslane', stock: true, value: 0, shipped: '2026-11-20',
    items: [{ code: 'SR-M10', name: 'Zestaw śrub M10 ocynk', qty: 10, h: 0 }], packs: [[40, 30, 20, 8, 'Paczka']], offers: [['Kurier Ekspres', 38, 'PLN', '2026-11-20', 1]],
    svc: SC('Reklamacja', 'ZS-163/08/2026/PLA', 'Brak elementów montażowych – śruby M10', { ref: 'REK-044/2026', decision: 'Uznana', free: true }) });
  add({ nr: 'RLS-37/11/2026/PLA', kind: 'RLS', by: 'u-km', buyer: 'Osiedle Klonowe Developer Sp. z o.o.', city: 'Gdańsk', delivery: 'WYSYŁKA KRAJ', ordered: '2026-11-24', xl: 50, plan: 50, due: '2026-12-15', stage: 'potwierdzone', value: 0,
    items: [{ code: 'MALOW', name: 'Poprawki lakiernicze – słupy', qty: 3, h: 2 }],
    svc: SC('Reklamacja', 'ZS-190/08/2026/PLA', 'Odpryski lakieru na słupach po transporcie', { ref: 'REK-047/2026' }) });

  // ---- Starsze realizacje (dla modułu Marketing: zdjęcia, referencje) ----
  add({ nr: 'ZS-212/06/2026/PLA', by: 'u-pw', buyer: 'Giochi Verdi S.r.l.', country: 'IT', city: 'Bergamo', delivery: 'WYSYŁKA EXPORT', ordered: '2026-06-10', xl: 30, plan: 29, due: '2026-08-07', stage: 'zrealizowane', value: 98000,
    items: [{ code: 'TE-210', name: 'Zestaw Terra 2', qty: 1, h: 56 }, { code: 'SW-04', name: 'Zestaw Street Workout', qty: 1, h: 30 }], dates: { wyslane: '2026-07-24', zrealizowane: '2026-07-29' } });
  add({ nr: 'ZS-98/05/2026/PLA', by: 'u-ak', buyer: 'PRZEDSZKOLE NIEPUBLICZNE „WESOŁY KRASNAL”', city: 'Zielona Dolina', delivery: 'MONTAŻ', ordered: '2026-05-12', xl: 26, plan: 26, due: '2026-07-03', montage: '2026-07-03', stage: 'zrealizowane', value: 64000,
    items: [{ code: '6503', name: 'Zestaw Milo 3', qty: 1, h: 48 }, { code: '5377', name: 'Bujak sprężynowy Konik', qty: 2, h: 4 }], dates: { wyslane: '2026-07-01', zrealizowane: '2026-07-03' } });

  // ---- Przesunięcia w planie produkcji z powodami: nr → [[z tyg., na tyg., powód (indeks U.DELAY_REASONS), notatka]] ----
  const SLIPS = {
    'ZS-277/04/2026/PLA': [[38, 43, 1, 'Kolejka po zamówieniach przetargowych z sierpnia']],
    'ZS-175/07/2026/PLA': [[38, 42, 0, 'Opóźniona dostawa płyt HDPE']],
    'ZS-305/07/2026/PLA': [[39, 43, 0, 'Brak rur ocynkowanych'], [43, 46, 1, '']],
    'ZS-4/08/2026/MET': [[41, 45, 0, 'Brak profili od dostawcy'], [45, 49, 0, 'Profile dotrą w tyg. 48']],
    'ZS-151/08/2026/PLA': [[42, 44, 4, 'Awaria giętarki do rur']],
    'ZS-26/08/2026/PLA': [[42, 47, 2, 'Klient zmienił kolorystykę']],
    'ZS-174/07/2026/PLA': [[42, 43, 5, 'Poprawki malowania']],
    'ZS-124/08/2026/PLA': [[42, 46, 2, 'Dodatkowe urządzenie w aneksie do umowy']],
    'ZS-163/08/2026/PLA': [[42, 45, 1, '']],
    'ZS-5/08/2026/MET': [[42, 49, 0, 'Brak profili – jak ZS-4/08/2026/MET']],
    'ZS-6/08/2026/MET': [[42, 46, 0, 'Brak profili'], [46, 50, 1, 'Kolejka – najpierw ZS-4 i ZS-5']],
    'ZS-227/07/2026/PLA': [[46, 47, 5, 'Poprawka spawów na wieży']],
    'ZS-295/07/2026/PLA': [[46, 48, 3, 'Czekamy na rysunki zmodyfikowanej wieży']],
    'ZS-301/09/2026/PLA': [[49, 50, 1, '']],
    'ZS-321/07/2026/PLA': [[46, 47, 1, '']],
    'ZS-280/07/2026/PLA': [[45, 46, 4, 'Awaria kabiny lakierniczej']],
    'ZS-243/09/2026/PLA': [[48, 49, 3, 'LZN26_4184 – słupy na nitonakrętki']],
    'ZS-91/10/2026/PLA': [[49, 50, 3, 'Czeka na instrukcję LZN26_4180']],
    'ZS-112/10/2026/PLA': [[48, 49, 1, 'Dwa przetargi w tym samym tygodniu']],
    'ZS-14/09/2026/PLA': [[47, 48, 6, 'Klient przesunął odbiór']],
    'ZS-128/09/2026/PLA': [[46, 47, 0, 'Brak siatek do zestawu linowego']],
  };
  for (const o of SEED.orders) {
    for (const [from, to, r, note] of SLIPS[o.nr] || []) {
      let at = U.addDays(U.weekMonday(from, Y), -3);
      if (at < U.addDays(o.orderDate, 3)) at = U.addDays(o.orderDate, 3);
      at = clampT(at);
      const reason = U.DELAY_REASONS[r];
      o.delays.push({ at: at + 'T12:00', by: 'u-tz', from, to, reason, note });
      o.history.push({ at: at + 'T12:00', by: 'u-tz', text: `Przesunięto produkcję: tydz. ${from} → ${to} (${reason}${note ? ': ' + note : ''})` });
    }
    o.history.sort((a, b) => a.at.localeCompare(b.at));
  }

  // ---- Transporty: jeden transport może zawierać kilka zamówień ----
  SEED.shipments = [];
  const groups = {};
  for (const o of SEED.orders) {
    const si = STAGE_KEYS.indexOf(o.stage);
    const t = o.transport;
    if (si < 3 || (si === 3 && !t.offers.length)) { o.transport = {}; delete o._ship; continue; }
    const key = o._ship || o.id;
    let sh = groups[key];
    if (!sh) {
      const n = SEED.shipments.length + 1;
      const created = o.stageDates.spakowane || o.orderDate;
      sh = groups[key] = {
        id: 'sh' + n, nr: `TR-${String(n).padStart(3, '0')}/${created.slice(5, 7)}/${created.slice(0, 4)}`,
        orders: [], offers: t.offers.map((f) => ({ ...f })), chosen: si >= 4 ? t.chosen : null,
        loadDate: si >= 4 ? t.loadDate : null, loadTime: si >= 4 ? t.loadTime : '', vehicle: si >= 4 ? t.vehicle : '',
        shippedAt: t.shippedAt || null, status: si >= 5 ? 'wyslany' : si === 4 ? 'zlecony' : 'szuka',
        requests: [], createdAt: created + 'T12:00', by: 'u-os', note: '',
      };
      SEED.shipments.push(sh);
    }
    sh.orders.push(o.id);
    o.shipmentId = sh.id;
    o.transport = {};
    delete o._ship;
  }
  const shOf = (nr) => SEED.shipments.find((s) => s.orders.includes(SEED.orders.find((o) => o.nr === nr).id));
  shOf('ZS-305/07/2026/PLA').requests.push({ at: '2026-11-23T10:15', by: 'u-os', carriers: ['c2', 'c3', 'c4'] });
  shOf('ZS-277/09/2026/PLA').requests.push({ at: '2026-11-23T11:40', by: 'u-os', carriers: ['c1', 'c5'] });

  SEED.carriers = [
    { id: 'c1', name: 'Bałtyk Cargo', email: 'oferty@baltykcargo.example', countries: ['PL', 'LT', 'LV', 'EE', 'DE', 'CZ', 'SK'], note: 'Drobnica i palety, dobre ceny na kraje bałtyckie' },
    { id: 'c2', name: 'EuroDroga Spedycja', email: 'spot@eurodroga.example', countries: ['FR', 'IT', 'DE', 'PL'], note: 'Europa Zachodnia' },
    { id: 'c3', name: 'TransAlpina', email: 'oferty@transalpina.example', countries: ['FR', 'IT', 'DE', 'SK', 'CZ'], note: 'Rozładunek zwykle po stronie klienta' },
    { id: 'c4', name: 'Kontynent Logistics', email: 'zapytania@kontynent.example', countries: ['PL', 'DE', 'FR', 'IT', 'CZ', 'SK', 'LT', 'LV', 'EE'], note: '' },
    { id: 'c5', name: 'Trans-Las Mazury', email: 'biuro@translas.example', countries: ['PL', 'LT', 'LV', 'EE'], note: 'Lokalny przewoźnik, całe auta, HDS' },
    { id: 'c6', name: 'Kurier Ekspres', email: '', countries: ['PL', 'LT', 'LV', 'EE', 'DE', 'CZ', 'SK', 'FR', 'IT'], note: 'Paczki do 31,5 kg – części zamienne' },
    { id: 'c7', name: 'Transport własny NOVUM', email: '', countries: ['PL'], note: 'Auta + ekipa montażowa' },
  ];

  // ---- Zadania działu konstrukcyjnego ----
  SEED.tasks = [];
  function T(id, todo, dev, cat, desc, ref, by, reqDept, created, expected, assignee, planned, status, priority, comments) {
    const t = { id, todo, dev, cat, desc, ref: ref || '', by, reqDept, created, expected, assignee: assignee || null, planned: planned || null, status, priority: priority || 'Normalny', comments: comments || [], history: [] };
    t.history.push({ at: created + 'T08:30', by, text: 'Utworzono zadanie' });
    if (assignee) t.history.push({ at: created + 'T10:00', by: assignee, text: `Przyjęto zadanie (${SEED.users.find((u) => u.id === assignee).name})` });
    if (status === 'Zakończone') t.history.push({ at: (planned || expected) + 'T15:00', by: assignee, text: 'Zadanie zakończone' });
    SEED.tasks.push(t);
  }
  T('LZN26_4176', 'Wycena', 'Jednorazowa realizacja', 'Przetarg', 'Wycena 3824MA2 – wersja z daszkiem HPL', '', 'u-mz', 'Sprzedaż Przetarg', '2026-11-04', '2026-11-06', 'u-kl', '2026-11-06', 'Zakończone', 'Wysoki');
  T('LZN26_4177', 'Wycena', 'Jednorazowa realizacja', 'Przetarg', 'Wycena 30159EPZK – statek piracki w wersji skróconej', '', 'u-mz', 'Sprzedaż Przetarg', '2026-11-04', '2026-11-09', 'u-kl', '2026-11-09', 'Zakończone', 'Wysoki');
  T('LZN26_4180', 'Instrukcja', 'Istniejące urządzenie', 'Zamówienie', '5377 – instrukcja montażu w wersji z kotwami chemicznymi', 'ZS-91/10/2026/PLA', 'u-ak', 'Sprzedaż Kontrakt', '2026-11-10', '2026-11-26', 'u-kl', '2026-11-26', 'W toku');
  T('LZN26_4181', 'Dokumentacja', 'Istniejące urządzenie', 'Aktualizacja', '67601 – zmniejszenie wewnętrznej średnicy tuby z 34 mm na 30 mm w celu ułatwienia spawania', '', 'u-tz', 'Produkcja', '2026-11-12', '2026-11-24', 'u-ed', '2026-11-24', 'W toku', 'Normalny', [
    { by: 'u-ed', at: '2026-11-21T12:10', text: 'Potrzebuję potwierdzenia od produkcji, czy zmiana dotyczy też wersji MET.' },
  ]);
  T('LZN26_4182', 'Karta techniczna', 'Istniejące urządzenie', 'Niezgodność', 'Niezgodność w wymiarach oraz powierzchni stref bezpiecznych na kartach technicznych: 18203, 18302, 1505-A, 6810', '', 'u-pw', 'Sprzedaż Export', '2026-11-13', '2026-11-20', null, null, 'Nowe', 'Wysoki');
  T('LZN26_4183', 'Wycena', 'Modyfikacja', 'Zapytanie ofertowe', 'Wycena LZN26_4062 – wariant z dachem HPL', '', 'u-pw', 'Sprzedaż Export', '2026-11-18', '2026-11-27', 'u-kl', '2026-11-27', 'Nowe');
  T('LZN26_4184', 'Dokumentacja', 'Istniejące urządzenie', 'Zamówienie', '6503 Zestaw Milo 3 – słupy na nitonakrętki', 'ZS-243/09/2026/PLA', 'u-tz', 'Produkcja', '2026-11-16', '2026-11-23', 'u-ed', '2026-11-20', 'Zakończone');
  T('LZN26_4185', 'Dokumentacja', 'Istniejące urządzenie', 'Zamówienie', '6508 Zestaw Milo 8 – aktualizacja rysunków złożeniowych', '', 'u-tz', 'Produkcja', '2026-11-16', '2026-11-23', 'u-ed', '2026-11-23', 'Zakończone');
  T('LZN26_4186', 'Dokumentacja', 'Istniejące urządzenie', 'Zamówienie', '60001MP-C Zestaw Urbi 1 – dokumentacja do odbioru przetargowego', 'ZS-112/10/2026/PLA', 'u-mz', 'Sprzedaż Przetarg', '2026-11-19', '2026-11-28', 'u-ed', '2026-11-27', 'W toku', 'Wysoki');
  T('LZN26_4187', 'Wycena', 'Jednorazowa realizacja', 'Przetarg', 'Wycena 3542 – karuzela w wersji integracyjnej (przetarg Gmina Słoneczna Polana)', '', 'u-mz', 'Sprzedaż Przetarg', '2026-11-20', '2026-11-27', 'u-kl', '2026-11-26', 'Do weryfikacji', 'Wysoki');
  T('LZN26_4188', 'Wycena', 'Jednorazowa realizacja', 'Przetarg', 'Wycena 7213EPZ – zjeżdżalnia ze stali nierdzewnej', '', 'u-mz', 'Sprzedaż Przetarg', '2026-11-20', '2026-11-25', 'u-kl', null, 'Nowe', 'Wysoki');
  T('LZN26_4189', 'Karta techniczna', 'Modyfikacja', 'Zapytanie ofertowe', 'Zestaw sprawnościowy Quadro Simple 42550-A – wykonanie w wersji Metal', 'OF-118/11/2026', 'u-ak', 'Sprzedaż Kontrakt', '2026-11-21', '2026-12-02', 'u-ed', '2026-12-01', 'W toku');
  T('LZN26_4190', 'Wycena', 'Modyfikacja', 'Zapytanie ofertowe', 'Quadro Simple 42550-A Metal – wycena (do zad. LZN26_4189)', 'OF-118/11/2026', 'u-ak', 'Sprzedaż Kontrakt', '2026-11-21', '2026-12-02', null, null, 'Nowe');
  T('LZN26_4191', 'Dokumentacja', 'Jednorazowa realizacja', 'Zamówienie', 'Psi park – tor agility w niestandardowym wymiarze 12 × 18 m', 'ZS-60/11/2026/PLA', 'u-ak', 'Sprzedaż Kontrakt', '2026-11-23', '2026-12-09', 'u-kl', '2026-12-08', 'Nowe');
  T('LZN26_4192', 'Wycena', 'Jednorazowa realizacja', 'Przetarg', 'Wycena 15288 – ławka w wersji metalowej', '', 'u-mz', 'Sprzedaż Przetarg', '2026-11-24', '2026-12-01', null, null, 'Nowe');

  // ---- Zadania: szacowany czas, kod produktu, blokady produkcji, akceptacja ----
  const EST = { Wycena: 3, 'Karta techniczna': 6, Instrukcja: 6, Dokumentacja: 12, Rysunek: 4 };
  const TX = {
    LZN26_4176: { code: '3824MA2', comarch: true },
    LZN26_4177: { code: '30159EPZK', comarch: true },
    LZN26_4180: { code: '5377', est: 6, blocks: true },
    LZN26_4181: { code: '67601', est: 4 },
    LZN26_4182: { code: '18203', est: 6 },
    LZN26_4183: { code: '3824MA2', est: 3, returned: { by: 'u-pw', at: '2026-11-24T15:20', note: 'Brak wariantu z dachem płaskim – klient prosił o dwie opcje. Proszę dodać.' } },
    LZN26_4184: { code: '6503', est: 8, blocks: true },
    LZN26_4185: { code: '6508', est: 10 },
    LZN26_4186: { code: '60001MP-C', est: 12, blocks: true },
    LZN26_4187: { code: '3542', est: 4, review: { by: 'u-kl', at: '2026-11-25T09:40', note: 'Wycena w pliku na Dysku – wariant integracyjny droższy o ok. 18% przez szersze siedziska.' } },
    LZN26_4188: { code: '7213EPZ', est: 3 },
    LZN26_4189: { code: '42550-A', est: 8 },
    LZN26_4190: { code: '42550-A', est: 4 },
    LZN26_4191: { code: 'DP-AG1', est: 16, blocks: true },
    LZN26_4192: { code: '15288', est: 3 },
  };
  for (const t of SEED.tasks) {
    const x = TX[t.id] || {};
    t.code = x.code || '';
    t.est = x.est || EST[t.todo] || 4;
    t.blocks = !!x.blocks;
    t.review = null;
    t.comarch = null;
    if (x.returned) {
      t.status = 'Do poprawy';
      t.review = { state: 'returned', ...x.returned };
      t.history.push({ at: '2026-11-24T11:00', by: t.assignee, text: 'Przekazano do weryfikacji' });
      t.history.push({ at: x.returned.at, by: x.returned.by, text: `Zwrócono do poprawki: ${x.returned.note}` });
    }
    if (x.review) {
      t.review = { state: 'pending', ...x.review };
      t.history.push({ at: x.review.at, by: x.review.by, text: `Przekazano do weryfikacji: ${x.review.note}` });
    }
    if (t.status === 'Zakończone') {
      const at = (t.planned || t.expected) + 'T15:30';
      t.review = { state: 'accepted', by: t.by, at, note: '' };
      if (t.todo === 'Wycena') t.comarch = x.comarch ? { by: t.by, at } : null;
    }
    t.history.sort((a, b) => a.at.localeCompare(b.at));
  }

  // ---- Biblioteka dokumentacji: linki do plików na Dysku Google (demo – linki nie prowadzą do prawdziwych plików) ----
  const pname = (code) => (PRODUCTS.find((p) => p[0] === code) || [code, code === '67601' ? 'Rura 34 mm (element 67601)' : code])[1];
  const DOC = (code, kind, name, ver, at, by, extra) => ({
    id: 'd' + (SEED.docs.length + 1), code, product: pname(code), kind, name, ver, at, by,
    url: `https://drive.google.com/file/d/demo-${code}-${kind.slice(0, 3).toLowerCase()}-${ver.toLowerCase()}/view`,
    taskId: null, client: false, ...extra,
  });
  SEED.docs = [];
  SEED.docs.push(DOC('6503', 'Karta techniczna', 'KT 6503 Zestaw Milo 3', 'C', '2026-06-12T10:00', 'u-ed', { client: true }));
  SEED.docs.push(DOC('6503', 'Instrukcja', 'Instrukcja montażu – Milo 3', 'B', '2026-05-20T10:00', 'u-ed', { client: true }));
  SEED.docs.push(DOC('6503', 'Rysunek', 'Rysunek złożeniowy – słupy na nitonakrętki', 'A', '2026-09-02T10:00', 'u-ed'));
  SEED.docs.push(DOC('6503', 'Rysunek', 'Rysunek złożeniowy – słupy na nitonakrętki', 'B', '2026-11-20T14:30', 'u-ed', { taskId: 'LZN26_4184' }));
  SEED.docs.push(DOC('6508', 'Rysunek', 'Rysunki złożeniowe – Milo 8', 'C', '2026-11-23T13:10', 'u-ed', { taskId: 'LZN26_4185' }));
  SEED.docs.push(DOC('6508', 'Karta techniczna', 'KT 6508 Zestaw Milo 8', 'B', '2026-04-18T09:00', 'u-kl', { client: true }));
  SEED.docs.push(DOC('60001MP-C', 'Karta techniczna', 'KT 60001MP-C Zestaw Urbi 1', 'D', '2026-07-01T09:00', 'u-kl', { client: true }));
  SEED.docs.push(DOC('60001MP-C', 'Certyfikat', 'Certyfikat zgodności PN-EN 1176 – Urbi 1', 'A', '2026-02-10T09:00', 'u-kl', { client: true }));
  SEED.docs.push(DOC('60001MP-C', 'Dokumentacja', 'Dokumentacja odbiorowa – przetarg Leśna Przystań (szkic)', 'A', '2026-11-24T16:00', 'u-ed', { taskId: 'LZN26_4186' }));
  SEED.docs.push(DOC('42550-A', 'Karta techniczna', 'KT 42550-A Quadro Simple', 'A', '2026-03-03T09:00', 'u-ed', { client: true }));
  SEED.docs.push(DOC('3542', 'Wycena', 'Wycena 3542 – karuzela integracyjna.xlsx', 'A', '2026-11-25T09:35', 'u-kl', { taskId: 'LZN26_4187' }));
  SEED.docs.push(DOC('5377', 'Instrukcja', 'Instrukcja montażu – Konik, kotwy chemiczne (robocza)', 'A', '2026-11-24T12:00', 'u-kl', { taskId: 'LZN26_4180' }));
  SEED.docs.push(DOC('12432MPN', 'Karta techniczna', 'KT 12432MPN Huśtawka wahadłowa podwójna', 'B', '2026-01-15T09:00', 'u-kl', { client: true }));
  SEED.docs.push(DOC('3824MA2', 'Wycena', 'Wycena 3824MA2 – daszek HPL.xlsx', 'A', '2026-11-06T12:00', 'u-kl', { taskId: 'LZN26_4176' }));

  // ---- Marketing: kampanie, wydarzenia i komunikaty ----
  // countries / segments puste = wszyscy klienci; en = wersja dla klientów zagranicznych; prep = lista przygotowań
  let pn = 0;
  const P = (text, to, due, doneBy) => ({ id: 'p' + ++pn, text, to, due, done: doneBy ? { by: doneBy, at: U.addDays(due, -1) + 'T15:00' } : null });
  SEED.events = [
    { id: 'e1', title: 'Pierwszy newsletter – nowości 2027 i produkty PlayNOW', type: 'Newsletter', date: '2026-12-03', end: '', place: 'e-mail', countries: [], segments: [], visible: true, status: 'W przygotowaniu', by: 'u-mw',
      desc: 'Zapowiedź kolekcji 2027, produkty dostępne od ręki, realizacje roku, życzenia świąteczne.',
      en: { title: 'Our first newsletter – 2027 news and PlayNOW products', desc: 'A preview of the 2027 collection, products available from stock, projects of the year and season’s greetings.' },
      prep: [P('Tematy od działów', 'u-mw', '2026-11-23', 'u-mw'), P('Wybór narzędzia do wysyłki (np. FreshMail, Mailchimp)', 'u-mw', '2026-11-24'), P('Lista odbiorców ze zgodą na newsletter', 'dept:sprzedaz', '2026-11-27'),
        P('Teksty i zdjęcia', 'u-mw', '2026-11-28'), P('Tłumaczenie EN', 'u-mw', '2026-11-30'), P('Akceptacja zarządu', 'dept:zarzad', '2026-12-01'), P('Wysyłka', 'u-mw', '2026-12-03')] },
    { id: 'e2', title: 'Webinar: place zabaw integracyjne – jak spełnić wymagania dostępności', type: 'Webinar', date: '2026-12-10', end: '', place: 'online', countries: ['PL'], segments: ['Samorząd (JST)', 'Architekt / projektant'], visible: true, status: 'Planowane', by: 'u-mw',
      desc: 'Godzinny webinar dla samorządów i projektantów – normy, przykłady realizacji, pytania i odpowiedzi.', en: null,
      prep: [P('Temat i prowadzący', 'u-mz', '2026-11-19', 'u-mz'), P('Zaproszenia', 'u-mw', '2026-11-26'), P('Prezentacja', 'u-ns', '2026-12-05'), P('Próba techniczna', 'u-mw', '2026-12-09')] },
    { id: 'e3', title: 'Akcja PlayNOW – produkty od ręki na koniec roku', type: 'Promocja', date: '2026-12-01', end: '2026-12-31', place: '', countries: [], segments: ['Dystrybutor', 'Firma / inwestor'], visible: true, status: 'Opublikowane', by: 'u-mw',
      desc: 'Wybrane urządzenia z magazynu z wysyłką w 5 dni roboczych.',
      en: { title: 'PlayNOW – ready-to-ship products for the end of the year', desc: 'Selected items from stock, shipped within 5 working days.' },
      prep: [P('Lista produktów z magazynu', 'dept:magazyn', '2026-11-20', 'u-jk'), P('Ulotka PlayNOW (PL i EN)', 'u-ns', '2026-11-24', 'u-ns'), P('Informacja dla handlowców', 'u-mw', '2026-11-28')] },
    { id: 'e4', title: 'Szkolenie handlowców – kolekcja Terra', type: 'Szkolenie', date: '2026-12-05', end: '', place: 'Szczytno, sala konferencyjna', countries: [], segments: [], visible: false, status: 'Planowane', by: 'u-mw',
      desc: 'Szkolenie produktowe dla działu sprzedaży i serwisu.', en: null,
      prep: [P('Prezentacja kolekcji Terra', 'u-mw', '2026-12-02'), P('Próbki materiałów i kolorów', 'dept:produkcja', '2026-12-04'), P('Karty techniczne Terra – aktualne wersje', 'dept:konstrukcja', '2026-12-03')] },
    { id: 'e5', title: 'Premiera Katalogu 2027', type: 'Premiera', date: '2027-01-15', end: '', place: 'novum4kids.pl', countries: [], segments: [], visible: true, status: 'W przygotowaniu', by: 'u-mw',
      desc: 'Nowy katalog w wersji PDF i drukowanej, wysyłka do stałych klientów.',
      en: { title: 'Launch of the 2027 Catalogue', desc: 'The new catalogue in PDF and print, sent to all regular customers.' },
      prep: [P('Zdjęcia nowych urządzeń (sesja w zakładzie)', 'u-ns', '2026-12-12'), P('Aktualne karty techniczne', 'dept:konstrukcja', '2026-12-18'), P('Ceny 2027', 'dept:zarzad', '2026-12-20'),
        P('Skład i korekta', 'u-ns', '2027-01-05'), P('Wersja EN', 'u-mw', '2027-01-08'), P('Druk', 'u-mw', '2027-01-11')] },
    { id: 'e6', title: 'Dzień otwarty w zakładzie w Szczytnie dla architektów', type: 'Wydarzenie', date: '2027-02-19', end: '', place: 'Szczytno, zakład produkcyjny', countries: ['PL'], segments: ['Architekt / projektant'], visible: true, status: 'Planowane', by: 'u-mw',
      desc: 'Zwiedzanie produkcji, prezentacja materiałów i technologii.', en: null, prep: [] },
    { id: 'e7', title: 'Targi branżowe – stoisko NOVUM (do potwierdzenia)', type: 'Targi', date: '2027-03-17', end: '2027-03-19', place: 'do ustalenia', countries: [], segments: [], visible: false, status: 'Planowane', by: 'u-mw',
      desc: 'Wstępna rezerwacja stoiska – czekamy na decyzję zarządu.', en: null,
      prep: [P('Decyzja o udziale i budżet', 'dept:zarzad', '2026-12-05'), P('Rezerwacja stoiska', 'u-mw', '2026-12-15'), P('Lista klientów do zaproszenia', 'dept:sprzedaz', '2027-02-17'),
        P('Urządzenie na stoisko', 'dept:produkcja', '2027-02-24'), P('Transport na targi', 'dept:spedycja', '2027-03-10')] },
    { id: 'e8', title: 'Przerwa świąteczna – zakład nieczynny 24.12–1.01', type: 'Komunikat', date: '2026-12-24', end: '2027-01-01', place: '', countries: [], segments: [], visible: true, status: 'Opublikowane', by: 'u-mw',
      desc: 'Zamówienia złożone po 15 grudnia realizujemy od 4 stycznia. Serwis pilny: telefon dyżurny.',
      en: { title: 'Christmas break – plant closed 24.12–1.01', desc: 'Orders placed after 15 December will be processed from 4 January. Urgent service: on-call phone.' }, prep: [] },
    { id: 'e9', title: 'Nowy cennik eksportowy 2027 (EUR) od 1 stycznia', type: 'Komunikat', date: '2027-01-01', end: '', place: '', countries: [], segments: ['Dystrybutor'], visible: true, status: 'W przygotowaniu', by: 'u-mw',
      desc: 'Nowe ceny obowiązują dla zamówień złożonych od 1 stycznia 2027.', en: { title: 'New 2027 export price list (EUR) from 1 January', desc: 'New prices apply to orders placed from 1 January 2027.' },
      prep: [P('Ceny 2027 – akceptacja', 'dept:zarzad', '2026-12-10'), P('Cennik EUR – skład PDF', 'u-ns', '2026-12-17'), P('Wysyłka do dystrybutorów', 'dept:sprzedaz', '2026-12-20')] },
  ];

  // ---- Bank tematów do newslettera (zgłasza każdy dział) ----
  SEED.topics = [
    { id: 'tp1', text: 'Zestaw Terra 2 – nowa wersja kolorystyczna', by: 'u-pw', at: '2026-11-18T10:20', eventId: 'e1' },
    { id: 'tp2', text: 'Certyfikat PN-EN 1176 dla zestawu Urbi 1', by: 'u-kl', at: '2026-11-20T14:05', eventId: null },
    { id: 'tp3', text: 'Realizacja w Jasnogrodzie – 240 tys. zł, plac integracyjny', by: 'u-mz', at: '2026-11-21T09:40', eventId: 'e1' },
    { id: 'tp4', text: 'Produkty PlayNOW od ręki – lista z magazynu', by: 'u-jk', at: '2026-11-22T12:15', eventId: 'e1' },
    { id: 'tp5', text: 'Psi parki – nowa kategoria w ofercie', by: 'u-ak', at: '2026-11-24T16:30', eventId: null },
  ];

  // ---- Zlecenia do marketingu (zamiast maili) ----
  SEED.mreqs = [];
  const M = (id, type, title, ref, lang, by, created, expected, assignee, status, priority, extra) => {
    const r = { id, type, title, desc: '', ref: ref || '', lang, by, created, expected, assignee: assignee || null, status, priority: priority || 'Normalny', files: [], comments: [], history: [], review: null, ...extra };
    r.history.push({ at: created + 'T09:15', by, text: 'Utworzono zlecenie' });
    if (assignee) r.history.push({ at: created + 'T11:00', by: assignee, text: `Przyjęto zlecenie (${SEED.users.find((u) => u.id === assignee).name})` });
    if (r.review && r.review.state === 'pending') r.history.push({ at: r.review.at, by: r.review.by, text: `Przekazano do akceptacji: ${r.review.note}` });
    if (r.review && r.review.state === 'returned') {
      r.history.push({ at: U.addDays(r.review.at.slice(0, 10), -1) + 'T15:00', by: assignee, text: 'Przekazano do akceptacji' });
      r.history.push({ at: r.review.at, by: r.review.by, text: `Zwrócono do poprawki: ${r.review.note}` });
    }
    if (r.review && r.review.state === 'accepted') r.history.push({ at: r.review.at, by: r.review.by, text: 'Zaakceptowano' });
    SEED.mreqs.push(r);
  };
  const MF = (name, slug, at, by) => ({ id: 'mf-' + slug, name, url: `https://drive.google.com/file/d/demo-mk-${slug}/view`, at, by });
  M('MKT-030', 'Wizualizacja', 'Wizualizacja dla Spółdzielni „Pod Klonami” – wariant z psim parkiem', 'OF-121/11/2026', 'PL', 'u-ak', '2026-11-12', '2026-11-18', 'u-ns', 'Zakończone', 'Normalny', {
    desc: 'Dwie wizualizacje: plac zabaw + psi park na terenie między blokami. Rzut z góry i widok z perspektywy.',
    files: [MF('Wizualizacja Pod Klonami – widok 1 i 2.pdf', 'podklonami', '2026-11-17T15:40', 'u-ns')], review: { state: 'accepted', by: 'u-ak', at: '2026-11-18T09:10', note: '' } });
  M('MKT-031', 'Wizualizacja', 'Wizualizacja do przetargu Gmina Słoneczna Polana – karuzela integracyjna + Milo 8', 'Przetarg Słoneczna Polana', 'PL', 'u-mz', '2026-11-19', '2026-11-27', 'u-ns', 'W toku', 'Wysoki', {
    desc: 'Wizualizacja na podkładzie z mapy działki (w załączniku do SIWZ). Musi pokazać strefy bezpieczeństwa.' });
  M('MKT-032', 'Prezentacja', 'Prezentacja dla Giochi Verdi (IT) – kolekcja Terra i Street Workout', 'ZS-301/09/2026/PLA', 'EN', 'u-pw', '2026-11-20', '2026-12-02', 'u-mw', 'Nowe', 'Normalny', {
    desc: 'Krótka prezentacja (10–12 slajdów) na spotkanie z dystrybutorem, z realizacją w Bergamo.' });
  M('MKT-033', 'Materiał drukowany', 'Ulotka PlayNOW A5 – produkty od ręki, PL i EN', '', 'PL', 'u-ak', '2026-11-16', '2026-11-24', 'u-ns', 'Do weryfikacji', 'Normalny', {
    desc: 'Na akcję PlayNOW (grudzień). Lista produktów od magazynu.',
    files: [MF('Ulotka PlayNOW A5 – projekt.pdf', 'playnow', '2026-11-24T16:05', 'u-ns')],
    review: { state: 'pending', by: 'u-ns', at: '2026-11-24T16:10', note: 'Projekt gotowy – wersja PL i EN w jednym pliku.' } });
  M('MKT-034', 'Post / social media', 'Post o realizacji w Sosnowym Borze – klient przesłał zdjęcia', 'ZS-174/07/2026/PLA', 'PL', 'u-mz', '2026-11-21', '2026-11-28', 'u-mw', 'Nowe', 'Normalny', {
    desc: 'Zdjęcia są w folderze realizacji (karta zamówienia). Klient zgodził się na podanie nazwy.' });
  M('MKT-035', 'Tłumaczenie', 'Karta produktu 6503 Milo 3 po łotewsku (dla Rotaļu Sēta SIA)', 'ZS-227/07/2026/PLA', 'LV', 'u-pw', '2026-11-18', '2026-11-23', 'u-mw', 'Do poprawy', 'Normalny', {
    files: [MF('KT 6503 – LV.pdf', 'kt6503lv', '2026-11-23T12:00', 'u-mw')],
    review: { state: 'returned', by: 'u-pw', at: '2026-11-24T10:30', note: 'Brakuje tłumaczenia stref bezpieczeństwa na str. 2.' } });
  M('MKT-036', 'Zdjęcia / film', 'Sesja zdjęciowa urządzeń Terra w zakładzie – do Katalogu 2027', '', 'PL', 'u-admin', '2026-11-10', '2026-12-12', 'u-ns', 'W toku', 'Normalny', {
    desc: 'Termin uzgodnić z produkcją – urządzenia zmontowane na placu przed wysyłką.' });
  M('MKT-037', 'Prezentacja', 'Prezentacja firmy na spotkanie z dystrybutorem z Estonii (Mänguväljak OÜ)', 'ZS-74/08/2026/PLA', 'EN', 'u-pw', '2026-11-24', '2026-11-26', null, 'Nowe', 'Wysoki', {
    desc: 'Wystarczy aktualna prezentacja firmy EN + 3 realizacje z krajów bałtyckich.' });

  // ---- Materiały sprzedażowe (linki do Dysku Google, demo) ----
  const MAT = (kind, name, lang, ver, at, by, extra) => ({
    id: 'm' + (SEED.materials.length + 1), kind, name, lang, ver, at, by, validTo: null, client: false, note: '',
    url: `https://drive.google.com/file/d/demo-mat-${SEED.materials.length + 1}/view`, ...extra,
  });
  SEED.materials = [];
  SEED.materials.push(MAT('Katalog', 'Katalog główny', 'PL', '2025', '2025-02-10T09:00', 'u-mw', { client: true }));
  SEED.materials.push(MAT('Katalog', 'Katalog główny', 'PL', '2026', '2026-02-12T09:00', 'u-mw', { client: true }));
  SEED.materials.push(MAT('Katalog', 'Katalog główny', 'EN', '2026', '2026-02-20T09:00', 'u-mw', { client: true }));
  SEED.materials.push(MAT('Katalog', 'Katalog główny', 'DE', '2025', '2025-03-15T09:00', 'u-mw', { client: true, note: 'Wersja DE 2026 nie powstała – używać EN' }));
  SEED.materials.push(MAT('Cennik', 'Cennik krajowy', 'PL', '2026/1', '2026-01-05T09:00', 'u-mw', { validTo: '2026-06-30' }));
  SEED.materials.push(MAT('Cennik', 'Cennik krajowy', 'PL', '2026/2', '2026-07-01T09:00', 'u-mw', { validTo: '2026-12-31' }));
  SEED.materials.push(MAT('Cennik', 'Cennik eksportowy EUR', 'EN', '2026', '2026-01-08T09:00', 'u-mw', { validTo: '2026-12-31' }));
  SEED.materials.push(MAT('Cennik', 'Cennik części zamiennych', 'PL', '2026', '2026-01-08T09:00', 'u-mw', { validTo: '2026-12-31', note: 'Dla serwisu' }));
  SEED.materials.push(MAT('Prezentacja', 'Prezentacja firmy NOVUM', 'PL', 'v4', '2025-10-01T09:00', 'u-mw', { client: true }));
  SEED.materials.push(MAT('Prezentacja', 'Prezentacja firmy NOVUM', 'PL', 'v5', '2026-09-10T09:00', 'u-mw', { client: true }));
  SEED.materials.push(MAT('Prezentacja', 'Prezentacja firmy NOVUM', 'EN', 'v5', '2026-09-12T09:00', 'u-mw', { client: true }));
  SEED.materials.push(MAT('Prezentacja', 'Place zabaw integracyjne – dla samorządów', 'PL', 'v2', '2026-10-20T09:00', 'u-ns', { client: true }));
  SEED.materials.push(MAT('Ulotka', 'Ulotka PlayNOW A5', 'PL', '2026/1', '2026-06-02T09:00', 'u-ns', { client: true }));
  SEED.materials.push(MAT('Zdjęcia', 'Zdjęcia realizacji 2026 (folder)', '', '2026', '2026-11-04T09:00', 'u-mw', { note: 'Tylko realizacje ze zgodą klienta' }));
  SEED.materials.push(MAT('Wzór oferty', 'Wzór oferty handlowej', 'PL', 'v3', '2026-04-14T09:00', 'u-mw'));
  SEED.materials.push(MAT('Wzór oferty', 'Wzór oferty handlowej', 'EN', 'v3', '2026-04-14T09:00', 'u-mw'));
  SEED.materials.push(MAT('Logo i identyfikacja', 'Księga znaku i logotypy NOVUM', '', '2026', '2026-01-20T09:00', 'u-mw', { note: 'Dla dystrybutorów i agencji' }));

  // ---- Realizacje: zdjęcia od klientów, zgody, referencje ----
  const SHOW = {
    'ZS-277/04/2026/PLA': { status: 'todo' },
    'ZS-175/07/2026/PLA': { status: 'published', asked: { by: 'u-mw', at: '2026-10-28T10:00' }, photos: 'https://drive.google.com/drive/folders/demo-real-jasnogrod', consent: 'full', refLetter: 'https://drive.google.com/file/d/demo-ref-jasnogrod/view', channels: ['Strona www', 'Facebook', 'LinkedIn'], note: '' },
    'ZS-151/08/2026/PLA': { status: 'asked', asked: { by: 'u-mw', at: '2026-11-05T09:30' } },
    'ZS-174/07/2026/PLA': { status: 'photos', asked: { by: 'u-mw', at: '2026-10-28T10:05' }, photos: 'https://drive.google.com/drive/folders/demo-real-sosnowybor', consent: 'full', note: 'Zdjęcia od Wydziału Inwestycji, 14 szt.' },
    'ZS-212/06/2026/PLA': { status: 'published', asked: { by: 'u-mw', at: '2026-07-30T10:00' }, photos: 'https://drive.google.com/drive/folders/demo-real-bergamo', consent: 'anon', channels: ['Instagram', 'Katalog'], note: 'Dystrybutor nie podaje nazwy szkoły' },
    'ZS-98/05/2026/PLA': { status: 'skip', asked: { by: 'u-mw', at: '2026-07-06T10:00' }, consent: 'none', note: 'Teren prywatny – klient nie chce publikacji' },
  };
  for (const o of SEED.orders) {
    o.showcase = null;
    const x = SHOW[o.nr];
    if (o.kind === 'ZS' && o.stage === 'zrealizowane') {
      o.showcase = { status: 'todo', asked: null, photos: '', consent: '', refLetter: '', channels: [], note: '', ...(x || {}) };
    }
  }

  // ---- Powiadomienia startowe ----
  const oid = (nr) => SEED.orders.find((o) => o.nr === nr).id;
  SEED.notifs = [
    { id: 'n1', to: 'dept:spedycja', at: '2026-11-24T13:21', kind: 'box', text: 'ZS-334/07/2026/PLA spakowane (1 szt., 310 kg) – można szukać transportu.', link: '#/zamowienie/' + oid('ZS-334/07/2026/PLA') },
    { id: 'n2', to: 'dept:magazyn', at: '2026-11-24T14:02', kind: 'factory', text: 'ZS-14/09/2026/PLA gotowe do spakowania – Detské Ihrisko s.r.o. (SK).', link: '#/zamowienie/' + oid('ZS-14/09/2026/PLA') },
    { id: 'n3', to: 'u-pw', at: '2026-11-24T11:20', kind: 'truck', text: 'Transport dla ZS-321/07/2026/PLA zlecony – Trans-Las Mazury, załadunek 26.11 o 08:00.', link: '#/zamowienie/' + oid('ZS-321/07/2026/PLA') },
    { id: 'n4', to: 'dept:konstrukcja', at: '2026-11-24T08:30', kind: 'compass', text: 'Nowe zadanie LZN26_4192 od Monika Zając: Wycena 15288 – ławka w wersji metalowej.', link: '#/zadania/LZN26_4192' },
    { id: 'n5', to: 'u-ak', at: '2026-11-18T13:40', kind: 'chat', text: 'Tomasz Zieliński w ZS-4/08/2026/MET: „Brak profili od dostawcy, realizacja przesunięta na tydz. 49.”', link: '#/zamowienie/' + oid('ZS-4/08/2026/MET') },
    { id: 'n6', to: 'dept:magazyn', at: '2026-11-24T11:21', kind: 'truck', text: 'Załadunek ZS-321/07/2026/PLA: 26.11 o 08:00, Trans-Las Mazury (NO 2684T).', link: '#/zamowienie/' + oid('ZS-321/07/2026/PLA') },
    { id: 'n7', to: 'dept:spedycja', at: '2026-11-24T09:10', kind: 'money', text: 'ZS-277/09/2026/PLA (Aktyvus Parkas UAB): brak płatności – nie wysyłać do czasu potwierdzenia przez sprzedaż.', link: '#/zamowienie/' + oid('ZS-277/09/2026/PLA') },
    { id: 'n8', to: 'dept:marketing', at: '2026-11-24T09:15', kind: 'megaphone', text: 'Nowe zlecenie MKT-037 od Piotr Wiśniewski: Prezentacja firmy na spotkanie z dystrybutorem z Estonii (termin 26.11.2026).', link: '#/marketing/MKT-037' },
    { id: 'n9', to: 'u-ak', at: '2026-11-24T16:10', kind: 'check', text: 'MKT-033 gotowe do akceptacji (Natalia Sowa): Ulotka PlayNOW A5 – „Projekt gotowy – wersja PL i EN w jednym pliku.”', link: '#/marketing/MKT-033' },
    { id: 'n10', to: 'dept:marketing', at: '2026-11-17T16:10', kind: 'camera', text: 'Nowa realizacja: ZS-277/04/2026/PLA (GMINA ZIELONA DOLINA) – zaplanuj zdjęcia i referencje.', link: '#/marketing/realizacje' },
  ];

  window.SEED = SEED;
})();
