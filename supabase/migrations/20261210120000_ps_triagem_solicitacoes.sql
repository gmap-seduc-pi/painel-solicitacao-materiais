-- Painel de Solicitações GMAP — criação por APROV e conclusão por N1.
-- Aplicar somente no projeto autorizado yalowuzaeppcthxdvjgv.

BEGIN;

ALTER TABLE public.ps_itens_solicitacao
  ALTER COLUMN quantidade_solicitada DROP NOT NULL,
  ALTER COLUMN motivo_solicitacao DROP NOT NULL,
  ALTER COLUMN ambiente DROP NOT NULL;

CREATE OR REPLACE FUNCTION public.ps_criar_triagem(p_payload jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_perfil public.ps_perfis;
  v_solicitacao public.ps_solicitacoes;
  v_item jsonb;
  v_itens jsonb := COALESCE(p_payload->'itens', '[]'::jsonb);
  v_itens_result jsonb;
BEGIN
  IF p_payload IS NULL OR jsonb_typeof(p_payload) <> 'object' THEN
    RAISE EXCEPTION 'Payload da triagem deve ser um objeto JSON'
      USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_perfil
    FROM public.ps_perfis
   WHERE user_id = auth.uid()
     AND situacao = 'aprovado';

  IF NOT FOUND OR v_perfil.perfil <> 'APROV' THEN
    RAISE EXCEPTION 'Apenas APROV pode criar triagens'
      USING ERRCODE = '42501';
  END IF;

  IF NULLIF(trim(p_payload->>'entidade_ref'), '') IS NULL THEN
    RAISE EXCEPTION 'entidade_ref é obrigatório'
      USING ERRCODE = '22023';
  END IF;
  IF jsonb_typeof(v_itens) <> 'array' OR jsonb_array_length(v_itens) = 0 THEN
    RAISE EXCEPTION 'Uma triagem deve possuir ao menos um material'
      USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.ps_solicitacoes (
    entidade_ref, status, criado_por
  ) VALUES (
    trim(p_payload->>'entidade_ref'), 'TRIAGEM', auth.uid()
  ) RETURNING * INTO v_solicitacao;

  FOR v_item IN SELECT value FROM jsonb_array_elements(v_itens) LOOP
    IF jsonb_typeof(v_item) <> 'object'
       OR NULLIF(trim(v_item->>'material_ref'), '') IS NULL THEN
      RAISE EXCEPTION 'Cada item da triagem deve possuir material_ref'
        USING ERRCODE = '22023';
    END IF;

    INSERT INTO public.ps_itens_solicitacao (
      solicitacao_id, material_ref, material_descricao_snapshot
    ) VALUES (
      v_solicitacao.id,
      trim(v_item->>'material_ref'),
      NULLIF(trim(v_item->>'material_descricao_snapshot'), '')
    );
  END LOOP;

  SELECT COALESCE(jsonb_agg(to_jsonb(i) ORDER BY i.id), '[]'::jsonb)
    INTO v_itens_result
    FROM public.ps_itens_solicitacao AS i
   WHERE i.solicitacao_id = v_solicitacao.id;

  INSERT INTO public.ps_auditoria (
    tabela, registro, operacao, campos, depois, usuario_id, usuario_nome, origem
  ) VALUES (
    'ps_solicitacoes', v_solicitacao.id::text, 'inclusao',
    ARRAY['entidade_ref', 'status', 'itens'],
    jsonb_build_object('solicitacao', to_jsonb(v_solicitacao), 'itens', v_itens_result),
    auth.uid(), COALESCE(v_perfil.nome, v_perfil.email), 'interface'
  );

  RETURN jsonb_build_object(
    'solicitacao', to_jsonb(v_solicitacao),
    'itens', v_itens_result
  );
END;
$$;

REVOKE ALL ON FUNCTION public.ps_criar_triagem(jsonb)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ps_criar_triagem(jsonb)
  TO authenticated;

CREATE OR REPLACE FUNCTION public.ps_completar_triagem(
  p_solicitacao_id uuid,
  p_payload jsonb,
  p_observacao text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_perfil public.ps_perfis;
  v_solicitacao public.ps_solicitacoes;
  v_item public.ps_itens_solicitacao;
  v_item_json jsonb;
  v_item_id uuid;
  v_itens jsonb := COALESCE(p_payload->'itens', '[]'::jsonb);
  v_ids uuid[] := ARRAY[]::uuid[];
  v_total_itens integer;
  v_total_itens_recebidos integer := 0;
  v_origem text;
  v_valor text;
  v_chave text;
  v_quantidade numeric;
  v_prioridade text;
  v_motivo text;
  v_ambiente text;
  v_provas jsonb;
  v_itens_result jsonb;
  v_antes jsonb;
  v_depois jsonb;
BEGIN
  IF p_payload IS NULL OR jsonb_typeof(p_payload) <> 'object' THEN
    RAISE EXCEPTION 'Payload de conclusão da triagem deve ser um objeto JSON'
      USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_perfil
    FROM public.ps_perfis
   WHERE user_id = auth.uid()
     AND situacao = 'aprovado';

  IF NOT FOUND OR v_perfil.perfil <> 'N1' THEN
    RAISE EXCEPTION 'Apenas N1 pode executar triagens'
      USING ERRCODE = '42501';
  END IF;

  SELECT s.* INTO v_solicitacao
    FROM public.ps_solicitacoes AS s
   WHERE s.id = p_solicitacao_id
   FOR UPDATE;

  IF NOT FOUND OR v_solicitacao.status <> 'TRIAGEM' THEN
    RAISE EXCEPTION 'Solicitação não está disponível para execução da triagem'
      USING ERRCODE = '42501';
  END IF;

  v_origem := NULLIF(upper(trim(p_payload->>'localizador_origem')), '');
  IF v_origem IS NOT NULL
     AND v_origem NOT IN ('REDMINE', 'SEI', 'GMAP', 'OUTRA') THEN
    RAISE EXCEPTION 'Origem do localizador inválida'
      USING ERRCODE = '22023';
  END IF;
  IF jsonb_typeof(v_itens) <> 'array' OR jsonb_array_length(v_itens) = 0 THEN
    RAISE EXCEPTION 'A triagem deve possuir ao menos um item completo'
      USING ERRCODE = '22023';
  END IF;

  v_antes := to_jsonb(v_solicitacao);
  SELECT count(*) INTO v_total_itens
    FROM public.ps_itens_solicitacao
   WHERE solicitacao_id = p_solicitacao_id;

  FOR v_item_json IN SELECT value FROM jsonb_array_elements(v_itens) LOOP
    IF jsonb_typeof(v_item_json) <> 'object'
       OR NULLIF(trim(v_item_json->>'item_id'), '') IS NULL
       OR NULLIF(trim(v_item_json->>'material_ref'), '') IS NULL THEN
      RAISE EXCEPTION 'Cada item da triagem deve possuir item_id e material_ref'
        USING ERRCODE = '22023';
    END IF;

    v_item_id := NULLIF(trim(v_item_json->>'item_id'), '')::uuid;
    IF v_item_id = ANY(v_ids) THEN
      RAISE EXCEPTION 'Item repetido na conclusão da triagem'
        USING ERRCODE = '23505';
    END IF;
    v_ids := array_append(v_ids, v_item_id);

    SELECT i.* INTO v_item
      FROM public.ps_itens_solicitacao AS i
     WHERE i.id = v_item_id
       AND i.solicitacao_id = p_solicitacao_id
     FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Item não pertence à triagem'
        USING ERRCODE = '42501';
    END IF;

    v_motivo := NULLIF(trim(v_item_json->>'motivo_solicitacao'), '');
    v_ambiente := NULLIF(trim(v_item_json->>'ambiente'), '');
    IF v_motivo IS NULL OR v_ambiente IS NULL THEN
      RAISE EXCEPTION 'Cada item exige motivo_solicitacao e ambiente'
        USING ERRCODE = '22023';
    END IF;
    IF v_motivo NOT IN (
      'Adequação/Ampliação de Entidade', 'Atender Denúncia',
      'Atender Necessidade', 'Determinação Superior', 'Extravio/Furto',
      'Inauguração de Entidade', 'Substituição Patrimonial'
    ) THEN
      RAISE EXCEPTION 'Motivo de solicitação inválido'
        USING ERRCODE = '22023';
    END IF;
    IF v_ambiente NOT IN (
      'Administrativo', 'Área de Convivência', 'Área Poliesportiva', 'Auditório',
      'Biblioteca', 'Cozinha', 'Dormitório', 'Laboratório de Ciências',
      'Laboratório de Enfermagem', 'Laboratório de Informática',
      'Laboratório de Matemática', 'Laboratório de Robótica', 'Laboratório Outros',
      'Pátio', 'Refeitório', 'Sala AEE', 'Sala de Aula', 'Sala de Descanso',
      'Sala Mediação Tecnológica', 'Sala Professores', 'Saúde Digital', 'Vestiário'
    ) THEN
      RAISE EXCEPTION 'Ambiente inválido'
        USING ERRCODE = '22023';
    END IF;

    v_quantidade := (v_item_json->>'quantidade_solicitada')::numeric;
    IF v_quantidade IS NULL OR v_quantidade <= 0 THEN
      RAISE EXCEPTION 'A quantidade solicitada deve ser maior que zero'
        USING ERRCODE = '22023';
    END IF;
    v_prioridade := NULLIF(trim(v_item_json->>'prioridade'), '');
    IF v_prioridade IS NOT NULL
       AND v_prioridade NOT IN ('CRITICA', 'ALTA', 'MEDIA', 'BAIXA') THEN
      RAISE EXCEPTION 'Prioridade de item inválida'
        USING ERRCODE = '22023';
    END IF;

    v_valor := NULLIF(trim(v_item_json->>'localizador_valor'), '');
    IF v_valor IS NOT NULL AND v_origem IS NULL THEN
      RAISE EXCEPTION 'Um valor de localizador exige origem no cabeçalho'
        USING ERRCODE = '22023';
    END IF;
    IF v_origem = 'REDMINE' AND v_valor IS NOT NULL THEN
      v_valor := regexp_replace(v_valor, '^#', '');
      IF v_valor !~ '^\d+$' THEN
        RAISE EXCEPTION 'Número Redmine inválido'
          USING ERRCODE = '22023';
      END IF;
    END IF;
    IF v_valor IS NOT NULL THEN
      v_chave := v_origem || '|' || v_valor;
      PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext(v_chave)::bigint);
      IF EXISTS (
        SELECT 1
          FROM public.ps_solicitacoes AS s
          JOIN public.ps_itens_solicitacao AS i ON i.solicitacao_id = s.id
         WHERE s.id <> v_solicitacao.id
           AND s.localizador_origem = v_origem
           AND i.localizador_valor = v_valor
      ) THEN
        RAISE EXCEPTION 'Localizador já utilizado em solicitação anterior: %', v_chave
          USING ERRCODE = '23505';
      END IF;
    END IF;

    v_provas := COALESCE(v_item_json->'provas_visuais', '[]'::jsonb);
    IF jsonb_typeof(v_provas) <> 'array' THEN
      RAISE EXCEPTION 'provas_visuais deve ser um array JSON'
        USING ERRCODE = '22023';
    END IF;
    IF EXISTS (
      SELECT 1 FROM jsonb_array_elements(v_provas) AS prova
       WHERE jsonb_typeof(prova) <> 'object'
          OR prova->>'bucket' <> 'ps-provas'
          OR NULLIF(prova->>'path', '') IS NULL
          OR (prova->>'path') !~ ('^solicitacoes/' || auth.uid()::text || '/' || v_solicitacao.id::text || '/' || v_item_id::text || '/')
    ) THEN
      RAISE EXCEPTION 'Referência de prova visual inválida'
        USING ERRCODE = '22023';
    END IF;

    UPDATE public.ps_itens_solicitacao
       SET material_ref = trim(v_item_json->>'material_ref'),
           motivo_solicitacao = v_motivo,
           ambiente = v_ambiente,
           prioridade = v_prioridade,
           localizador_valor = v_valor,
           observacao_material = NULLIF(trim(v_item_json->>'observacao_material'), ''),
           quantidade_solicitada = v_quantidade,
           quantidade_liberada = NULL,
           justificativa_liberacao = NULL,
           provas_visuais = v_provas
     WHERE id = v_item_id;
    v_total_itens_recebidos := v_total_itens_recebidos + 1;
  END LOOP;

  IF v_total_itens_recebidos <> v_total_itens THEN
    RAISE EXCEPTION 'A conclusão deve abranger todos os itens da triagem'
      USING ERRCODE = '22023';
  END IF;

  UPDATE public.ps_solicitacoes
     SET status = 'NOVA',
         localizador_origem = v_origem,
         responsavel_por = auth.uid(),
         observacao_n1 = COALESCE(NULLIF(trim(p_observacao), ''), observacao_n1),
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
    ARRAY['status', 'localizador_origem', 'itens', 'observacao_n1'],
    v_antes, v_depois, auth.uid(), COALESCE(v_perfil.nome, v_perfil.email), 'interface'
  );

  RETURN v_depois;
END;
$$;

REVOKE ALL ON FUNCTION public.ps_completar_triagem(uuid, jsonb, text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ps_completar_triagem(uuid, jsonb, text)
  TO authenticated;

COMMIT;
