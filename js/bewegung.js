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
  const saegezahn = [0, 1, 2, 3].map((i) => {
    const y = 14.6 + i * 3.6, x = 4.4 - i * 0.6;
    return `M${x},${y} C${x + 2.2},${y} ${x + 3.3},${y + 1.5} ${x + 2.9},${y + 3.1} C${x + 1.1},${y + 3.1} ${x},${y + 1.8} ${x},${y}Z`;
  });

  /* m = Muskeln [Muskelgruppe oder null = Zierde, [Pfade]], l = feine Faser-/Konturlinien */
  const FORM = {
    ober: { haut: 'M-9.5,-3 C-12,10 -10.5,30 -7,41 C-6,46 -4,50 0,50.5 C4.5,50 6.5,46 6.8,41 C10,30 12,12 9,-3 C5,-9 -6,-9 -9.5,-3Z',
      m: [['beinbeuger', ['M-4.6,3 C-9,3.6 -11.6,10 -11.4,18 C-11,27 -9,35 -6.8,41.5 C-5.8,43.6 -4.6,43 -4.4,40 C-4.8,30 -5.2,16 -4.6,3Z',
                          'M-11.2,19 C-10.2,28 -8.6,36 -7,41.4 C-9,38 -10.8,30 -11.2,19Z']],
          ['quadrizeps', ['M-2,5 C2,4 3.6,12 4.2,22 C4.6,31 3.8,39 2.4,43.6 C0.4,44.6 -1.6,42 -2.2,36 C-2.8,26 -2.8,14 -2,5Z',
                          'M3.4,-1 C7.6,0 10.4,5 10.8,12 C11.2,22 9.2,32 6.6,39.6 C5.4,42.4 4,43 3.2,41.8 C4.2,32 4.8,20 3.4,-1Z',
                          'M6.8,30 C9.6,33 9.4,40 7,44.4 C5.4,45.6 4,44.6 4,42.6 C4.6,38 5.4,34 6.8,30Z']],
          ['adduktoren', ['M5.6,0 C8.4,1 9.8,4 10,8 C8,7.4 6.2,4.6 5.6,0Z']],
          [null, ['M-4.4,1 C-3.8,16 -3.4,30 -2.6,44 L-1.6,44 C-2.2,30 -2.6,16 -3,1Z',
                  'M0.4,-3 C3.4,-3.4 4.4,2 3.6,8.6 C2,6 0.8,2.6 0.4,-3Z',
                  'M4.4,42 C7.2,42.6 7.6,47.4 5,49 C3,48 2.8,43.6 4.4,42Z']]],
      l: ['M6.4,4 C8.4,16 8.2,28 5.8,38', 'M-8.2,9 C-9,20 -8,30 -6.2,38.4', 'M0.6,10 C1.8,20 1.8,30 0.8,40'] },
    unter: { haut: 'M-6,-2 C-9,6 -8.6,16 -4.6,26 C-3,32 -2.6,37 -2.6,41 L2.8,41 C2.8,35 3.6,26 4.6,17 C5.6,8 6,2 5,-2 C2.4,-6 -3.4,-6 -6,-2Z',
      m: [['waden', ['M-2.6,8 C-1.6,14 -1.2,22 -1.6,30 C-2.2,34 -3,34 -3.6,30 C-4.4,26 -4,24 -3,22 C-2.6,16 -2.8,12 -2.6,8Z',
                     'M-6.4,1 C-9.8,6 -9.4,16 -5.4,24 C-4.2,25.4 -3,24 -2.8,19 C-2.6,12 -3,6 -2.4,1 C-3.6,-0.4 -5.2,-0.2 -6.4,1Z',
                     'M-8.4,6 C-9.2,12 -8,19 -6.2,23 C-7.6,18 -8.6,12 -8.4,6Z']],
          [null, ['M1.4,2 C4.6,6 5,14 4,22 C3.4,26 2.6,27 2.2,23 C1.8,16 1.2,8 1.4,2Z',
                  'M-1.4,4 C0.4,10 0.8,18 0.2,26 C-0.6,20 -1.4,12 -1.4,4Z',
                  'M-3.6,30 C-3,34 -2.6,38 -2.4,41 L-1.2,41 C-1.6,37 -2,33 -2.4,29Z']]],
      l: ['M-5.6,4 C-6.6,10 -6,16 -4.2,21'] },
    rumpf: { haut: 'M3,-10 C6,-6 9,-4 12,-2 C17,2 18,10 15.5,17 C13,21 12.4,26 12.4,32 C12.4,40 11.6,47 11,53 C10.4,58 7.5,61 2,62 L-9.5,60.5 C-11.5,56 -10.6,50 -9,46 C-10.6,40 -13.6,32 -14,24 C-14.4,14 -13,5 -9.4,-0.5 C-7,-4.5 -5,-8 -3.6,-10Z',
      m: [['ruecken_oben', ['M-6,-3.6 C-11.6,0.6 -13.4,8 -12.8,14 C-10,12.4 -7.4,8 -5.6,3.4 C-5,1 -5.4,-1.6 -6,-3.6Z',
                            'M-12.6,14.4 C-10.4,14 -7.8,11.6 -6,8.6 C-6.6,12.6 -8.8,15.4 -11.6,17Z']],
          ['latissimus', ['M-5.4,9 C-12.6,13 -14.4,24 -11.2,37 C-8.6,35 -5.2,29 -2.8,21 C-1.6,15.6 -2.8,11 -5.4,9Z']],
          ['ruecken_unten', ['M-10.8,35 C-12.2,41 -11.2,48 -9.6,55 C-7.4,53.4 -6.4,47 -7.2,38.6Z']],
          ['seitbauch', ['M2.6,21 C7.6,22.6 9.4,33 9,46.6 C6.2,49.8 1.8,48.6 -1,43.8 C-2.4,36 -1,27 2.6,21Z']],
          [null, saegezahn],
          ['bauch', bauchBloecke],
          ['brust', ['M4.6,1.2 C10.6,0.4 16.4,4 16.6,10.4 C16.4,16 12.8,19 8.2,18.6 C4.6,18 2.2,14 1.6,9.4 C1.4,5.4 2.4,2.4 4.6,1.2Z',
                     'M5.4,-2.4 C9,-3 12.6,-1.6 14.6,1.6 C11,1 7.4,1.2 4.8,2Z']],
          ['nacken', ['M-3.6,-10 C-7,-6 -9.6,-1.6 -8.8,3 C-5,1 -1.4,-3.4 1.4,-7Z']]],
      l: ['M2.4,-6.6 C6,-4.4 10,-3.6 13.6,-2.6', 'M3,6 C8,4.5 12,5.5 15.6,8', 'M3,11 C7.6,10.6 11.4,12 14.6,14',
          'M-9,16 C-10.6,22 -10.4,28 -9,33', 'M3.4,26 C5.4,30 6.4,36 6.2,42'] },
    gesaess: { m: [['gesaess', ['M-9.6,38.6 C-6.4,37 -2.6,38.4 -0.6,42.4 C-2.8,44.6 -6.4,44.4 -9.4,41.6Z',
                                'M-9,40 C-16.5,43 -18,56 -12.6,63.5 C-8,67.4 -1.6,66 0.4,61 C1,54 -2.6,45 -9,40Z']]],
      l: ['M-13.6,48 C-11.4,52 -8,56 -3.4,58.6'] },
    oa: { haut: 'M-6.4,-3 C-8.6,6 -7.6,18 -5.2,27.5 C-3.8,32.4 3.8,32.4 5,27.5 C6.4,20 7.6,10 6.4,0 C5,-6.4 -4,-6.8 -6.4,-3Z',
      m: [['trizeps', ['M-1.8,10 C-6,8 -8.4,14 -8.2,20.6 C-8,25 -6.4,29 -4.4,29.6 C-3.4,25 -2.4,17 -1.8,10Z',
                       'M-1.4,12 C0,16 0.2,22 -1.2,28.6 C-2.6,26 -3.4,20 -1.4,12Z']],
          ['bizeps', ['M1.6,12 C5.8,11 7.6,16.6 7,22 C6.4,26.4 4.6,29.2 3,29.2 C1.6,25.4 0.8,18 1.6,12Z']],
          [null, ['M0.2,20 C1.6,23 2,26.6 1.4,29.6 C0.2,28 -0.4,24 0.2,20Z']],
          ['schultern', ['M-8.4,-3.6 C-6.6,-8.4 -2.6,-9 -0.6,-8.4 C-1.4,-2 -2,6 -1.6,13 C-5,10 -8,4.6 -8.4,-3.6Z',
                         'M-0.8,-8.6 C2.6,-9 5,-7 5.6,-4.4 C4.4,2 2.6,9 1.4,16.4 C0,15.6 -1.2,14.6 -1.6,13 C-2,6 -1.4,-2 -0.8,-8.6Z',
                         'M5.4,-4.8 C8.2,-3.4 9.4,0 8.8,3.6 C7.6,8 5.2,12.6 1.6,16.2 C2.8,9 4.2,2 5.4,-4.8Z']]],
      l: ['M3.6,14 C5.4,19 5.2,24 3.6,28', 'M-5.6,13 C-6.6,18 -6.4,23 -5.2,27'] },
    ua: { haut: 'M-5,-2 C-6.2,6 -5,16 -2.6,25.6 C-1.4,28.6 2.4,28.6 2.8,25.6 C3.6,16 6.2,6 5,-2 C2.4,-4.8 -2.4,-4.8 -5,-2Z ' +
                'M-4,26 C-5,29.4 -4.4,34.2 -0.8,35.2 C2.8,35.6 4.6,32.6 4.2,28.6 C3.8,25.8 -2.6,24.8 -4,26Z',
      m: [['unterarme', ['M-4.4,0.6 C-5.8,7 -4.6,15 -1.8,21.4 C-0.6,15 -0.6,7.4 -1,0.4Z',
                         'M-0.8,1 C0.8,6 1.2,12 0.4,20 C-0.6,14 -1.2,7 -0.8,1Z',
                         'M1.2,-1 C5.4,2.6 5.8,10 3.6,17 C2.4,13 1.4,6 1.2,-1Z']],
          [null, ['M2.4,27.4 C4.6,27.6 5.6,29.4 4.6,31 C3.6,30.6 2.6,29.4 2.4,27.4Z']]],
      l: ['M-1.6,19 C-1,22 -0.6,24 -0.4,26', 'M-3.6,30.4 C-1,30 2,30.6 4,31.6', 'M-3.4,32.6 C-1,32.4 1.6,33 3.4,33.6'] },
    hals: { haut: 'M-4.6,0 L-5.4,18 L5.4,18 L4.4,0Z',
      m: [[null, ['M-2.6,4 C0,7 2,11.6 3.6,17.6 L1.8,17.6 C0.6,12.6 -1,8.4 -2.6,4Z']]] },
    kopf: { haut: 'M-8.6,-3 C-9.4,-11.6 -3.4,-15.6 2,-15 C8,-14.4 10.4,-8.6 9.6,-2.4 C9.4,1.6 8.4,4 7.2,6.8 C5.4,10 1.2,11.2 -2,9.4 C-6,7.4 -8.4,2.6 -8.6,-3Z',
      m: [[null, ['M-4.4,-4 C-2.2,-4.4 -1.4,-0.4 -3.2,1.2 C-4.8,0.8 -5.4,-2.6 -4.4,-4Z']]],
      l: ['M-1.4,9 C2.4,8 5.6,6 7.4,3.4', 'M7.6,-6.4 C9,-5.6 9.8,-4.6 9.8,-3.4'] },
    fuss: { haut: 'M-4.5,-2.5 C-2.5,-4.5 2.5,-4 5,-1.5 C8,1 13,1.5 16,2.5 C17.5,3.2 17.4,5 16,5 L-5,5 C-6.8,4 -6.6,-0.5 -4.5,-2.5Z',
      m: [[null, ['M-1.4,-1.6 C0,-2.2 1.2,-1 0.6,0.4 C-0.6,0.6 -1.6,-0.4 -1.4,-1.6Z']]],
      l: ['M11.6,1.4 C12.2,2.6 12.4,3.8 12.4,5', 'M14,2 C14.4,3 14.6,4 14.6,5'] },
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
      `<radialGradient id="${P}kb" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#7d8490"/><stop offset=".45" stop-color="#3d424b"/><stop offset="1" stop-color="#1b1e23"/></radialGradient>` +
      `<linearGradient id="${P}glanz" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".32"/><stop offset=".3" stop-color="#000" stop-opacity="0"/>` +
      `<stop offset=".58" stop-color="#fff" stop-opacity="0"/><stop offset=".76" stop-color="#fff" stop-opacity=".34"/><stop offset=".9" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".12"/></linearGradient>` +
      `<linearGradient id="${P}glanzf" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".35"/><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".1"/></linearGradient>` +
      `<filter id="${P}glow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="1.8"/></filter></defs>`;
  }

  // ein Körperteil an Punkt A in Richtung u zeichnen
  function teil(form, A, u, c) {
    const wink = grad(Math.atan2(-u[0], u[1]));
    const F = c.fern ? 'f' : '';
    let s = `<g transform="translate(${f(A[0])} ${f(A[1])}) rotate(${f(wink)})">`;
    if (form.haut) s += `<path d="${form.haut}" fill="url(#${c.P}h${F})"/>`;
    form.m.forEach(([id, pfade]) => {
      const k = id && c.m.p.includes(id) ? 'r' : id && c.m.s.includes(id) ? 's' : 'm';
      const d = pfade.join(' ');
      if (k === 'r' && !c.fern) s += `<path d="${d}" fill="#ff3b30" opacity=".55" filter="url(#${c.P}glow)"/>`;
      s += `<path d="${d}" fill="url(#${c.P}${k}${F})" stroke="#1a1c20" stroke-opacity=".38" stroke-width=".45" stroke-linejoin="round"/>`;
    });
    if (form.l) s += `<path d="${form.l.join(' ')}" fill="none" stroke="#000" stroke-opacity="${c.fern ? '.15' : '.22'}" stroke-width=".38" stroke-linecap="round"/>`;
    const glanzD = form.haut || form.m.map((x) => x[1].join(' ')).join(' ');
    s += `<path d="${glanzD}" fill="url(#${c.P}glanz${F})" pointer-events="none"/>`;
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

  // Übungen mit Fotos statt gezeichneter Figur: Bilder laufen der Reihe nach durch.
  // Je Bild: Dateiname in bilder/, optional CSS-transform (Ausgleich oder Spiegelung).
  const paar = (id) => ({ bilder: [[id + '_1'], [id + '_2']] });
  const SPIEGEL = 'scaleX(-1)';
  const BILDER = {
    kb_goblet_squat: { bilder: [['kb_goblet_squat_1'], ['kb_goblet_squat_2', 'translate(3.9%,16.4%) scale(.87)', 'weich']], format: '830 / 1100' },
    // Kreis um den Kopf: vorne, Seite, hinten, andere Seite (Figur schaut uns an)
    kb_halo_r: { bilder: [['kb_halo_1'], ['kb_halo_2', SPIEGEL], ['kb_halo_3'], ['kb_halo_2']], format: '673 / 900' },
    kb_halo_l: { bilder: [['kb_halo_1'], ['kb_halo_2'], ['kb_halo_3'], ['kb_halo_2', SPIEGEL]], format: '673 / 900' },
  };
  ['kb_pullover', 'kb_russian_twist'].forEach((id) => { BILDER[id] = { ...paar(id), format: '673 / 900' }; });
  ['kb_row', 'kb_deadlift', 'kb_goblet_clean', 'kb_clean_press', 'kb_horizontal_press', 'kb_curl', 'kb_swing', 'kb_press_einarmig', 'kb_lunge']
    .forEach((id) => { BILDER[id] = { ...paar(id), format: '749 / 900' }; });

  function bilder(id) {
    const { bilder: liste, format } = BILDER[id];
    // Takt an die Uhr koppeln, damit neues Zeichnen der Seite den Ablauf nicht zurücksetzt
    const takt = `animation-delay:-${Math.round(performance.now() % 4000)}ms`;
    // Letztes Bild liegt unten und ist immer da, die anderen werden darüber ein- und ausgeblendet
    const n = liste.length;
    return `<div class="bew bew-foto" style="aspect-ratio:${format}" role="img" aria-label="Bewegungsablauf">${liste.map(([datei, form, art], i) =>
      `<div class="bf${i < n - 1 ? ` bf-${n}-${i + 1}` : ''}" style="${takt}"><img src="bilder/${datei}.jpg" alt=""${art ? ` class="${art}"` : ''}${form ? ` style="transform:${form}"` : ''}></div>`).reverse().join('')}</div>`;
  }

  let zaehler = 0;
  const hat = (id) => !!(BILDER[id] || BEWEGUNGEN[id]);
  function svg(id, p = [], s = []) {
    if (BILDER[id]) return bilder(id);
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
