-- Painel de Solicitações GMAP — leitura individual segura
-- Escopo: somente o Supabase próprio yalowuzaeppcthxdvjgv.

BEGIN;

CREATE OR REPLACE FUNCTION public.ps_minhas_solicitacoes(
  p_limit integer DEFAULT 50,
  p_offset integer DEFAULT 0
)
RETURNS SETOF public.ps_solicitacoes
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT s.*
  FROM public.ps_solicitacoes AS s
  WHERE public.ps_eh_usuario()
    AND auth.uid() IN (
      s.criado_por,
      s.aprovado_por,
      s.responsavel_por,
      s.delegado_para,
      s.executado_por,
      s.finalizada_por
    )
  ORDER BY s.criado_em DESC
  LIMIT LEAST(GREATEST(COALESCE(p_limit, 50), 1), 100)
  OFFSET GREATEST(COALESCE(p_offset, 0), 0)
$$;

REVOKE ALL ON FUNCTION public.ps_minhas_solicitacoes(integer, integer)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ps_minhas_solicitacoes(integer, integer)
  TO authenticated;

COMMIT;
