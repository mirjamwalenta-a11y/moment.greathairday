-- Wörni-Comic-Heft: öffentlicher Speicher für die Seiten des Comic-Hefts
-- (heft.html, Link z. B. in der Instagram-Bio).
--
-- Ablauf: woerni.html nimmt eine Comic-Szene als kurzes Video auf und legt es
-- mit Vorschaubild und heft.json hier ab (nur angemeldet, nur die Chefin).
-- heft.html liest die Dateien ohne Anmeldung über die öffentliche Adresse:
--   hefte/<heft-id>/heft.json        Titel, Untertitel, Reihenfolge der Seiten
--   hefte/<heft-id>/seite-<id>.mp4   bewegte Seite (Video ohne Ton)
--   hefte/<heft-id>/seite-<id>.jpg   Vorschaubild
-- Die Liste aller Hefte liegt NICHT hier, sondern privat im Bucket
-- woerni-sets (<auth.uid()>/hefte.json), damit Entwürfe nicht auffindbar sind.
--
-- Sicherheit (CLAUDE.md):
--   * Bewusst öffentlich lesbar (public = true): Die Inhaberin hat entschieden,
--     dass das Heft per Link für alle lesbar sein soll (wie ein Instagram-Post).
--     Inhalt: nur Comic-Bilder von Wörni und Texte, keine personenbezogenen Daten.
--     Öffentlich gelesen wird nur über die Public-URL einzelner Dateien; es gibt
--     KEINE Policy für anon (kein Auflisten, kein Schreiben ohne Login).
--   * Schreiben, Überschreiben, Löschen und Auflisten nur für authenticated mit
--     Rollenprüfung auf dem Server über public.bewerbungen_ist_chefin()
--     (index.greathairday, Migration 20261021120000) und nur unter hefte/.
--   * Keine neue Tabelle in public, daher keine GRANTs nötig.
--
-- Größe: 50 MB je Datei (eine Seite hat meist 2–8 MB), nur Video, JPEG, JSON.

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('woerni-heft', 'woerni-heft', true, 52428800, ARRAY['video/mp4', 'video/webm', 'image/jpeg', 'application/json'])
ON CONFLICT (id) DO UPDATE
  SET public = true,
      file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "woerni_heft_hochladen" ON storage.objects;
DROP POLICY IF EXISTS "woerni_heft_lesen"     ON storage.objects;
DROP POLICY IF EXISTS "woerni_heft_aendern"   ON storage.objects;
DROP POLICY IF EXISTS "woerni_heft_loeschen"  ON storage.objects;

CREATE POLICY "woerni_heft_hochladen" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'woerni-heft'
    AND (storage.foldername(name))[1] = 'hefte'
    AND public.bewerbungen_ist_chefin()
  );

-- Auflisten/Lesen über die API (für die App beim Überschreiben); öffentliches
-- Lesen einzelner Dateien läuft über die Public-URL und braucht keine Policy.
CREATE POLICY "woerni_heft_lesen" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'woerni-heft'
    AND (storage.foldername(name))[1] = 'hefte'
    AND public.bewerbungen_ist_chefin()
  );

CREATE POLICY "woerni_heft_aendern" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'woerni-heft'
    AND (storage.foldername(name))[1] = 'hefte'
    AND public.bewerbungen_ist_chefin()
  )
  WITH CHECK (
    bucket_id = 'woerni-heft'
    AND (storage.foldername(name))[1] = 'hefte'
    AND public.bewerbungen_ist_chefin()
  );

CREATE POLICY "woerni_heft_loeschen" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'woerni-heft'
    AND (storage.foldername(name))[1] = 'hefte'
    AND public.bewerbungen_ist_chefin()
  );

-- Kontrolle (nur lesen): Bucket öffentlich lesbar, vier Policies, keine für anon.
SELECT id, public, file_size_limit, allowed_mime_types FROM storage.buckets WHERE id = 'woerni-heft';
SELECT policyname, cmd, roles FROM pg_policies
  WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname LIKE 'woerni_heft_%';
