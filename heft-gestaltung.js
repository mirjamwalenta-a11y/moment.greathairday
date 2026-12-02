// ════════════════════════════════════════════
// GESTALTUNG VON UMSCHLAG UND SCHLUSSSEITE (Comic-Heft)
// ════════════════════════════════════════════
// Gemeinsam für woerni.html (bearbeiten), heft.html (Online-Heft),
// heft-pdf.js (PDF) und heft-karussell.js (Instagram-Karussell).
//
// In heft.json steht optional:
//   gestaltung: { farbe, oben, umschlagBild, umschlagBildFarbe, umschlagVideo,
//                 schlussTitel, schlussText, schlussBild, schlussBildFarbe, schlussVideo }
// Bei einem Video ist …Bild sein Standbild (für PDF, Karussell, Vorschau).
// heft.json ist öffentlich lesbar und wird von heft.html ohne Anmeldung
// geladen: deshalb hier alles prüfen und kürzen, Bild-Dateinamen nur im
// festen Muster zulassen.
window.HeftGestaltung = (() => {
  // Weiche, cremige Pastelltöne; Schrift dunkel, Linien und Knopf in Moment-Gold
  const pastell = (name, flaeche) => ({ name, flaeche, tinte: '#1C1B19', grau: '#4F4B45', gold: '#8A7346', knopf: '#8A7346', knopfText: '#FFFFFF' });
  const FARBEN = {
    creme:      pastell('Creme', '#F5F0EA'),
    vanille:    pastell('Vanille', '#F6EDD6'),
    rose:       pastell('Rosé', '#F4E2DC'),
    pfirsich:   pastell('Pfirsich', '#F8E6D8'),
    salbei:     pastell('Salbei', '#E4EADC'),
    himmelblau: pastell('Himmelblau', '#E2EAF0'),
    lavendel:   pastell('Lavendel', '#EAE4F0'),
    weiss:      pastell('Weiß', '#FFFFFF')
  };
  const STANDARD = { oben: 'A Great Hair Day', schlussTitel: 'Fortsetzung folgt …' };
  const BILD = /^(umschlag|schluss)-[a-z0-9]{8}\.jpg$/;
  const VIDEO = /^(umschlag|schluss)-[a-z0-9]{8}\.(mp4|webm)$/;

  const text = (wert, max) => String(wert ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);
  const bild = wert => (typeof wert === 'string' && BILD.test(wert) ? wert : '');
  const video = wert => (typeof wert === 'string' && VIDEO.test(wert) ? wert : '');

  // Gestaltung eines Hefts lesen, mit Standardwerten
  function lesen(daten) {
    const g = (daten && typeof daten.gestaltung === 'object' && daten.gestaltung) || {};
    const farbe = Object.hasOwn(FARBEN, g.farbe) ? g.farbe : 'creme';
    const untertitel = text(daten?.untertitel, 80);
    return {
      farbe, f: FARBEN[farbe],
      oben: 'oben' in g ? text(g.oben, 40) : STANDARD.oben,
      umschlagBild: bild(g.umschlagBild),
      umschlagBildFarbe: Object.hasOwn(FARBEN, g.umschlagBildFarbe) ? g.umschlagBildFarbe : farbe,
      umschlagVideo: video(g.umschlagVideo),
      schlussTitel: text(g.schlussTitel, 60) || STANDARD.schlussTitel,
      schlussText: 'schlussText' in g ? text(g.schlussText, 160) : (untertitel || 'Bis zum nächsten Mal!'),
      schlussBild: bild(g.schlussBild),
      schlussBildFarbe: Object.hasOwn(FARBEN, g.schlussBildFarbe) ? g.schlussBildFarbe : farbe,
      schlussVideo: video(g.schlussVideo)
    };
  }

  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));

  return { FARBEN, STANDARD, BILD, VIDEO, lesen, rgb };
})();
