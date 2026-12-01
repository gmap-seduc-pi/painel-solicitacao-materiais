-- Painel de Solicitações GMAP — fila de trabalho e detalhe por papel
-- Escopo: somente o Supabase próprio yalowuzaeppcthxdvjgv.

BEGIN;

CREATE OR REPLACE FUNCTION public.ps_fila_solicitacoes(
  p_limit integer DEFAULT 50,
  p_offset integer DEFAULT 0
)
RETURNS SETOF public.ps_solicitacoes
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_perfil text;
BEGIN
  SELECT perfil
    INTO v_perfil
    FROM public.ps_perfis
   WHERE user_id = auth.uid()
     AND situacao = 'aprovado';

  IF v_perfil IS NULL OR v_perfil NOT IN ('APROV', 'N2', 'N3') THEN
    RAISE EXCEPTION 'Perfil sem fila de trabalho neste domínio'
      USING ERRCODE = '42501';
  END IF;

  IF p_limit IS NULL OR p_limit < 1 OR p_limit > 100
     OR p_offset IS NULL OR p_offset < 0 THEN
    RAISE EXCEPTION 'Paginação inválida'
      USING ERRCODE = '22023';
  END IF;

  RETURN QUERY
  SELECT s.*
    FROM public.ps_solicitacoes AS s
   WHERE (v_perfil = 'APROV' AND s.status = 'NOVA')
      OR (v_perfil = 'N2' AND s.status = 'ANALISADA')
      OR (v_perfil = 'N3' AND s.status = 'DESPACHADA')
   ORDER BY s.criado_em
   LIMIT p_limit
  OFFSET p_offset;
END;
$$;

REVOKE ALL ON FUNCTION public.ps_fila_solicitacoes(integer, integer)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ps_fila_solicitacoes(integer, integer)
  TO authenticated;

CREATE OR REPLACE FUNCTION public.ps_detalhe_minhas_solicitacoes(p_solicitacao_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_perfil public.ps_perfis;
  v_solicitacao public.ps_solicitacoes;
  v_itens jsonb;
  v_eh_ator boolean;
  v_eh_fila boolean;
BEGIN
  SELECT *
    INTO v_perfil
    FROM public.ps_perfis
   WHERE user_id = auth.uid()
     AND situacao = 'aprovado';

  SELECT s.*
    INTO v_solicitacao
    FROM public.ps_solicitacoes AS s
   WHERE s.id = p_solicitacao_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Solicitação não encontrada ou não autorizada'
      USING ERRCODE = '42501';
  END IF;

  v_eh_ator := auth.uid() IN (
    v_solicitacao.criado_por,
    v_solicitacao.aprovado_por,
    v_solicitacao.responsavel_por,
    v_solicitacao.delegado_para,
    v_solicitacao.executado_por,
    v_solicitacao.finalizada_por
  );
  v_eh_fila := (v_perfil.perfil = 'APROV' AND v_solicitacao.status = 'NOVA')
    OR (v_perfil.perfil = 'N2' AND v_solicitacao.status = 'ANALISADA')
    OR (v_perfil.perfil = 'N3' AND v_solicitacao.status = 'DESPACHADA');

  IF v_perfil.user_id IS NULL OR (NOT v_eh_ator AND NOT v_eh_fila) THEN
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

REVOKE ALL ON FUNCTION public.ps_detalhe_minhas_solicitacoes(uuid)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ps_detalhe_minhas_solicitacoes(uuid)
  TO authenticated;

COMMIT;
