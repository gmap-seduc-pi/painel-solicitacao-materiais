-- Painel de Solicitações GMAP — aprovação granular por item
-- Escopo: somente o Supabase próprio yalowuzaeppcthxdvjgv.

BEGIN;

CREATE OR REPLACE FUNCTION public.ps_aprovar_solicitacao(
  p_solicitacao_id uuid,
  p_decisoes jsonb,
  p_observacao text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_solicitacao public.ps_solicitacoes;
  v_item public.ps_itens_solicitacao;
  v_decisao jsonb;
  v_item_id uuid;
  v_quantidade numeric;
  v_justificativa text;
  v_ids uuid[] := ARRAY[]::uuid[];
  v_total_itens integer;
  v_total_decisoes integer := 0;
  v_todos_rejeitados boolean;
  v_itens_result jsonb;
  v_antes jsonb;
  v_depois jsonb;
BEGIN
  IF public.ps_meu_perfil() <> 'APROV' THEN
    RAISE EXCEPTION 'Apenas APROV pode decidir itens de uma solicitação'
      USING ERRCODE = '42501';
  END IF;

  IF p_decisoes IS NULL OR jsonb_typeof(p_decisoes) <> 'array'
     OR jsonb_array_length(p_decisoes) = 0 THEN
    RAISE EXCEPTION 'Informe a decisão de todos os itens'
      USING ERRCODE = '22023';
  END IF;

  SELECT s.*
    INTO v_solicitacao
    FROM public.ps_solicitacoes AS s
   WHERE s.id = p_solicitacao_id
   FOR UPDATE;

  IF NOT FOUND OR v_solicitacao.status <> 'NOVA' THEN
    RAISE EXCEPTION 'Solicitação não está disponível para aprovação'
      USING ERRCODE = '42501';
  END IF;

  v_antes := to_jsonb(v_solicitacao);

  SELECT count(*)
    INTO v_total_itens
    FROM public.ps_itens_solicitacao
   WHERE solicitacao_id = p_solicitacao_id;

  FOR v_decisao IN SELECT value FROM jsonb_array_elements(p_decisoes) LOOP
    IF jsonb_typeof(v_decisao) <> 'object'
       OR NULLIF(trim(v_decisao->>'item_id'), '') IS NULL THEN
      RAISE EXCEPTION 'Cada decisão deve possuir item_id'
        USING ERRCODE = '22023';
    END IF;

    v_item_id := (v_decisao->>'item_id')::uuid;
    IF v_item_id = ANY(v_ids) THEN
      RAISE EXCEPTION 'Item repetido na decisão'
        USING ERRCODE = '23505';
    END IF;
    v_ids := array_append(v_ids, v_item_id);

    SELECT i.*
      INTO v_item
      FROM public.ps_itens_solicitacao AS i
     WHERE i.id = v_item_id
       AND i.solicitacao_id = p_solicitacao_id
     FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Item não pertence à solicitação'
        USING ERRCODE = '42501';
    END IF;

    v_quantidade := (v_decisao->>'quantidade_liberada')::numeric;
    IF v_quantidade IS NULL OR v_quantidade < 0 THEN
      RAISE EXCEPTION 'Quantidade liberada deve ser maior ou igual a zero'
        USING ERRCODE = '22023';
    END IF;

    v_justificativa := NULLIF(trim(v_decisao->>'justificativa_liberacao'), '');
    IF v_quantidade > v_item.quantidade_solicitada
       AND v_justificativa IS NULL THEN
      RAISE EXCEPTION 'Excedente exige justificativa de liberação'
        USING ERRCODE = '22023';
    END IF;

    UPDATE public.ps_itens_solicitacao
       SET quantidade_liberada = v_quantidade,
           justificativa_liberacao = v_justificativa
     WHERE id = v_item_id;
  END LOOP;

  v_total_decisoes := cardinality(v_ids);
  IF v_total_decisoes <> v_total_itens THEN
    RAISE EXCEPTION 'A decisão deve abranger todos os itens da solicitação'
      USING ERRCODE = '22023';
  END IF;

  SELECT COALESCE(bool_and(i.quantidade_liberada = 0), false)
    INTO v_todos_rejeitados
    FROM public.ps_itens_solicitacao AS i
   WHERE i.solicitacao_id = p_solicitacao_id;

  UPDATE public.ps_solicitacoes
     SET status = CASE WHEN v_todos_rejeitados THEN 'FINALIZADA' ELSE 'ANALISADA' END,
         aprovado_por = auth.uid(),
         aprovado_em = now(),
         finalizada_por = CASE WHEN v_todos_rejeitados THEN auth.uid() ELSE NULL END,
         finalizado_em = CASE WHEN v_todos_rejeitados THEN now() ELSE NULL END,
         observacao_aprov = COALESCE(NULLIF(trim(p_observacao), ''), observacao_aprov),
         atualizado_em = now()
   WHERE id = p_solicitacao_id
  RETURNING * INTO v_solicitacao;

  SELECT COALESCE(jsonb_agg(to_jsonb(i) ORDER BY i.id), '[]'::jsonb)
    INTO v_itens_result
    FROM public.ps_itens_solicitacao AS i
   WHERE i.solicitacao_id = p_solicitacao_id;

  v_depois := jsonb_build_object(
    'solicitacao', to_jsonb(v_solicitacao),
    'itens', v_itens_result
  );

  INSERT INTO public.ps_auditoria (
    tabela, registro, operacao, campos, antes, depois, usuario_id, usuario_nome, origem
  ) VALUES (
    'ps_solicitacoes', p_solicitacao_id::text, 'alteracao',
    ARRAY['status', 'quantidade_liberada', 'justificativa_liberacao'],
    v_antes, v_depois, auth.uid(), 'APROV', 'interface'
  );

  RETURN v_depois;
END;
$$;

REVOKE ALL ON FUNCTION public.ps_aprovar_solicitacao(uuid, jsonb, text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ps_aprovar_solicitacao(uuid, jsonb, text)
  TO authenticated;

COMMIT;
