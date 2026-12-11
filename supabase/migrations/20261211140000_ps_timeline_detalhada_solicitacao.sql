-- Painel de Solicitações GMAP — timeline detalhada do detalhe.
-- Escopo: somente o Supabase próprio yalowuzaeppcthxdvjgv.
-- A timeline é derivada da auditoria local; nenhuma tabela nova é criada.

BEGIN;

CREATE OR REPLACE FUNCTION public.ps_detalhe_solicitacao(p_solicitacao_id bigint)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_solicitacao public.ps_solicitacoes;
  v_itens jsonb;
  v_timeline jsonb;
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

  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'status', a.depois->'solicitacao'->>'status',
      'action', CASE a.depois->'solicitacao'->>'status'
        WHEN 'TRIAGEM' THEN 'Triagem criada'
        WHEN 'NOVA' THEN CASE WHEN a.operacao = 'inclusao'
          THEN 'Solicitação criada' ELSE 'Triagem executada' END
        WHEN 'ANALISADA' THEN 'Liberação registrada'
        WHEN 'DESPACHADA' THEN 'Despacho registrado'
        WHEN 'FINALIZADA' THEN 'Finalização registrada'
        ELSE 'Avanço registrado'
      END,
      'ocorrido_em', a.em,
      'usuario_id', a.usuario_id,
      'usuario', COALESCE(
        NULLIF(trim(p.nome), ''),
        NULLIF(trim(p.email), ''),
        NULLIF(trim(a.usuario_nome), ''),
        a.usuario_id::text,
        'Usuário não identificado'
      ),
      'usuario_email', p.email,
      'perfil', p.perfil,
      'observacao', CASE a.depois->'solicitacao'->>'status'
        WHEN 'NOVA' THEN a.depois->'solicitacao'->>'observacao_n1'
        WHEN 'ANALISADA' THEN a.depois->'solicitacao'->>'observacao_aprov'
        WHEN 'DESPACHADA' THEN a.depois->'solicitacao'->>'observacao_n2'
        WHEN 'FINALIZADA' THEN a.depois->'solicitacao'->>'observacao_n3'
        ELSE NULL
      END
    ) ORDER BY a.em, a.id
  ), '[]'::jsonb)
    INTO v_timeline
    FROM public.ps_auditoria AS a
    LEFT JOIN public.ps_perfis AS p ON p.user_id = a.usuario_id
   WHERE a.tabela = 'ps_solicitacoes'
     AND a.registro = p_solicitacao_id::text
     AND a.depois->'solicitacao'->>'status' IS NOT NULL
     AND (
       a.campos @> ARRAY['status']::text[]
       OR a.operacao = 'inclusao'
     );

  RETURN jsonb_build_object(
    'solicitacao', to_jsonb(v_solicitacao),
    'itens', v_itens,
    'timeline', v_timeline
  );
END;
$$;

REVOKE ALL ON FUNCTION public.ps_detalhe_solicitacao(bigint)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ps_detalhe_solicitacao(bigint)
  TO authenticated;

COMMIT;
