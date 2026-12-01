-- Painel de Solicitações GMAP — criação transacional local
-- Escopo: somente o Supabase próprio yalowuzaeppcthxdvjgv.
-- Entidade e material permanecem referências externas; não há consulta ao Shared Kernel.

BEGIN;

CREATE OR REPLACE FUNCTION public.ps_criar_solicitacao(p_payload jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_perfil public.ps_perfis;
  v_solicitacao public.ps_solicitacoes;
  v_item jsonb;
  v_tag jsonb;
  v_status text;
  v_localizadores jsonb := '[]'::jsonb;
  v_itens jsonb := COALESCE(p_payload->'itens', '[]'::jsonb);
  v_origem text;
  v_valor text;
  v_chave text;
  v_chaves text[] := ARRAY[]::text[];
  v_quantidade numeric;
  v_prioridade text;
  v_provas jsonb;
  v_itens_result jsonb;
BEGIN
  IF p_payload IS NULL OR jsonb_typeof(p_payload) <> 'object' THEN
    RAISE EXCEPTION 'Payload de solicitação deve ser um objeto JSON'
      USING ERRCODE = '22023';
  END IF;

  SELECT *
    INTO v_perfil
    FROM public.ps_perfis
   WHERE user_id = auth.uid()
     AND situacao = 'aprovado';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Usuário não aprovado no Painel de Solicitações'
      USING ERRCODE = '42501';
  END IF;

  v_status := COALESCE(NULLIF(trim(p_payload->>'status'), ''),
    CASE WHEN v_perfil.perfil = 'APROV' THEN 'TRIAGEM' ELSE 'NOVA' END);

  IF v_status NOT IN ('TRIAGEM', 'NOVA') THEN
    RAISE EXCEPTION 'Status inicial inválido'
      USING ERRCODE = '22023';
  END IF;

  IF (v_perfil.perfil = 'APROV' AND v_status <> 'TRIAGEM')
     OR (v_perfil.perfil IN ('N1', 'N2') AND v_status <> 'NOVA')
     OR v_perfil.perfil NOT IN ('APROV', 'N1', 'N2') THEN
    RAISE EXCEPTION 'Papel local não pode criar esta modalidade de solicitação'
      USING ERRCODE = '42501';
  END IF;

  IF NULLIF(trim(p_payload->>'entidade_ref'), '') IS NULL THEN
    RAISE EXCEPTION 'entidade_ref é obrigatório'
      USING ERRCODE = '22023';
  END IF;

  IF p_payload->>'motivo_solicitacao' IS NULL
     OR p_payload->>'ambiente' IS NULL THEN
    RAISE EXCEPTION 'motivo_solicitacao e ambiente são obrigatórios'
      USING ERRCODE = '22023';
  END IF;

  IF jsonb_typeof(COALESCE(p_payload->'localizadores', '[]'::jsonb)) <> 'array' THEN
    RAISE EXCEPTION 'localizadores deve ser um array JSON'
      USING ERRCODE = '22023';
  END IF;

  FOR v_tag IN SELECT value FROM jsonb_array_elements(COALESCE(p_payload->'localizadores', '[]'::jsonb)) LOOP
    IF jsonb_typeof(v_tag) <> 'object' THEN
      RAISE EXCEPTION 'Cada localizador deve ser um objeto JSON'
        USING ERRCODE = '22023';
    END IF;

    v_origem := upper(trim(v_tag->>'origem'));
    v_valor := trim(v_tag->>'valor');
    IF v_origem NOT IN ('REDMINE', 'SEI', 'GMAP', 'DELIBERACAO', 'OUTRA')
       OR v_valor = '' THEN
      RAISE EXCEPTION 'Localizador inválido'
        USING ERRCODE = '22023';
    END IF;
    IF v_origem = 'REDMINE' THEN
      v_valor := regexp_replace(v_valor, '^#', '');
      IF v_valor !~ '^\d+$' THEN
        RAISE EXCEPTION 'Número Redmine inválido'
          USING ERRCODE = '22023';
      END IF;
    END IF;

    v_chave := v_origem || chr(0) || v_valor;
    IF v_chave = ANY(v_chaves) THEN
      RAISE EXCEPTION 'Localizador duplicado'
        USING ERRCODE = '23505';
    END IF;
    v_chaves := array_append(v_chaves, v_chave);
    v_localizadores := v_localizadores || jsonb_build_array(
      jsonb_strip_nulls(jsonb_build_object(
        'origem', v_origem,
        'valor', v_valor,
        'processo', NULLIF(trim(v_tag->>'processo'), ''),
        'documento', NULLIF(trim(v_tag->>'documento'), '')
      ))
    );
  END LOOP;

  IF jsonb_typeof(v_itens) <> 'array' THEN
    RAISE EXCEPTION 'itens deve ser um array JSON'
      USING ERRCODE = '22023';
  END IF;
  IF v_status = 'NOVA' AND jsonb_array_length(v_itens) = 0 THEN
    RAISE EXCEPTION 'Uma solicitação NOVA deve possuir ao menos um item'
      USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.ps_solicitacoes (
    entidade_ref,
    status,
    motivo_solicitacao,
    ambiente,
    localizadores,
    observacao_n1,
    observacao_aprov,
    observacao_n2,
    observacao_n3,
    criado_por
  ) VALUES (
    trim(p_payload->>'entidade_ref'),
    v_status,
    p_payload->>'motivo_solicitacao',
    p_payload->>'ambiente',
    v_localizadores,
    NULLIF(trim(p_payload->>'observacao_n1'), ''),
    NULLIF(trim(p_payload->>'observacao_aprov'), ''),
    NULLIF(trim(p_payload->>'observacao_n2'), ''),
    NULLIF(trim(p_payload->>'observacao_n3'), ''),
    auth.uid()
  )
  RETURNING * INTO v_solicitacao;

  FOR v_item IN SELECT value FROM jsonb_array_elements(v_itens) LOOP
    IF jsonb_typeof(v_item) <> 'object'
       OR NULLIF(trim(v_item->>'material_ref'), '') IS NULL THEN
      RAISE EXCEPTION 'Cada item deve possuir material_ref'
        USING ERRCODE = '22023';
    END IF;

    v_quantidade := (v_item->>'quantidade_solicitada')::numeric;
    IF v_quantidade <= 0 THEN
      RAISE EXCEPTION 'A quantidade solicitada deve ser maior que zero'
        USING ERRCODE = '22023';
    END IF;

    v_prioridade := NULLIF(trim(v_item->>'prioridade'), '');
    IF v_prioridade IS NOT NULL
       AND v_prioridade NOT IN ('CRITICA', 'ALTA', 'MEDIA', 'BAIXA') THEN
      RAISE EXCEPTION 'Prioridade de item inválida'
        USING ERRCODE = '22023';
    END IF;

    v_provas := COALESCE(v_item->'provas_visuais', '[]'::jsonb);
    IF jsonb_typeof(v_provas) <> 'array' THEN
      RAISE EXCEPTION 'provas_visuais deve ser um array JSON'
        USING ERRCODE = '22023';
    END IF;

    INSERT INTO public.ps_itens_solicitacao (
      solicitacao_id,
      material_ref,
      material_descricao_snapshot,
      prioridade,
      observacao_material,
      quantidade_solicitada,
      provas_visuais
    ) VALUES (
      v_solicitacao.id,
      trim(v_item->>'material_ref'),
      NULLIF(trim(v_item->>'material_descricao_snapshot'), ''),
      v_prioridade,
      NULLIF(trim(v_item->>'observacao_material'), ''),
      v_quantidade,
      v_provas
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
    ARRAY['entidade_ref', 'status', 'motivo_solicitacao', 'ambiente', 'itens'],
    jsonb_build_object('solicitacao', to_jsonb(v_solicitacao), 'itens', v_itens_result),
    auth.uid(), COALESCE(v_perfil.nome, v_perfil.email), 'interface'
  );

  RETURN jsonb_build_object(
    'solicitacao', to_jsonb(v_solicitacao),
    'itens', v_itens_result
  );
END;
$$;

REVOKE ALL ON FUNCTION public.ps_criar_solicitacao(jsonb)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ps_criar_solicitacao(jsonb)
  TO authenticated;

COMMIT;
