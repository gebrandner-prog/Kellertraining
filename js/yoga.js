/* Kellertraining – Yoga-Haltungen als gezeichnete Figur (Teile und Farben aus bewegung.js).
   Winkel in Grad: 0 = nach unten, 90 = nach rechts, 180 = nach oben, 270 / -90 = nach links.
   Felder einer Haltung:
     r, b      Richtung Hüfte → Schulter und Biegung der Wirbelsäule (+ = Rückbeuge, − = rund)
     k         Richtung des Kopfes (Scheitel)
     bN / bF   nahes / fernes Bein [Oberschenkel, Unterschenkel, Zehen]
     aN / aF   naher / ferner Arm [Oberarm, Unterarm, Hand, Länge] oder
               { boden: Abstand zur Schulter, ep, hand } = Hand am Boden, { fuss: 1, ep } = Hand am Fuß
     v         1 = Oberkörper von vorne gezeichnet (Dreieck, Drehsitz)
   Die Figur wird immer so verschoben, dass ihr tiefster Punkt den Boden berührt. */
const Yoga = (() => {
  const L = { ober: 46, unter: 39, rumpf: 56, oa: 30, ua: 27 };
  const rad = (g) => (g * Math.PI) / 180, grad = (r) => (r * 180) / Math.PI;
  const ri = (g) => [Math.sin(rad(g)), Math.cos(rad(g))];
  const wi = (d) => grad(Math.atan2(d[0], d[1]));
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const f = (n) => n.toFixed(2);

  // ---------- Haltungen ----------
  const STAND = { r: 180, b: 0, k: 180, bN: [0, 0, 90], bF: [2, -2, 90] };
  const FALTEN = { r: 64, b: -72, k: -12, bN: [-3, 1, 90], bF: [-1, 0, 90], aN: { boden: 2, ep: [1, 0], hand: 60 } };
  const KOBRA = { r: 102, b: 58, k: 182, bN: [-90, -90, -90], bF: [-88, -90, -90], aN: { boden: 6, ep: [-1, 0], hand: 90 } };
  const SCHRITT = (nah) => {
    const vorne = [104, 0, 90], hinten = [-66, -88, -60];
    return { r: 126, b: 40, k: 186, bN: nah ? hinten : vorne, bF: nah ? vorne : hinten, aN: BODENHAND };
  };
  const BODENHAND = { boden: 0, ep: [-1, 0], hand: 90 };
  const ZURUECK = { ...STAND, r: 184, b: 26, k: 214, bN: [-7, -7, 90], bF: [-5, -8, 90], aN: [206, 208, 210] };
  const WECHSEL = (nah) => {              // Zwischenbild: ein Bein ist unterwegs nach hinten
    const vorne = [74, -14, 90], hinten = [-42, -70, -20];
    return { r: 96, b: -10, k: 92, bN: nah ? hinten : vorne, bF: nah ? vorne : hinten, aN: BODENHAND };
  };
  const HALTUNGEN = {
    yoga_kopfstand: { r: 0, b: 0, k: 0, bN: [180, 180, 188], bF: [178, 180, 188], aN: [-26, 90, 90], aF: [-20, 90, 90] },
    yoga_schulterstand: { r: 2, b: 0, k: 270, bN: [180, 180, 186], bF: [178, 180, 186], aN: [90, 222, 200, 0.75] },
    yoga_pflug: { r: 14, b: -16, k: 268, bN: [-56, -56, -10], bF: [-54, -56, -10], aN: [90, 90, 90] },
    yoga_fisch: { r: 224, b: 40, k: 326, bN: [90, 90, 130], bF: [92, 89, 130], aN: [38, 92, 90] },
    yoga_vorwaertsbeuge: { r: 144, b: -56, k: 82, bN: [91, 90, 178], bF: [93, 89, 178], aN: [58, 86, 92], aF: [62, 88, 92] },
    yoga_kobra: KOBRA,
    yoga_halbe_heuschrecke: { r: 90, b: 0, k: 98, bN: [-126, -126, -122], bF: [-90, -90, -90], aN: [-88, -90, -90] },
    yoga_heuschrecke: { r: 66, b: 26, k: 98, bN: [-136, -138, -136], bF: [-133, -136, -134], aN: [-84, -86, -90] },
    yoga_bogen: { r: 112, b: 44, k: 186, bN: [-122, 142, 190], bF: [-119, 144, 192], aN: { fuss: 1, ep: [0, 1] } },
    yoga_drehsitz: { v: 0.82, r: 180, b: 0, k: 180, blick: -1, bN: [128, 6, 90], bF: [84, -84, -90],
      aN: { fuss: 1, ep: [1, 0] }, aF: [-24, -12, -80] },
    yoga_kraehe: { r: 78, b: -30, k: 92, bN: [44, -92, -110], bF: [48, -90, -108], aN: [-28, 16, 90], aF: [-24, 14, 90] },
    yoga_pfau: { r: 92, b: 4, k: 112, bN: [-92, -92, -92], bF: [-90, -92, -92], aN: [-62, -6, -90], aF: [-58, -8, -90] },
    yoga_hand_fuss: FALTEN,
    yoga_dreieck: { v: 1, r: 98, b: 0, k: 96, bN: [30, 30, 90], bF: [-30, -30, -70], aN: [0, 0, 0], aF: [88, 88, 88] },
    yoga_totenstellung: { r: 270, b: 0, k: 270, bN: [90, 90, 140], bF: [92, 89, 150], aN: [82, 88, 90] },
    // Sonnengebet: 12 Schritte, anker = was am Boden stehen bleibt [Teil, x]
    yoga_sonnengebet: { dauer: 36, schritte: [
      { ...STAND, aN: [22, 142, 172], anker: ['fN', 0], text: 'Aufrecht stehen', atem: 'Ausatmen' },
      { ...ZURUECK, anker: ['fN', 0], text: 'Arme heben, zurückbeugen', atem: 'Einatmen' },
      { ...FALTEN, anker: ['fN', 0], text: 'Vorbeugen, Hände zum Boden', atem: 'Ausatmen' },
      { ...WECHSEL(true), anker: ['fF', 0], zw: 1 },
      { ...SCHRITT(true), anker: ['fF', 0], text: 'Rechtes Bein weit zurück', atem: 'Einatmen' },
      { r: 122, b: 14, k: 130, bN: [-72, -76, -20], bF: [84, -84, -70], aN: BODENHAND, anker: ['hN', 2], zw: 1 },
      { r: 110, b: 0, k: 108, bN: [-70, -70, -14], bF: [-69, -70, -14], aN: BODENHAND, anker: ['hN', 2], text: 'Liegestütz, gerade Linie', atem: 'Atem anhalten' },
      { r: 52, b: 26, k: 104, bN: [-32, -88, -50], bF: [-30, -88, -50], aN: { boden: -4, ep: [-1, -1], hand: 90 }, anker: ['hN', 2], text: 'Knie, Brust, Stirn zum Boden', atem: 'Ausatmen' },
      { ...KOBRA, anker: ['hN', 2], text: 'Kobra', atem: 'Einatmen' },
      { r: 52, b: 2, k: 34, bN: [-33, -33, 72], bF: [-31, -33, 72], aN: [54, 54, 86], anker: ['hN', 2], text: 'Hüfte hoch, Fersen tief', atem: 'Ausatmen' },
      { r: 98, b: 10, k: 104, bN: [76, -32, 50], bF: [-56, -60, 20], aN: BODENHAND, anker: ['hN', 2], zw: 1 },
      { ...SCHRITT(false), anker: ['fN', 0], text: 'Rechtes Bein nach vorne', atem: 'Einatmen' },
      { ...WECHSEL(false), anker: ['fN', 0], zw: 1 },
      { ...FALTEN, anker: ['fN', 0], text: 'Beine strecken, vorbeugen', atem: 'Ausatmen' },
      { ...ZURUECK, anker: ['fN', 0], text: 'Aufrichten, Arme heben', atem: 'Einatmen' },
      { ...STAND, aN: [22, 142, 172], anker: ['fN', 0], text: 'Aufrecht stehen', atem: 'Ausatmen' },
    ] },
  };

  // ---------- Gelenke ----------
  function zwei(A, T, l1, l2, pref) {
    const d = sub(T, A), dl = Math.min(Math.max(Math.hypot(...d), 4), l1 + l2 - 0.05), g = wi(d);
    const w = grad(Math.acos((l1 * l1 + dl * dl - l2 * l2) / (2 * l1 * dl)));
    const wert = (x) => ri(x)[0] * pref[0] + ri(x)[1] * pref[1];
    const o = wert(g + w) > wert(g - w) ? g + w : g - w;
    return [o, wi(sub(add(A, ri(g), dl), add(A, ri(o), l1)))];
  }
  // Wirbelsäule als Bogen: Punkt auf der Mittellinie bei t (0 = Hüfte, 1 = Schulter)
  function mitte(p, t) {
    const c = Math.min(1, Math.max(0, t)), n = 12;
    let q = [0, 0];
    for (let i = 0; i < n; i++) q = add(q, ri(p.r + p.b * c * ((i + 0.5) / n)), (L.rumpf * c) / n);
    return add(q, ri(p.r + p.b * c), (t - c) * L.rumpf);
  }
  function gelenke(p, fest) {
    const G = { H: [0, 0] };
    G.S = mitte(p, 1);
    const quer = ri(p.r - 90);
    G.sN = p.v ? add(G.S, quer, 17 * p.v) : G.S;          // bei Vorderansicht zwei echte Schultern
    G.sF = p.v ? add(G.S, quer, -17 * p.v) : add(G.S, [-2, 0]);
    G.hN0 = p.v ? add(G.H, [p.v * 7, 0]) : G.H;
    G.hF0 = p.v ? add(G.H, [-p.v * 7, 0]) : add(G.H, [-1.5, 0]);
    G.K = add(add(G.S, ri(p.r + p.b), p.v ? 9 : 6), ri(p.k), 12);
    [['N', p.bN, G.hN0], ['F', p.bF, G.hF0]].forEach(([s, w, A]) => {
      G['k' + s] = add(A, ri(w[0]), L.ober);
      G['f' + s] = add(G['k' + s], ri(w[1]), L.unter);
      G['z' + s] = add(G['f' + s], ri(w[2]), 14);
    });
    const tief = [[G.H, 9], [G.S, 9], [G.K, 11], [add(G.K, ri(p.k), 14), 1], [G.kN, 6], [G.kF, 6], [G.fN, 5], [G.fF, 5], [G.zN, 4], [G.zF, 4]];
    const arme = {};
    const setze = (s, a, A) => {
      let w = a;
      if (!Array.isArray(a)) {
        const boden = Math.max(...tief.map(([q, r]) => q[1] + r));
        const T = a.fuss ? add(G['f' + s], ri(p['b' + s][2]), 3) : [A[0] + a.boden, boden - 4];
        const [o, u] = zwei(A, T, L.oa, L.ua, a.ep || [-1, 0]);
        w = [o, u, a.hand ?? u];
      }
      const m = w[3] || 1;
      G['e' + s] = add(A, ri(w[0]), L.oa * m);
      G['h' + s] = add(G['e' + s], ri(w[1]), L.ua);
      G['d' + s] = add(G['h' + s], ri(w[2] ?? w[1]), 9);
      arme[s] = [w[0], w[1], w[2] ?? w[1], m];
    };
    setze('N', p.aN, G.sN);
    setze('F', p.aF || (Array.isArray(p.aN) ? [p.aN[0] + 3, ...p.aN.slice(1)] : p.aN), G.sF);
    ['N', 'F'].forEach((s) => { if (Array.isArray(fest || p.aN) || p.aF) tief.push([G['e' + s], 4], [G['h' + s], 4], [G['d' + s], 3]); });
    const y = -Math.max(...tief.map(([q, r]) => q[1] + r));
    const x = p.x ?? (p.anker ? p.anker[1] - G[p.anker[0]][0] : 0);
    Object.keys(G).forEach((k) => { G[k] = add(G[k], [x, y]); });
    return { G, arme, x };
  }

  // ---------- Zeichnen ----------
  const PAAR = /(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g;
  const formen = (form, fn) => {
    const w = (d) => d.replace(PAAR, (m, x, y) => fn(+x, +y).map(f).join(','));
    return { haut: form.haut && w(form.haut), m: form.m.map(([id, d]) => [id, d.map(w)]), l: form.l && form.l.map(w) };
  };
  function gebogen(form, p) {            // Rumpfform entlang der Wirbelsäule biegen
    const S = mitte(p, 1), u = ri(wi([-S[0], -S[1]])), v = [u[1], -u[0]];
    return formen(form, (x, y) => {
      const t = 1 - y / L.rumpf, g = p.r + p.b * Math.min(1, Math.max(0, t)), d = ri(g);
      const q = sub(add(mitte(p, t), [-d[1], d[0]], x), S);
      return [q[0] * v[0] + q[1] * v[1], q[0] * u[0] + q[1] * u[1]];
    });
  }
  const HAND = { haut: 'M-2.9,-2 C-3.8,1.4 -3.4,5 -2.4,9 C-1.8,12.6 1.4,13 2,9.8 C2.8,6 3.4,2 2.9,-2 C1,-3.4 -1,-3.4 -2.9,-2Z M2.4,0.6 C4.8,2 5.2,4.6 4.4,6.8 C3,6.6 2.2,4 2,1.6Z',
    m: [], l: ['M-1,6 L-0.8,10.6', 'M0.8,6 L0.8,10.4'] };
  const vorderteile = {};
  function vorderForm(breite) {          // Oberkörper von vorne aus der Muskelfigur (body.js)
    if (vorderteile[breite]) return vorderteile[breite];
    const V = Body._vorne, beide = (d) => d + ' ' + V.spiegel(d);
    const roh = { haut: beide(V.hals) + ' ' + beide(V.rumpf), l: V.fasern.flatMap((d) => [d, V.spiegel(d)]),
      m: V.muskeln.filter(([id]) => ['nacken', 'latissimus', 'seitbauch', 'bauch', 'brust'].includes(id)).map(([id, d]) => [id, d.map(beide)]) };
    return (vorderteile[breite] = formen(roh, (x, y) => [(x - 100) * 0.56 * breite, (y - 66) * 0.54]));
  }
  const KOPF_V = { haut: 'M0,-15.4 C7,-15.4 9.4,-9.6 9,-3 C8.6,4 5,10.6 0,10.8 C-5,10.6 -8.6,4 -9,-3 C-9.4,-9.6 -7,-15.4 0,-15.4Z',
    m: [], l: ['M0,-5 L0,2', 'M-6.4,-5 C-4,-6.4 -2.4,-6 -1.4,-5', 'M6.4,-5 C4,-6.4 2.4,-6 1.4,-5'] };

  function zeichne(p, m, P, fest) {
    const { teil, FORM, defs } = Bewegung._teile;
    const { G, arme } = gelenke(p, fest);
    const cN = { P, m, fern: false }, cF = { P, m, fern: !p.v };
    const ua = { ...FORM.ua, haut: FORM.ua.haut.split(' M-4,26')[0], m: FORM.ua.m.slice(0, 1), l: FORM.ua.l.slice(0, 1) };
    const fuss = (s, c) => { const d = ri(p['b' + s][2]);
      // die Sohle zeigt vom Schienbein weg: je nach Fußrichtung spiegeln
      const b = ri(p['b' + s][1]), kr = d[0] * b[1] - d[1] * b[0];
      return `<g transform="translate(${f(G['f' + s][0])} ${f(G['f' + s][1])}) rotate(${f(grad(Math.atan2(d[1], d[0])))})${kr < -0.35 ? ' scale(1 -1)' : ''}"><path d="${FORM.fuss.haut}" fill="url(#${P}h${c.fern ? 'f' : ''})"/></g>`; };
    const bein = (s, c) => { const w = p['b' + s];
      return fuss(s, c) + teil(FORM.unter, G['k' + s], ri(w[1]), c) + teil(FORM.ober, G['h' + s + '0'], ri(w[0]), c); };
    const arm = (s, c) => { const w = arme[s];
      const oa = w[3] === 1 ? FORM.oa : formen(FORM.oa, (x, y) => [x, y * w[3]]);
      return teil(HAND, G['h' + s], ri(w[2]), c) + teil(ua, G['e' + s], ri(w[1]), c) + teil(oa, G['s' + s], ri(w[0]), c); };
    const kr = ri(p.k);
    const kopfForm = p.blick === -1 ? formen(FORM.kopf, (x, y) => [-x, y]) : p.v ? KOPF_V : FORM.kopf;
    const kopf = teil(kopfForm, G.K, [-kr[0], -kr[1]], cN);
    const xs = Object.values(G).map((q) => q[0]);
    let s = defs(P) + `<ellipse cx="${f((Math.min(...xs) + Math.max(...xs)) / 2)}" cy="1.5" rx="${f((Math.max(...xs) - Math.min(...xs)) / 2 + 12)}" ry="3.4" fill="#000" opacity=".5"/>`;
    if (p.v) {
      const rumpf = teil(vorderForm(p.v), G.S, ri(p.r + 180), cN);
      return s + (p.blick ? arm('F', cN) + bein('F', cN) + rumpf + kopf + bein('N', cN) + arm('N', cN)
        : bein('F', cN) + bein('N', cN) + rumpf + arm('F', cN) + kopf + arm('N', cN));
    }
    const S0 = mitte(p, 1), u = ri(wi([-S0[0], -S0[1]]));
    const halsA = G.K, hals = teil(FORM.hals, halsA, ri(wi(sub(add(G.S, ri(p.r + p.b), -2), halsA))), cN);
    return s + arm('F', cF) + bein('F', cF) + hals + teil(gebogen(FORM.rumpf, p), G.S, u, cN) + kopf + bein('N', cN) +
      teil(gebogen(FORM.gesaess, p), G.S, u, cN) + arm('N', cN);
  }

  // ---------- Ablauf (Sonnengebet) ----------
  const aufgeloest = {};
  function schluessel(id) {               // alle Schritte in feste Winkel umrechnen, Drehrichtung bleibt der kürzeste Weg
    if (aufgeloest[id]) return aufgeloest[id];
    const L_ = HALTUNGEN[id].schritte.map((p) => { const g = gelenke(p); return { r: p.r, b: p.b, k: p.k, bN: p.bN, bF: p.bF, aN: g.arme.N, aF: g.arme.F, x: g.x }; });
    for (let i = 1; i < L_.length; i++) ['aN', 'aF'].forEach((t) => {
      L_[i][t] = L_[i][t].map((w, j) => (j > 2 ? w : w + 360 * Math.round((L_[i - 1][t][j] - w) / 360)));
    });
    return (aufgeloest[id] = L_);
  }
  const weich = (x) => x * x * (3 - 2 * x);
  function pose(id, phase) {
    const k = schluessel(id), sch = HALTUNGEN[id].schritte, n = k.length - 1;
    // jeder Schritt: halten (0,5), dann weitergehen (0,5); Zwischenbilder (zw) werden ohne Halt durchlaufen
    const teile = sch.map((q) => [q.zw ? 0 : 0.5, 0.5]);
    let z = phase * (teile.reduce((a, q) => a + q[0] + q[1], 0) - 0.5), i = 0;
    while (i < n && z > teile[i][0] + teile[i][1]) { z -= teile[i][0] + teile[i][1]; i++; }
    if (i >= n) return { ...k[n], schritt: n };
    const x = Math.min(1, Math.max(0, (z - teile[i][0]) / teile[i][1]));
    const t = sch[i].zw ? 1 - (1 - x) * (1 - x) : sch[i + 1].zw ? x * x : weich(x);
    const mix = (a, b) => (Array.isArray(a) ? a.map((v, j) => mix(v, b[j])) : a + (b - a) * t);
    const p = {};
    Object.keys(k[i]).forEach((f_) => { p[f_] = mix(k[i][f_], k[i + 1][f_]); });
    p.schritt = t < 0.5 && !sch[i].zw ? i : sch[i + 1].zw ? i + 2 : i + 1;
    return p;
  }

  const kaesten = {};
  function kasten(id) {                   // Bildausschnitt passend zur Haltung
    if (kaesten[id]) return kaesten[id];
    const h = HALTUNGEN[id], q = [];
    (h.schritte ? Array.from({ length: 90 }, (_, i) => pose(id, i / 89)) : [h]).forEach((p) => { const { G } = gelenke(p);
      q.push(...Object.values(G), add(G.K, ri(p.k), 16)); });
    const x0 = Math.min(...q.map((a) => a[0])) - 14, x1 = Math.max(...q.map((a) => a[0])) + 14;
    let y0 = Math.min(...q.map((a) => a[1])) - 20, y1 = 12, b = x1 - x0, m = (x0 + x1) / 2;
    y0 = Math.min(y0, y1 - b / 1.55);
    b = Math.max(b, (y1 - y0) * 0.8);
    if (h.schritte) y0 -= 26;             // Platz für Schritt und Atmung
    return (kaesten[id] = [m - b / 2, y0, b, y1 - y0].map(f).join(' '));
  }

  function bild(id, p, m, P) {            // Figur, beim Ablauf mit Schritt und Atmung darüber
    const sch = HALTUNGEN[id].schritte;
    if (!sch) return zeichne(p, m, P);
    const [x, y] = kasten(id).split(' ').map(Number), q = sch[p.schritt];
    const nr = sch.slice(0, p.schritt + 1).filter((a) => !a.zw).length;
    return zeichne(p, m, P) + `<text x="${x + 12}" y="${y + 20}" class="yoga-text">${nr}. ${q.text}</text><text x="${x + 12}" y="${y + 34}" class="yoga-atem">${q.atem}</text>`;
  }

  let zaehler = 0;
  const hat = (id) => !!HALTUNGEN[id];
  function svg(id, p = [], s = []) {
    const h = HALTUNGEN[id], P = 'yo' + (++zaehler) + '_', lauf = !!h.schritte;
    return `<svg class="bew bew-yoga" viewBox="${kasten(id)}" ${lauf ? `data-yoga="${id}" data-pid="${P}" data-p="${p.join(',')}" data-s="${s.join(',')}" ` : ''}role="img" aria-label="${lauf ? 'Bewegungsablauf' : 'Übungshaltung'}">${bild(id, lauf ? pose(id, 0) : h, { p, s }, P)}</svg>`;
  }
  const liste = (t) => (t ? t.split(',') : []);
  function tick(jetzt) {
    document.querySelectorAll('svg[data-yoga]').forEach((el) => {
      const d = HALTUNGEN[el.dataset.yoga].dauer, start = +(el.dataset.start || (el.dataset.start = jetzt));
      el.innerHTML = bild(el.dataset.yoga, pose(el.dataset.yoga, (((jetzt - start) / 1000) % d) / d), { p: liste(el.dataset.p), s: liste(el.dataset.s) }, el.dataset.pid);
    });
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  return { hat, svg, _H: HALTUNGEN, _zeichne: zeichne, _bild: bild, _pose: pose };
})();
