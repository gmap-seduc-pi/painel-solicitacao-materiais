-- Painel de Solicitações GMAP — leitura autorizada das provas visuais.
-- Escopo: somente o Supabase próprio yalowuzaeppcthxdvjgv.

BEGIN;

CREATE OR REPLACE FUNCTION public.ps_pode_ler_prova(p_path text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT public.ps_eh_usuario()
     AND EXISTS (
       SELECT 1
         FROM public.ps_itens_solicitacao AS i
         JOIN public.ps_solicitacoes AS s ON s.id = i.solicitacao_id
        WHERE s.id::text = (storage.foldername(p_path))[3]
          AND i.provas_visuais @> jsonb_build_array(
            jsonb_build_object('bucket', 'ps-provas', 'path', p_path)
          )
     )
$$;

REVOKE ALL ON FUNCTION public.ps_pode_ler_prova(text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ps_pode_ler_prova(text)
  TO authenticated;

DROP POLICY IF EXISTS ps_provas_select_own ON storage.objects;
DROP POLICY IF EXISTS ps_provas_select_authorized ON storage.objects;
CREATE POLICY ps_provas_select_authorized
  ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'ps-provas'
    AND public.ps_eh_usuario()
    AND (
      (storage.foldername(name))[2] = auth.uid()::text
      OR public.ps_pode_ler_prova(name)
    )
  );

COMMIT;
