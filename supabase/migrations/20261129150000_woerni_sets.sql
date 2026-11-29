-- Wörni-Sets: privater Online-Speicher für „Wörni spricht“ (woerni.html), damit
-- die Sets (Bilder + Einstellungen) auf Handy und Tablet gleich sind.
--
-- Ablauf: woerni.html nutzt den Moment-Login (gleiche Adresse, gleiche Sitzung
-- wie index.html). Angemeldet werden die Sets automatisch hier abgelegt und auf
-- jedem Gerät wieder geholt:
--   <auth.uid()>/sets.json               Liste der Sets (id, Name, geändert)
--   <auth.uid()>/<set-id>/stand.json     Einstellungen eines Sets
--   <auth.uid()>/<set-id>/<platz>        Bilder (Mund zu, halb, offen, Gesten …)
--
-- Sicherheit (CLAUDE.md, gleiches Muster wie 20261123120000_videomaker_eingang.sql):
--   * Bucket ist privat (public = false): ohne Login nichts lesbar.
--   * storage.objects hat RLS bereits an (Supabase-Standard). Die Policies unten
--     gelten nur für diesen Bucket und nur für die Rolle authenticated.
--   * Rollenprüfung serverseitig über public.bewerbungen_ist_chefin()
--     (index.greathairday, Migration 20261021120000; EXECUTE für authenticated).
--   * Jede Datei liegt im Ordner <auth.uid()>/…, nur dort darf gelesen/geschrieben werden.
--   * Keine Policy und kein Recht für anon. Keine neue Tabelle in public, daher
--     keine zusätzlichen GRANTs nötig (Storage-Rechte verwaltet Supabase).
--   * UPDATE-Policy, weil die App Dateien überschreibt (upsert).
--
-- Größe: 20 MB je Datei (ein Bild aus Gemini hat meist unter 2 MB).

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('woerni-sets', 'woerni-sets', false, 20971520, ARRAY['image/*', 'application/json'])
ON CONFLICT (id) DO UPDATE
  SET public = false,
      file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "woerni_sets_hochladen" ON storage.objects;
DROP POLICY IF EXISTS "woerni_sets_lesen"     ON storage.objects;
DROP POLICY IF EXISTS "woerni_sets_aendern"   ON storage.objects;
DROP POLICY IF EXISTS "woerni_sets_loeschen"  ON storage.objects;

-- Hochladen: nur die Chefin, nur in den eigenen Ordner
CREATE POLICY "woerni_sets_hochladen" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'woerni-sets'
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND public.bewerbungen_ist_chefin()
  );

-- Lesen: nur die Chefin, nur der eigene Ordner
CREATE POLICY "woerni_sets_lesen" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'woerni-sets'
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND public.bewerbungen_ist_chefin()
  );

-- Überschreiben: nur die Chefin, nur der eigene Ordner (vorher und nachher)
CREATE POLICY "woerni_sets_aendern" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'woerni-sets'
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND public.bewerbungen_ist_chefin()
  )
  WITH CHECK (
    bucket_id = 'woerni-sets'
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND public.bewerbungen_ist_chefin()
  );

-- Löschen: nur die Chefin, nur der eigene Ordner
CREATE POLICY "woerni_sets_loeschen" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'woerni-sets'
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND public.bewerbungen_ist_chefin()
  );

-- Kontrolle (nur lesen): Bucket privat, vier Policies, keine für anon.
SELECT id, public, file_size_limit, allowed_mime_types FROM storage.buckets WHERE id = 'woerni-sets';
SELECT policyname, cmd, roles FROM pg_policies
  WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname LIKE 'woerni_sets_%';
