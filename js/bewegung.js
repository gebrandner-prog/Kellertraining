/* Kellertraining – animierte Bewegungsfigur (Seitenansicht, Blick nach rechts).
   Wie im Instagram-Reel: eine Puppe macht die Übung vor, die arbeitenden Muskeln leuchten.
   Bewegung.hat(id)            → gibt es eine Animation für diese Übung?
   Bewegung.svg(id, p, s)      → SVG-Text; läuft automatisch, solange es im Bild ist.

   Neue Übung animieren: unten in BEWEGUNGEN einen Eintrag mit Schlüsselbildern ergänzen.
   Eine Pose besteht aus:
     hx, hy   Hüfte (x um 100 herum, hy = Höhe über dem Boden)
     t        Oberkörper-Neigung in Grad (+ = nach vorne gebeugt)
     aN, aF   nahe/ferne Arm: [Oberarm, Unterarm] in Grad ab senkrecht nach unten (+ = nach vorne)
     fN, fF   x-Position der nahen/fernen Ferse am Boden */

const Bewegung = (() => {
  const BODEN = 206;
  const L = { ober: 46, unter: 44, rumpf: 56, oa: 30, ua: 27 };
  const rad = (g) => (g * Math.PI) / 180;

  const BEWEGUNGEN = {
    kb_goblet_squat: {
      dauer: 3.4, kb: 'haengt', beide: true,
      keys: [
        [0,    { hx: 98, hy: 89, t: 3,  aN: [14, 166], fN: 104, fF: 101 }],
        [0.42, { hx: 80, hy: 47, t: 30, aN: [22, 176], fN: 104, fF: 101 }],
        [0.56, { hx: 80, hy: 47, t: 30, aN: [22, 176], fN: 104, fF: 101 }],
        [1,    { hx: 98, hy: 89, t: 3,  aN: [14, 166], fN: 104, fF: 101 }],
      ] },
    kb_swing: {
      dauer: 1.9, kb: 'arm', beide: true,
      keys: [
        [0,    { hx: 99, hy: 89, t: -4, aN: [88, 90],   fN: 106, fF: 99 }],
        [0.18, { hx: 97, hy: 88, t: 4,  aN: [40, 38],   fN: 106, fF: 99 }],
        [0.42, { hx: 84, hy: 78, t: 58, aN: [-22, -30], fN: 106, fF: 99 }],
        [0.55, { hx: 83, hy: 77, t: 62, aN: [-32, -40], fN: 106, fF: 99 }],
        [0.75, { hx: 96, hy: 87, t: 8,  aN: [45, 45],   fN: 106, fF: 99 }],
        [1,    { hx: 99, hy: 89, t: -4, aN: [88, 90],   fN: 106, fF: 99 }],
      ] },
    kb_press_einarmig: {
      dauer: 2.8, kb: 'rack',
      keys: [
        [0,    { hx: 99, hy: 89, t: 0,  aN: [12, 172],  aF: [4, 6], fN: 104, fF: 100 }],
        [0.38, { hx: 99, hy: 89, t: -2, aN: [174, 178], aF: [4, 6], fN: 104, fF: 100 }],
        [0.58, { hx: 99, hy: 89, t: -2, aN: [174, 178], aF: [4, 6], fN: 104, fF: 100 }],
        [1,    { hx: 99, hy: 89, t: 0,  aN: [12, 172],  aF: [4, 6], fN: 104, fF: 100 }],
      ] },
  };

  // ---------- Hilfsfunktionen für Vektoren ----------
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const mul = (a, k) => [a[0] * k, a[1] * k];
  const len = (a) => Math.hypot(a[0], a[1]);
  const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l]; };
  const vorn = (u) => [u[1], -u[0]];            // Vorderseite eines Glieds (von oben nach unten gedacht)
  const richt = (g) => [Math.sin(rad(g)), Math.cos(rad(g))];  // Winkel ab senkrecht nach unten
  const f = (n) => n.toFixed(1);
  const pt = (p) => `${f(p[0])},${f(p[1])}`;

  // Knie aus Hüfte und Ferse berechnen (Knie zeigt immer nach vorne)
  function bein(H, A) {
    let d = sub(A, H), dl = len(d);
    dl = Math.min(Math.max(dl, Math.abs(L.ober - L.unter) + 0.5), L.ober + L.unter - 0.01);
    const v = norm(d);
    const w = Math.acos((L.ober * L.ober + dl * dl - L.unter * L.unter) / (2 * L.ober * dl));
    const dreh = (s) => [v[0] * Math.cos(s * w) - v[1] * Math.sin(s * w), v[0] * Math.sin(s * w) + v[1] * Math.cos(s * w)];
    const k1 = add(H, mul(dreh(1), L.ober)), k2 = add(H, mul(dreh(-1), L.ober));
    const K = k1[0] > k2[0] ? k1 : k2;
    const F = add(K, mul(norm(sub(A, K)), L.unter));
    return { K, F };
  }

  // ---------- Zeichnen ----------
  function glied(A, B, wa, wb) {   // sich verjüngendes Körperteil
    const u = norm(sub(B, A)), n = vorn(u);
    return `<path class="bw-haut" d="M${pt(add(A, mul(n, wa)))} L${pt(add(B, mul(n, wb)))} L${pt(sub(B, mul(n, wb)))} L${pt(sub(A, mul(n, wa)))}Z"/>` +
      `<circle class="bw-haut" cx="${f(A[0])}" cy="${f(A[1])}" r="${wa}"/><circle class="bw-haut" cx="${f(B[0])}" cy="${f(B[1])}" r="${wb}"/>`;
  }
  function muskel(id, A, B, pos, off, laenge, breite, m) {   // Muskelbauch entlang eines Glieds
    const d = sub(B, A), u = norm(d), n = vorn(u);
    const c = add(add(A, mul(d, pos)), mul(n, off));
    const wink = (Math.atan2(u[1], u[0]) * 180) / Math.PI;
    return `<ellipse class="${klasse(id, m)}" cx="${f(c[0])}" cy="${f(c[1])}" rx="${f(len(d) * laenge / 2)}" ry="${breite}" transform="rotate(${f(wink)} ${f(c[0])} ${f(c[1])})"/>`;
  }
  const klasse = (id, m) => (m.p.includes(id) ? 'bw-m bw-haupt' : m.s.includes(id) ? 'bw-m bw-hilfs' : 'bw-m');

  function beinZeichnen(H, A, m) {
    const { K, F } = bein(H, A);
    const fuss = `<path class="bw-haut" d="M${pt(add(F, [-4, -3]))} Q${pt(add(F, [6, -5]))} ${pt([F[0] + 15, BODEN - 1.5])} L${pt([F[0] + 15, BODEN])} L${pt([F[0] - 5, BODEN])}Z"/>`;
    return glied(H, K, 9, 6) + glied(K, F, 6, 3.6) + fuss +
      muskel('quadrizeps', H, K, 0.5, 3.8, 0.82, 4.6, m) +
      muskel('beinbeuger', H, K, 0.5, -4, 0.74, 3.9, m) +
      muskel('adduktoren', H, K, 0.28, 0, 0.36, 2.8, m) +
      muskel('waden', K, F, 0.33, -2.6, 0.5, 3.8, m) +
      muskel(null, K, F, 0.4, 2.6, 0.6, 1.6, m);
  }
  function armZeichnen(S, a, m) {
    const E = add(S, mul(richt(a[0]), L.oa));
    const W = add(E, mul(richt(a[1]), L.ua));
    return { E, W, svg: glied(S, E, 5.6, 4.2) + glied(E, W, 4.2, 3) +
      `<circle class="bw-haut" cx="${f(W[0])}" cy="${f(W[1])}" r="3.8"/>` +
      muskel('bizeps', S, E, 0.56, 2.4, 0.6, 3, m) +
      muskel('trizeps', S, E, 0.5, -2.5, 0.66, 3, m) +
      muskel('unterarme', E, W, 0.36, 0, 0.62, 3.3, m) +
      `<circle class="${klasse('schultern', m)}" cx="${f(S[0])}" cy="${f(S[1] + 2)}" r="7"/>` };
  }
  function kettlebell(art, W, E, S) {
    const u = norm(sub(W, E));
    let c;
    if (art === 'arm') c = add(W, mul(u, 10));
    else if (art === 'rack') c = add(add(W, mul(vorn(u), -7.5)), mul(u, -1));
    else c = add(W, [0, 10]);
    const h = add(W, mul(sub(c, W), 0.45));
    return `<g class="bw-kb"><circle cx="${f(h[0])}" cy="${f(h[1])}" r="4.6" class="bw-kb-griff"/>` +
      `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="8.6" class="bw-kb-kugel"/></g>`;
  }

  function zeichne(b, p, m) {
    const H = [p.hx, BODEN - p.hy];
    const Hf = [p.hx - 2.5, BODEN - p.hy];
    const S = add(H, mul([Math.sin(rad(p.t)), -Math.cos(rad(p.t))], L.rumpf));
    const Sf = add(S, [-3, 0]);
    const u = norm(sub(H, S)), n = vorn(u);              // Rumpf von Schulter zur Hüfte
    const mitte = add(S, mul(sub(H, S), 0.5));
    const aF = p.aF || p.aN;

    // ferne Seite (abgedunkelt)
    const armF = armZeichnen(Sf, aF, m);
    let svg = `<ellipse class="bw-schatten" cx="${f((p.fN + p.fF) / 2 + 4)}" cy="${BODEN + 1}" rx="34" ry="3.5"/>`;
    svg += `<g class="bw-fern">${armF.svg}${beinZeichnen(Hf, [p.fF, BODEN], m)}</g>`;

    // Rumpf
    svg += `<path class="bw-haut" d="M${pt(add(S, mul(n, 12)))} Q${pt(add(mitte, mul(n, 15)))} ${pt(add(H, mul(n, 9)))} L${pt(sub(H, mul(n, 12)))} Q${pt(sub(mitte, mul(n, 11)))} ${pt(sub(S, mul(n, 11)))} Q${pt(add(S, mul(u, -7)))} ${pt(add(S, mul(n, 12)))}Z"/>`;
    svg += muskel('ruecken_oben', S, H, 0.16, -7.5, 0.3, 4.2, m) +
      muskel('latissimus', S, H, 0.42, -7.6, 0.38, 4, m) +
      muskel('ruecken_unten', S, H, 0.78, -8.4, 0.3, 3.6, m) +
      muskel('seitbauch', S, H, 0.64, 1.5, 0.36, 4.6, m) +
      muskel('brust', S, H, 0.24, 8.4, 0.34, 4.6, m) +
      muskel('bauch', S, H, 0.64, 8.4, 0.46, 4, m);
    const G = add(add(H, mul(n, -7)), mul(u, 2.5));
    svg += `<ellipse class="${klasse('gesaess', m)}" cx="${f(G[0])}" cy="${f(G[1])}" rx="7.8" ry="7.6"/>`;

    // Hals und Kopf (Blick bleibt eher waagrecht)
    const N = add(S, mul(u, -6));
    const kr = norm(add(mul(u, -1), [0, -1.4]));
    const K = add(N, mul(kr, 12));
    const kw = (Math.atan2(kr[1], kr[0]) * 180) / Math.PI + 90;
    svg += `<ellipse class="${klasse('nacken', m)}" cx="${f(N[0] - n[0] * 3)}" cy="${f(N[1] - n[1] * 3)}" rx="5" ry="6.5" transform="rotate(${f(kw)} ${f(N[0] - n[0] * 3)} ${f(N[1] - n[1] * 3)})"/>`;
    svg += `<g transform="rotate(${f(kw)} ${f(K[0])} ${f(K[1])})"><ellipse class="bw-haut" cx="${f(K[0])}" cy="${f(K[1])}" rx="9.2" ry="11"/>` +
      `<ellipse class="bw-haut" cx="${f(K[0] + 4)}" cy="${f(K[1] + 5)}" rx="5.5" ry="5"/></g>`;

    // nahe Seite
    svg += beinZeichnen(H, [p.fN, BODEN], m);
    const armN = armZeichnen(S, p.aN, m);
    svg += kettlebell(b.kb, armN.W, armN.E, S) + armN.svg;
    return svg;
  }

  // ---------- Zeitlicher Ablauf ----------
  const weich = (x) => x * x * (3 - 2 * x);
  function pose(b, phase) {
    const k = b.keys;
    let i = 0;
    while (i < k.length - 2 && phase > k[i + 1][0]) i++;
    const [t0, a] = k[i], [t1, z] = k[i + 1];
    const x = weich(Math.min(1, Math.max(0, (phase - t0) / (t1 - t0 || 1))));
    const mix = (va, vz) => (Array.isArray(va) ? va.map((v, j) => mix(v, vz[j])) : va + (vz - va) * x);
    const out = {};
    Object.keys(a).forEach((key) => { out[key] = mix(a[key], z[key]); });
    return out;
  }

  const hat = (id) => !!BEWEGUNGEN[id];
  function svg(id, p = [], s = []) {
    const b = BEWEGUNGEN[id];
    if (!b) return '';
    const m = { p, s };
    return `<svg class="bew" viewBox="22 -2 156 214" data-ex="${id}" data-p="${p.join(',')}" data-s="${s.join(',')}" role="img" aria-label="Bewegungsablauf">${zeichne(b, pose(b, 0), m)}</svg>`;
  }

  // eine Schleife für alle sichtbaren Figuren
  function tick(jetzt) {
    document.querySelectorAll('svg.bew').forEach((el) => {
      const b = BEWEGUNGEN[el.dataset.ex];
      if (!b) return;
      const m = { p: el.dataset.p ? el.dataset.p.split(',') : [], s: el.dataset.s ? el.dataset.s.split(',') : [] };
      el.innerHTML = zeichne(b, pose(b, ((jetzt / 1000) % b.dauer) / b.dauer), m);
    });
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  return { hat, svg };
})();
