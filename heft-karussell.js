// ════════════════════════════════════════════
// COMIC-HEFT ALS INSTAGRAM-KARUSSELL (für woerni.html)
// ════════════════════════════════════════════
// Macht aus den Seiten einer Folge Bilder im Instagram-Format 4:5
// (1080 × 1350). Jede Seite wird ganz eingepasst und mit weißem Rand
// aufgefüllt, damit Instagram nichts abschneidet. Video-Seiten kommen als
// ihr Vorschaubild. Auf Wunsch vorne der Umschlag und hinten die
// Schlussseite („Fortsetzung folgt …“) sowie eine Folie „Link in der Bio“.
// Farbe, Texte und Bilder von Umschlag und Schlussseite kommen aus
// heft-gestaltung.js (dieselben wie im Online-Heft und im PDF).
//
//   const { dateien } = await HeftKarussell.erstellen({ daten, folge, seiten, bildUrl,
//     umschlag, fortsetzung, linkFolie, fortschritt });
//   daten = heft.json (titel, untertitel, gestaltung); bildUrl(dateiname) → Adresse
//   await HeftKarussell.herunterladen(dateien);
//   const canvas = await HeftKarussell.umschlagBild({ daten, folge, bildUrl }); // Vorschau
//   const canvas = await HeftKarussell.schlussBild({ daten, bildUrl });
window.HeftKarussell = (() => {
  const W = 1080, H = 1350;
  const MAX = 20; // mehr Bilder nimmt Instagram in einem Beitrag nicht
  const SERIF = "'Playfair Display', Georgia, serif", SANS = "'Inter', system-ui, sans-serif";

  // Datei-Name der Seite, die als Bild ins Karussell kommt (Video → Vorschaubild)
  const bildVonSeite = s => (s.art === 'bild' ? s.bild : s.poster) || null;

  async function bitmapHolen(url) {
    const antwort = await fetch(url);
    if (!antwort.ok) throw new Error('Bild nicht erreichbar');
    return createImageBitmap(await antwort.blob());
  }
  // Bild für Umschlag/Schluss: fehlt es, geht es ohne Bild weiter
  async function bitmapOderNichts(name, bildUrl) {
    if (!name) return null;
    try { return await bitmapHolen(bildUrl(name)); } catch (_) { return null; }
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

  // ── Textseiten aus Bausteinen ──
  // Bausteine: { art: 'klein'|'titel'|'strich'|'text'|'folge'|'bild'|'knopf', text, bitmap }
  // Alles wird gemessen, ein Bild bekommt den restlichen Platz, dann wird das
  // Ganze senkrecht mittig gesetzt. unten = kleine Zeile am Fuß der Seite.
  function textSeite(f, bausteine, unten) {
    const [c, k] = leinwand();
    k.fillStyle = f.flaeche; k.fillRect(0, 0, W, H);
    k.textAlign = 'center'; k.textBaseline = 'alphabetic';
    const RAND = 90, FUSS = unten ? 120 : 0, ABSTAND = 40;
    c.bildRahmen = null; // wo das Bild sitzt (für die Video-Folie)
    const sperren = px => { if ('letterSpacing' in k) k.letterSpacing = px; };

    const teile = bausteine.filter(b => b.art === 'strich' || b.art === 'bild' ? (b.art !== 'bild' || b.bitmap) : b.text).map(b => {
      if (b.art === 'klein') return { b, h: 40, zeichnen: y => { k.fillStyle = f.gold; k.font = `600 34px ${SANS}`; sperren('5px'); k.fillText(b.text.toUpperCase(), W / 2, y + 34); sperren('0px'); } };
      if (b.art === 'titel') {
        let groesse = b.groesse || 112, zeilen;
        do { k.font = `700 ${groesse}px ${SERIF}`; zeilen = zeilenUmbrechen(k, b.text, W - 2 * RAND); if (zeilen.length > 3) groesse -= 8; } while (zeilen.length > 3 && groesse > 56);
        const lh = Math.round(groesse * 1.18), font = k.font;
        return { b, h: zeilen.length * lh, zeichnen: y => { k.fillStyle = f.tinte; k.font = font; zeilen.forEach((z, i) => k.fillText(z, W / 2, y + groesse * 0.92 + i * lh)); } };
      }
      if (b.art === 'strich') return { b, h: 5, zeichnen: y => { k.fillStyle = f.gold; k.fillRect(W / 2 - 60, y, 120, 5); } };
      if (b.art === 'text') {
        k.font = `500 42px ${SANS}`;
        const zeilen = zeilenUmbrechen(k, b.text, W - 2 * RAND - 60);
        return { b, h: zeilen.length * 58, zeichnen: y => { k.fillStyle = f.grau; k.font = `500 42px ${SANS}`; zeilen.forEach((z, i) => k.fillText(z, W / 2, y + 42 + i * 58)); } };
      }
      if (b.art === 'folge') return { b, h: 72, zeichnen: y => { k.fillStyle = f.tinte; k.font = `italic 500 64px ${SERIF}`; k.fillText(b.text, W / 2, y + 60); } };
      if (b.art === 'knopf') {
        return { b, h: 112, zeichnen: y => {
          k.font = `600 52px ${SANS}`;
          const bw = k.measureText(b.text).width + 120, bh = 112, bx = (W - bw) / 2;
          k.fillStyle = f.knopf; k.beginPath();
          if (k.roundRect) k.roundRect(bx, y, bw, bh, bh / 2); else k.rect(bx, y, bw, bh);
          k.fill();
          k.fillStyle = f.knopfText; k.textBaseline = 'middle'; k.fillText(b.text, W / 2, y + bh / 2 + 2); k.textBaseline = 'alphabetic';
        } };
      }
      // Bild: Höhe wird unten verteilt
      return { b, h: 0, bild: true };
    });

    const textHoehe = teile.reduce((s, t) => s + t.h, 0) + ABSTAND * Math.max(0, teile.length - 1);
    const frei = H - 2 * RAND - FUSS - textHoehe;
    for (const t of teile.filter(t => t.bild)) {
      const bm = t.b.bitmap;
      const maxH = Math.max(160, Math.min(680, frei)), maxB = W - 2 * RAND;
      const m = Math.min(maxB / bm.width, maxH / bm.height);
      const w = Math.round(bm.width * m), h = Math.round(bm.height * m);
      t.h = h;
      t.zeichnen = y => {
        k.save(); k.beginPath();
        const x = (W - w) / 2;
        c.bildRahmen = { x, y, w, h };
        if (k.roundRect) k.roundRect(x, y, w, h, 24); else k.rect(x, y, w, h);
        k.clip(); k.drawImage(bm, x, y, w, h); k.restore();
      };
    }
    const gesamt = teile.reduce((s, t) => s + t.h, 0) + ABSTAND * Math.max(0, teile.length - 1);
    let y = Math.max(RAND, RAND + (H - 2 * RAND - FUSS - gesamt) / 2);
    for (const t of teile) { t.zeichnen(y); y += t.h + ABSTAND; }

    if (unten) { k.fillStyle = f.gold; k.font = `600 30px ${SANS}`; sperren('4px'); k.fillText(unten.toUpperCase(), W / 2, H - 90); sperren('0px'); }
    return c;
  }

  const gestaltung = daten => window.HeftGestaltung.lesen(daten);

  async function umschlagBild({ daten, folge = '', bildUrl, bitmap }) {
    await schriftenLaden();
    const g = gestaltung(daten);
    const bm = bitmap !== undefined ? bitmap : await bitmapOderNichts(g.umschlagBild, bildUrl);
    return textSeite(g.f, [
      { art: 'klein', text: g.oben },
      { art: 'titel', text: String(daten.titel || 'Das Comic-Heft'), groesse: bm ? 104 : 120 },
      { art: 'strich' },
      { art: 'text', text: String(daten.untertitel || '') },
      { art: 'folge', text: folge },
      { art: 'bild', bitmap: bm }
    ]);
  }

  async function schlussBild({ daten, bildUrl, bitmap }) {
    await schriftenLaden();
    const g = gestaltung(daten);
    const bm = bitmap !== undefined ? bitmap : await bitmapOderNichts(g.schlussBild, bildUrl);
    // „folgt …“ zusammenhalten: Leerzeichen vor „…“ fest machen
    const titel = g.schlussTitel.replace(/ (…|\.\.\.)/g, ' $1');
    return textSeite(g.f, [
      { art: 'titel', text: titel, groesse: 96 },
      { art: 'strich' },
      { art: 'text', text: g.schlussText },
      { art: 'bild', bitmap: bm }
    ], g.oben);
  }

  async function linkFolieZeichnen(daten, folge) {
    await schriftenLaden();
    const g = gestaltung(daten);
    return textSeite(g.f, [
      { art: 'klein', text: folge ? `${folge} ist zu Ende` : 'Wie geht es weiter?' },
      { art: 'titel', text: String(daten.titel || 'Das Comic-Heft'), groesse: 104 },
      { art: 'strich' },
      { art: 'text', text: 'Das ganze Heft zum Durchblättern, mit Bewegung und zum Vorlesen:' },
      { art: 'knopf', text: 'Link in der Bio' }
    ], g.oben);
  }

  // ── Video-Folie: Standbild-Folie, in deren Bildrahmen das Video läuft ──
  // Wird in Echtzeit aufgenommen (so lang wie das Video, 3–15 s). Kann der
  // Browser kein MP4 aufnehmen (Instagram nimmt nur MP4/MOV), gibt es null.
  function videoTyp() {
    if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) return null;
    return ['video/mp4;codecs=avc1.42E028', 'video/mp4;codecs=avc1', 'video/mp4'].find(t => MediaRecorder.isTypeSupported(t)) || null;
  }

  async function videoFolie(standbild, url) {
    const typ = videoTyp(), r = standbild.bildRahmen;
    if (!typ || !r) return null;
    let quelle = null, strom = null;
    const v = document.createElement('video');
    try {
      const antwort = await fetch(url);
      if (!antwort.ok) return null;
      quelle = URL.createObjectURL(await antwort.blob());
      v.muted = true; v.playsInline = true; v.loop = true; v.preload = 'auto'; v.src = quelle;
      await new Promise((ok, nein) => { v.onloadeddata = ok; v.onerror = () => nein(new Error('Video lädt nicht')); });
      const [c, k] = leinwand();
      const zeichnen = () => {
        k.drawImage(standbild, 0, 0);
        k.save(); k.beginPath();
        if (k.roundRect) k.roundRect(r.x, r.y, r.w, r.h, 24); else k.rect(r.x, r.y, r.w, r.h);
        k.clip(); k.drawImage(v, r.x, r.y, r.w, r.h); k.restore();
      };
      zeichnen();
      strom = c.captureStream(30);
      const aufnahme = new MediaRecorder(strom, { mimeType: typ, videoBitsPerSecond: 8000000 });
      const stuecke = [];
      aufnahme.ondataavailable = e => { if (e.data.size) stuecke.push(e.data); };
      const fertig = new Promise(ok => { aufnahme.onstop = ok; });
      const dauer = Math.min(15, Math.max(3, Number.isFinite(v.duration) ? v.duration : 5));
      await v.play();
      aufnahme.start(250);
      let laeuft = true;
      const schleife = () => { if (!laeuft) return; zeichnen(); requestAnimationFrame(schleife); };
      schleife();
      await new Promise(ok => setTimeout(ok, dauer * 1000));
      laeuft = false; aufnahme.stop(); v.pause();
      await fertig;
      const blob = new Blob(stuecke, { type: 'video/mp4' });
      return blob.size > 10000 ? blob : null;
    } catch (_) {
      return null;
    } finally {
      strom?.getTracks().forEach(t => t.stop());
      v.removeAttribute('src');
      if (quelle) URL.revokeObjectURL(quelle);
    }
  }

  const alsJpeg = c => new Promise((ok, nein) => c.toBlob(b => b ? ok(b) : nein(new Error('Bild konnte nicht erstellt werden')), 'image/jpeg', 0.9));

  // Umlaute ersetzen: Chrome nennt die Datei sonst nur „download“
  const sauber = text => (text || '').toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);

  async function erstellen({ daten, folge, seiten, bildUrl, umschlag = false, fortsetzung = false, linkFolie = true, fortschritt = () => {} }) {
    const mitBild = seiten.filter(bildVonSeite);
    const extra = (umschlag ? 1 : 0) + (fortsetzung ? 1 : 0) + (linkFolie ? 1 : 0);
    const auswahl = mitBild.slice(0, MAX - extra);
    if (!auswahl.length) throw new Error('Diese Folge hat keine Seite mit Bild.');
    const name = [sauber(daten.titel) || 'heft', sauber(folge)].filter(Boolean).join('-');
    const gesamt = auswahl.length + extra;
    const dateien = [];
    let videos = 0, videoStatt = 0;
    const nummer = () => String(dateien.length + 1).padStart(2, '0');
    const dazu = async c => {
      fortschritt(dateien.length + 1, gesamt);
      dateien.push(new File([await alsJpeg(c)], `${name}-${nummer()}.jpg`, { type: 'image/jpeg' }));
    };
    // Umschlag/Schluss mit Video: als bewegte Folie, sonst Standbild
    const dazuMitVideo = async (c, video) => {
      if (!video || !c.bildRahmen) return dazu(c);
      fortschritt(dateien.length + 1, gesamt, 'video');
      const blob = await videoFolie(c, bildUrl(video));
      if (!blob) { videoStatt++; return dazu(c); }
      videos++;
      dateien.push(new File([blob], `${name}-${nummer()}.mp4`, { type: 'video/mp4' }));
    };
    const g = gestaltung(daten);
    if (umschlag) await dazuMitVideo(await umschlagBild({ daten, folge, bildUrl }), g.umschlagVideo);
    for (const seite of auswahl) {
      fortschritt(dateien.length + 1, gesamt);
      let bitmap;
      try { bitmap = await bitmapHolen(bildUrl(bildVonSeite(seite))); }
      catch (_) { throw new Error(`Das Bild von Seite ${seiten.indexOf(seite) + 1} konnte nicht geladen werden (Internet?).`); }
      await dazu(seiteZeichnen(bitmap));
      bitmap.close?.();
    }
    if (fortsetzung) await dazuMitVideo(await schlussBild({ daten, bildUrl }), g.schlussVideo);
    if (linkFolie) await dazu(await linkFolieZeichnen(daten, folge));
    return { dateien, videos, videoStatt, ohneBild: seiten.length - mitBild.length, abgeschnitten: mitBild.length - auswahl.length };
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

  return { erstellen, herunterladen, umschlagBild, schlussBild, MAX };
})();
