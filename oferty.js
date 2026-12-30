/* Pasujące oferty: wybory w formularzu, licznik na żywo, ekran ofert klienta */
const Oferty = (function () {
  let dane = window.RM_OFERTY || { pobrano: '', oferty: [] };
  const LISTY = {
    msc: ['Elbląg', 'Okolice Elbląga', 'Malbork', 'Pasłęk', 'Tolkmicko', 'Nowy Dwór Gdański'],
    dz: ['Stare Miasto', 'Śródmieście', 'Zawada', 'Nad Jarem', 'Kamionka', 'Zatorze', 'Za Politechniką', 'Na Stoku', 'Modrzewie', 'Bielany', 'Warszawskie Przedmieście', 'Krasny Las', 'Próchnik'],
    pokoje: ['1', '2', '3', '4', '5+'],
    pietro: ['Parter', '1-2', '3-4', '5 i wyżej'],
    dodatki: ['Winda', 'Balkon', 'Nie ostatnie piętro'],
    standard: ['Wysoki', 'Do zamieszkania', 'Do odświeżenia', 'Do remontu', 'Deweloperski'],
    budynek: ['Blok', 'Wieżowiec', 'Kamienica', 'Nowe budownictwo', 'Wolnostojący', 'Szeregowiec / bliźniak'],
    ogrzewanie: ['Miejskie', 'Gazowe', 'Elektryczne', 'Pompa ciepła', 'Piec, paliwo stałe']
  };
  const POWODY = ['Cena', 'Lokalizacja', 'Piętro', 'Stan', 'Układ', 'Inne'];
  const PO = 12;
  let klient = null, ile = PO, odrzuca = null, tab = '';
  const IK = { tel: 'M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A15 15 0 013 6a2 2 0 012-2z', link: 'M9 6h9v9M18 6L6 18', dalej: 'M9 5l7 7-7 7' };
  const ik = n => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + IK[n] + '"/></svg>';
  const klucze = Object.keys(LISTY);

  /* oferty z bazy biura: pobierane po zalogowaniu, kopia w pamięci przeglądarki na brak zasięgu */
  const SKRYTKA = 'poszukujacy-oferty', ADRES = './oferty-z-bazy';
  function ustaw(d) {
    if (!d || !Array.isArray(d.oferty)) return;
    dane = d; render();
    const e = document.body.dataset.ekran;
    if (e === 'baza') baza(); else if (e === 'form') licz(); else if (e === 'oferty' && klient) rysuj();
  }
  async function zPamieci() { try { const r = await (await caches.open(SKRYTKA)).match(ADRES); if (r && !dane.oferty.length) ustaw(await r.json()); } catch (e) { /* brak kopii */ } }
  /* powód braku ofert pokazujemy na ekranie, nie połykamy */
  let klopot = '';
  function zglos(t) { klopot = t; if (!dane.oferty.length && document.body.dataset.ekran === 'baza') baza(); }
  async function pobierz(sb) {
    try { await pobierzZBazy(sb); } catch (e) { zglos((e && e.message) || String(e)); }
  }
  async function pobierzZBazy(sb) {
    const a = await sb.from('oferty_biur').select('zmieniono').eq('id', 1).maybeSingle();
    if (a.error) throw a.error;
    if (!a.data) throw new Error('to konto nie ma dostępu do ofert');
    klopot = '';
    if (a.data.zmieniono === dane.zmieniono) return;
    const r = await sb.from('oferty_biur').select('pobrano,zmieniono,oferty').eq('id', 1).single();
    if (r.error) throw r.error;
    ustaw(r.data);
    try { await (await caches.open(SKRYTKA)).put(ADRES, new Response(JSON.stringify(r.data))); } catch (e) { /* pełna pamięć */ }
  }
  function zapomnij() { klopot = ''; dane = { pobrano: '', oferty: [] }; try { caches.delete(SKRYTKA); } catch (e) { /* brak */ } }
  function start() {
    if (!window.RM_OFERTY) zPamieci();
    klucze.forEach(x => buildChips('k-' + x, LISTY[x], true));
    bazaStart();
    $('form').addEventListener('click', () => setTimeout(licz, 0));
    $('form').addEventListener('input', licz);
    const s = $('s-budzet'), b = $('f-budzet');
    s.addEventListener('input', () => { b.value = +s.value >= +s.max ? '' : tys(+s.value); syncValueChips('chips-budzet', 'f-budzet'); });
    b.addEventListener('blur', () => { b.value = liczba(b.value) ? tys(liczba(b.value)) : ''; });
  }
  function zbierz() { const w = {}; klucze.forEach(x => { w[x] = chipsGet('k-' + x); }); if (w.msc.indexOf('Elbląg') < 0) w.dz = []; return w; }
  function opisMiejsca() { const q = zbierz(); return q.msc.filter(m => !(m === 'Elbląg' && q.dz.length)).concat(q.dz).join(', '); }
  /* karta sprzed v7: lokalizacja i pokoje były tekstem */
  function kryteria(k) {
    if (k.kryt && Object.keys(k.kryt).length) return k.kryt;
    const t = String(k.lokalizacja || '').toLowerCase(), q = {};
    klucze.forEach(x => { q[x] = []; });
    q.dz = LISTY.dz.filter(d => t.indexOf(d.toLowerCase()) >= 0);
    q.msc = LISTY.msc.filter(m => m !== 'Elbląg' && t.indexOf(m.toLowerCase()) >= 0);
    if (q.dz.length || /elbląg(?!a)/.test(t)) q.msc.unshift('Elbląg');
    const n = (String(k.pokoje || '').match(/\d/g) || []).map(Number);
    if (n.length) for (let i = Math.min.apply(null, n); i <= Math.max.apply(null, n); i++) q.pokoje.push(i >= 5 ? '5+' : String(i));
    return q;
  }
  function wstaw(k) { const q = kryteria(k); klucze.forEach(x => chipsSet('k-' + x, q[x] || [])); setTimeout(licz, 0); }
  const zKryt = k => Object.assign({}, k, { kryt: kryteria(k), budzet: liczba(k.budzet) });
  function wynik(k) {
    const w = Dopasuj.dopasuj(zKryt(k), dane.oferty), st = k.oferty || {};
    const zostaje = p => (st[p.o.id] || {}).s !== 'odrzucona';
    ['pelne', 'dopytaj', 'prawie'].forEach(g => { w[g] = w[g].filter(zostaje); });
    w.pasuje = w.pelne.length + w.dopytaj.length;
    return w;
  }
  const nowa = (k, o) => !!(k.obejrzane && o.odkad > k.obejrzane);
  const tys = n => String(n).replace(/\B(?=(\d{3})+$)/g, ' ');
  /* najem ma inny zakres suwaka niż sprzedaż */
  function suwak() {
    const s = $('s-budzet'), najem = chipsGet('chips-typ').indexOf('Najem') >= 0, v = liczba($('f-budzet').value);
    s.min = najem ? 1000 : 100000; s.max = najem ? 6000 : 1500000; s.step = najem ? 100 : 10000;
    s.value = v || s.max;
    s.style.setProperty('--p', (s.value - s.min) / (s.max - s.min) * 100 + '%');
    $('chips-budzet').style.display = najem ? 'none' : '';
    if (document.activeElement !== $('f-budzet') && v) $('f-budzet').value = tys(v);
  }
  function licz() {
    suwak();
    $('box-dz').style.display = chipsGet('k-msc').indexOf('Elbląg') >= 0 ? '' : 'none';
    const w = wynik(zbierzForm()), jest = chipsGet('chips-typ').length;
    $('btn-zapisz').textContent = jest ? 'Zapisz i pokaż oferty (' + w.pasuje + ')' : 'Zapisz klienta';
    if (naZywo() && matchMedia('(min-width:1000px)').matches) { klient = zbierzForm(); ile = PO; $('zywe').innerHTML = jest ? wyniki(w, true) : '<div class="empty"><b>Zaznacz, czego szuka klient</b>Pasujące oferty pojawią się tutaj od razu.</div>'; }
  }
  function zbierzForm() { const s = db.filter(x => x.id === $('f-id').value)[0] || {}; return { typ: chipsGet('chips-typ'), budzet: $('f-budzet').value, metraz: $('f-metraz').value, kryt: zbierz(), oferty: s.oferty }; }

  function pasek(k) {
    if (!dane.oferty.length || AKTYWNE.indexOf(k.status) < 0 || !(k.typ || []).length) return '';
    const w = wynik(k), n = w.pelne.concat(w.dopytaj, w.prawie).filter(p => nowa(k, p.o)).length;
    return '<button class="pasek-ofert" onclick="Oferty.pokaz(\'' + esc(k.id) + '\')"><b>' + w.pasuje + '</b><span>' + (w.pasuje === 1 ? 'pasująca oferta' : 'pasujących ofert') + '</span>' + (n ? '<span class="nowe">' + n + ' nowe</span>' : '') + ik('dalej') + '</button>';
  }

  const bezpieczny = u => /^https:\/\//.test(u || '') ? esc(u) : '#';
  function agent(o) {
    const kto = esc([o.agent, o.nasza ? 'nasza oferta' : o.biuro].filter(Boolean).join(', '));
    return '<div class="of-agent"><a class="tel" href="tel:+48' + esc(o.telefon) + '">' + ik('tel') + '<span><b>' + esc(formatTel(o.telefon)) + '</b>' + kto + '</span></a>' +
      '<a class="link" href="' + bezpieczny(o.link) + '" target="_blank" rel="noopener noreferrer" aria-label="Otwórz ogłoszenie">' + ik('link') + '</a></div>';
  }
  /* rysunek: budynek z podświetlonym piętrem, dom albo działka */
  function rysunek(o) {
    const s = x => '<svg class="dom" viewBox="0 0 62 88" aria-hidden="true">' + x + '</svg>';
    if (o.typ === 'Działka') return s('<path d="M4 66L24 46 58 54 40 78Z" fill="#9fe8d4"/><path d="M4 66L24 46 58 54 40 78Z" fill="none" stroke="#094d47" stroke-width="2" stroke-dasharray="4 3"/>');
    if (o.typ === 'Dom') return s('<path d="M10 50h42v36H10z" fill="#d6e4e0"/><path d="M4 52L31 26 58 52z" fill="#094d47"/><path d="M26 66h11v20H26z" fill="#094d47"/><path d="M42 58h6v8h-6zM15 58h6v8h-6z" fill="#9fe8d4"/>');
    if (o.typ !== 'Mieszkanie' || o.pietro == null) return s('<path d="M10 30h42v56H10z" fill="#d6e4e0"/><path d="M17 38h10v8H17zM35 38h10v8H35zM17 54h10v8H17zM35 54h10v8H35z" fill="#fff"/><path d="M24 70h14v16H24z" fill="#094d47"/>');
    const n = Math.min(Math.max(o.pieter || o.pietro, o.pietro) + 1, 17), h = Math.min(14, 84 / n), g = Math.min(2, h * .2); let x = '';
    for (let i = 0; i < n; i++) x += '<rect x="8" y="' + (86 - (i + 1) * h).toFixed(1) + '" width="46" height="' + (h - g).toFixed(1) + '" rx="1.5" fill="' + (i === o.pietro ? '#094d47' : '#d6e4e0') + '"/>';
    return s(x);
  }
  function karta(p, zywe) {
    const o = p.o, st = (klient.oferty || {})[o.id] || {}, id = esc(o.id);
    const cyfry = [[o.metraz ? String(o.metraz).replace('.', ',') : '', 'm²'], [o.pokoje || '', o.pokoje === 1 ? 'pokój' : o.pokoje < 5 ? 'pokoje' : 'pokoi'], [o.typ === 'Mieszkanie' && o.pietro != null ? (o.pietro === 0 ? 'parter' : o.pietro) : '', o.pietro === 0 ? (o.pieter ? 'z ' + o.pieter + ' pięter' : '') : 'piętro' + (o.pieter ? ' z ' + o.pieter : '')]].filter(x => x[0] !== '');
    const cechy = [o.budynek, o.standard && (o.standard === 'Wysoki' ? 'wysoki standard' : o.standard.toLowerCase()), o.ogrzewanie && 'ogrzewanie ' + (o.ogrzewanie === 'Pompa ciepła' ? 'pompą ciepła' : o.ogrzewanie === 'Piec, paliwo stałe' ? 'na paliwo stałe' : o.ogrzewanie.toLowerCase()), o.winda ? 'winda' : '', o.balkon ? 'balkon' : '', o.rok ? o.rok + ' r.' : ''].filter(Boolean).join(', ');
    const miejsce = [o.ulica, o.miejscowosc === 'Elbląg' && o.dzielnica ? o.dzielnica : o.miejscowosc].filter(Boolean).join(', ') || o.typ;
    const plak = [nowa(klient, o) ? 'Nowa' : '', o.nasza ? 'Nasza oferta' : '', o.cena_poprzednia > o.cena ? 'Taniej o ' + Dopasuj.zl(o.cena_poprzednia - o.cena) : ''].filter(Boolean).join(' · ');
    const b = (s, t) => '<button aria-pressed="' + (st.s === s) + '" class="' + (st.s === s ? 'on' : '') + '" onclick="Oferty.status(\'' + id + '\',\'' + s + '\')">' + t + '</button>';
    const m2 = o.metraz && o.transakcja !== 'Najem' ? Dopasuj.zl(o.cena / o.metraz) + '/m²' : o.transakcja === 'Najem' ? 'miesięcznie' : '';
    return '<article class="of ' + (o.nasza ? 'nasza' : '') + '">' + (plak ? '<div class="of-plak">' + esc(plak) + '</div>' : '') +
      '<div class="of-gora"><div><div class="of-cena">' + Dopasuj.zl(o.cena) + '<small>' + m2 + '</small></div><div class="of-adres">' + esc(miejsce) + '</div></div>' + rysunek(o) + '</div>' +
      '<div class="of-cyfry">' + cyfry.map(x => '<div><b>' + esc(x[0]) + '</b>' + esc(x[1]) + '</div>').join('') + '</div>' +
      (cechy ? '<div class="of-cechy">' + esc(cechy) + '</div>' : '') +
      (p.w.prawie.length ? '<div class="of-powod"><b>Różnica:</b> ' + esc(p.w.prawie.join(', ')) + '</div>' : '') +
      (p.w.nieznane.length ? '<div class="of-powod"><b>Zapytaj:</b> ' + esc(p.w.nieznane.join(', ')) + '</div>' : '') +
      (o.uwaga ? '<div class="of-powod"><b>Uwaga:</b> ' + esc(o.uwaga) + ', dopytaj</div>' : '') +
      agent(o) + (p.tez.length ? '<details class="inne"><summary>Prawdopodobnie to samo ma też: ' + esc(p.tez.map(t => t.nasza ? 'my' : t.biuro).filter((t, i, a) => a.indexOf(t) === i).join(', ')) + '</summary>' + p.tez.map(agent).join('') + '</details>' : '') +
      (zywe ? '' : odrzuca === o.id
        ? '<div class="tez" style="margin:0">Dlaczego odpada?</div><div class="of-akcje powody">' + POWODY.map(x => '<button onclick="Oferty.status(\'' + id + '\',\'odrzucona\',\'' + x + '\')">' + x + '</button>').join('') + '</div>'
        : '<div class="of-akcje">' + b('umowiona', 'Umówiona') + b('pokazana', 'Pokazana') + '<button onclick="Oferty.odrzuc(\'' + id + '\')">Odpada</button></div>') + '</article>';
  }
  const TABY = [['pelne', 'Pasuje', 'spełniają wszystko, co zaznaczone'], ['dopytaj', 'Dopytaj', 'czegoś brakuje w ogłoszeniu'], ['prawie', 'Prawie', 'różnią się w jednym punkcie']];
  function wyniki(w, zywe) {
    const t = tab && w[tab].length ? tab : (TABY.filter(x => w[x[0]].length)[0] || TABY[0])[0], l = w[t], op = TABY.filter(x => x[0] === t)[0][2];
    if (!w.pasuje && !w.prawie.length) return '<div class="empty"><b>Dziś nic nie pasuje</b>Dodaj drugą dzielnicę albo podnieś budżet.</div>';
    return '<div class="wyn-gora"><div class="ile"><b>' + l.length + '</b><span>' + (l.length === 1 ? 'oferta' : /^[234]$|[^1][234]$/.test(String(l.length)) ? 'oferty' : 'ofert') + '<small>' + op + '</small></span></div>' +
      '<div class="karty-tab">' + TABY.map(x => '<button type="button" aria-pressed="' + (x[0] === t) + '" class="' + (x[0] === t ? 'on' : '') + '" onclick="Oferty.zakladka(\'' + x[0] + '\')">' + x[1] + '<i>' + w[x[0]].length + '</i></button>').join('') + '</div></div>' +
      '<div class="siatka">' + l.slice(0, ile).map(p => karta(p, zywe)).join('') + '</div>' +
      (l.length > ile ? '<button type="button" class="cichy wiecej" onclick="Oferty.wiecej()">Pokaż kolejne ' + Math.min(PO, l.length - ile) + '</button>' : '');
  }
  const naZywo = () => document.body.dataset.ekran === 'form';
  function rysuj() {
    if (naZywo()) { $('zywe').innerHTML = wyniki(wynik(klient), true); return; }
    const w = wynik(klient), odp = Object.keys(klient.oferty || {}).filter(x => klient.oferty[x].s === 'odrzucona');
    const q = kryteria(klient), sz = [].concat((klient.typ || []), liczba(klient.budzet) ? 'do ' + zl(liczba(klient.budzet)) : [], klient.metraz ? 'od ' + klient.metraz + ' m²' : [], q.dz && q.dz.length ? q.dz : q.msc || [], (q.pokoje || []).length ? q.pokoje.join(' lub ') + ' pok.' : []);
    $('oferty-klient').innerHTML = '<div class="kl-gora"><div><h1>' + esc(klient.imie || formatTel(klient.telefon)) + '</h1><p>' + esc(sz.join(', ')) + '</p></div><button class="cichy" onclick="edytuj(\'' + esc(klient.id) + '\')">Zmień kryteria</button></div>';
    $('oferty-lista').innerHTML = wyniki(w, false);
    $('oferty-stan').textContent = 'Oferty pobrane ' + dataPL(dane.pobrano) + '. Przed prezentacją zadzwoń, czy aktualna.' + (odp.length ? ' Odrzucone przez klienta: ' + odp.length + ' (' + odp.map(x => (klient.oferty[x].powod || '').toLowerCase()).join(', ') + ').' : '');
  }
  /* ---------- wszystkie oferty bez klienta ---------- */
  let bBiuro = '', bIle = 24;
  const liczbaD = v => { const m = String(v || '').replace(/\s/g, '').match(/\d+(?:[.,]\d+)?/); return m ? parseFloat(m[0].replace(',', '.')) : 0; };
  const czysc = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l');
  function bazaStart() {
    document.querySelectorAll('#menu button').forEach(b => { b.onclick = () => { if (b.dataset.idz === 'baza') { show('baza'); baza(); } else { render(); show('list'); } }; });
    $('b-biura').onclick = e => { const b = e.target.closest('[data-b]'); if (b) { bBiuro = b.dataset.b; bIle = 24; baza(); } };
    ['b-szukaj', 'b-od', 'b-do', 'b-tr', 'b-msc', 'b-cena', 'b-sort'].forEach(i => $(i).addEventListener('input', () => { bIle = 24; baza(); }));
    // po wpisaniu pole mówi, czego dotyczy: „od 45 m²”; po kliknięciu zostaje sama liczba
    [['b-cena', 'do ', ' zł'], ['b-od', 'od ', ' m²'], ['b-do', 'do ', ' m²']].forEach(x => {
      const p = $(x[0]), w = () => liczbaD(p.value);
      p.addEventListener('blur', () => { p.value = w() ? x[1] + (x[0] === 'b-cena' ? tys(w()) : String(w()).replace('.', ',')) + x[2] : ''; });
      p.addEventListener('focus', () => { p.value = w() ? String(w()).replace('.', ',') : ''; p.select(); });
    });
    const RODZAJE = [['Mieszkanie', 'Mieszkania'], ['Dom', 'Domy'], ['Działka', 'Działki'], ['Lokal', 'Lokale'], ['Garaż', 'Garaże']];
    $('b-typ').innerHTML = RODZAJE.map((x, i) => '<button type="button" class="chip' + (i ? '' : ' on') + '" data-value="' + x[0] + '">' + x[1] + '</button>').join('');
    $('b-pietro').innerHTML = LISTY.pietro.map(x => '<button type="button" class="chip" data-value="' + x + '">' + (x === 'Parter' ? x : x + (x.indexOf('wyżej') > 0 ? '' : ' piętro')) + '</button>').join('');
    ['b-typ', 'b-pietro'].forEach(i => { $(i).onclick = e => { const b = e.target.closest('.chip'); if (b) { b.classList.toggle('on'); bIle = 24; baza(); } }; });
    $('b-lista').onclick = e => { if (e.target.closest('.wiecej')) { bIle += 24; baza(); } };
  }
  function baza() {
    const typ = chipsGet('b-typ'), od = liczbaD($('b-od').value), doM = liczbaD($('b-do').value), samM = !typ.length || typ.indexOf('Mieszkanie') >= 0, pie = samM ? chipsGet('b-pietro') : [], tr = $('b-tr').value, max = liczbaD($('b-cena').value), sl = czysc($('b-szukaj').value).split(/\s+/).filter(Boolean), msc = $('b-msc').value;
    // wszystko poza biurem i miastem, żeby liczniki przy biurach pokazywały, ile tam znajdę
    const bez = dane.oferty.filter(o => o.transakcja === tr && (!typ.length || typ.indexOf(o.typ) >= 0) && (!od || o.metraz >= od) && (!doM || (o.metraz && o.metraz <= doM)) && (!pie.length || o.typ !== 'Mieszkanie' || (o.pietro != null && pie.indexOf(Dopasuj.grupaPietra(o.pietro)) >= 0)) && (!max || (o.cena <= max && !o.cena_do_sprawdzenia)) &&
      (!sl.length || (t => sl.every(s => t.indexOf(s) >= 0))(czysc([o.ulica, o.dzielnica, o.miejscowosc, o.agent, o.biuro, o.telefon].join(' ')))));
    $('b-pietro').style.display = samM ? '' : 'none';
    const wMsc = bez.filter(o => !msc || (msc === '?' ? !o.miejscowosc : o.miejscowosc === msc)), ileB = {}, ileM = {};
    wMsc.forEach(o => { ileB[o.biuro] = (ileB[o.biuro] || 0) + 1; });
    bez.filter(o => !bBiuro || o.biuro === bBiuro).forEach(o => { const m = o.miejscowosc || '?'; ileM[m] = (ileM[m] || 0) + 1; });
    const biura = dane.oferty.map(o => o.biuro).filter((b, i, t) => t.indexOf(b) === i).sort((x, y) => (y === 'Biuro RM') - (x === 'Biuro RM') || x.localeCompare(y, 'pl'));
    $('b-biura').innerHTML = [['', 'Wszystkie', wMsc.length]].concat(biura.map(b => [b, b, ileB[b] || 0])).map(x => '<button type="button" aria-pressed="' + (x[0] === bBiuro) + '" class="chip ' + (x[0] === bBiuro ? 'on' : '') + '" data-b="' + esc(x[0]) + '">' + esc(x[1]) + ' <i>' + x[2] + '</i></button>').join('');
    if (msc && !ileM[msc]) ileM[msc] = 0;
    $('b-msc').innerHTML = '<option value="">Wszystkie miejscowości</option>' + Object.keys(ileM).sort((x, y) => ileM[y] - ileM[x]).map(m => '<option value="' + esc(m) + '"' + (m === msc ? ' selected' : '') + '>' + (m === '?' ? 'Bez podanej miejscowości' : esc(m)) + ' (' + ileM[m] + ')</option>').join('');
    const l = wMsc.filter(o => !bBiuro || o.biuro === bBiuro), gr = {}, kol = [];
    l.forEach(o => { const k = Dopasuj.kluczOferty(o), g = gr[k]; if (!g) { gr[k] = { o: o, w: { prawie: [], nieznane: [] }, tez: [] }; kol.push(gr[k]); } else if (o.nasza && !g.o.nasza) { g.tez.push(g.o); g.o = o; } else g.tez.push(o); });
    const m2 = o => o.metraz && !o.cena_do_sprawdzenia ? o.cena / o.metraz : 1e12;
    kol.sort({ tanie: (a, b) => a.o.cena - b.o.cena, drogie: (a, b) => (a.o.cena_do_sprawdzenia ? 1 : 0) - (b.o.cena_do_sprawdzenia ? 1 : 0) || b.o.cena - a.o.cena, m2: (a, b) => m2(a.o) - m2(b.o), nowe: (a, b) => String(b.o.odkad).localeCompare(String(a.o.odkad)) || a.o.cena - b.o.cena }[$('b-sort').value]);
    klient = {};
    if (!dane.oferty.length) { $('b-stan').textContent = ''; $('b-biura').innerHTML = ''; $('b-lista').innerHTML = window.Sync && Sync.zalogowany() ? (klopot ? '<div class="empty"><b>Nie udało się pobrać ofert</b>Jesteś zalogowany, ale baza odpowiedziała: ' + esc(klopot) + '.<br><br><button type="button" class="glowny" onclick="Sync.synchronizuj()">Spróbuj ponownie</button></div>' : '<div class="empty"><b>Pobieram oferty</b>To potrwa kilka sekund.</div>') : '<div class="empty"><b>Oferty są w bazie biura</b>Zaloguj się kontem z Zadań RM, a pojawią się tutaj.<br><br><button type="button" class="glowny" onclick="show(\'sync\')">Zaloguj się</button></div>'; return; }
    $('b-stan').textContent = l.length + ' ogłoszeń' + (kol.length < l.length ? ', po połączeniu powtórzeń ' + kol.length : '') + '. Pobrane ' + dataPL(dane.pobrano) + '.';
    $('b-lista').innerHTML = kol.length ? '<div class="siatka">' + kol.slice(0, bIle).map(p => karta(p, true)).join('') + '</div>' + (kol.length > bIle ? '<button type="button" class="cichy wiecej">Pokaż kolejne ' + Math.min(24, kol.length - bIle) + '</button>' : '') : '<div class="empty"><b>Nic nie znaleziono</b>Zmień filtr albo wybierz „Wszystkie”.</div>';
  }
  function pokaz(id) {
    klient = db.filter(x => x.id === id)[0]; if (!klient) return;
    ile = PO; tab = ''; odrzuca = null; show('oferty'); rysuj();
    const o = klient.obejrzane; if (o !== dane.pobrano) { const k = klient; klient = Object.assign({}, k); k.obejrzane = dane.pobrano; zapisz(k); }
  }
  function zapisz(k) { k.zmieniono = new Date().toISOString(); save(); if (window.Sync) Sync.zmiana(k.id); }
  function status(id, s, powod) {
    const k = db.filter(x => x.id === klient.id)[0]; k.oferty = k.oferty || {};
    if ((k.oferty[id] || {}).s === s) delete k.oferty[id]; else k.oferty[id] = { s: s, powod: powod || '', data: today() };
    zapisz(k); klient.oferty = k.oferty; odrzuca = null; rysuj();
  }
  return { pobierz: pobierz, zglos: zglos, zapomnij: zapomnij, start: start, zbierz: zbierz, opisMiejsca: opisMiejsca, wstaw: wstaw, pasek: pasek, pokaz: pokaz, status: status, odrzuc: id => { odrzuca = id; rysuj(); }, ik: ik, zakladka: t => { tab = t; ile = PO; rysuj(); }, wiecej: () => { ile += PO; rysuj(); } };
})();
window.Oferty = Oferty;
