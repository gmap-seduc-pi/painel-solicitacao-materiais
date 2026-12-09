-- Painel de Solicitações GMAP — regra de reutilização de localizadores.
-- Aplicar somente no projeto autorizado yalowuzaeppcthxdvjgv.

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
  v_status text;
  v_itens jsonb := COALESCE(p_payload->'itens', '[]'::jsonb);
  v_origem text;
  v_valor text;
  v_chave text;
  v_quantidade numeric;
  v_prioridade text;
  v_motivo text;
  v_ambiente text;
  v_provas jsonb;
  v_solicitacao_id uuid;
  v_item_id uuid;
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

  v_solicitacao_id := NULLIF(trim(p_payload->>'solicitacao_id'), '')::uuid;
  v_origem := NULLIF(upper(trim(p_payload->>'localizador_origem')), '');
  IF v_origem IS NOT NULL
     AND v_origem NOT IN ('REDMINE', 'SEI', 'GMAP', 'DELIBERACAO', 'OUTRA') THEN
    RAISE EXCEPTION 'Origem do localizador inválida'
      USING ERRCODE = '22023';
  END IF;

  IF jsonb_typeof(v_itens) <> 'array' THEN
    RAISE EXCEPTION 'itens deve ser um array JSON'
      USING ERRCODE = '22023';
  END IF;
  IF jsonb_array_length(v_itens) = 0 THEN
    RAISE EXCEPTION 'Uma solicitação deve possuir ao menos um item'
      USING ERRCODE = '22023';
  END IF;

  IF v_solicitacao_id IS NULL THEN
    INSERT INTO public.ps_solicitacoes (
      entidade_ref, status, localizador_origem,
      observacao_n1, observacao_aprov, observacao_n2, observacao_n3, criado_por
    ) VALUES (
      trim(p_payload->>'entidade_ref'), v_status, v_origem,
      NULLIF(trim(p_payload->>'observacao_n1'), ''),
      NULLIF(trim(p_payload->>'observacao_aprov'), ''),
      NULLIF(trim(p_payload->>'observacao_n2'), ''),
      NULLIF(trim(p_payload->>'observacao_n3'), ''), auth.uid()
    ) RETURNING * INTO v_solicitacao;
  ELSE
    INSERT INTO public.ps_solicitacoes (
      id, entidade_ref, status, localizador_origem,
      observacao_n1, observacao_aprov, observacao_n2, observacao_n3, criado_por
    ) VALUES (
      v_solicitacao_id, trim(p_payload->>'entidade_ref'), v_status, v_origem,
      NULLIF(trim(p_payload->>'observacao_n1'), ''),
      NULLIF(trim(p_payload->>'observacao_aprov'), ''),
      NULLIF(trim(p_payload->>'observacao_n2'), ''),
      NULLIF(trim(p_payload->>'observacao_n3'), ''), auth.uid()
    ) RETURNING * INTO v_solicitacao;
  END IF;

  FOR v_item IN SELECT value FROM jsonb_array_elements(v_itens) LOOP
    IF jsonb_typeof(v_item) <> 'object'
       OR NULLIF(trim(v_item->>'material_ref'), '') IS NULL THEN
      RAISE EXCEPTION 'Cada item deve possuir material_ref'
        USING ERRCODE = '22023';
    END IF;

    v_item_id := NULLIF(trim(v_item->>'item_id'), '')::uuid;

    v_motivo := NULLIF(trim(v_item->>'motivo_solicitacao'), '');
    v_ambiente := NULLIF(trim(v_item->>'ambiente'), '');
    IF v_motivo IS NULL OR v_ambiente IS NULL THEN
      RAISE EXCEPTION 'Cada item deve possuir motivo_solicitacao e ambiente'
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

    v_valor := NULLIF(trim(v_item->>'localizador_valor'), '');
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
      -- Serializa tentativas concorrentes para o mesmo localizador antes da consulta.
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

    v_provas := COALESCE(v_item->'provas_visuais', '[]'::jsonb);
    IF jsonb_typeof(v_provas) <> 'array' THEN
      RAISE EXCEPTION 'provas_visuais deve ser um array JSON'
        USING ERRCODE = '22023';
    END IF;
    IF EXISTS (
      SELECT 1
        FROM jsonb_array_elements(v_provas) AS prova
       WHERE jsonb_typeof(prova) <> 'object'
          OR prova->>'bucket' <> 'ps-provas'
          OR NULLIF(prova->>'path', '') IS NULL
          OR (prova->>'path') !~ ('^solicitacoes/' || auth.uid()::text || '/' || v_solicitacao.id::text || '/' || v_item_id::text || '/')
    ) THEN
      RAISE EXCEPTION 'Referência de prova visual inválida'
        USING ERRCODE = '22023';
    END IF;

    IF v_item_id IS NULL THEN
      INSERT INTO public.ps_itens_solicitacao (
        solicitacao_id, material_ref, material_descricao_snapshot, prioridade,
        motivo_solicitacao, ambiente, localizador_valor, observacao_material,
        quantidade_solicitada, provas_visuais
      ) VALUES (
        v_solicitacao.id, trim(v_item->>'material_ref'),
        NULLIF(trim(v_item->>'material_descricao_snapshot'), ''), v_prioridade,
        v_motivo, v_ambiente, v_valor,
        NULLIF(trim(v_item->>'observacao_material'), ''), v_quantidade, v_provas
      );
    ELSE
      INSERT INTO public.ps_itens_solicitacao (
        id, solicitacao_id, material_ref, material_descricao_snapshot, prioridade,
        motivo_solicitacao, ambiente, localizador_valor, observacao_material,
        quantidade_solicitada, provas_visuais
      ) VALUES (
        v_item_id, v_solicitacao.id, trim(v_item->>'material_ref'),
        NULLIF(trim(v_item->>'material_descricao_snapshot'), ''), v_prioridade,
        v_motivo, v_ambiente, v_valor,
        NULLIF(trim(v_item->>'observacao_material'), ''), v_quantidade, v_provas
      );
    END IF;
  END LOOP;

  SELECT COALESCE(jsonb_agg(to_jsonb(i) ORDER BY i.id), '[]'::jsonb)
    INTO v_itens_result
    FROM public.ps_itens_solicitacao AS i
   WHERE i.solicitacao_id = v_solicitacao.id;

  INSERT INTO public.ps_auditoria (
    tabela, registro, operacao, campos, depois, usuario_id, usuario_nome, origem
  ) VALUES (
    'ps_solicitacoes', v_solicitacao.id::text, 'inclusao',
    ARRAY['entidade_ref', 'localizador_origem', 'itens'],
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
