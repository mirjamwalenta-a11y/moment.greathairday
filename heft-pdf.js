// ════════════════════════════════════════════
// COMIC-HEFT ALS PDF (für woerni.html und heft.html)
// ════════════════════════════════════════════
// Baut im Browser ein A4-PDF: Umschlag, jede Seite als Bild (Comic-Bild oder
// das Vorschaubild einer Video-Seite), Schlussseite. Bewegung und Vorlesen
// gibt es im PDF nicht. jsPDF wird beim ersten Mal von jsDelivr geladen.
//
//   const blob = await HeftPdf.erstellen({ titel, untertitel, gestaltung, seiten, bildUrl, fortschritt });
//   gestaltung = HeftGestaltung.lesen(heft.json) (Farbe, Texte, Bilder von Umschlag und Schluss)
//   bildUrl(dateiname) → Adresse der Datei; fortschritt(fertig, gesamt)
window.HeftPdf = (() => {
  const SKRIPT = 'https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js';
  const GOLD = [138, 115, 70], TINTE = [28, 27, 25], GRAU = [91, 87, 80], LINIE = [228, 220, 205], FLAECHE = [252, 250, 245];

  async function laden() {
    if (window.jspdf?.jsPDF) return window.jspdf.jsPDF;
    await new Promise((ok, nein) => {
      const s = document.createElement('script');
      s.src = SKRIPT; s.onload = ok;
      s.onerror = () => nein(new Error('Das PDF-Werkzeug konnte nicht geladen werden (Internet?).'));
      document.head.appendChild(s);
    });
    return window.jspdf.jsPDF;
  }

  // Bild holen und als JPEG-Daten mit Maßen zurückgeben
  async function bildDaten(url) {
    const antwort = await fetch(url);
    if (!antwort.ok) throw new Error('Bild nicht erreichbar');
    const bitmap = await createImageBitmap(await antwort.blob());
    const c = document.createElement('canvas');
    const mass = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    c.width = Math.round(bitmap.width * mass); c.height = Math.round(bitmap.height * mass);
    const k = c.getContext('2d');
    k.fillStyle = '#fff'; k.fillRect(0, 0, c.width, c.height);
    k.drawImage(bitmap, 0, 0, c.width, c.height);
    return { daten: c.toDataURL('image/jpeg', 0.88), w: c.width, h: c.height };
  }

  function seitenNummer(pdf, nr) {
    pdf.setFont('helvetica', 'normal'); pdf.setFontSize(9); pdf.setTextColor(...GRAU);
    pdf.text(String(nr), 105, 290, { align: 'center' });
  }

  // Umschlag / Schlussseite. f = Farben (heft-gestaltung.js), bild = { daten, w, h } oder null.
  // Ohne Bild sitzt der Text in der Mitte, mit Bild oben und das Bild darunter.
  function textSeite(pdf, oben, gross, unten, f, bild, fuss) {
    const rgb = window.HeftGestaltung ? window.HeftGestaltung.rgb : () => FLAECHE;
    const F = f ? { flaeche: rgb(f.flaeche), tinte: rgb(f.tinte), grau: rgb(f.grau), gold: rgb(f.gold) } : { flaeche: FLAECHE, tinte: TINTE, grau: GRAU, gold: GOLD };
    pdf.setFillColor(...F.flaeche); pdf.rect(0, 0, 210, 297, 'F');
    let y = bild ? 40 : 118;
    if (oben) {
      pdf.setFont('helvetica', 'bold'); pdf.setFontSize(10); pdf.setTextColor(...F.gold);
      pdf.text(oben.toUpperCase(), 105, y, { align: 'center', charSpace: 0.6 });
    }
    y += 20;
    pdf.setFont('times', 'bold'); pdf.setFontSize(34); pdf.setTextColor(...F.tinte);
    const zeilen = pdf.splitTextToSize(gross, 170);
    pdf.text(zeilen, 105, y, { align: 'center' });
    y += zeilen.length * 13;
    pdf.setDrawColor(...F.gold); pdf.setLineWidth(0.6); pdf.line(95, y, 115, y);
    if (unten) {
      pdf.setFont('helvetica', 'normal'); pdf.setFontSize(13); pdf.setTextColor(...F.grau);
      const u = pdf.splitTextToSize(unten, 140);
      pdf.text(u, 105, y + 12, { align: 'center' });
      y += 12 + u.length * 6;
    }
    if (bild) {
      const oberkante = y + 12, maxB = 170, maxH = 270 - oberkante;
      const m = Math.min(maxB / bild.w, maxH / bild.h);
      const b = bild.w * m, h = bild.h * m;
      pdf.addImage(bild.daten, 'JPEG', (210 - b) / 2, oberkante, b, h, undefined, 'FAST');
    }
    if (fuss) {
      pdf.setFont('helvetica', 'bold'); pdf.setFontSize(9); pdf.setTextColor(...F.gold);
      pdf.text(fuss.toUpperCase(), 105, 284, { align: 'center', charSpace: 0.6 });
    }
  }

  async function erstellen({ titel, untertitel, gestaltung, seiten, bildUrl, fortschritt = () => {} }) {
    const g = gestaltung || null;
    const zusatzBild = async name => { if (!name) return null; try { return await bildDaten(bildUrl(name)); } catch (_) { return null; } };
    const JsPDF = await laden();
    const pdf = new JsPDF({ unit: 'mm', format: 'a4', compress: true });
    pdf.setProperties({ title: titel || 'Comic-Heft', creator: 'A Great Hair Day' });
    textSeite(pdf, g ? g.oben : 'A Great Hair Day', titel || 'Comic-Heft', untertitel, g?.f, await zusatzBild(g?.umschlagBild));
    const liste = seiten.filter(s => (s.art === 'bild' ? s.bild : s.poster));
    let nr = 1;
    for (const [i, s] of liste.entries()) {
      fortschritt(i, liste.length);
      let bild;
      try { bild = await bildDaten(bildUrl(s.art === 'bild' ? s.bild : s.poster)); } catch (_) { continue; }
      pdf.addPage();
      // Bild so groß wie möglich, mittig, mit Rand
      const maxB = 190, maxH = 265;
      const f = Math.min(maxB / bild.w, maxH / bild.h);
      const b = bild.w * f, h = bild.h * f;
      const x = (210 - b) / 2, y = (285 - h) / 2 + 2;
      pdf.addImage(bild.daten, 'JPEG', x, y, b, h, undefined, 'FAST');
      pdf.setDrawColor(...LINIE); pdf.setLineWidth(0.3); pdf.rect(x, y, b, h);
      if (s.art !== 'bild') {
        pdf.setFont('helvetica', 'italic'); pdf.setFontSize(9); pdf.setTextColor(...GRAU);
        pdf.text('Diese Seite ist im Online-Heft ein kurzes Video.', 105, y + h + 5, { align: 'center' });
      }
      seitenNummer(pdf, nr++);
    }
    pdf.addPage();
    textSeite(pdf, '', g ? g.schlussTitel : 'Fortsetzung folgt …', g ? g.schlussText : (untertitel || 'Bis zum nächsten Mal!'), g?.f, await zusatzBild(g?.schlussBild), g ? g.oben : '');
    fortschritt(liste.length, liste.length);
    return pdf.output('blob');
  }

  const dateiname = titel => (String(titel || 'comic-heft').toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'comic-heft') + '.pdf';

  return { erstellen, dateiname };
})();
