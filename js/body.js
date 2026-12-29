/* Kellertraining – eigene Muskelfigur (vorne + hinten) als Vektorgrafik.
   Alle Formen sind für die linke Bildhälfte gezeichnet (x < 100) und werden
   an der Mittellinie gespiegelt. Pfade nur mit absoluten Befehlen und
   Punkten im Format "x,y", damit das Spiegeln einfach bleibt.
   Body.svg('vorne'|'hinten', hauptmuskeln, hilfsmuskeln, {edit:true}) */

const Body = (() => {
  // ---------- Grundkörper (grau, nicht trainierbar) ----------
  const KOPF = '<ellipse cx="100" cy="25" rx="12.5" ry="15.5" class="b-basis"/>';
  const BASIS_HALB = [
    'M92,36 L92,62 L100,62 L100,36 Z',                                             // Hals
    'M100,58 L84,59 C76,61 72,70 71,82 C70,100 75,120 78,140 C75,152 71,160 71,172 C73,184 84,190 98,192 L100,192 Z', // Rumpf
    'M74,62 C60,62 52,72 53,88 C53,104 54,118 54,130 L67,132 C70,118 71,104 72,90 Z', // Oberarm
    'M54,126 C47,136 45,150 46,166 L47,176 L57,176 C60,162 64,148 67,132 Z',       // Unterarm
    'M46,174 C42,180 42,192 45,199 C48,203 53,203 55,199 C57,192 58,182 57,175 Z', // Hand
    'M70,164 C65,188 67,222 75,250 L96,252 C98,230 98.5,204 99,188 Z',               // Oberschenkel
    'M80,248 C77,255 78,263 81,268 L94,268 C97,262 97,255 95,248 Z',               // Knie
    'M79,264 C75,280 76,300 82,329 L92,329 C95,300 98,282 96,264 Z',               // Unterschenkel
    'M82,327 L92,327 C95,335 96,343 93,348 L79,348 C77,343 78,335 82,327 Z',       // Fuß
  ];

  // ---------- Muskeln: [id, [Pfad, Pfad, ...]] – Reihenfolge = Zeichenreihenfolge.
  //            id null = nur Zierde (Muskel ohne eigene Gruppe, z. B. Schienbein)
  const MUSKEL_FORMEN = {
    vorne: [
      ['nacken', [
        'M92.5,38 C94,46 96,54 97.5,61.5 L99.6,61.5 C98.6,54 97,46 95.5,38 Z',                // Kopfwender
        'M93,45 C90,53 82,58 72,61 L86,63 C90,61 94,60 96,58 Z',                    // oberer Trapez
      ]],
      ['latissimus', [
        'M74,82 C70,90 70,100 73,108 L77,104 C75,97 74,90 75,84 Z',                 // breiter Rückenmuskel (Achsel)
      ]],
      ['seitbauch', [
        'M85,100 L76,98 L74,106 L85,106 Z',                                         // Sägemuskel
        'M85,108 L74,108 L75,115 L85,113 Z',
        'M89,104 L87,104 L85,115 L76,117 C76,130 76,142 79,152 C83,160 87,166 89,168 Z', // schräge Bauchmuskeln
      ]],
      ['bauch', [
        'M90,101 L99,101 L99,113 L90,113 C89.6,108 89.6,105 90,101 Z',
        'M90,115 L99,115 L99,127 L90,127 C89.6,122 89.6,119 90,115 Z',
        'M90,129 L99,129 L99,141 L90,141 C89.6,136 89.6,133 90,129 Z',
        'M90,143 L99,143 L99,172 C95,170 92,166 90.5,160 C89.8,154 89.8,148 90,143 Z',
      ]],
      ['brust', [
        'M99,64 L85,63 C80,66 76,71 74,77 L99,79 Z',                                // oberer Brustmuskel
        'M74,78.5 C72,86 73,94 76,98 C82,103 92,103 99,99 L99,80.5 Z',              // unterer Brustmuskel
      ]],
      ['bizeps', [
        'M68,94 C62,96 58,104 57.5,114 C57.5,123 59.5,129 64,132 L67,132 C69.5,124 71,112 71,102 C71,98 70,95 68,94 Z',
      ]],
      ['trizeps', [
        'M56.5,100 C54,110 53.5,120 54.5,130 L58,130 C57,122 56.5,112 57.5,103 Z',
      ]],
      ['schultern', [
        'M84,62 C76,59 62,60 56,70 C52,78 53,92 57,104 C60,104 63,100 65,96 C68,88 71,80 74,74 C77,70 80,66 84,63 Z',
      ]],
      ['unterarme', [
        'M55,128 C50,134 47,144 47,156 C47,164 48,170 49,175 L53,175 C53,162 55,148 60,134 L58.5,129.5 Z',   // Oberarmspeichenmuskel
        'M61,132 C57,146 55,160 54,175 L57,175 C60,164 64,148 66.5,134 C66,130 64,129 61,132 Z',         // Beugemuskeln
      ]],
      ['adduktoren', [
        'M92,180 C93,196 92,210 92,222 C95,214 97,200 98,190 C97,186 95,182 92,180 Z',
      ]],
      ['quadrizeps', [
        'M71,169 C67,190 67,214 72,236 C74,244 77,250 82,252 C82,236 82,206 83.5,182 C80,175 75,170 71,169 Z', // äußerer Kopf
        'M84.5,170 C83.5,190 83,220 84.5,246 L88,247 C91,224 92.5,200 91.5,180 C90,174 87,170 84.5,170 Z',   // gerader Kopf
        'M92.5,218 C88,228 86.5,242 88.5,252 C93,254 96.5,250 96.8,240 C97,230 95,222 92.5,218 Z',                       // innerer Kopf
      ]],
      [null, [
        'M83.5,268 C82,284 83,300 86,320 L90,320 C90.5,300 91.5,284 92,268 Z',          // Schienbeinmuskel
      ]],
      ['waden', [
        'M93,269 C97.5,278 97.5,296 94.5,310 C92.5,298 92,282 93,269 Z',
        'M79.5,268 C76,280 76.5,294 80,306 L83,303 C82,290 82,280 82.5,268 Z',
      ]],
    ],
    hinten: [
      ['nacken', [
        'M100,38 C97,47 92,55 72,61 C80,64 90,66 100,68 Z',                         // oberer Trapez
      ]],
      ['trizeps', [
        'M57,96 C53,106 53,116 55,126 C57,129 59,129 61,127 C60,116 60,104 62,96 Z',  // seitlicher Kopf
        'M62.5,96 C61.5,108 61.5,119 62.5,129 C65.5,131 68,129 69,125 C71,113 72,101 71.5,92 C68,92 65,93 62.5,96 Z', // langer Kopf
      ]],
      ['schultern', [
        'M84,62 C76,59 62,60 56,70 C52,78 53,92 57,104 C60,104 63,100 65,96 C68,88 71,80 74,74 C77,70 80,66 84,63 Z',
        'M76,67 C72,72 70,80 72,88 C76,92 82,94 87,92 C88,86 86,78 82,71 Z',        // Rotatorenmanschette
      ]],
      ['latissimus', [
        'M72,89 C70,95 72,101 76,103 C80,101 84,98 87,94 C82,95 76,93 72,89 Z',      // großer Rundmuskel
        'M74,104 C71,112 72,122 76,134 C80,146 86,155 93,161 L97,147 C95,134 93,119 92,106 C88,102 80,101 74,104 Z',
      ]],
      ['ruecken_oben', [
        'M100,68 C90,66 82,65 76,65 C80,72 86,84 91,96 C94,104 97,113 100,124 Z',  // mittlerer/unterer Trapez
      ]],
      ['ruecken_unten', [
        'M99,114 C96,120 94,130 94,142 C94,152 96,160 99,166 Z',                    // Rückenstrecker
      ]],
      ['unterarme', [
        'M55,128 C50,134 47,144 47,156 C47,164 48,170 49,175 L53,175 C53,162 55,148 60,134 L58.5,129.5 Z',
        'M61,132 C57,146 55,160 54,175 L57,175 C60,164 64,148 66.5,134 C66,130 64,129 61,132 Z',
      ]],
      ['gesaess', [
        'M74,160 C72,166 71,172 72,178 C76,170 84,164 92,162 C86,158 80,158 74,160 Z', // mittlerer Gesäßmuskel
        'M99,165 C88,163 78,167 74,177 C72,189 76,199 86,203 C92,204 97,201 99,197 Z', // großer Gesäßmuskel
      ]],
      ['beinbeuger', [
        'M74,199 C72,214 73,232 78,250 L86,252 C86,234 86,216 86,204 C82,204 77,202 74,199 Z',  // zweiköpfiger Schenkelmuskel
        'M88,205 C88,220 88,236 89,252 L95,252 C97,236 98,218 98,202 C95,204 91,205 88,205 Z',  // innere Beinbeuger
      ]],
      ['waden', [
        'M80,266 C76,276 76,292 81,304 C84,304 87,298 88,288 C88,280 88,272 87,266 Z',  // äußerer Wadenkopf
        'M89,266 C89,276 89,290 91,306 C96,302 98,290 97,278 C97,272 95,268 89,266 Z',  // innerer Wadenkopf
        'M81,305 C82,313 84,320 85.5,327 L91,327 C93,320 94,313 94,305 C92,307 90,307 89.5,305 C87,306 84,306 81,305 Z', // Schollenmuskel
      ]],
    ],
  };

  // ---------- Feine Faserlinien (nur Optik, nicht antippbar) ----------
  const FASERN = {
    vorne: [
      'M98,70 C90,70 82,72 76,76', 'M98,75 C90,76 82,78 75,80',
      'M98,85 C90,86 82,86 75,85', 'M98,92 C90,93 82,92 76,90',
      'M68,68 C64,76 62,86 61,98', 'M76,66 C70,74 67,84 64,94',
      'M77,190 C76,206 76,222 78,240', 'M88,186 C87,206 87,224 86,242',
      'M64,104 C63,112 63,120 64,128',
    ],
    hinten: [
      'M98,74 C92,74 86,72 80,70', 'M98,84 C93,84 89,82 85,80', 'M98,98 C95,96 92,92 89,88',
      'M80,112 C83,126 87,138 92,150', 'M85,108 C87,120 90,132 94,142',
      'M95,172 C88,174 82,180 79,188', 'M97,182 C91,184 86,188 83,194',
      'M82,272 C81,282 82,292 83,300', 'M93,272 C93,282 93,292 92,302',
      'M66,100 C65,110 65,118 65,126',
    ],
  };

  // Spiegeln an x = 100: jedes Punktpaar "x,y" → "200-x,y"
  const spiegel = (d) => d.replace(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g,
    (m, x, y) => `${+(200 - x).toFixed(2)},${y}`);

  const pfad = (d, attrs = '') => `<path d="${d}" ${attrs}/>`;

  function svg(ansicht, haupt = [], hilfs = [], opt = {}) {
    let s = `<svg class="body" viewBox="0 0 200 362" role="img" aria-label="Muskelfigur ${ansicht}">`;
    s += KOPF;
    BASIS_HALB.forEach((d) => { s += pfad(d, 'class="b-basis"') + pfad(spiegel(d), 'class="b-basis"'); });
    MUSKEL_FORMEN[ansicht].forEach(([id, teile]) => {
      if (!id) { s += `<g class="b-muskel">${teile.map((d) => pfad(d) + pfad(spiegel(d))).join('')}</g>`; return; }
      const st = haupt.includes(id) ? 'b-haupt' : hilfs.includes(id) ? 'b-hilfs' : 'b-muskel';
      const a = `class="${st}${opt.edit ? ' b-edit' : ''}" data-muskel="${id}"`;
      s += `<g ${a}><title>${MUSKELN[id]}</title>`;
      teile.forEach((d) => { s += pfad(d) + pfad(spiegel(d)); });
      s += '</g>';
    });
    s += `<g class="b-faser">${FASERN[ansicht].map((d) => pfad(d) + pfad(spiegel(d))).join('')}</g>`;
    s += `<text x="100" y="360" class="b-label">${ansicht === 'vorne' ? 'VORNE' : 'HINTEN'}</text></svg>`;
    return s;
  }

  // Beide Ansichten nebeneinander
  function paar(haupt, hilfs, opt = {}) {
    return `<div class="body-paar">${svg('vorne', haupt, hilfs, opt)}${svg('hinten', haupt, hilfs, opt)}</div>`;
  }

  // Oberkörper von vorne für die Yoga-Figur
  const _vorne = { hals: BASIS_HALB[0], rumpf: BASIS_HALB[1], muskeln: MUSKEL_FORMEN.vorne, fasern: FASERN.vorne.slice(0, 4), spiegel };

  return { svg, paar, _vorne };
})();
