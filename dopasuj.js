/* Dopasowanie ofert do klienta. Czysta logika, bez ekranu (testowana w test_dopasuj.js).
   Wynik kryterium: ok | prawie (powód) | nieznane (dopytaj agenta) | nie */
(function (root) {
  // powiat elbląski do 25 km od Elbląga i sąsiednie powiaty do 15 km (OpenStreetMap, 30.12.2026)
  const OKOLICE = ['Adamowo', 'Adamowo-Osiedle', 'Anglity', 'Aniołowo', 'Balewo', 'Barzyna', 'Batorowo', 'Biała Leśniczówka', 'Bielnik Drugi', 'Bielnik Pierwszy', 'Bogaczewo', 'Bogdaniec', 'Borzynowo', 'Bronikowo', 'Broniszewo', 'Bronowo', 'Browarniki', 'Brudzędy', 'Brzezina', 'Brzeziny', 'Brzeźniak', 'Buczyniec', 'Budki', 'Bądy', 'Błotnica', 'Błudowo', 'Chojnowo', 'Cieplice', 'Cierpkie', 'Czarna Góra', 'Czechowo', 'Dawidy', 'Domki', 'Dreling', 'Drużno', 'Dworki', 'Dymnik', 'Dzierzgonka', 'Dłużyna', 'Fiszewo', 'Gajewiec', 'Gardyny-Leśniczówka', 'Gołutowo', 'Gołąbki', 'Gronowo Elbląskie', 'Gronowo Górne', 'Gryżyna', 'Gulbity', 'Helenowo', 'Huta Żuławska', 'Jagodnik', 'Jagodno', 'Janiki Pasłęckie', 'Jankowo', 'Janowo', 'Janów', 'Janówek', 'Jasionno', 'Jazowa', 'Jazowa Druga', 'Jegłownik', 'Jelonki', 'Jezioro', 'Jurandowo', 'Jędrychowo', 'Kadyny', 'Kajmy', 'Kamienica Elbląska', 'Kamiennik Wielki', 'Kamionek Wielki', 'Karczowiska Górne', 'Karczowizna', 'Karszewo', 'Kawki', 'Kazimierzowo', 'Kiersity', 'Kikoły', 'Klepa', 'Kmiecin', 'Kobyliny', 'Kolonia', 'Kolonia Nowe Batorowo', 'Komorowo Żuławskie', 'Kopanka Druga', 'Kopanka Pierwsza', 'Kopina', 'Krasin', 'Krasinek', 'Kraskowo', 'Krosno', 'Krosno-Młyn', 'Krupin', 'Krzewsk', 'Kupin', 'Kurowo Braniewskie', 'Kwietniewo', 'Kwietnik', 'Kąty', 'Kąty (osada)', 'Kępa Rybacka', 'Kępiny Małe', 'Kępiny Wielkie', 'Kępki', 'Kępniewo', 'Leszczyna', 'Leżnica', 'Liszki', 'Lisów', 'Lubstowo', 'Majewo', 'Majewo-Kolonia', 'Majki', 'Marianka', 'Marianka-Kolonia Druga', 'Markusy', 'Marwica', 'Marzęcino', 'Mechnica', 'Michałowo', 'Mikołajki', 'Milejewo', 'Mojkowo', 'Mokajny', 'Myślęcin', 'Młynarska Wola', 'Młynary', 'Nadbrzeże', 'Nogat', 'Nowa Pilona', 'Nowa Wieś', 'Nowakowo', 'Nowakowo Trzecie', 'Nowe Batorowo', 'Nowe Dolno', 'Nowe Kusy', 'Nowe Kępniewo', 'Nowe Monasterzysko', 'Nowe Pole', 'Nowe Sadłuki', 'Nowina', 'Nowinka', 'Nowinki', 'Nowiny', 'Nowotki', 'Nowy Dwór', 'Nowy Dwór Elbląski', 'Nowy Wiek', 'Ogrodniki', 'Ojcowa Wola', 'Oleśno', 'Olszynka', 'Olszówka', 'Orliniec', 'Ostrogóra', 'Pagórki', 'Pasieki', 'Pasłęk', 'Piastowo', 'Pilona', 'Podgórze', 'Podosie', 'Pogrodzie', 'Pomorska Wieś', 'Powalina', 'Powodowo', 'Połoniny', 'Protowo', 'Przezmark', 'Przezmark-Osiedle', 'Przybyłowo', 'Przylesie', 'Pęklewo', 'Płonne', 'Rachowo', 'Raczki Elbląskie', 'Rakowiska', 'Rakowo', 'Rangóry', 'Rejsyty', 'Robity', 'Rodowo', 'Rogajny', 'Rogajny-Kolonia Północna', 'Rogowo', 'Rozgart', 'Rucianka', 'Rychliki', 'Rychnowy', 'Rydzówka', 'Rzeczna', 'Rzędy', 'Różany', 'Sakówko', 'Sierpin', 'Sokolnik', 'Solnica', 'Stalewo', 'Stankowo', 'Stare Dolno', 'Stare Kusy', 'Stare Monasterzysko', 'Stegny', 'Stegny-Kolonia', 'Stobna', 'Stoboje', 'Stodolniki', 'Stojpy', 'Sucha', 'Suchacz', 'Swaryszewo', 'Szopy', 'Sójki', 'Sąpy', 'Tolkmicko', 'Topolno Małe', 'Topolno Wielkie', 'Tropy Elbląskie', 'Tumpity', 'Ujście', 'Warszewo', 'Weklice', 'Wierciny', 'Wikrowo', 'Wiktorowo', 'Wilkowo', 'Wiśniewo', 'Wodynia', 'Wopity', 'Wysoka', 'Wysoki Bór', 'Węgle-Żukowo', 'Węzina', 'Wężowiec', 'Władysławowo', 'Włościeniec', 'Włóczyska', 'Zajączkowo', 'Zakrzewko', 'Zalesie', 'Zastawno', 'Zaścianki', 'Zielony Grąd', 'Zwierzeńskie Pole', 'Zwierzno', 'Ząbrowo', 'Złotnica', 'Łukszty', 'Łączki Myszewskie', 'Łęcze', 'Śliwica', 'Święty Gaj', 'Święty Kamień', 'Żurawiec', 'Żółwiniec'];
  const zl = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' zł';
  const l = v => { const n = parseFloat(String(v == null ? '' : v).replace(/\s/g, '').replace(',', '.')); return isNaN(n) ? 0 : n; };
  const ma = a => Array.isArray(a) && a.length > 0;
  const grupaPietra = p => p <= 0 ? 'Parter' : p <= 2 ? '1-2' : p <= 4 ? '3-4' : '5 i wyżej';
  const pietroOpis = p => p === 0 ? 'parter' : p + '. piętro';

  function ocen(k, o) {
    const w = { ok: 0, prawie: [], nieznane: [], nie: false };
    const q = k.kryt || {}, typy = (k.typ || []).filter(t => t !== 'Najem' && t !== 'Inwestycja');
    const najem = (k.typ || []).indexOf('Najem') >= 0;
    const nie = () => { w.nie = true; return w; };
    if ((o.transakcja === 'Najem') !== najem) return nie();
    if (typy.length && typy.indexOf(o.typ) < 0) return nie();
    // miejscowość i dzielnica
    if (ma(q.msc)) {
      const pas = q.msc.indexOf(o.miejscowosc) >= 0 || (q.msc.indexOf('Okolice Elbląga') >= 0 && OKOLICE.indexOf(o.miejscowosc) >= 0);
      if (!o.miejscowosc) w.nieznane.push('miejscowość'); else if (!pas) return nie(); else w.ok++;
    }
    if (ma(q.dz) && o.miejscowosc === 'Elbląg') {
      if (!o.dzielnica) w.nieznane.push('dzielnica'); else if (q.dz.indexOf(o.dzielnica) < 0) return nie(); else w.ok++;
    }
    // cena i metraż: mały margines trafia do "prawie"
    const b = l(k.budzet);
    if (b) {
      if (o.cena_do_sprawdzenia) w.nieznane.push('cena');
      else if (o.cena <= b) w.ok++;
      else if (o.cena <= b * 1.07) w.prawie.push(zl(o.cena - b) + ' ponad budżet');
      else return nie();
    }
    const m = l(k.metraz);
    if (m) {
      if (!o.metraz) w.nieznane.push('metraż');
      else if (o.metraz >= m) w.ok++;
      else if (o.metraz >= m * 0.9) w.prawie.push(String(o.metraz).replace('.', ',') + ' m² zamiast ' + String(m).replace('.', ','));
      else return nie();
    }
    if (o.typ === 'Działka') return w;
    if (ma(q.pokoje)) {
      const p = o.pokoje >= 5 ? '5+' : String(o.pokoje);
      if (!o.pokoje) w.nieznane.push('pokoje');
      else if (q.pokoje.indexOf(p) >= 0) w.ok++;
      else if (q.pokoje.some(x => Math.abs(parseInt(x, 10) - o.pokoje) === 1)) w.prawie.push(o.pokoje + ' pok.');
      else return nie();
    }
    if (o.typ === 'Mieszkanie') {
      if (ma(q.pietro)) {
        const p = o.pietro, gr = grupaPietra(p);
        if (p == null) w.nieznane.push('piętro'); else if (q.pietro.indexOf(gr) >= 0) w.ok++; else w.prawie.push(pietroOpis(p));
      }
      if (ma(q.dodatki)) {
        if (q.dodatki.indexOf('Winda') >= 0) { if (o.winda === true) w.ok++; else if (o.winda === false) w.prawie.push('bez windy'); else w.nieznane.push('winda'); }
        if (q.dodatki.indexOf('Balkon') >= 0) { if (o.balkon) w.ok++; else w.nieznane.push('balkon'); }
        if (q.dodatki.indexOf('Nie ostatnie piętro') >= 0) { if (o.pietro == null || !o.pieter) w.nieznane.push('czy ostatnie piętro'); else if (o.pietro >= o.pieter) w.prawie.push('ostatnie piętro'); else w.ok++; }
      }
    }
    [['budynek', 'budynek'], ['standard', 'standard'], ['ogrzewanie', 'ogrzewanie']].forEach(x => {
      if (!ma(q[x[0]])) return;
      if (x[0] === 'budynek') { // budynki bloków nie dotyczą domów i odwrotnie
        const dom = ['Wolnostojący', 'Szeregowiec / bliźniak'], cz = q.budynek.filter(v => (dom.indexOf(v) >= 0) === (o.typ === 'Dom'));
        if (!cz.length || o.typ === 'Lokal') return;
        if (!o.budynek) w.nieznane.push('budynek'); else if (cz.indexOf(o.budynek) >= 0) w.ok++; else w.prawie.push(o.budynek.toLowerCase());
        return;
      }
      if (!o[x[0]]) w.nieznane.push(x[1]); else if (q[x[0]].indexOf(o[x[0]]) >= 0) w.ok++; else w.prawie.push(x[1] + ': ' + o[x[0]].toLowerCase());
    });
    return w;
  }

  /* to samo mieszkanie w kilku biurach = jedna karta z kilkoma agentami */
  function kluczOferty(o) {
    const u = String(o.ulica || '').toLowerCase().split(' ').pop();
    return u && o.metraz ? [o.typ, o.transakcja, o.miejscowosc, u, Math.round(o.metraz * 10), o.pietro].join('|') : o.id;
  }

  function dopasuj(k, oferty) {
    const gr = {}, wy = { pelne: [], dopytaj: [], prawie: [] };
    if (!(k.typ || []).length) return wy;
    (oferty || []).forEach(o => {
      const w = ocen(k, o);
      if (w.nie || w.prawie.length > 1) return;
      const kl = kluczOferty(o), p = { o: o, w: w, tez: [] };
      if (!gr[kl]) { gr[kl] = p; return; }
      const a = gr[kl], lepsza = (p.o.nasza && !a.o.nasza) || (!!p.o.nasza === !!a.o.nasza && p.w.prawie.length * 10 + p.w.nieznane.length < a.w.prawie.length * 10 + a.w.nieznane.length);
      if (lepsza) { p.tez = a.tez.concat([a.o]); gr[kl] = p; } else a.tez.push(o);
    });
    Object.keys(gr).forEach(x => { const p = gr[x]; (p.w.prawie.length ? wy.prawie : p.w.nieznane.length ? wy.dopytaj : wy.pelne).push(p); });
    const s = (a, b) => (b.o.nasza ? 1 : 0) - (a.o.nasza ? 1 : 0) || a.w.nieznane.length - b.w.nieznane.length || a.o.cena - b.o.cena;
    ['pelne', 'dopytaj', 'prawie'].forEach(g => wy[g].sort(s));
    return wy;
  }
  root.Dopasuj = { ocen: ocen, dopasuj: dopasuj, OKOLICE: OKOLICE, kluczOferty: kluczOferty, zl: zl, pietroOpis: pietroOpis, grupaPietra: grupaPietra };
  if (typeof module !== 'undefined') module.exports = root.Dopasuj;
})(typeof window !== 'undefined' ? window : globalThis);
