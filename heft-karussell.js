// ════════════════════════════════════════════
// COMIC-HEFT ALS INSTAGRAM-KARUSSELL (für woerni.html)
// ════════════════════════════════════════════
// Macht aus den Seiten einer Folge Bilder im Instagram-Format 4:5
// (1080 × 1350). Jede Seite wird ganz eingepasst und mit weißem Rand
// aufgefüllt, damit Instagram nichts abschneidet. Video-Seiten kommen als
// ihr Vorschaubild. Auf Wunsch vorne der Umschlag und hinten „Fortsetzung
// folgt …“ (wie im PDF, heft-pdf.js) sowie eine Folie „Link in der Bio“.
//
//   const { dateien } = await HeftKarussell.erstellen({ titel, untertitel, folge, seiten, bildUrl,
//     umschlag, fortsetzung, linkFolie, fortschritt });
//   bildUrl(dateiname) → Adresse der Datei; fortschritt(fertig, gesamt)
//   await HeftKarussell.herunterladen(dateien);
window.HeftKarussell = (() => {
  const W = 1080, H = 1350;
  const MAX = 20; // mehr Bilder nimmt Instagram in einem Beitrag nicht
  const FARBE = { flaeche: '#F5F0EA', tinte: '#1C1B19', grau: '#5B5750', gold: '#8A7346', goldHell: '#EFE6D4' };
  const SERIF = "'Playfair Display', Georgia, serif", SANS = "'Inter', system-ui, sans-serif";

  // Datei-Name der Seite, die als Bild ins Karussell kommt (Video → Vorschaubild)
  const bildVonSeite = s => (s.art === 'bild' ? s.bild : s.poster) || null;

  async function bitmapHolen(url) {
    const antwort = await fetch(url);
    if (!antwort.ok) throw new Error('Bild nicht erreichbar');
    return createImageBitmap(await antwort.blob());
  }

  function leinwand() {
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    return [c, c.getContext('2d')];
  }

  function seiteZeichnen(bitmap) {
    const [c, k] = leinwand();
    k.fillStyle = '#fff'; k.fillRect(0, 0, W, H);
    const m = Math.min(W / bitmap.width, H / bitmap.height);
    const w = Math.round(bitmap.width * m), h = Math.round(bitmap.height * m);
    k.drawImage(bitmap, Math.round((W - w) / 2), Math.round((H - h) / 2), w, h);
    return c;
  }

  function zeilenUmbrechen(k, text, breite) {
    const zeilen = [];
    let zeile = '';
    for (const wort of text.split(/[ \n\t]+/).filter(Boolean)) { // festes Leerzeichen hält zusammen
      const probe = zeile ? zeile + ' ' + wort : wort;
      if (zeile && k.measureText(probe).width > breite) { zeilen.push(zeile); zeile = wort; }
      else zeile = probe;
    }
    if (zeile) zeilen.push(zeile);
    return zeilen;
  }

  async function schriftenLaden() {
    try {
      await Promise.all([document.fonts.load(`700 96px ${SERIF}`), document.fonts.load(`italic 500 64px ${SERIF}`), document.fonts.load(`500 40px ${SANS}`), document.fonts.load(`600 40px ${SANS}`)]);
    } catch (_) { /* dann eben Ersatzschrift */ }
  }

  // Kleine Zeile in Gold, Großbuchstaben, gesperrt
  function goldZeile(k, text, y, groesse = 34) {
    k.fillStyle = FARBE.gold;
    k.font = `600 ${groesse}px ${SANS}`;
    if ('letterSpacing' in k) k.letterSpacing = Math.round(groesse * 0.14) + 'px';
    k.fillText(text.toUpperCase(), W / 2, y);
    if ('letterSpacing' in k) k.letterSpacing = '0px';
  }

  // Großer Titel in Serifenschrift, bis zu 3 Zeilen; gibt die y-Position danach zurück
  function grosserTitel(k, text, y, start = 104) {
    k.fillStyle = FARBE.tinte;
    let groesse = start, zeilen;
    do {
      k.font = `700 ${groesse}px ${SERIF}`;
      zeilen = zeilenUmbrechen(k, text, W - 200);
      groesse -= 8;
    } while (zeilen.length > 3 && groesse > 56);
    const hoehe = Math.round((groesse + 8) * 1.2);
    for (const z of zeilen) { k.fillText(z, W / 2, y); y += hoehe; }
    return y;
  }

  function goldStrich(k, y) {
    k.fillStyle = FARBE.gold;
    k.fillRect(W / 2 - 60, y, 120, 5);
  }

  function grauerText(k, text, y, groesse = 40) {
    k.fillStyle = FARBE.grau;
    k.font = `500 ${groesse}px ${SANS}`;
    for (const z of zeilenUmbrechen(k, text, W - 240)) { k.fillText(z, W / 2, y); y += Math.round(groesse * 1.4); }
    return y;
  }

  // Umschlag wie im PDF: Absender, Titel, Strich, Untertitel; dazu die Folge
  async function umschlagZeichnen(titel, untertitel, folge) {
    await schriftenLaden();
    const [c, k] = leinwand();
    k.fillStyle = FARBE.flaeche; k.fillRect(0, 0, W, H);
    k.textAlign = 'center'; k.textBaseline = 'alphabetic';
    goldZeile(k, 'A Great Hair Day', 470);
    let y = grosserTitel(k, titel || 'Das Comic-Heft', 610, 120);
    goldStrich(k, y - 30);
    y += 60;
    if (untertitel) y = grauerText(k, untertitel, y, 42);
    if (folge) {
      k.fillStyle = FARBE.tinte;
      k.font = `italic 500 64px ${SERIF}`;
      k.fillText(folge, W / 2, y + 90);
    }
    return c;
  }

  // Schlussseite wie im PDF: „Fortsetzung folgt …“ und der Untertitel
  async function fortsetzungZeichnen(untertitel) {
    await schriftenLaden();
    const [c, k] = leinwand();
    k.fillStyle = FARBE.flaeche; k.fillRect(0, 0, W, H);
    k.textAlign = 'center'; k.textBaseline = 'alphabetic';
    const y = grosserTitel(k, 'Fortsetzung folgt\u00a0…', 640, 96);
    goldStrich(k, y - 30);
    grauerText(k, untertitel || 'Bis zum nächsten Mal!', y + 60, 42);
    goldZeile(k, 'A Great Hair Day', H - 90, 30);
    return c;
  }

  async function linkFolieZeichnen(titel, folge) {
    await schriftenLaden();
    const [c, k] = leinwand();
    k.fillStyle = FARBE.flaeche; k.fillRect(0, 0, W, H);
    k.textAlign = 'center'; k.textBaseline = 'alphabetic';

    // Oben: kleine Zeile in Gold
    k.fillStyle = FARBE.gold;
    k.font = `600 34px ${SANS}`;
    if ('letterSpacing' in k) k.letterSpacing = '5px';
    k.fillText((folge ? `${folge} ist zu Ende` : 'Wie geht es weiter?').toUpperCase(), W / 2, 420);
    if ('letterSpacing' in k) k.letterSpacing = '0px';

    // Titel des Hefts, groß
    k.fillStyle = FARBE.tinte;
    let groesse = 104, zeilen;
    do {
      k.font = `700 ${groesse}px ${SERIF}`;
      zeilen = zeilenUmbrechen(k, titel || 'Das Comic-Heft', W - 200);
      groesse -= 8;
    } while (zeilen.length > 3 && groesse > 56);
    const zeilenHoehe = Math.round(groesse * 1.2);
    let y = 560;
    for (const z of zeilen) { k.fillText(z, W / 2, y); y += zeilenHoehe; }

    // Goldener Strich
    y += 10;
    k.fillStyle = FARBE.gold;
    k.fillRect(W / 2 - 60, y - 24, 120, 5);

    // Erklärung
    k.fillStyle = FARBE.grau;
    k.font = `500 40px ${SANS}`;
    y += 50;
    for (const z of zeilenUmbrechen(k, 'Das ganze Heft zum Durchblättern, mit Bewegung und zum Vorlesen:', W - 240)) {
      k.fillText(z, W / 2, y); y += 56;
    }

    // „Link in der Bio“ als Knopf
    y += 50;
    const text = 'Link in der Bio';
    k.font = `600 52px ${SANS}`;
    const bw = k.measureText(text).width + 120, bh = 112;
    const bx = (W - bw) / 2, by = y - 20;
    k.fillStyle = FARBE.gold;
    k.beginPath();
    if (k.roundRect) k.roundRect(bx, by, bw, bh, bh / 2); else k.rect(bx, by, bw, bh);
    k.fill();
    k.fillStyle = '#fff';
    k.textBaseline = 'middle';
    k.fillText(text, W / 2, by + bh / 2 + 2);

    // Unten: Absender
    k.textBaseline = 'alphabetic';
    k.fillStyle = FARBE.gold;
    k.font = `600 30px ${SANS}`;
    if ('letterSpacing' in k) k.letterSpacing = '4px';
    k.fillText('A GREAT HAIR DAY', W / 2, H - 90);
    if ('letterSpacing' in k) k.letterSpacing = '0px';
    return c;
  }

  const alsJpeg = c => new Promise((ok, nein) => c.toBlob(b => b ? ok(b) : nein(new Error('Bild konnte nicht erstellt werden')), 'image/jpeg', 0.9));

  // Umlaute ersetzen: Chrome nennt die Datei sonst nur „download“
  const sauber = text => (text || '').toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);

  async function erstellen({ titel, untertitel = '', folge, seiten, bildUrl, umschlag = false, fortsetzung = false, linkFolie = true, fortschritt = () => {} }) {
    const mitBild = seiten.filter(bildVonSeite);
    const extra = (umschlag ? 1 : 0) + (fortsetzung ? 1 : 0) + (linkFolie ? 1 : 0);
    const auswahl = mitBild.slice(0, MAX - extra);
    if (!auswahl.length) throw new Error('Diese Folge hat keine Seite mit Bild.');
    const name = [sauber(titel) || 'heft', sauber(folge)].filter(Boolean).join('-');
    const gesamt = auswahl.length + extra;
    const dateien = [];
    const dazu = async c => {
      fortschritt(dateien.length + 1, gesamt);
      dateien.push(new File([await alsJpeg(c)], `${name}-${String(dateien.length + 1).padStart(2, '0')}.jpg`, { type: 'image/jpeg' }));
    };
    if (umschlag) await dazu(await umschlagZeichnen(titel, untertitel, folge));
    for (const seite of auswahl) {
      fortschritt(dateien.length + 1, gesamt);
      let bitmap;
      try { bitmap = await bitmapHolen(bildUrl(bildVonSeite(seite))); }
      catch (_) { throw new Error(`Das Bild von Seite ${seiten.indexOf(seite) + 1} konnte nicht geladen werden (Internet?).`); }
      await dazu(seiteZeichnen(bitmap));
      bitmap.close?.();
    }
    if (fortsetzung) await dazu(await fortsetzungZeichnen(untertitel));
    if (linkFolie) await dazu(await linkFolieZeichnen(titel, folge));
    return { dateien, ohneBild: seiten.length - mitBild.length, abgeschnitten: mitBild.length - auswahl.length };
  }

  async function herunterladen(dateien) {
    for (const d of dateien) {
      const a = document.createElement('a');
      const url = URL.createObjectURL(d);
      a.href = url; a.download = d.name;
      document.body.appendChild(a); a.click();
      setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 1500);
      await new Promise(r => setTimeout(r, 400)); // sonst lädt Chrome nicht alle
    }
  }

  return { erstellen, herunterladen, MAX };
})();
