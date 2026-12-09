-- Painel de Solicitações GMAP — Storage privado para provas visuais.
-- Escopo: somente o Supabase próprio yalowuzaeppcthxdvjgv.

BEGIN;

INSERT INTO storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
VALUES (
  'ps-provas',
  'ps-provas',
  false,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']::text[]
)
ON CONFLICT (id) DO UPDATE
SET name = EXCLUDED.name,
    public = false,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS ps_provas_insert_own ON storage.objects;
CREATE POLICY ps_provas_insert_own
  ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'ps-provas'
    AND public.ps_eh_usuario()
    AND (storage.foldername(name))[1] = 'solicitacoes'
    AND (storage.foldername(name))[2] = auth.uid()::text
  );

DROP POLICY IF EXISTS ps_provas_select_own ON storage.objects;
CREATE POLICY ps_provas_select_own
  ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'ps-provas'
    AND public.ps_eh_usuario()
    AND (storage.foldername(name))[1] = 'solicitacoes'
    AND (storage.foldername(name))[2] = auth.uid()::text
  );

DROP POLICY IF EXISTS ps_provas_delete_own ON storage.objects;
CREATE POLICY ps_provas_delete_own
  ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'ps-provas'
    AND public.ps_eh_usuario()
    AND (storage.foldername(name))[1] = 'solicitacoes'
    AND (storage.foldername(name))[2] = auth.uid()::text
  );

COMMIT;
