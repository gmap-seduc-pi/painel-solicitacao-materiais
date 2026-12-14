-- Painel de Solicitações GMAP - criação transacional de solicitações em lote.
-- Aplicar somente no projeto autorizado yalowuzaeppcthxdvjgv.

BEGIN;

CREATE OR REPLACE FUNCTION public.ps_criar_solicitacoes_lote(p_payload jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_perfil public.ps_perfis;
  v_entidade jsonb;
  v_payload jsonb;
  v_entidades jsonb := COALESCE(p_payload->'entidades', '[]'::jsonb);
  v_resultado jsonb;
  v_resultados jsonb := '[]'::jsonb;
  v_entidade_ref text;
BEGIN
  IF p_payload IS NULL OR jsonb_typeof(p_payload) <> 'object' THEN
    RAISE EXCEPTION 'Payload do lote deve ser um objeto JSON'
      USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_perfil
    FROM public.ps_perfis
   WHERE user_id = auth.uid()
     AND situacao = 'aprovado';

  IF NOT FOUND OR v_perfil.perfil NOT IN ('N1', 'N2') THEN
    RAISE EXCEPTION 'Apenas N1 ou N2 podem criar solicitações em lote'
      USING ERRCODE = '42501';
  END IF;

  IF jsonb_typeof(v_entidades) <> 'array' OR jsonb_array_length(v_entidades) = 0 THEN
    RAISE EXCEPTION 'Selecione ao menos uma Entidade'
      USING ERRCODE = '22023';
  END IF;

  FOR v_entidade IN SELECT value FROM jsonb_array_elements(v_entidades) LOOP
    IF jsonb_typeof(v_entidade) <> 'object' THEN
      RAISE EXCEPTION 'Cada Entidade do lote deve ser um objeto'
        USING ERRCODE = '22023';
    END IF;

    v_entidade_ref := NULLIF(btrim(v_entidade->>'entidade_ref'), '');
    IF v_entidade_ref IS NULL THEN
      RAISE EXCEPTION 'Cada Entidade do lote deve possuir entidade_ref'
        USING ERRCODE = '22023';
    END IF;

    v_payload := jsonb_build_object(
      'status', 'NOVA',
      'entidade_ref', v_entidade_ref,
      'localizador_origem', p_payload->'localizador_origem',
      'observacao_n1', p_payload->'observacao_n1',
      'itens', v_entidade->'itens'
    );

    SELECT public.ps_criar_solicitacao(v_payload) INTO v_resultado;
    v_resultados := v_resultados || jsonb_build_array(v_resultado);
  END LOOP;

  RETURN jsonb_build_object(
    'total', jsonb_array_length(v_entidades),
    'solicitacoes', v_resultados
  );
END;
$$;

REVOKE ALL ON FUNCTION public.ps_criar_solicitacoes_lote(jsonb)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ps_criar_solicitacoes_lote(jsonb)
  TO authenticated;

COMMIT;
