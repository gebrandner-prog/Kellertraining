/* Kellertraining – App-Logik
   Aufbau: Daten (Speicher) → Ansichten (HTML) → Training (Timer, Töne) → Ereignisse.
   Speicher: localStorage auf dem Gerät. Für später ist Supabase vorgesehen:
   dafür nur die Funktionen ladeDaten/speichere austauschen – alles hat feste IDs. */

'use strict';

// ============================================================ Daten
const KEY = 'kellertraining.v1';
const kopie = (o) => JSON.parse(JSON.stringify(o));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

function ladeDaten() {
  let d = null;
  try { d = JSON.parse(localStorage.getItem(KEY)); } catch (e) { d = null; }
  if (!d || !Array.isArray(d.uebungen)) {
    d = { uebungen: kopie(STANDARD_UEBUNGEN), programme: kopie(STANDARD_PROGRAMME), log: [],
          einst: { toene: true, stimme: true, vorlauf: 3 }, seed: SEED_VERSION };
  } else if ((d.seed || 0) < SEED_VERSION) {
    ergaenzeStandards(d, d.seed || 1);
    d.seed = SEED_VERSION;
  }
  d.einst = Object.assign({ toene: true, stimme: true, vorlauf: 3 }, d.einst || {});
  if (!d.mig2) {  // ab jetzt: leeres Feld im Programm = Standard der Übung
    d.programme.forEach((p) => p.items.forEach((it) => { if (Number(it.saetze) === 1) delete it.saetze; }));
    d.mig2 = 1;
  }
  if (!d.mig3) {  // Goblet Clean: Bizeps ist Hauptmuskel, Halo: neuer Hinweis – nur wo noch der alte Standard steht
    const neu = (id, feld, alt) => {
      const u = d.uebungen.find((x) => x.id === id), s = STANDARD_UEBUNGEN.find((x) => x.id === id);
      if (u && s && JSON.stringify(u[feld]) === JSON.stringify(alt)) u[feld] = kopie(s[feld]);
    };
    const clean = d.uebungen.find((x) => x.id === 'kb_goblet_clean');
    if (clean && [...(clean.p || [])].sort().join() === 'gesaess,quadrizeps'
      && [...(clean.s || [])].sort().join() === 'bauch,bizeps,schultern,unterarme') {
      const s = STANDARD_UEBUNGEN.find((x) => x.id === 'kb_goblet_clean');
      clean.p = kopie(s.p); clean.s = kopie(s.s);
    }
    ['kb_halo_r', 'kb_halo_l'].forEach((id) => neu(id, 'tipps', ['Kettlebell eng um den Kopf kreisen', 'Oberkörper bleibt ruhig', 'Bauch fest']));
    d.mig3 = 1;
  }
  return d;
}
// ab = nur Einträge ergänzen, die neuer sind als dieser Stand (sonst kämen gelöschte Übungen wieder)
function ergaenzeStandards(d, ab = 0) {
  let n = 0;
  const neu = (x) => (x.seit || 1) > ab;
  STANDARD_UEBUNGEN.filter(neu).forEach((u) => { if (!d.uebungen.some((x) => x.id === u.id)) { d.uebungen.push(kopie(u)); n++; } });
  STANDARD_PROGRAMME.filter(neu).forEach((p) => { if (!d.programme.some((x) => x.id === p.id)) { d.programme.push(kopie(p)); n++; } });
  return n;
}
let D = ladeDaten();
function speichere() { localStorage.setItem(KEY, JSON.stringify(D)); }
speichere();

const ueb = (id) => D.uebungen.find((u) => u.id === id) || { id, name: '(gelöschte Übung)', geraet: 'kg', p: [], s: [], tipps: [] };
const prog = (id) => D.programme.find((p) => p.id === id);
const mitGewicht = (u) => (GERAETE[u.geraet] || {}).gewicht;

// ============================================================ Hilfen
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (sel) => document.querySelector(sel);

function zeit(sek) {
  sek = Math.max(0, Math.ceil(sek));
  if (sek < 60) return String(sek);
  return Math.floor(sek / 60) + ':' + String(sek % 60).padStart(2, '0');
}
function dauerText(sek) {
  const m = Math.round(sek / 60);
  if (m < 60) return m + ' min';
  return Math.floor(m / 60) + ' h ' + (m % 60) + ' min';
}
function sekText(s) {
  if (s < 60) return s + ' s';
  return (s % 60) ? Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') + ' min' : (s / 60) + ' min';
}
// Werte einer Programm-Übung: was im Programm steht, sonst der Standard der Übung
const zahl = (v) => (Number(v) > 0 ? Number(v) : null);
const satzZahl = (it) => Math.min(10, zahl(it.saetze) || zahl(ueb(it.ex).saetze) || 1);
const wdhVon = (it) => (it.wdh || '').trim() || (ueb(it.ex).wdh || '').trim();
const kgVon = (it) => (mitGewicht(ueb(it.ex)) ? zahl(it.kg) || zahl(ueb(it.ex).kg) : null);
const kgText = (kg) => String(kg).replace('.', ',') + ' kg';
const satzText = (it) => satzZahl(it) > 1 ? satzZahl(it) + ' Sätze · ' : '';
// Kurzbeschreibung der Standardwerte einer Übung, z. B. „3 Sätze · 8 × · 60 kg“
const standardText = (u) => [zahl(u.saetze) > 1 ? zahl(u.saetze) + ' Sätze' : '', (u.wdh || '').trim(),
  mitGewicht(u) && zahl(u.kg) ? kgText(zahl(u.kg)) : ''].filter(Boolean).join(' · ');
// Kurzer, gut sprechbarer Name für Apples Sprachsteuerung („Tippe auf …“): ohne Zusätze nach ·, ohne (LH)/(KH), Klammern weg
const sprechName = (n) => String(n).split('·')[0].replace(/\((LH|KH)\)/g, '').replace(/[()]/g, '').replace(/\s+/g, ' ').trim();
function progDauer(p) {
  const sek = p.items.reduce((a, it) => a + (Number(it.sek || 0) + 10) * satzZahl(it), 0) * p.runden;
  return Math.max(1, Math.round(sek / 60));
}
const datumLang = (iso) => new Date(iso).toLocaleDateString('de-AT', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' });
const uhrzeit = (iso) => new Date(iso).toLocaleTimeString('de-AT', { hour: '2-digit', minute: '2-digit' });
const tagKey = (dt) => { const d = new Date(dt); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };

function toast(text) {
  const t = $('#toast');
  t.textContent = text; t.classList.add('zeigen');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('zeigen'), 2200);
}
function letztesGewicht(exId) {
  for (let i = D.log.length - 1; i >= 0; i--) {
    const s = (D.log[i].saetze || []).filter((x) => x.ex === exId && x.kg);
    if (s.length) return s[s.length - 1].kg;
  }
  return '';
}
function geraeteVon(p) {
  return [...new Set(p.items.map((it) => ueb(it.ex).geraet))].map((g) => (GERAETE[g] || {}).name).filter(Boolean);
}
function uebungsOptionen(gewaehlt) {
  return Object.entries(GERAETE).map(([g, info]) => {
    const liste = D.uebungen.filter((u) => u.geraet === g).sort((a, b) => a.name.localeCompare(b.name, 'de'));
    if (!liste.length) return '';
    return `<optgroup label="${esc(info.name)}">` +
      liste.map((u) => `<option value="${u.id}"${u.id === gewaehlt ? ' selected' : ''}>${esc(u.name)}</option>`).join('') +
      '</optgroup>';
  }).join('');
}

// ============================================================ Navigation
const TABS = [
  { id: 'training', name: 'Training', icon: '<path d="M7 4h10M9 4v3a5 5 0 1 0 6 0V4" /><circle cx="12" cy="14" r="6"/>' },
  { id: 'verlauf',  name: 'Verlauf',  icon: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>' },
  { id: 'uebungen', name: 'Übungen',  icon: '<circle cx="12" cy="5" r="2"/><path d="M12 7v7M7 10h10M9 21l3-7 3 7"/>' },
  { id: 'mehr',     name: 'Mehr',     icon: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>' },
];
let tab = 'training';
let stapel = [{ v: 'training' }];
let ui = { filter: 'alle' };     // Zwischenstände (Entwürfe, Filter)

const oben = () => stapel[stapel.length - 1];
function geh(v, p = {}) { stapel.push({ v, ...p }); render(); window.scrollTo(0, 0); }
function zurueck() { if (stapel.length > 1) stapel.pop(); render(); window.scrollTo(0, 0); }
function ersetze(v, p = {}) { stapel[stapel.length - 1] = { v, ...p }; render(); window.scrollTo(0, 0); }
function zuTab(t) { tab = t; stapel = [{ v: t }]; render(); window.scrollTo(0, 0); }

function kopf(titel, opt = {}) {
  return `<header class="kopf">
    ${stapel.length > 1 ? '<button class="zurueck" data-a="zurueck" aria-label="Zurück">‹</button>' : ''}
    <div class="kopf-text"><h1>${esc(titel)}</h1>${opt.sub ? `<div class="sub">${opt.sub}</div>` : ''}</div>
    ${opt.rechts || ''}
  </header>`;
}

// ============================================================ Ansicht: Programme
function vTraining() {
  const karten = D.programme.map((p) => {
    const letzt = [...D.log].reverse().find((l) => l.pid === p.id);
    return `<button class="karte prog-karte" data-a="prog" data-id="${p.id}" aria-label="${esc(sprechName(p.name))}">
      <div class="prog-name">${esc(p.name)}</div>
      <div class="prog-meta">${p.items.length} Übungen · ${p.runden} ${p.runden === 1 ? 'Runde' : 'Runden'} · ca. ${progDauer(p)} min</div>
      <div class="tags">${geraeteVon(p).map((g) => `<span class="tag">${esc(g)}</span>`).join('')}</div>
      <div class="prog-letzt">${letzt ? 'Zuletzt: ' + datumLang(letzt.datum) : 'Noch nie trainiert'}</div>
    </button>`;
  }).join('');
  const heute = new Date().toLocaleDateString('de-AT', { weekday: 'long', day: 'numeric', month: 'long' });
  return kopf('Kellertraining', { sub: heute }) +
    `<div class="raster">${karten}</div>
     <button class="knopf zweit breit" data-a="prog-neu" aria-label="Neues Programm">+ Neues Programm</button>`;
}

function vProgramm({ id }) {
  const p = prog(id);
  if (!p) return kopf('Programm') + '<p class="leer">Programm nicht gefunden.</p>';
  const liste = p.items.map((it, i) => {
    const u = ueb(it.ex);
    return `<div class="zeile">
      <div class="nr">${i + 1}</div>
      <div class="mini">${Body.svg('vorne', u.p, u.s)}${Body.svg('hinten', u.p, u.s)}</div>
      <div class="zeile-text"><b>${esc(u.name)}</b>
        <span>${satzText(it)}${wdhVon(it) ? esc(wdhVon(it)) + ' · ' : ''}${kgVon(it) ? esc(kgText(kgVon(it))) + ' · ' : ''}${sekText(Number(it.sek))}${satzZahl(it) > 1 ? ' je Satz' : ''} · ${esc(GERAETE[u.geraet]?.name || '')}</span></div>
    </div>`;
  }).join('');
  return kopf(p.name, { sub: `${p.items.length} Übungen · ${p.runden} ${p.runden === 1 ? 'Runde' : 'Runden'} · ca. ${progDauer(p)} min`,
                        rechts: `<button class="knopf klein zweit" data-a="prog-edit" data-id="${p.id}">Bearbeiten</button>` }) +
    `<button class="knopf haupt breit gross" data-a="start" data-id="${p.id}" aria-label="Training starten">▶ Training starten</button>
     <h2>Ablauf pro Runde</h2><div class="liste">${liste}</div>`;
}

function vProgEdit() {
  const d = ui.entwurf;
  const zeilen = d.items.map((it, i) => `
    <div class="edit-zeile">
      <div class="nr">${i + 1}</div>
      <select data-f="item-ex" data-i="${i}">${uebungsOptionen(it.ex)}</select>
      <label class="feld-klein">Sätze<input type="number" inputmode="numeric" min="1" max="10" step="1" value="${it.saetze ?? ''}" placeholder="${zahl(ueb(it.ex).saetze) || 1}" data-f="item-saetze" data-i="${i}"></label>
      <label class="feld-klein breiter">Wdh. je Satz<input type="text" value="${esc(it.wdh || '')}" placeholder="${esc(ueb(it.ex).wdh || 'z. B. 8 ×')}" data-f="item-wdh" data-i="${i}"></label>
      <label class="feld-klein">Sek. je Satz<input type="number" inputmode="numeric" min="5" step="5" value="${it.sek}" data-f="item-sek" data-i="${i}"></label>
      ${mitGewicht(ueb(it.ex)) ? `<label class="feld-klein">Gewicht kg<input type="number" inputmode="decimal" min="0" step="0.5" value="${it.kg ?? ''}" placeholder="${zahl(ueb(it.ex).kg) || letztesGewicht(it.ex) || '–'}" data-f="item-kg" data-i="${i}"></label>` : '<div class="feld-leer"></div>'}
      <div class="edit-knoepfe">
        <button class="ikon" data-a="item-hoch" data-i="${i}" ${i === 0 ? 'disabled' : ''} aria-label="Nach oben">↑</button>
        <button class="ikon" data-a="item-runter" data-i="${i}" ${i === d.items.length - 1 ? 'disabled' : ''} aria-label="Nach unten">↓</button>
        <button class="ikon rot" data-a="item-weg" data-i="${i}" aria-label="Entfernen">✕</button>
      </div>
    </div>`).join('');
  return kopf(d.neu ? 'Neues Programm' : 'Programm bearbeiten') +
    `<div class="karte formular">
      <label class="feld">Name<input type="text" value="${esc(d.name)}" data-f="name" placeholder="z. B. Beine & Rücken"></label>
      <div class="feld">Runden
        <div class="stepper">
          <button class="ikon" data-a="runden" data-d="-1" aria-label="Weniger Runden">−</button><b>${d.runden}</b><button class="ikon" data-a="runden" data-d="1" aria-label="Mehr Runden">+</button>
        </div>
      </div>
    </div>
    <h2>Übungen (eine Runde)</h2>
    <div class="liste">${zeilen || '<p class="leer">Noch keine Übungen.</p>'}</div>
    <button class="knopf zweit breit" data-a="item-neu" aria-label="Übung hinzufügen">+ Übung hinzufügen</button>
    <div class="aktionen">
      <button class="knopf haupt" data-a="prog-speichern">Speichern</button>
      <button class="knopf zweit" data-a="zurueck">Abbrechen</button>
      ${d.neu ? '' : '<button class="knopf rot-text" data-a="prog-loeschen">Programm löschen</button>'}
    </div>`;
}

// ============================================================ Ansicht: Training läuft
let lauf = null;

function vLauf() {
  const L = lauf;
  const st = L.schritte[L.i];
  const u = ueb(st.ex);
  const naechster = L.schritte[L.i + 1];
  const segs = Array.from({ length: L.n }, (_, k) => {
    const cls = k < st.idx ? 'fertig' : k === st.idx ? 'aktiv' : '';
    return `<div class="seg ${cls}"><div class="seg-fill"${k === st.idx ? ' id="segFill"' : ''}></div></div>`;
  }).join('');

  const phaseText = { bereit: L.hinweis || 'Bereit?', vorlauf: 'Gleich geht’s los …', laeuft: 'Läuft', pause: 'Pause' }[L.phase];
  const gesamt = L.phase === 'vorlauf' ? D.einst.vorlauf : Number(st.sek);
  const rest = L.phase === 'bereit' ? Number(st.sek) : L.rest / 1000;

  let knoepfe;
  if (L.phase === 'bereit') {
    knoepfe = `<button class="knopf haupt riesig" data-a="lauf-start" aria-label="Start">▶ Start</button>
      <div class="knopf-reihe">
        <button class="knopf zweit" data-a="lauf-zurueck" ${L.i === 0 ? 'disabled' : ''} aria-label="Zurück">‹ Zurück</button>
        <button class="knopf zweit" data-a="lauf-skip" aria-label="Überspringen">Überspringen ›</button>
      </div>`;
  } else if (L.phase === 'pause') {
    knoepfe = `<button class="knopf haupt riesig" data-a="lauf-weiter" aria-label="Weiter">▶ Weiter</button>
      <div class="knopf-reihe"><button class="knopf zweit" data-a="lauf-skip" aria-label="Übung beenden">Übung beenden ›</button></div>`;
  } else {
    knoepfe = `<button class="knopf zweit riesig" data-a="lauf-pause" aria-label="Pause">❚❚ Pause</button>
      <div class="knopf-reihe"><button class="knopf zweit" data-a="lauf-skip" aria-label="Übung beenden">Übung beenden ›</button></div>`;
  }

  const gewicht = mitGewicht(u) ? `
    <div class="gewicht">
      <span>Gewicht</span>
      <button class="ikon" data-a="kg" data-d="-2" aria-label="Leichter">−</button>
      <input type="number" inputmode="decimal" value="${esc(L.kg[u.id] ?? '')}" data-f="kg" data-ex="${u.id}" placeholder="–" aria-label="Gewicht">
      <span>kg</span>
      <button class="ikon" data-a="kg" data-d="2" aria-label="Schwerer">+</button>
    </div>` : '';

  return `<div class="lauf phase-${L.phase}">
    <div class="lauf-oben">
      <button class="ikon schliessen" data-a="lauf-ende" aria-label="Training beenden">✕</button>
      <div class="lauf-titel">${esc(L.name)}</div>
      <div class="lauf-runde">Runde <b>${st.runde}</b>/${L.runden}</div>
    </div>
    <div class="hud">
      <div class="hud-zeile"><span class="hud-name">${st.wdh ? esc(st.wdh) + ' ' : ''}${esc(u.name)}</span><span class="hud-nr">${st.idx + 1}/${L.n}</span></div>
      ${st.saetze > 1 ? `<div class="hud-satz">${Array.from({ length: st.saetze }, (_, k) => `<i class="${k < st.satz - 1 ? 'fertig' : k === st.satz - 1 ? 'aktiv' : ''}"></i>`).join('')}<span>Satz <b>${st.satz}</b> von ${st.saetze}</span></div>` : ''}
      <div class="segs">${segs}</div>
    </div>
    <div class="lauf-haupt">
      <div class="lauf-figur${Bewegung.hat(u.id) ? ' mit-bew' : ''}">
        <div class="fig-reihe">${Bewegung.svg(u.id, u.p, u.s)}${Body.paar(u.p, u.s)}</div>
        <div class="legende"><span><i class="lg-haupt"></i>${u.p.map((m) => MUSKELN[m]).join(', ') || '–'}</span>
          ${u.s.length ? `<span><i class="lg-hilfs"></i>${u.s.map((m) => MUSKELN[m]).join(', ')}</span>` : ''}</div>
      </div>
      <div class="lauf-steuer">
        <div class="ring-box">
          <svg class="ring" viewBox="0 0 200 200">
            <circle cx="100" cy="100" r="88" class="ring-bg"/>
            <circle cx="100" cy="100" r="88" class="ring-vg" id="ringVg" style="stroke-dashoffset:${553 * (1 - rest / gesamt)}"/>
          </svg>
          <div class="ring-text"><div id="zeitText" class="zeit">${zeit(rest)}</div><div class="phase">${esc(phaseText)}</div></div>
        </div>
        ${gewicht}
        ${knoepfe}
        <ul class="tipps">${(u.tipps || []).map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
        <div class="naechste">${naechster ? `Als Nächstes: <b>${naechster.saetze > 1 ? `Satz ${naechster.satz}/${naechster.saetze} · ` : ''}${esc(ueb(naechster.ex).name)}</b> · ${sekText(Number(naechster.sek))}${naechster.runde !== st.runde ? ` · Runde ${naechster.runde}` : ''}` : '<b>Letzte Übung!</b>'}</div>
      </div>
    </div>
  </div>`;
}

function starteTraining(pid) {
  const p = prog(pid);
  if (!p || !p.items.length) { toast('Das Programm hat noch keine Übungen.'); return; }
  const schritte = [];
  for (let r = 1; r <= p.runden; r++) p.items.forEach((it, idx) => {
    const n = satzZahl(it);
    for (let satz = 1; satz <= n; satz++) schritte.push({ ...it, wdh: wdhVon(it), runde: r, idx, satz, saetze: n });
  });
  const kg = {};
  p.items.forEach((it) => { const u = ueb(it.ex); if (mitGewicht(u) && !(u.id in kg)) kg[u.id] = kgVon(it) || letztesGewicht(u.id) || ''; });
  lauf = { pid, name: p.name, runden: p.runden, n: p.items.length, schritte, i: 0, phase: 'bereit',
           start: new Date().toISOString(), erg: {}, kg, rest: 0, endeUm: 0, hinweis: '' };
  wachHalten(true);
  geh('lauf');
}

function laufStart() {
  ton(0, 0.01); // Audio auf iOS freischalten (braucht Fingertipp)
  const st = lauf.schritte[lauf.i];
  sag(`${st.saetze > 1 ? `Satz ${st.satz}. ` : ''}${st.wdh ? st.wdh.replace('×', 'mal') + ' ' : ''}${ueb(st.ex).name}`);
  lauf.hinweis = '';
  if (D.einst.vorlauf > 0) { lauf.phase = 'vorlauf'; lauf.endeUm = Date.now() + D.einst.vorlauf * 1000; }
  else { lauf.phase = 'laeuft'; lauf.endeUm = Date.now() + st.sek * 1000; ton(1320, 0.3); }
  lauf.letzteSek = null;
  lauf.rest = lauf.endeUm - Date.now();
  render(); tickStart();
}

function schrittFertig(status) {
  const st = lauf.schritte[lauf.i];
  const u = ueb(st.ex);
  const gelaufen = status === 'ok' ? Number(st.sek)
    : lauf.phase === 'bereit' || lauf.phase === 'vorlauf' ? 0 : Math.round(Number(st.sek) - lauf.rest / 1000);
  lauf.erg[lauf.i] = { ex: st.ex, runde: st.runde, satz: st.satz || 1, sek: gelaufen, kg: mitGewicht(u) ? (Number(lauf.kg[u.id]) || null) : null,
                       status: gelaufen > 0 ? (status === 'ok' ? 'ok' : 'teil') : 'skip' };
  tickStop();
  lauf.i++;
  if (lauf.i >= lauf.schritte.length) { ton(1320, 0.6); sag('Training geschafft! Super gemacht.'); laufEnde(); return; }
  lauf.phase = 'bereit';
  if (status === 'ok') {
    ton(1320, 0.5);
    const n = lauf.schritte[lauf.i];
    lauf.hinweis = n.idx === st.idx && n.runde === st.runde ? 'Satz geschafft – Pause, dann Start' : 'Zeit um – gut gemacht!';
    sag(n.saetze > 1 && n.idx === st.idx && n.runde === st.runde
      ? `Satz geschafft. Kurz durchatmen, dann Satz ${n.satz}.`
      : `Fertig. Als Nächstes ${ueb(n.ex).name}`);
  } else lauf.hinweis = '';
  render();
}

function laufEnde() {
  tickStop(); wachHalten(false);
  const L = lauf;
  const saetze = Object.keys(L.erg).sort((a, b) => a - b).map((k) => L.erg[k]);
  ui.zusammenfassung = {
    pid: L.pid, name: L.name, datum: L.start, dauer: Math.round((Date.now() - new Date(L.start)) / 1000),
    schritte: L.schritte.length, erledigt: saetze.filter((s) => s.status === 'ok').length,
    saetze, gefuehl: '', notiz: '',
  };
  lauf = null;
  ersetze('fertig');
}

// ------------------------------------------------------------ Timer
let tickId = null;
function tickStart() { tickStop(); tickId = setInterval(tick, 100); }
function tickStop() { if (tickId) clearInterval(tickId); tickId = null; }
function tick() {
  if (!lauf || (lauf.phase !== 'vorlauf' && lauf.phase !== 'laeuft')) return;
  const st = lauf.schritte[lauf.i];
  lauf.rest = lauf.endeUm - Date.now();
  const sek = Math.ceil(lauf.rest / 1000);
  if (sek !== lauf.letzteSek) {
    if (lauf.phase === 'vorlauf' && sek > 0) ton(660, 0.12);
    if (lauf.phase === 'laeuft' && sek > 0 && sek <= 3) ton(880, 0.15);
    if (lauf.phase === 'laeuft' && sek === 10 && st.sek >= 30) sag('Noch zehn Sekunden');
    if (lauf.phase === 'laeuft' && sek === Math.round(st.sek / 2) && st.sek >= 120) sag('Halbzeit');
    lauf.letzteSek = sek;
  }
  if (lauf.rest <= 0) {
    if (lauf.phase === 'vorlauf') {
      lauf.phase = 'laeuft'; lauf.endeUm = Date.now() + st.sek * 1000; lauf.rest = st.sek * 1000;
      lauf.letzteSek = null; ton(1320, 0.3); render(); return;
    }
    schrittFertig('ok'); return;
  }
  const gesamt = (lauf.phase === 'vorlauf' ? D.einst.vorlauf : st.sek) * 1000;
  const zt = $('#zeitText'), rv = $('#ringVg'), sf = $('#segFill');
  if (zt) zt.textContent = zeit(lauf.rest / 1000);
  if (rv) rv.style.strokeDashoffset = 553 * (1 - lauf.rest / gesamt);
  if (sf && lauf.phase === 'laeuft') sf.style.width = (100 * (1 - lauf.rest / gesamt)) + '%';
}

// ------------------------------------------------------------ Ton, Sprache, Bildschirm
let actx = null;
function ton(freq, dauer, laut = 0.35) {
  if (!D.einst.toene) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
    if (!freq) return;
    const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime;
    o.type = 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(laut, t); g.gain.exponentialRampToValueAtTime(0.001, t + dauer);
    o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + dauer + 0.05);
  } catch (e) { /* kein Ton möglich */ }
}
function sag(text) {
  if (!D.einst.stimme || !('speechSynthesis' in window)) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'de-DE'; u.rate = 1.05;
  speechSynthesis.cancel(); speechSynthesis.speak(u);
}
let wachSperre = null;
async function wachHalten(an) {
  try {
    if (an && 'wakeLock' in navigator) wachSperre = await navigator.wakeLock.request('screen');
    if (!an && wachSperre) { await wachSperre.release(); wachSperre = null; }
  } catch (e) { /* nicht unterstützt */ }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && lauf) { wachHalten(true); tick(); }
});

// ============================================================ Ansicht: Zusammenfassung
function vFertig() {
  const z = ui.zusammenfassung;
  const gefuehle = [['leicht', 'Leicht'], ['gut', 'Genau richtig'], ['hart', 'Hart']];
  return kopf('Training beendet') +
    `<div class="karte fertig-karte">
      <div class="gross-zahl">${z.erledigt}<small>/${z.schritte}</small></div><div>Sätze geschafft</div>
      <div class="fertig-meta">${esc(z.name)} · ${dauerText(z.dauer)}</div>
    </div>
    <h2>Wie war’s?</h2>
    <div class="wahl">${gefuehle.map(([k, t]) => `<button class="knopf ${z.gefuehl === k ? 'haupt' : 'zweit'}" data-a="gefuehl" data-k="${k}">${t}</button>`).join('')}</div>
    <label class="feld">Notiz<textarea data-f="notiz" rows="3" placeholder="z. B. Swings mit 20 kg probieren">${esc(z.notiz)}</textarea></label>
    <div class="aktionen">
      <button class="knopf haupt" data-a="log-speichern">Im Verlauf speichern</button>
      <button class="knopf rot-text" data-a="log-verwerfen">Verwerfen</button>
    </div>`;
}

// ============================================================ Ansicht: Verlauf
function vVerlauf() {
  const jetzt = new Date();
  const wochenStart = new Date(jetzt); wochenStart.setHours(0, 0, 0, 0);
  wochenStart.setDate(wochenStart.getDate() - ((wochenStart.getDay() + 6) % 7));
  const monat = D.log.filter((l) => { const d = new Date(l.datum); return d.getMonth() === jetzt.getMonth() && d.getFullYear() === jetzt.getFullYear(); });
  const woche = D.log.filter((l) => new Date(l.datum) >= wochenStart);
  const min30 = D.log.filter((l) => jetzt - new Date(l.datum) < 30 * 864e5).reduce((a, l) => a + l.dauer, 0) / 60;

  // Kalender: 12 Wochen, Montag oben
  const proTag = {};
  D.log.forEach((l) => { const k = tagKey(l.datum); proTag[k] = (proTag[k] || 0) + 1; });
  const start = new Date(wochenStart); start.setDate(start.getDate() - 11 * 7);
  let kal = '';
  for (let w = 0; w < 12; w++) {
    kal += '<div class="kal-woche">';
    for (let t = 0; t < 7; t++) {
      const d = new Date(start); d.setDate(start.getDate() + w * 7 + t);
      const n = proTag[tagKey(d)] || 0;
      const zukunft = d > jetzt;
      kal += `<div class="kal-tag${n ? ' an' : ''}${zukunft ? ' zukunft' : ''}" title="${d.toLocaleDateString('de-AT')}${n ? ': ' + n + ' Training' : ''}"></div>`;
    }
    kal += '</div>';
  }

  const eintraege = [...D.log].reverse().map((l) => `
    <button class="zeile knopf-zeile" data-a="log" data-id="${l.id}" aria-label="${esc(sprechName(l.name))}, ${datumLang(l.datum)}">
      <div class="zeile-text"><b>${esc(l.name)}</b>
        <span>${datumLang(l.datum)}, ${uhrzeit(l.datum)} · ${dauerText(l.dauer)} · ${l.erledigt}/${l.schritte} Sätze${l.gefuehl ? ' · ' + ({ leicht: 'leicht', gut: 'genau richtig', hart: 'hart' }[l.gefuehl]) : ''}</span></div>
      <span class="pfeil">›</span>
    </button>`).join('');

  return kopf('Verlauf') +
    `<div class="kacheln">
      <div class="kachel"><b>${woche.length}</b><span>diese Woche</span></div>
      <div class="kachel"><b>${monat.length}</b><span>diesen Monat</span></div>
      <div class="kachel"><b>${Math.round(min30)}</b><span>Minuten (30 Tage)</span></div>
    </div>
    <h2>Letzte 12 Wochen</h2>
    <div class="karte kal"><div class="kal-raster">${kal}</div><div class="kal-leg">Mo oben · So unten · rot = trainiert</div></div>
    <h2>Trainings</h2>
    <div class="liste">${eintraege || '<p class="leer">Noch keine Trainings gespeichert. Los geht’s!</p>'}</div>`;
}

function vLog({ id }) {
  const l = D.log.find((x) => x.id === id);
  if (!l) return kopf('Training') + '<p class="leer">Nicht gefunden.</p>';
  const proEx = {};
  (l.saetze || []).forEach((s) => { (proEx[s.ex] = proEx[s.ex] || []).push(s); });
  const zeilen = Object.entries(proEx).map(([ex, ss]) => {
    const ok = ss.filter((s) => s.status === 'ok').length;
    const kgs = [...new Set(ss.map((s) => s.kg).filter(Boolean))];
    return `<tr><td>${esc(ueb(ex).name)}</td><td>${ok}/${ss.length}</td><td>${kgs.length ? kgs.join(' / ') + ' kg' : '–'}</td></tr>`;
  }).join('');
  return kopf(l.name, { sub: `${datumLang(l.datum)}, ${uhrzeit(l.datum)}` }) +
    `<div class="kacheln">
      <div class="kachel"><b>${dauerText(l.dauer)}</b><span>Dauer</span></div>
      <div class="kachel"><b>${l.erledigt}/${l.schritte}</b><span>Sätze</span></div>
      <div class="kachel"><b>${l.gefuehl ? { leicht: 'Leicht', gut: 'Passt', hart: 'Hart' }[l.gefuehl] : '–'}</b><span>Gefühl</span></div>
    </div>
    ${l.notiz ? `<div class="karte notiz">${esc(l.notiz)}</div>` : ''}
    <h2>Übungen</h2>
    <div class="karte"><table class="tabelle"><thead><tr><th>Übung</th><th>Sätze</th><th>Gewicht</th></tr></thead><tbody>${zeilen}</tbody></table></div>
    <div class="aktionen"><button class="knopf rot-text" data-a="log-loeschen" data-id="${l.id}">Eintrag löschen</button></div>`;
}

// ============================================================ Ansicht: Übungen
function vUebungen() {
  const chips = [['alle', 'Alle'], ...Object.entries(GERAETE).map(([k, g]) => [k, g.name])]
    .map(([k, t]) => `<button class="chip${ui.filter === k ? ' an' : ''}" data-a="filter" data-k="${k}" aria-label="${k === 'alle' ? 'Alle anzeigen' : 'Nur ' + esc(t)}">${esc(t)}</button>`).join('');
  const gruppen = Object.entries(GERAETE).filter(([k]) => ui.filter === 'alle' || ui.filter === k).map(([k, g]) => {
    const liste = D.uebungen.filter((u) => u.geraet === k).sort((a, b) => a.name.localeCompare(b.name, 'de'));
    if (!liste.length) return '';
    return `<h2>${esc(g.name)}</h2><div class="liste">${liste.map((u) => `
      <button class="zeile knopf-zeile" data-a="ueb" data-id="${u.id}" aria-label="${esc(sprechName(u.name))}">
        <div class="mini">${Body.svg('vorne', u.p, u.s)}${Body.svg('hinten', u.p, u.s)}</div>
        <div class="zeile-text"><b>${esc(u.name)}</b><span>${[SANSKRIT[u.id], u.p.map((m) => MUSKELN[m]).join(', ')].filter(Boolean).join(' · ')}</span></div>
        <span class="pfeil">›</span>
      </button>`).join('')}</div>`;
  }).join('');
  return kopf('Übungen', { rechts: '<button class="knopf klein zweit" data-a="ueb-neu" aria-label="Neue Übung">+ Neu</button>' }) +
    `<div class="chips">${chips}</div>${gruppen}`;
}

function gewichtsKurve(exId) {
  const pkt = D.log.map((l) => {
    const kgs = (l.saetze || []).filter((s) => s.ex === exId && s.kg).map((s) => s.kg);
    return kgs.length ? { d: l.datum, kg: Math.max(...kgs) } : null;
  }).filter(Boolean);
  if (pkt.length < 2) return pkt.length ? `<p class="leer">Bisher: ${pkt[0].kg} kg am ${datumLang(pkt[0].d)}</p>` : '';
  const W = 600, H = 180, R = 30;
  const min = Math.min(...pkt.map((p) => p.kg)), max = Math.max(...pkt.map((p) => p.kg));
  const sp = max - min || 1;
  const x = (i) => R + (i * (W - 2 * R)) / (pkt.length - 1);
  const y = (kg) => H - R - ((kg - min) / sp) * (H - 2 * R);
  const linie = pkt.map((p, i) => `${x(i)},${y(p.kg)}`).join(' ');
  return `<svg class="kurve" viewBox="0 0 ${W} ${H}">
    <polyline points="${linie}" class="kurve-linie"/>
    ${pkt.map((p, i) => `<circle cx="${x(i)}" cy="${y(p.kg)}" r="5" class="kurve-pkt"/><text x="${x(i)}" y="${y(p.kg) - 12}" class="kurve-txt">${p.kg}</text>`).join('')}
  </svg>`;
}

function vUebung({ id }) {
  const u = ueb(id);
  const inProg = D.programme.filter((p) => p.items.some((it) => it.ex === id)).map((p) => p.name);
  const kurve = mitGewicht(u) ? gewichtsKurve(id) : '';
  return kopf(u.name, { sub: [GERAETE[u.geraet]?.name, SANSKRIT[u.id]].filter(Boolean).join(' · '), rechts: `<button class="knopf klein zweit" data-a="ueb-edit" data-id="${u.id}">Bearbeiten</button>` }) +
    `<div class="ueb-detail">
      <div class="karte">${Bewegung.hat(u.id) ? `<div class="bew-box">${Bewegung.svg(u.id, u.p, u.s)}</div>` : ''}${Body.paar(u.p, u.s)}
        <div class="legende"><span><i class="lg-haupt"></i>${u.p.map((m) => MUSKELN[m]).join(', ') || '–'}</span>
        ${u.s.length ? `<span><i class="lg-hilfs"></i>${u.s.map((m) => MUSKELN[m]).join(', ')}</span>` : ''}</div>
      </div>
      <div>
        ${standardText(u) ? `<h2>Standard</h2><p class="leer">${esc(standardText(u))}</p>` : ''}
        <h2>Ausführung</h2><ul class="tipps karte">${(u.tipps || []).map((t) => `<li>${esc(t)}</li>`).join('') || '<li>Noch keine Hinweise.</li>'}</ul>
        <h2>In Programmen</h2><p class="leer">${inProg.length ? inProg.map(esc).join(' · ') : 'In keinem Programm.'}</p>
        ${kurve ? `<h2>Gewichtsverlauf</h2><div class="karte">${kurve}</div>` : ''}
      </div>
    </div>`;
}

function vUebEdit() {
  const d = ui.entwurf;
  return kopf(d.neu ? 'Neue Übung' : 'Übung bearbeiten') +
    `<div class="ueb-detail">
      <div class="karte">
        <p class="hinweis">Tippe auf die Muskeln: 1× = Hauptmuskel, 2× = Hilfsmuskel, 3× = aus.</p>
        <div id="editFigur">${Body.paar(d.p, d.s, { edit: true })}</div>
        <div class="legende"><span><i class="lg-haupt"></i>Hauptmuskel</span><span><i class="lg-hilfs"></i>Hilfsmuskel</span></div>
      </div>
      <div class="karte formular">
        <label class="feld">Name<input type="text" value="${esc(d.name)}" data-f="name" placeholder="z. B. Turkish Get-up"></label>
        <label class="feld">Gerät / Rubrik<select data-f="geraet">${Object.entries(GERAETE).map(([k, g]) => `<option value="${k}"${d.geraet === k ? ' selected' : ''}>${esc(g.name)}</option>`).join('')}</select></label>
        <label class="feld">Ausführung (ein Hinweis pro Zeile)<textarea rows="4" data-f="tipps">${esc((d.tipps || []).join('\n'))}</textarea></label>
        <div class="feld">Standard fürs Training
          <p class="hinweis">Gilt in allen Programmen, in denen du bei dieser Übung nichts anderes einträgst.</p>
          <div class="standard-felder">
            <label class="feld-klein">Sätze<input type="number" inputmode="numeric" min="1" max="10" step="1" value="${d.saetze ?? ''}" placeholder="1" data-f="ueb-saetze"></label>
            <label class="feld-klein">Wdh. je Satz<input type="text" value="${esc(d.wdh || '')}" placeholder="z. B. 8 ×" data-f="ueb-wdh"></label>
            ${mitGewicht(d) ? `<label class="feld-klein">Gewicht kg<input type="number" inputmode="decimal" min="0" step="0.5" value="${d.kg ?? ''}" placeholder="${letztesGewicht(d.id) || '–'}" data-f="ueb-kg"></label>` : ''}
          </div>
        </div>
      </div>
    </div>
    <div class="aktionen">
      <button class="knopf haupt" data-a="ueb-speichern">Speichern</button>
      <button class="knopf zweit" data-a="zurueck">Abbrechen</button>
      ${d.neu ? '' : '<button class="knopf rot-text" data-a="ueb-loeschen">Übung löschen</button>'}
    </div>`;
}

// ============================================================ Ansicht: Mehr
function vMehr() {
  const e = D.einst;
  const schalter = (k, t, sub) => `<label class="schalter-zeile"><div><b>${t}</b><span>${sub}</span></div>
    <input type="checkbox" class="schalter" data-f="einst-${k}" ${e[k] ? 'checked' : ''}></label>`;
  return kopf('Mehr') +
    `<h2>Training</h2>
    <div class="karte">
      ${schalter('toene', 'Signaltöne', 'Piepen beim Vorlauf, bei 3-2-1 und am Ende')}
      ${schalter('stimme', 'Sprachansage', 'Sagt die Übung an, „Noch zehn Sekunden“, „Fertig“')}
      <label class="schalter-zeile"><div><b>Vorlauf nach Start</b><span>Zeit zum Hinstellen, bevor die Uhr läuft</span></div>
        <select data-f="einst-vorlauf">${[0, 3, 5, 10].map((s) => `<option value="${s}"${e.vorlauf === s ? ' selected' : ''}>${s ? s + ' s' : 'aus'}</option>`).join('')}</select></label>
    </div>
    <h2>Sprachsteuerung</h2>
    <div class="karte sprache">
      <p class="hinweis">Mit Apples <b>Sprachsteuerung</b> bedienst du Kellertraining freihändig – praktisch, wenn du gerade die Kettlebell in der Hand hast.</p>
      <p><b>Einmalig einschalten:</b><br>Einstellungen → Bedienungshilfen → <b>Sprachsteuerung</b> → einschalten (beim ersten Mal lädt das iPad die deutsche Sprachdatei). Danach erscheint oben ein blaues Mikrofon.</p>
      <p><b>Im Training sagst du:</b></p>
      <table class="tabelle befehle"><tbody>
        <tr><td>„Tippe auf Start“</td><td>Satz / Übung starten</td></tr>
        <tr><td>„Tippe auf Pause“</td><td>Uhr anhalten</td></tr>
        <tr><td>„Tippe auf Weiter“</td><td>nach der Pause weiter</td></tr>
        <tr><td>„Tippe auf Überspringen“</td><td>nächste Übung</td></tr>
        <tr><td>„Tippe auf Übung beenden“</td><td>laufende Übung vorzeitig abschließen</td></tr>
        <tr><td>„Tippe auf Zurück“</td><td>vorige Übung</td></tr>
        <tr><td>„Tippe auf Schwerer“ / „Leichter“</td><td>Gewicht ± 2 kg</td></tr>
        <tr><td>„Tippe auf Training beenden“</td><td>zur Zusammenfassung</td></tr>
      </tbody></table>
      <p><b>Außerhalb des Trainings:</b> „Tippe auf Oberkörper Kraft“, „Tippe auf Training starten“, „Tippe auf Verlauf“ …</p>
      <p class="hinweis">Klappt ein Name nicht, sag <b>„Nummern einblenden“</b> – dann bekommt jeder Knopf eine Zahl und du sagst z. B. „Tippe auf 3“. Die genauen Befehle deines Geräts findest du unter Sprachsteuerung → Befehle. Tipp: Die Sprachsteuerung hört auch die Ansagen der App mit – meist stört das nicht; sonst hier oben die Sprachansage ausschalten.</p>
    </div>
    <h2>Daten</h2>
    <div class="karte">
      <p class="hinweis">Alle Daten liegen nur auf diesem Gerät. Mit einer Sicherung kannst du sie aufbewahren oder aufs iPhone bzw. iPad übertragen (z. B. per AirDrop oder über „Dateien“).</p>
      <div class="knopf-reihe">
        <button class="knopf zweit" data-a="export">Sicherung erstellen</button>
        <label class="knopf zweit">Sicherung laden<input type="file" accept="application/json,.json" data-f="import" hidden></label>
      </div>
      <div class="knopf-reihe">
        <button class="knopf zweit" data-a="standards">Fehlende Standard-Übungen ergänzen</button>
      </div>
      <div class="knopf-reihe"><button class="knopf rot-text" data-a="alles-loeschen">Alle Daten löschen</button></div>
    </div>
    <h2>Als App installieren</h2>
    <div class="karte"><p class="hinweis">In Safari auf <b>Teilen</b> tippen → <b>Zum Home-Bildschirm</b>. Danach startet Kellertraining im Vollbild und funktioniert auch ohne WLAN.</p></div>
    <p class="leer klein">Kellertraining · ${D.uebungen.length} Übungen · ${D.programme.length} Programme · ${D.log.length} Trainings</p>`;
}

// ============================================================ Rendern
const ANSICHTEN = { training: vTraining, programm: vProgramm, progEdit: vProgEdit, lauf: vLauf, fertig: vFertig,
                    verlauf: vVerlauf, log: vLog, uebungen: vUebungen, uebung: vUebung, uebEdit: vUebEdit, mehr: vMehr };

function render() {
  const o = oben();
  $('#app').innerHTML = ANSICHTEN[o.v](o);
  const vollbild = o.v === 'lauf';
  document.body.classList.toggle('vollbild', vollbild);
  $('#tabs').innerHTML = vollbild ? '' : TABS.map((t) =>
    `<button class="tab${tab === t.id ? ' an' : ''}" data-a="tab" data-k="${t.id}" aria-label="${t.name}">
      <svg viewBox="0 0 24 24">${t.icon}</svg><span>${t.name}</span></button>`).join('');
}

// ============================================================ Ereignisse: Klicks
const AKTIONEN = {
  tab: (el) => { if (lauf) return; zuTab(el.dataset.k); },
  zurueck: () => zurueck(),
  prog: (el) => geh('programm', { id: el.dataset.id }),
  start: (el) => starteTraining(el.dataset.id),

  'prog-neu': () => { ui.entwurf = { neu: true, id: uid(), name: '', runden: 1, items: [] }; geh('progEdit'); },
  'prog-edit': (el) => { ui.entwurf = kopie(prog(el.dataset.id)); geh('progEdit'); },
  runden: (el) => { ui.entwurf.runden = Math.max(1, Math.min(20, ui.entwurf.runden + Number(el.dataset.d))); render(); },
  'item-neu': () => {
    const it = ui.entwurf.items;
    it.push({ ex: it.length ? it[it.length - 1].ex : D.uebungen[0].id, sek: it.length ? it[it.length - 1].sek : 30, wdh: '' });
    render();
  },
  'item-hoch': (el) => { const i = +el.dataset.i, a = ui.entwurf.items; [a[i - 1], a[i]] = [a[i], a[i - 1]]; render(); },
  'item-runter': (el) => { const i = +el.dataset.i, a = ui.entwurf.items; [a[i + 1], a[i]] = [a[i], a[i + 1]]; render(); },
  'item-weg': (el) => { ui.entwurf.items.splice(+el.dataset.i, 1); render(); },
  'prog-speichern': () => {
    const d = ui.entwurf;
    if (!d.name.trim()) { toast('Bitte einen Namen eingeben.'); return; }
    if (!d.items.length) { toast('Bitte mindestens eine Übung hinzufügen.'); return; }
    const neu = { id: d.id, name: d.name.trim(), runden: d.runden,
                  items: d.items.map((it) => ({ ex: it.ex, sek: Math.max(5, Number(it.sek) || 30), wdh: (it.wdh || '').trim(),
                                                saetze: zahl(it.saetze) ? Math.min(10, zahl(it.saetze)) : null,
                                                kg: mitGewicht(ueb(it.ex)) ? zahl(it.kg) : null })) };
    const i = D.programme.findIndex((p) => p.id === d.id);
    if (i >= 0) D.programme[i] = neu; else D.programme.push(neu);
    speichere(); toast('Programm gespeichert');
    stapel = [{ v: 'training' }, { v: 'programm', id: d.id }]; render();
  },
  'prog-loeschen': () => {
    if (!confirm(`Programm „${ui.entwurf.name}“ wirklich löschen? Der Verlauf bleibt erhalten.`)) return;
    D.programme = D.programme.filter((p) => p.id !== ui.entwurf.id);
    speichere(); toast('Programm gelöscht'); zuTab('training');
  },

  'lauf-start': () => laufStart(),
  'lauf-pause': () => { lauf.rest = lauf.endeUm - Date.now(); lauf.vorPause = lauf.phase; lauf.phase = 'pause'; tickStop(); render(); },
  'lauf-weiter': () => { lauf.phase = lauf.vorPause || 'laeuft'; lauf.endeUm = Date.now() + lauf.rest; lauf.letzteSek = null; render(); tickStart(); },
  'lauf-skip': () => schrittFertig('skip'),
  'lauf-zurueck': () => { if (lauf.i > 0) { lauf.i--; delete lauf.erg[lauf.i]; lauf.phase = 'bereit'; lauf.hinweis = ''; render(); } },
  'lauf-ende': () => {
    const pausiert = lauf.phase === 'laeuft' || lauf.phase === 'vorlauf';
    if (pausiert) AKTIONEN['lauf-pause']();
    if (confirm('Training jetzt beenden? Bereits erledigte Übungen werden übernommen.')) laufEnde();
    else if (pausiert) AKTIONEN['lauf-weiter']();
  },
  kg: (el) => {
    const u = ueb(lauf.schritte[lauf.i].ex);
    const alt = Number(lauf.kg[u.id]) || 0;
    lauf.kg[u.id] = Math.max(0, alt + Number(el.dataset.d)) || '';
    const inp = document.querySelector('[data-f="kg"]'); if (inp) inp.value = lauf.kg[u.id];
  },

  gefuehl: (el) => { ui.zusammenfassung.gefuehl = el.dataset.k; render(); },
  'log-speichern': () => {
    const z = ui.zusammenfassung;
    D.log.push({ id: uid(), ...z }); speichere();
    ui.zusammenfassung = null; toast('Training gespeichert 💪'); zuTab('verlauf');
  },
  'log-verwerfen': () => { if (confirm('Dieses Training nicht speichern?')) { ui.zusammenfassung = null; zuTab('training'); } },
  log: (el) => geh('log', { id: el.dataset.id }),
  'log-loeschen': (el) => {
    if (!confirm('Diesen Eintrag aus dem Verlauf löschen?')) return;
    D.log = D.log.filter((l) => l.id !== el.dataset.id); speichere(); zurueck();
  },

  filter: (el) => { ui.filter = el.dataset.k; render(); },
  ueb: (el) => geh('uebung', { id: el.dataset.id }),
  'ueb-neu': () => { ui.entwurf = { neu: true, id: 'u_' + uid(), name: '', geraet: ui.filter !== 'alle' ? ui.filter : 'kb', p: [], s: [], tipps: [] }; geh('uebEdit'); },
  'ueb-edit': (el) => { ui.entwurf = kopie(ueb(el.dataset.id)); geh('uebEdit'); },
  'ueb-speichern': () => {
    const d = ui.entwurf;
    if (!d.name.trim()) { toast('Bitte einen Namen eingeben.'); return; }
    const neu = { id: d.id, name: d.name.trim(), geraet: d.geraet, p: d.p, s: d.s, tipps: (d.tipps || []).filter((t) => t.trim()),
                  saetze: zahl(d.saetze) ? Math.min(10, zahl(d.saetze)) : null, wdh: (d.wdh || '').trim(),
                  kg: mitGewicht(d) ? zahl(d.kg) : null };
    const i = D.uebungen.findIndex((u) => u.id === d.id);
    if (i >= 0) D.uebungen[i] = neu; else D.uebungen.push(neu);
    speichere(); toast('Übung gespeichert');
    stapel = [{ v: 'uebungen' }, { v: 'uebung', id: d.id }]; render();
  },
  'ueb-loeschen': () => {
    const d = ui.entwurf;
    const in_ = D.programme.filter((p) => p.items.some((it) => it.ex === d.id));
    if (in_.length) { alert('Diese Übung wird noch verwendet in: ' + in_.map((p) => p.name).join(', ') + '.\nBitte zuerst dort entfernen.'); return; }
    if (!confirm(`Übung „${d.name}“ löschen?`)) return;
    D.uebungen = D.uebungen.filter((u) => u.id !== d.id); speichere(); zuTab('uebungen');
  },

  export: async () => {
    const name = `kellertraining-sicherung-${new Date().toISOString().slice(0, 10)}.json`;
    const datei = new File([JSON.stringify(D, null, 1)], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [datei] })) {
      try { await navigator.share({ files: [datei], title: 'Kellertraining Sicherung' }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(datei); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  },
  standards: () => { const n = ergaenzeStandards(D); speichere(); toast(n ? `${n} Einträge ergänzt` : 'Alles schon vorhanden'); render(); },
  'alles-loeschen': () => {
    if (!confirm('Wirklich ALLE Daten löschen (Programme, eigene Übungen, Verlauf)? Das lässt sich nicht rückgängig machen.')) return;
    localStorage.removeItem(KEY); D = ladeDaten(); speichere(); toast('Zurückgesetzt'); zuTab('training');
  },
};

document.addEventListener('click', (ev) => {
  // Muskeln in der Bearbeitungs-Figur antippen
  const m = ev.target.closest('.b-edit');
  if (m && ui.entwurf) {
    const id = m.dataset.muskel, d = ui.entwurf;
    if (d.p.includes(id)) { d.p = d.p.filter((x) => x !== id); d.s.push(id); }
    else if (d.s.includes(id)) d.s = d.s.filter((x) => x !== id);
    else d.p.push(id);
    $('#editFigur').innerHTML = Body.paar(d.p, d.s, { edit: true });
    return;
  }
  const el = ev.target.closest('[data-a]');
  if (!el || el.disabled) return;
  const f = AKTIONEN[el.dataset.a];
  if (f) f(el);
});

// ============================================================ Ereignisse: Eingaben
document.addEventListener('input', (ev) => {
  const el = ev.target, f = el.dataset.f;
  if (!f) return;
  const d = ui.entwurf;
  if (f === 'name' && d) d.name = el.value;
  else if (f === 'tipps' && d) d.tipps = el.value.split('\n');
  else if (f === 'item-sek') d.items[+el.dataset.i].sek = el.value;
  else if (f === 'item-wdh') d.items[+el.dataset.i].wdh = el.value;
  else if (f === 'item-saetze') d.items[+el.dataset.i].saetze = el.value;
  else if (f === 'item-kg') d.items[+el.dataset.i].kg = el.value;
  else if (f === 'ueb-saetze') d.saetze = el.value;
  else if (f === 'ueb-wdh') d.wdh = el.value;
  else if (f === 'ueb-kg') d.kg = el.value;
  else if (f === 'notiz' && ui.zusammenfassung) ui.zusammenfassung.notiz = el.value;
  else if (f === 'kg' && lauf) lauf.kg[el.dataset.ex] = el.value === '' ? '' : Number(el.value);
});
document.addEventListener('change', (ev) => {
  const el = ev.target, f = el.dataset.f;
  if (!f) return;
  if (f === 'item-ex') { const it = ui.entwurf.items[+el.dataset.i]; it.ex = el.value; if (!mitGewicht(ueb(it.ex))) it.kg = ''; render(); }
  else if (f === 'geraet') { ui.entwurf.geraet = el.value; render(); }
  else if (f.startsWith('einst-')) {
    const k = f.slice(6);
    D.einst[k] = el.type === 'checkbox' ? el.checked : Number(el.value);
    speichere(); toast('Gespeichert');
  } else if (f === 'import' && el.files[0]) {
    const r = new FileReader();
    r.onload = () => {
      try {
        const neu = JSON.parse(r.result);
        if (!Array.isArray(neu.uebungen) || !Array.isArray(neu.programme)) throw new Error('Format');
        if (!confirm(`Sicherung laden? ${neu.programme.length} Programme, ${neu.uebungen.length} Übungen, ${(neu.log || []).length} Trainings.\nDie aktuellen Daten auf diesem Gerät werden ersetzt.`)) return;
        neu.log = neu.log || [];
        localStorage.setItem(KEY, JSON.stringify(neu)); D = ladeDaten(); speichere();
        toast('Sicherung geladen'); zuTab('training');
      } catch (e) { alert('Diese Datei ist keine gültige Kellertraining-Sicherung.'); }
    };
    r.readAsText(el.files[0]);
    el.value = '';
  }
});

render();
