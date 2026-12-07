-- Painel de Solicitações GMAP — leitura global para usuários aprovados
-- Escopo: somente o Supabase próprio yalowuzaeppcthxdvjgv.
-- A visibilidade é global; a autorização das transições continua nas RPCs de negócio.

BEGIN;

CREATE OR REPLACE FUNCTION public.ps_todas_solicitacoes(
  p_limit integer DEFAULT 100,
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
   ORDER BY s.criado_em DESC
   LIMIT LEAST(GREATEST(COALESCE(p_limit, 100), 1), 100)
  OFFSET GREATEST(COALESCE(p_offset, 0), 0)
$$;

REVOKE ALL ON FUNCTION public.ps_todas_solicitacoes(integer, integer)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ps_todas_solicitacoes(integer, integer)
  TO authenticated;

CREATE OR REPLACE FUNCTION public.ps_detalhe_solicitacao(p_solicitacao_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_solicitacao public.ps_solicitacoes;
  v_itens jsonb;
BEGIN
  SELECT s.*
    INTO v_solicitacao
    FROM public.ps_solicitacoes AS s
   WHERE s.id = p_solicitacao_id
     AND public.ps_eh_usuario();

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Solicitação não encontrada ou não autorizada'
      USING ERRCODE = '42501';
  END IF;

  SELECT COALESCE(jsonb_agg(to_jsonb(i) ORDER BY i.id), '[]'::jsonb)
    INTO v_itens
    FROM public.ps_itens_solicitacao AS i
   WHERE i.solicitacao_id = v_solicitacao.id;

  RETURN jsonb_build_object(
    'solicitacao', to_jsonb(v_solicitacao),
    'itens', v_itens
  );
END;
$$;

REVOKE ALL ON FUNCTION public.ps_detalhe_solicitacao(uuid)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ps_detalhe_solicitacao(uuid)
  TO authenticated;

COMMIT;
