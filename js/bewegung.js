/* Kellertraining – animierte Bewegungsfigur (Seitenansicht, Blick nach rechts).
   Wie im Instagram-Reel: eine anatomische Puppe macht die Übung vor, die arbeitenden Muskeln leuchten.
   Bewegung.hat(id)            → gibt es eine Animation für diese Übung?
   Bewegung.svg(id, p, s)      → SVG-Text; läuft automatisch, solange es im Bild ist.

   Aufbau:
   - FORM: jedes Körperteil ist einmal "gerade" gezeichnet (x = vorne, y = entlang des Knochens).
     Beim Zeichnen wird es an die richtige Stelle gedreht – so bleiben Muskeln und Schatten
     bei jeder Bewegung an der richtigen Seite.
   - BEWEGUNGEN: Schlüsselbilder je Übung. Felder einer Pose:
       hx, hy   Hüfte (x um 100, hy = Höhe über dem Boden)
       t        Oberkörper-Neigung in Grad (+ = nach vorne, − = zurück)
       aN / aF  nahe/ferne Arm als Winkel [Oberarm, Unterarm] ab senkrecht nach unten (+ = nach vorne)
       hN / hF  … oder als Zielpunkt der Hand [x, y]; der Ellbogen ergibt sich dann von selbst
       fN / fF  Ferse [x, Höhe]; Höhe > 0 = Ferse angehoben (Zehen bleiben am Boden)
       kw       Richtung der Kettlebell von der Hand aus (0 = hängt nach unten, 180 = oben)
       kz       1 = Kettlebell hinter dem Körper (Halo hinter dem Kopf, Twist auf der fernen Seite)
       zb       1 = Kettlebell zwischen den Beinen (hinter dem nahen Bein)                        */

const Bewegung = (() => {
  const BODEN = 206;
  const L = { ober: 46, unter: 39, rumpf: 56, oa: 30, ua: 27 };
  const rad = (g) => (g * Math.PI) / 180;
  const grad = (r) => (r * 180) / Math.PI;

  // ---------- Körperteile (gerade gezeichnet) ----------
  const bauchBloecke = [0, 1, 2, 3].map((i) => {
    const y = 20 + i * 7.2;
    return `M7.6,${y} C11,${y} 12.2,${y + 1} 12.2,${y + 5.8} L7.8,${y + 6.4} C6.8,${y + 4} 6.8,${y + 1.4} 7.6,${y}Z`;
  }).concat('M7.8,49 C11.2,49 11.6,51 11.2,56 C9.6,58.4 8,57.4 7.6,54Z');
  const saegezahn = [0, 1, 2].map((i) => {
    const y = 16.5 + i * 3.8, x = 4 - i * 0.6;
    return `M${x},${y} C${x + 2.2},${y} ${x + 3.3},${y + 1.5} ${x + 2.9},${y + 3.2} C${x + 1.1},${y + 3.2} ${x},${y + 1.9} ${x},${y}Z`;
  });

  const FORM = {
    ober: { haut: 'M-9.5,-3 C-12,10 -10.5,30 -7,41 C-6,46 -4,50 0,50.5 C4.5,50 6.5,46 6.8,41 C10,30 12,12 9,-3 C5,-9 -6,-9 -9.5,-3Z',
      m: [['adduktoren', ['M-4.4,3 C-1.6,7 -1,12 -1.4,17 C-3.4,14 -4.6,8.6 -4.4,3Z']],
          ['beinbeuger', ['M-4,4 C-8,4 -11.4,10 -11.2,18 C-10.8,28 -8.6,36 -6.4,42 C-5.2,44 -3.8,43 -3.6,40 C-3.4,30 -3.2,18 -4,4Z']],
          ['quadrizeps', ['M1,0 C6,-1 9.5,2 10.6,10 C11.6,20 9.6,32 6.6,40 C5.6,44 3.6,46 1.6,45 C0.6,36 -0.4,22 -1.4,12 C-1.8,6 -1.2,2 1,0Z',
                          'M-1.4,13 C0,24 0.6,36 1.4,44.6 C-1,43 -2.8,36 -3.2,28 C-3.4,22 -2.8,17 -1.4,13Z']],
          [null, ['M4.4,42 C7.2,42.6 7.6,47.4 5,49 C3,48 2.8,43.6 4.4,42Z']]] },
    unter: { haut: 'M-6,-2 C-9,6 -8.6,16 -4.6,26 C-3,32 -2.6,37 -2.6,41 L2.8,41 C2.8,35 3.6,26 4.6,17 C5.6,8 6,2 5,-2 C2.4,-6 -3.4,-6 -6,-2Z',
      m: [['waden', ['M-6.4,1 C-9.6,6 -9.2,17 -4.8,26 C-3.6,27 -2.6,24 -2.4,18 C-2.2,11 -2.4,5 -1.8,1 C-3,-0.4 -5,-0.2 -6.4,1Z',
                     'M-4.4,25 C-3.6,30 -3,35 -2.6,38 C-1.6,34 -1.4,28 -1.2,22Z']],
          [null, ['M1.6,2 C4.8,6 5,14 4,22 C3.4,26 2.6,26 2.2,22 C1.8,15 1.2,8 1.6,2Z']]] },
    rumpf: { haut: 'M3,-10 C6,-6 9,-4 12,-2 C17,2 18,10 15.5,17 C13,21 12.4,26 12.4,32 C12.4,40 11.6,47 11,53 C10.4,58 7.5,61 2,62 L-9.5,60.5 C-11.5,56 -10.6,50 -9,46 C-10.6,40 -13.6,32 -14,24 C-14.4,14 -13,5 -9.4,-0.5 C-7,-4.5 -5,-8 -3.6,-10Z',
      m: [['ruecken_oben', ['M-6,-4 C-12,1 -13.6,10 -12.6,17 C-9,13 -6.4,7 -3.6,1.6Z']],
          ['latissimus', ['M-5,4 C-12.4,10 -14.4,24 -11,37 C-8.4,35 -5,29 -2.6,21 C-1.4,14 -2.4,8 -5,4Z']],
          ['ruecken_unten', ['M-10.6,36.5 C-12,42 -11,48 -9.6,55 C-7,53 -6,46 -7,38.5Z']],
          ['seitbauch', ['M3,20 C8,22 9.6,34 9,47 C6,50 1.6,48 -1,43 C-1.6,34 -0.4,25 3,20Z']],
          [null, saegezahn],
          ['bauch', bauchBloecke],
          ['brust', ['M5,-2 C11,-1.5 16.6,3 16.4,10 C16,16 12.4,19 8,18.4 C4.6,17.8 2,14 1.6,9 C1.4,4 2.6,0 5,-2Z']],
          ['nacken', ['M-3.6,-10 C-7,-6 -9.6,-1.6 -8.8,3 C-5,1 -1.4,-3.4 1.4,-7Z']]] },
    gesaess: { m: [['gesaess', ['M-9,40 C-16.5,43 -18,56 -12.6,63.5 C-8,67.4 -1.6,66 0.4,61 C1,54 -2.6,45 -9,40Z']]] },
    oa: { haut: 'M-6.4,-3 C-8.6,6 -7.6,18 -5.2,27.5 C-3.8,32.4 3.8,32.4 5,27.5 C6.4,20 7.6,10 6.4,0 C5,-6.4 -4,-6.8 -6.4,-3Z',
      m: [['trizeps', ['M-1.6,6 C-6,5 -8.6,12 -8,20 C-7.6,25 -6,29 -4,29.6 C-2.6,26 -1.6,16 -1.6,6Z']],
          ['bizeps', ['M1.4,9 C5.6,9 7.6,15 7,21 C6.4,26 4.6,29 3,29 C1.4,25 0.6,16 1.4,9Z']],
          ['schultern', ['M-8.2,-4.4 C-3,-10 7.4,-8 8.8,-1 C9.2,6 5.4,13 1.2,17 C-3,13.6 -7.6,7 -8.8,0Z']]] },
    ua: { haut: 'M-5,-2 C-6.2,6 -5,16 -2.6,25.6 C-1.4,28.6 2.4,28.6 2.8,25.6 C3.6,16 6.2,6 5,-2 C2.4,-4.8 -2.4,-4.8 -5,-2Z ' +
                'M-4,26 C-5,29.4 -4.4,34.2 -0.8,35.2 C2.8,35.6 4.6,32.6 4.2,28.6 C3.8,25.8 -2.6,24.8 -4,26Z',
      m: [['unterarme', ['M-4.2,0.6 C-5.6,7 -4.4,15 -1.6,21 C0.2,15 0.6,7 0.6,0.6Z',
                         'M1,-0.4 C5,4 5.2,12 2.6,19 C1.4,12 0.8,5 1,-0.4Z']]] },
    hals: { haut: 'M-4.6,0 L-5.4,18 L5.4,18 L4.4,0Z', m: [] },
    kopf: { haut: 'M-8.6,-3 C-9.4,-11.6 -3.4,-15.6 2,-15 C8,-14.4 10.4,-8.6 9.6,-2.4 C9.4,1.6 8.4,4 7.2,6.8 C5.4,10 1.2,11.2 -2,9.4 C-6,7.4 -8.4,2.6 -8.6,-3Z',
      m: [[null, ['M-1.6,-3.4 C0.4,-3.6 1,0 -0.6,1 C-2,0.6 -2.4,-2.4 -1.6,-3.4Z']]] },
    fuss: { haut: 'M-4.5,-2.5 C-2.5,-4.5 2.5,-4 5,-1.5 C8,1 13,1.5 16,2.5 C17.5,3.2 17.4,5 16,5 L-5,5 C-6.8,4 -6.6,-0.5 -4.5,-2.5Z', m: [] },
  };

  // ---------- Bewegungen ----------
  const STEHEN = { hx: 99, hy: 89, t: 0, fN: [104, 0], fF: [100, 0], kw: 0, kz: 0, zb: 0 };
  const GOBLET = [14, 166];
  const KREUZ_UNTEN = { hx: 64, hy: 58, t: 60, aN: [-2, -2], zb: 1 };

  const BEWEGUNGEN = {
    kb_goblet_squat: { dauer: 3.4, kb: 'dir', beide: true, basis: STEHEN,
      keys: [[0, { t: 3, aN: GOBLET }], [0.42, { hx: 80, hy: 47, t: 30, aN: [22, 176] }],
             [0.56, { hx: 80, hy: 47, t: 30, aN: [22, 176] }], [1, { t: 3, aN: GOBLET }]] },

    kb_swing: { dauer: 1.9, kb: 'arm', beide: true, basis: { ...STEHEN, fN: [106, 0], fF: [99, 0] },
      keys: [[0, { t: -4, aN: [88, 90] }], [0.18, { hx: 97, hy: 88, t: 4, aN: [40, 38] }],
             [0.42, { hx: 84, hy: 78, t: 58, aN: [-22, -30], zb: 1 }], [0.55, { hx: 83, hy: 77, t: 62, aN: [-32, -40], zb: 1 }],
             [0.75, { hx: 96, hy: 87, t: 8, aN: [45, 45] }], [1, { t: -4, aN: [88, 90] }]] },

    kb_press_einarmig: { dauer: 2.8, kb: 'rack', basis: { ...STEHEN, aF: [4, 6] },
      keys: [[0, { aN: [12, 172] }], [0.38, { t: -2, aN: [174, 178] }], [0.58, { t: -2, aN: [174, 178] }], [1, { aN: [12, 172] }]] },

    kb_row: { dauer: 2.6, kb: 'dir', beide: true, basis: { ...STEHEN, hx: 86, hy: 80, t: 58, fN: [106, 0], fF: [102, 0] },
      keys: [[0, { aN: [0, 0] }], [0.4, { aN: [-56, -6] }], [0.55, { aN: [-56, -6] }], [1, { aN: [0, 0] }]] },

    kb_deadlift: { dauer: 3.2, kb: 'dir', beide: true, basis: STEHEN,
      keys: [[0, KREUZ_UNTEN], [0.42, { aN: [12, 10] }], [0.58, { aN: [12, 10] }], [1, KREUZ_UNTEN]] },

    kb_goblet_clean: { dauer: 3, kb: 'dir', beide: true, basis: STEHEN,
      keys: [[0, KREUZ_UNTEN], [0.28, { t: -2, aN: [22, 95] }], [0.4, { t: 2, aN: GOBLET }], [0.6, { t: 2, aN: GOBLET }],
             [0.8, { hx: 90, hy: 80, t: 25, aN: [10, 60] }], [1, KREUZ_UNTEN]] },

    kb_clean_press: { dauer: 4.4, kb: 'dir', beide: true, basis: STEHEN,
      keys: [[0, KREUZ_UNTEN], [0.2, { t: 2, aN: GOBLET }], [0.3, { t: 2, aN: GOBLET }],
             [0.46, { t: -2, aN: [172, 178], kw: 180 }], [0.58, { t: -2, aN: [172, 178], kw: 180 }],
             [0.74, { t: 2, aN: GOBLET }], [0.82, { t: 2, aN: GOBLET }], [1, KREUZ_UNTEN]] },

    kb_horizontal_press: { dauer: 2.4, kb: 'dir', beide: true, basis: STEHEN,
      keys: [[0, { aN: GOBLET }], [0.4, { aN: [86, 90] }], [0.55, { aN: [86, 90] }], [1, { aN: GOBLET }]] },

    kb_curl: { dauer: 2.4, kb: 'dir', beide: true, basis: STEHEN,
      keys: [[0, { aN: [4, 6] }], [0.4, { aN: [10, 152] }], [0.55, { aN: [10, 152] }], [1, { aN: [4, 6] }]] },

    kb_pullover: { dauer: 3, kb: 'dir', beide: true, basis: STEHEN,
      keys: [[0, { aN: [175, 178], kw: 180 }], [0.42, { t: -2, aN: [162, 322], kw: 360 }],
             [0.56, { t: -2, aN: [162, 322], kw: 360 }], [1, { aN: [175, 178], kw: 180 }]] },

    kb_halo_r: { dauer: 3.2, kb: 'dir', beide: true, basis: { ...STEHEN, kw: 180, ep: [1, 0.5] },
      keys: [[0, { hN: [118, 55] }], [0.25, { hN: [102, 50] }], [0.5, { hN: [84, 52], kz: 1 }],
             [0.75, { hN: [102, 50], kz: 1 }], [1, { hN: [118, 55] }]] },
    kb_halo_l: { dauer: 3.2, kb: 'dir', beide: true, basis: { ...STEHEN, kw: 180, ep: [1, 0.5] },
      keys: [[0, { hN: [118, 55] }], [0.25, { hN: [102, 50], kz: 1 }], [0.5, { hN: [84, 52], kz: 1 }],
             [0.75, { hN: [102, 50] }], [1, { hN: [118, 55] }]] },

    kb_lunge: { dauer: 3.6, kb: 'dir', beide: true, basis: { ...STEHEN, aN: GOBLET },
      keys: [[0, {}], [0.22, { hx: 94, hy: 78, t: 4, fN: [105, 0], fF: [78, 7] }],
             [0.45, { hx: 86, hy: 50, t: 6, fN: [106, 0], fF: [60, 9] }], [0.56, { hx: 86, hy: 50, t: 6, fN: [106, 0], fF: [60, 9] }],
             [0.78, { hx: 94, hy: 78, t: 4, fN: [105, 0], fF: [78, 7] }], [1, {}]] },

    kb_russian_twist: { dauer: 2.6, kb: 'dir', beide: true,
      basis: { ...STEHEN, hx: 80, hy: 17, t: -38, fN: [124, 0], fF: [121, 0], ep: [0.3, 1] },
      keys: [[0, { hN: [88, 160] }], [0.25, { hN: [93, 182] }], [0.5, { hN: [88, 160] }],
             [0.75, { hN: [97, 181], kz: 1 }], [1, { hN: [88, 160] }]] },
  };

  // ---------- Vektoren ----------
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const mul = (a, k) => [a[0] * k, a[1] * k];
  const len = (a) => Math.hypot(a[0], a[1]);
  const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l]; };
  const vorn = (u) => [u[1], -u[0]];
  const richt = (g) => [Math.sin(rad(g)), Math.cos(rad(g))];
  const f = (n) => n.toFixed(2);

  // zwei Glieder (Bein/Arm) zum Ziel strecken; das Gelenk zeigt möglichst in Richtung "pref"
  function zweiGlied(A, T, l1, l2, pref) {
    const d = sub(T, A);
    const dl = Math.min(Math.max(len(d), Math.abs(l1 - l2) + 0.5), l1 + l2 - 0.01);
    const v = norm(d);
    const w = Math.acos((l1 * l1 + dl * dl - l2 * l2) / (2 * l1 * dl));
    const dreh = (s) => [v[0] * Math.cos(s * w) - v[1] * Math.sin(s * w), v[0] * Math.sin(s * w) + v[1] * Math.cos(s * w)];
    const k1 = add(A, mul(dreh(1), l1)), k2 = add(A, mul(dreh(-1), l1));
    const wert = (k) => k[0] * pref[0] + k[1] * pref[1];
    const K = wert(k1) > wert(k2) ? k1 : k2;
    return { K, E: add(K, mul(norm(sub(T, K)), l2)) };
  }

  // ---------- Zeichnen ----------
  const FARBEN = {   // [Rückseite, Licht, Vorderkante]
    h: ['#7d828c', '#d3d6db', '#b4b8c0'], hf: ['#4c5058', '#7b7f88', '#6c7078'],
    m: ['#9a9fa9', '#f4f5f7', '#cdd0d6'], mf: ['#545860', '#868a93', '#767a83'],
    r: ['#a3150d', '#ff4436', '#ff8d84'], rf: ['#5c120e', '#9c2a24', '#ab4740'],
    s: ['#c4685f', '#ffa298', '#ffcbc5'], sf: ['#6e413d', '#9a6a65', '#ab7f7a'],
  };
  function defs(P) {
    return '<defs>' + Object.entries(FARBEN).map(([k, c]) =>
      `<linearGradient id="${P}${k}" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="${c[0]}"/><stop offset=".62" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></linearGradient>`).join('') +
      `<radialGradient id="${P}kb" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#7d8490"/><stop offset=".45" stop-color="#3d424b"/><stop offset="1" stop-color="#1b1e23"/></radialGradient></defs>`;
  }

  // ein Körperteil an Punkt A in Richtung u zeichnen
  function teil(form, A, u, c) {
    const wink = grad(Math.atan2(-u[0], u[1]));
    let s = `<g transform="translate(${f(A[0])} ${f(A[1])}) rotate(${f(wink)})">`;
    if (form.haut) s += `<path d="${form.haut}" fill="url(#${c.P}h${c.fern ? 'f' : ''})"/>`;
    form.m.forEach(([id, pfade]) => {
      const k = id && c.m.p.includes(id) ? 'r' : id && c.m.s.includes(id) ? 's' : 'm';
      s += `<path d="${pfade.join(' ')}" fill="url(#${c.P}${k}${c.fern ? 'f' : ''})" stroke="#000" stroke-opacity=".28" stroke-width=".4"/>`;
    });
    return s + '</g>';
  }

  function fuss(F, h, c) {
    // Ferse angehoben: Fuß um die Zehen kippen, bis die Zehen den Boden berühren
    const R = Math.hypot(16, 5), a0 = Math.atan2(5, 16);
    const wink = h > 0 ? grad(Math.asin(Math.min(1, (5 + h) / R)) - a0) : 0;
    return `<g transform="translate(${f(F[0])} ${f(F[1])}) rotate(${f(wink)})"><path d="${FORM.fuss.haut}" fill="url(#${c.P}h${c.fern ? 'f' : ''})"/></g>`;
  }

  function bein(H, ferse, c) {
    const T = [ferse[0], BODEN - 5 - ferse[1]];
    const { K, E } = zweiGlied(H, T, L.ober, L.unter, [1, -0.3]);
    return fuss(E, ferse[1], c) + teil(FORM.unter, K, norm(sub(E, K)), c) + teil(FORM.ober, H, norm(sub(K, H)), c);
  }

  function armPunkte(S, winkel, ziel, ep) {
    if (ziel) {
      const { K, E } = zweiGlied(S, ziel, L.oa, L.ua, ep || [0.15, 1]);
      return { E: K, W: E };
    }
    const E = add(S, mul(richt(winkel[0]), L.oa));
    return { E, W: add(E, mul(richt(winkel[1]), L.ua)) };
  }
  const arm = (S, a, c) => teil(FORM.ua, a.E, norm(sub(a.W, a.E)), c) + teil(FORM.oa, S, norm(sub(a.E, S)), c);

  function kettlebell(art, a, kw, P) {
    const uF = norm(sub(a.W, a.E));
    let d;
    if (art === 'arm') d = uF;
    else if (art === 'rack') d = norm(add(mul(vorn(uF), -8), mul(uF, -3)));
    else d = richt(kw);
    const c = add(a.W, mul(d, 13));
    const wink = grad(Math.atan2(-d[0], d[1]));
    return `<g transform="translate(${f(c[0])} ${f(c[1])}) rotate(${f(wink)})">` +
      `<path d="M-5.2,-6.4 C-6.4,-17.4 6.4,-17.4 5.2,-6.4" fill="none" stroke="#2e3239" stroke-width="2.8" stroke-linecap="round"/>` +
      `<path d="M-6.2,6 C-10.6,2 -9.6,-7.6 0,-8.8 C9.6,-7.6 10.6,2 6.2,6Z M-5,6 L5,6 L4.4,8 L-4.4,8Z" fill="url(#${P}kb)" stroke="#000" stroke-opacity=".5" stroke-width=".5"/></g>`;
  }

  function zeichne(b, p, m, P) {
    const cN = { P, m, fern: false }, cF = { P, m, fern: true };
    const H = [p.hx, BODEN - p.hy], Hf = [p.hx - 2.5, BODEN - p.hy];
    const S = add(H, mul([Math.sin(rad(p.t)), -Math.cos(rad(p.t))], L.rumpf));
    const Sf = add(S, [-3, 0]);
    const u = norm(sub(H, S));

    const aN = armPunkte(S, p.aN, p.hN, p.ep);
    const aF = p.aF || p.hF
      ? armPunkte(Sf, p.aF, p.hF, p.ep)
      : armPunkte(Sf, p.aN, p.hN && add(p.hN, [-2.5, 0]), p.ep);

    // Kopf: Blick bleibt eher waagrecht
    const N = add(S, mul(u, -6));
    const kr = norm(add(mul(u, -1), [0, -1.4]));
    const K = add(N, mul(kr, 12));
    const kopf = teil(FORM.kopf, K, [-kr[0], -kr[1]], cN);
    const hals = teil(FORM.hals, K, norm(sub(add(S, mul(u, 2)), K)), cN);

    const kb = b.kb ? kettlebell(b.kb, aN, p.kw, P) : '';
    const rumpf = teil(FORM.rumpf, S, u, cN);
    const beinN = bein(H, p.fN, cN);
    const po = teil(FORM.gesaess, S, u, cN);
    const armN = arm(S, aN, cN);

    let s = defs(P) + `<ellipse cx="${f((p.fN[0] + p.fF[0]) / 2 + 3)}" cy="${BODEN + 0.5}" rx="34" ry="3.2" fill="#000" opacity=".45"/>`;
    s += arm(Sf, aF, cF) + bein(Hf, p.fF, cF);
    if (p.kz > 0.5) s += kb + hals + rumpf + beinN + po + armN + kopf;           // hinter dem Körper
    else if (p.zb > 0.5) s += hals + rumpf + kopf + kb + armN + beinN + po;      // zwischen den Beinen
    else s += hals + rumpf + kopf + beinN + po + kb + armN;                      // vor dem Körper
    return s;
  }

  // ---------- Zeitlicher Ablauf ----------
  const weich = (x) => x * x * (3 - 2 * x);
  function pose(b, phase) {
    const k = b.keys;
    let i = 0;
    while (i < k.length - 2 && phase > k[i + 1][0]) i++;
    const a = { ...b.basis, ...k[i][1] }, z = { ...b.basis, ...k[i + 1][1] };
    const x = weich(Math.min(1, Math.max(0, (phase - k[i][0]) / (k[i + 1][0] - k[i][0] || 1))));
    const mix = (va, vz) => (Array.isArray(va) && Array.isArray(vz) ? va.map((v, j) => mix(v, vz[j]))
      : typeof va === 'number' && typeof vz === 'number' ? va + (vz - va) * x : x < 0.5 ? va : vz);
    const out = {};
    new Set([...Object.keys(a), ...Object.keys(z)]).forEach((key) => { out[key] = mix(a[key], z[key]); });
    return out;
  }

  let zaehler = 0;
  const hat = (id) => !!BEWEGUNGEN[id];
  function svg(id, p = [], s = []) {
    const b = BEWEGUNGEN[id];
    if (!b) return '';
    const P = 'bw' + (++zaehler) + '_';
    return `<svg class="bew" viewBox="22 -16 156 228" data-ex="${id}" data-pid="${P}" data-p="${p.join(',')}" data-s="${s.join(',')}" role="img" aria-label="Bewegungsablauf">${zeichne(b, pose(b, 0), { p, s }, P)}</svg>`;
  }

  // eine Schleife für alle sichtbaren Figuren
  function tick(jetzt) {
    document.querySelectorAll('svg.bew').forEach((el) => {
      const b = BEWEGUNGEN[el.dataset.ex];
      if (!b) return;
      const m = { p: el.dataset.p ? el.dataset.p.split(',') : [], s: el.dataset.s ? el.dataset.s.split(',') : [] };
      el.innerHTML = zeichne(b, pose(b, ((jetzt / 1000) % b.dauer) / b.dauer), m, el.dataset.pid);
    });
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  return { hat, svg, _zeichne: zeichne, _pose: pose, _B: BEWEGUNGEN };
})();
