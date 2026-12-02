// ════════════════════════════════════════════
// GESTALTUNG VON UMSCHLAG UND SCHLUSSSEITE (Comic-Heft)
// ════════════════════════════════════════════
// Gemeinsam für woerni.html (bearbeiten), heft.html (Online-Heft),
// heft-pdf.js (PDF) und heft-karussell.js (Instagram-Karussell).
//
// In heft.json steht optional:
//   gestaltung: { farbe, oben, umschlagBild, umschlagBildFarbe,
//                 schlussTitel, schlussText, schlussBild, schlussBildFarbe }
// heft.json ist öffentlich lesbar und wird von heft.html ohne Anmeldung
// geladen: deshalb hier alles prüfen und kürzen, Bild-Dateinamen nur im
// festen Muster zulassen.
window.HeftGestaltung = (() => {
  const FARBEN = {
    creme:  { name: 'Creme',      flaeche: '#F5F0EA', tinte: '#1C1B19', grau: '#5B5750', gold: '#8A7346', knopf: '#8A7346', knopfText: '#FFFFFF' },
    gelb:   { name: 'Comic-Gelb', flaeche: '#F7D046', tinte: '#1C1B19', grau: '#3A352A', gold: '#1C1B19', knopf: '#1C1B19', knopfText: '#FFFFFF' },
    weiss:  { name: 'Weiß',       flaeche: '#FFFFFF', tinte: '#1C1B19', grau: '#5B5750', gold: '#8A7346', knopf: '#8A7346', knopfText: '#FFFFFF' },
    dunkel: { name: 'Dunkel',     flaeche: '#1C1B19', tinte: '#FCFAF5', grau: '#D9D2C3', gold: '#C9A96A', knopf: '#C9A96A', knopfText: '#1C1B19' }
  };
  const STANDARD = { oben: 'A Great Hair Day', schlussTitel: 'Fortsetzung folgt …' };
  const BILD = /^(umschlag|schluss)-[a-z0-9]{8}\.jpg$/;

  const text = (wert, max) => String(wert ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);
  const bild = wert => (typeof wert === 'string' && BILD.test(wert) ? wert : '');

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
      schlussTitel: text(g.schlussTitel, 60) || STANDARD.schlussTitel,
      schlussText: 'schlussText' in g ? text(g.schlussText, 160) : (untertitel || 'Bis zum nächsten Mal!'),
      schlussBild: bild(g.schlussBild),
      schlussBildFarbe: Object.hasOwn(FARBEN, g.schlussBildFarbe) ? g.schlussBildFarbe : farbe
    };
  }

  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));

  return { FARBEN, STANDARD, BILD, lesen, rgb };
})();
