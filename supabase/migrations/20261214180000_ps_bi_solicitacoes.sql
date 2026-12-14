-- Painel de Solicitações GMAP - resumo BI protegido.
-- Aplicar somente no projeto autorizado yalowuzaeppcthxdvjgv.

BEGIN;

CREATE OR REPLACE FUNCTION public.ps_bi_resumo_solicitacoes(
  p_data_inicio date DEFAULT NULL,
  p_data_fim date DEFAULT NULL,
  p_statuses text[] DEFAULT NULL,
  p_entidade_refs text[] DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_inicio timestamptz := p_data_inicio::timestamptz;
  v_fim timestamptz := CASE WHEN p_data_fim IS NULL THEN NULL ELSE (p_data_fim + 1)::timestamptz END;
  v_resultado jsonb;
BEGIN
  IF public.ps_meu_perfil() NOT IN ('APROV', 'MASTER') THEN
    RAISE EXCEPTION 'BI disponível somente para APROV e MASTER'
      USING ERRCODE = '42501';
  END IF;
  IF v_inicio IS NOT NULL AND v_fim IS NOT NULL AND v_inicio >= v_fim THEN
    RAISE EXCEPTION 'O período do BI é inválido'
      USING ERRCODE = '22023';
  END IF;

  WITH base AS (
    SELECT s.*
      FROM public.ps_solicitacoes AS s
     WHERE (v_inicio IS NULL OR s.criado_em >= v_inicio)
       AND (v_fim IS NULL OR s.criado_em < v_fim)
       AND (p_statuses IS NULL OR cardinality(p_statuses) = 0 OR s.status = ANY(p_statuses))
       AND (p_entidade_refs IS NULL OR cardinality(p_entidade_refs) = 0 OR s.entidade_ref = ANY(p_entidade_refs))
  ), itens AS (
    SELECT i.*, b.status, b.entidade_ref, b.criado_em
      FROM public.ps_itens_solicitacao AS i
      JOIN base AS b ON b.id = i.solicitacao_id
  )
  SELECT jsonb_build_object(
    'kpis', jsonb_build_object(
      'solicitacoes', (SELECT count(*) FROM base),
      'itens', (SELECT count(*) FROM itens),
      'quantidade_solicitada', (SELECT COALESCE(sum(quantidade_solicitada), 0) FROM itens),
      'quantidade_liberada', (SELECT COALESCE(sum(quantidade_liberada), 0) FROM itens),
      'finalizadas', (SELECT count(*) FROM base WHERE status = 'FINALIZADA'),
      'sem_liberacao', (SELECT count(*) FROM base WHERE status = 'ANALISADA' AND NOT EXISTS (SELECT 1 FROM itens i WHERE i.solicitacao_id = base.id AND COALESCE(i.quantidade_liberada, 0) > 0))
    ),
    'status', COALESCE((SELECT jsonb_agg(jsonb_build_object('status', status, 'total', total) ORDER BY status) FROM (SELECT status, count(*) AS total FROM base GROUP BY status) x), '[]'::jsonb),
    'materiais_solicitados', COALESCE((SELECT jsonb_agg(jsonb_build_object('material_ref', material_ref, 'quantidade', quantidade) ORDER BY quantidade DESC) FROM (SELECT material_ref, sum(quantidade_solicitada) AS quantidade FROM itens GROUP BY material_ref ORDER BY quantidade DESC LIMIT 10) x), '[]'::jsonb),
    'materiais_liberados', COALESCE((SELECT jsonb_agg(jsonb_build_object('material_ref', material_ref, 'quantidade', quantidade) ORDER BY quantidade DESC) FROM (SELECT material_ref, sum(COALESCE(quantidade_liberada, 0)) AS quantidade FROM itens GROUP BY material_ref HAVING sum(COALESCE(quantidade_liberada, 0)) > 0 ORDER BY quantidade DESC LIMIT 10) x), '[]'::jsonb),
    'entidades', COALESCE((SELECT jsonb_agg(jsonb_build_object('entidade_ref', entidade_ref, 'total', total) ORDER BY total DESC) FROM (SELECT entidade_ref, count(*) AS total FROM base GROUP BY entidade_ref ORDER BY total DESC LIMIT 10) x), '[]'::jsonb),
    'idade_por_status', COALESCE((SELECT jsonb_agg(jsonb_build_object('status', status, 'dias', dias) ORDER BY status) FROM (SELECT status, round(avg(EXTRACT(EPOCH FROM (now() - criado_em)) / 86400)::numeric, 2) AS dias FROM base GROUP BY status) x), '[]'::jsonb),
    'tempos', jsonb_build_object(
      'ate_finalizacao_dias', (SELECT round(avg(EXTRACT(EPOCH FROM (finalizado_em - criado_em)) / 86400)::numeric, 2) FROM base WHERE finalizado_em IS NOT NULL),
      'ate_analise_dias', (SELECT round(avg(EXTRACT(EPOCH FROM (aprovado_em - criado_em)) / 86400)::numeric, 2) FROM base WHERE aprovado_em IS NOT NULL),
      'analise_ate_despacho_dias', (SELECT round(avg(EXTRACT(EPOCH FROM (executado_em - aprovado_em)) / 86400)::numeric, 2) FROM base WHERE executado_em IS NOT NULL AND aprovado_em IS NOT NULL),
      'despacho_ate_finalizacao_dias', (SELECT round(avg(EXTRACT(EPOCH FROM (finalizado_em - executado_em)) / 86400)::numeric, 2) FROM base WHERE finalizado_em IS NOT NULL AND executado_em IS NOT NULL),
      'idade_backlog_dias', (SELECT round(avg(EXTRACT(EPOCH FROM (now() - criado_em)) / 86400)::numeric, 2) FROM base WHERE status <> 'FINALIZADA')
    )
  ) INTO v_resultado;

  RETURN v_resultado;
END;
$$;

REVOKE ALL ON FUNCTION public.ps_bi_resumo_solicitacoes(date, date, text[], text[])
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ps_bi_resumo_solicitacoes(date, date, text[], text[])
  TO authenticated;

COMMIT;
