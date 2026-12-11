-- Painel de Solicitações GMAP — edição protegida de TRIAGEM/NOVA.
-- Aplicar somente no Supabase próprio yalowuzaeppcthxdvjgv.
-- A alteração é bloqueada depois de ANALISADA e usa lock transacional
-- para impedir gravação após aprovação concorrente.

BEGIN;

CREATE OR REPLACE FUNCTION public.ps_editar_solicitacao(
  p_solicitacao_id bigint,
  p_payload jsonb,
  p_status_esperado text DEFAULT NULL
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
    RAISE EXCEPTION 'Payload de edição deve ser um objeto JSON'
      USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_perfil
    FROM public.ps_perfis
   WHERE user_id = auth.uid()
     AND situacao = 'aprovado';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Apenas usuários aprovados podem editar solicitações'
      USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_solicitacao
    FROM public.ps_solicitacoes AS s
   WHERE s.id = p_solicitacao_id
   FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Solicitação não encontrada ou não autorizada'
      USING ERRCODE = '42501';
  END IF;

  IF v_solicitacao.status NOT IN ('TRIAGEM', 'NOVA') THEN
    RAISE EXCEPTION 'Somente solicitações em TRIAGEM ou NOVA podem ser editadas'
      USING ERRCODE = '42501';
  END IF;

  IF p_status_esperado IS NOT NULL
     AND p_status_esperado <> v_solicitacao.status THEN
    RAISE EXCEPTION 'A solicitação mudou de status durante a edição; recarregue o detalhe'
      USING ERRCODE = '40001';
  END IF;

  IF NULLIF(trim(p_payload->>'status'), '') IS DISTINCT FROM v_solicitacao.status THEN
    RAISE EXCEPTION 'A edição não pode alterar o status da solicitação'
      USING ERRCODE = '22023';
  END IF;

  IF NULLIF(trim(p_payload->>'entidade_ref'), '') IS NULL THEN
    RAISE EXCEPTION 'entidade_ref é obrigatório'
      USING ERRCODE = '22023';
  END IF;

  v_origem := NULLIF(upper(trim(p_payload->>'localizador_origem')), '');
  IF v_origem IS NOT NULL
     AND v_origem NOT IN ('REDMINE', 'SEI', 'GMAP', 'OUTRA') THEN
    RAISE EXCEPTION 'Origem do localizador inválida'
      USING ERRCODE = '22023';
  END IF;

  IF jsonb_typeof(v_itens) <> 'array' OR jsonb_array_length(v_itens) = 0 THEN
    RAISE EXCEPTION 'A solicitação deve possuir ao menos um item'
      USING ERRCODE = '22023';
  END IF;

  v_antes := to_jsonb(v_solicitacao);

  FOR v_item_json IN SELECT value FROM jsonb_array_elements(v_itens) LOOP
    IF jsonb_typeof(v_item_json) <> 'object'
       OR NULLIF(trim(v_item_json->>'material_ref'), '') IS NULL THEN
      RAISE EXCEPTION 'Cada item deve possuir material_ref'
        USING ERRCODE = '22023';
    END IF;

    v_item_id := NULLIF(trim(v_item_json->>'item_id'), '')::uuid;
    IF v_item_id IS NULL THEN
      v_item_id := gen_random_uuid();
    END IF;
    IF v_item_id = ANY(v_ids) THEN
      RAISE EXCEPTION 'Item repetido na edição'
        USING ERRCODE = '23505';
    END IF;
    v_ids := array_append(v_ids, v_item_id);

    v_quantidade := NULLIF(trim(v_item_json->>'quantidade_solicitada'), '')::numeric;
    IF v_quantidade IS NOT NULL AND v_quantidade <= 0 THEN
      RAISE EXCEPTION 'A quantidade solicitada deve ser maior que zero'
        USING ERRCODE = '22023';
    END IF;
    v_motivo := NULLIF(trim(v_item_json->>'motivo_solicitacao'), '');
    v_ambiente := NULLIF(trim(v_item_json->>'ambiente'), '');
    IF v_solicitacao.status = 'NOVA'
       AND (v_quantidade IS NULL OR v_motivo IS NULL OR v_ambiente IS NULL) THEN
      RAISE EXCEPTION 'Uma solicitação NOVA exige quantidade, motivo e ambiente em todos os itens'
        USING ERRCODE = '22023';
    END IF;
    IF v_motivo IS NOT NULL AND v_motivo NOT IN (
      'Adequação/Ampliação de Entidade', 'Atender Denúncia',
      'Atender Necessidade', 'Determinação Superior', 'Extravio/Furto',
      'Inauguração de Entidade', 'Substituição Patrimonial'
    ) THEN
      RAISE EXCEPTION 'Motivo de solicitação inválido'
        USING ERRCODE = '22023';
    END IF;
    IF v_ambiente IS NOT NULL AND v_ambiente NOT IN (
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
          OR (prova->>'path') !~ ('^solicitacoes/[^/]+/' || p_solicitacao_id::text || '/' || v_item_id::text || '/')
    ) THEN
      RAISE EXCEPTION 'Referência de prova visual inválida'
        USING ERRCODE = '22023';
    END IF;

    SELECT i.* INTO v_item
      FROM public.ps_itens_solicitacao AS i
     WHERE i.id = v_item_id
       AND i.solicitacao_id = p_solicitacao_id
     FOR UPDATE;

    IF FOUND THEN
      UPDATE public.ps_itens_solicitacao
         SET material_ref = trim(v_item_json->>'material_ref'),
             material_descricao_snapshot = COALESCE(NULLIF(trim(v_item_json->>'material_descricao_snapshot'), ''), material_descricao_snapshot),
             prioridade = v_prioridade,
             motivo_solicitacao = v_motivo,
             ambiente = v_ambiente,
             localizador_valor = v_valor,
             observacao_material = NULLIF(trim(v_item_json->>'observacao_material'), ''),
             quantidade_solicitada = v_quantidade,
             quantidade_liberada = NULL,
             justificativa_liberacao = NULL,
             provas_visuais = v_provas
       WHERE id = v_item_id
         AND solicitacao_id = p_solicitacao_id;
    ELSE
      INSERT INTO public.ps_itens_solicitacao (
        id, solicitacao_id, material_ref, material_descricao_snapshot,
        prioridade, motivo_solicitacao, ambiente, localizador_valor,
        observacao_material, quantidade_solicitada, provas_visuais
      ) VALUES (
        v_item_id, p_solicitacao_id, trim(v_item_json->>'material_ref'),
        NULLIF(trim(v_item_json->>'material_descricao_snapshot'), ''),
        v_prioridade, v_motivo, v_ambiente, v_valor,
        NULLIF(trim(v_item_json->>'observacao_material'), ''), v_quantidade, v_provas
      );
    END IF;
  END LOOP;

  DELETE FROM public.ps_itens_solicitacao AS i
   WHERE i.solicitacao_id = p_solicitacao_id
     AND NOT (i.id = ANY(v_ids));

  UPDATE public.ps_solicitacoes
     SET entidade_ref = trim(p_payload->>'entidade_ref'),
         localizador_origem = v_origem,
         observacao_n1 = NULLIF(trim(p_payload->>'observacao_n1'), ''),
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
    ARRAY['entidade_ref', 'localizador_origem', 'itens', 'observacao_n1', 'atualizado_em'],
    v_antes, v_depois, auth.uid(), COALESCE(v_perfil.nome, v_perfil.email), 'interface'
  );

  RETURN v_depois;
END;
$$;

REVOKE ALL ON FUNCTION public.ps_editar_solicitacao(bigint, jsonb, text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ps_editar_solicitacao(bigint, jsonb, text)
  TO authenticated;

COMMIT;
