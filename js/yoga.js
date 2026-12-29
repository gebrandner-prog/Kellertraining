/* Kellertraining – Yoga-Haltungen als Bilder.
   Jede Haltung: bilder/<id>.jpg mit Breite und Höhe (damit beim Laden nichts springt).
   Sonnengebet: neun Bilder bilder/yoga_sonnengebet_1.jpg … _9.jpg, in zwölf Schritten nacheinander gezeigt. */
const Yoga = (() => {
  const BILDER = {
    yoga_kopfstand: [700, 1000],
    yoga_schulterstand: [700, 1000],
    yoga_pflug: [1000, 680],
    yoga_fisch: [1000, 680],
    yoga_vorwaertsbeuge: [1000, 680],
    yoga_kobra: [1000, 680],
    yoga_halbe_heuschrecke: [1000, 680],
    yoga_heuschrecke: [1000, 680],
    yoga_bogen: [1000, 680],
    yoga_drehsitz: [1000, 864],
    yoga_kraehe: [1000, 835],
    yoga_pfau: [1000, 680],
    yoga_hand_fuss: [700, 1000],
    yoga_dreieck: [1000, 680],
    yoga_totenstellung: [1000, 680],
  };

  const SEKUNDEN = 3; // so lange steht jeder Schritt
  const ABLAEUFE = {
    yoga_sonnengebet: [ // [Bild, Text, Atem]
      [1, 'Aufrecht stehen', 'Ausatmen'],
      [2, 'Arme heben, zurückbeugen', 'Einatmen'],
      [3, 'Vorbeugen, Hände zum Boden', 'Ausatmen'],
      [4, 'Rechtes Bein weit zurück', 'Einatmen'],
      [5, 'Liegestütz, gerade Linie', 'Atem anhalten'],
      [6, 'Knie, Brust, Stirn zum Boden', 'Ausatmen'],
      [7, 'Kobra', 'Einatmen'],
      [8, 'Hüfte hoch, Fersen tief', 'Ausatmen'],
      [9, 'Rechtes Bein nach vorne', 'Einatmen'],
      [3, 'Beine strecken, vorbeugen', 'Ausatmen'],
      [2, 'Aufrichten, Arme heben', 'Einatmen'],
      [1, 'Aufrecht stehen', 'Ausatmen'],
    ],
  };

  const hat = (id) => !!BILDER[id] || !!ABLAEUFE[id];
  const text = (id, n) => { const [, t, atem] = ABLAEUFE[id][n]; return `<b>${n + 1}. ${t}</b><span>${atem}</span>`; };
  function html(id) {
    if (BILDER[id]) {
      const [b, h] = BILDER[id];
      return `<img class="bew bew-yoga${h > b ? ' hoch' : ''}" src="bilder/${id}.jpg" width="${b}" height="${h}" alt="Übungshaltung">`;
    }
    const nr = [...new Set(ABLAEUFE[id].map((q) => q[0]))].sort((a, b) => a - b);
    return `<div class="bew bew-yoga yoga-lauf" data-yoga="${id}" data-schritt="0" role="img" aria-label="Bewegungsablauf">
      <div class="yoga-stapel">${nr.map((n) => `<img src="bilder/${id}_${n}.jpg" data-bild="${n}"${n === ABLAEUFE[id][0][0] ? ' class="an"' : ''} alt="">`).join('')}</div>
      <div class="yoga-text">${text(id, 0)}</div></div>`;
  }

  // Schritte weiterschalten: harter Wechsel, alle Bilder sind schon geladen
  setInterval(() => {
    document.querySelectorAll('[data-yoga]').forEach((el) => {
      const jetzt = Date.now(), start = +(el.dataset.start || (el.dataset.start = jetzt));
      const lauf = ABLAEUFE[el.dataset.yoga], n = Math.floor((jetzt - start) / 1000 / SEKUNDEN) % lauf.length;
      if (n === +el.dataset.schritt) return;
      el.dataset.schritt = n;
      el.querySelectorAll('[data-bild]').forEach((b) => b.classList.toggle('an', +b.dataset.bild === lauf[n][0]));
      el.querySelector('.yoga-text').innerHTML = text(el.dataset.yoga, n);
    });
  }, 200);

  return { hat, html };
})();
