-- Painel de Solicitações GMAP - liberação transacional em lote.
-- Aplicar somente no projeto autorizado yalowuzaeppcthxdvjgv.

BEGIN;

CREATE OR REPLACE FUNCTION public.ps_aprovar_solicitacoes_lote(
  p_solicitacoes jsonb,
  p_observacao text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_solicitacao jsonb;
  v_resultado jsonb;
  v_resultados jsonb := '[]'::jsonb;
BEGIN
  IF public.ps_meu_perfil() <> 'APROV' THEN
    RAISE EXCEPTION 'Apenas APROV pode realizar liberações em lote'
      USING ERRCODE = '42501';
  END IF;

  IF p_solicitacoes IS NULL
     OR jsonb_typeof(p_solicitacoes) <> 'array'
     OR jsonb_array_length(p_solicitacoes) = 0 THEN
    RAISE EXCEPTION 'Selecione ao menos uma solicitação para liberar'
      USING ERRCODE = '22023';
  END IF;

  FOR v_solicitacao IN SELECT value FROM jsonb_array_elements(p_solicitacoes) LOOP
    IF jsonb_typeof(v_solicitacao) <> 'object'
       OR NULLIF(btrim(v_solicitacao->>'solicitacao_id'), '') IS NULL
       OR jsonb_typeof(v_solicitacao->'decisoes') <> 'array' THEN
      RAISE EXCEPTION 'Cada solicitação deve possuir ID e decisões'
        USING ERRCODE = '22023';
    END IF;

    SELECT public.ps_aprovar_solicitacao(
      (v_solicitacao->>'solicitacao_id')::bigint,
      v_solicitacao->'decisoes',
      p_observacao
    ) INTO v_resultado;
    v_resultados := v_resultados || jsonb_build_array(v_resultado);
  END LOOP;

  RETURN jsonb_build_object(
    'total', jsonb_array_length(p_solicitacoes),
    'solicitacoes', v_resultados
  );
END;
$$;

REVOKE ALL ON FUNCTION public.ps_aprovar_solicitacoes_lote(jsonb, text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ps_aprovar_solicitacoes_lote(jsonb, text)
  TO authenticated;

COMMIT;
