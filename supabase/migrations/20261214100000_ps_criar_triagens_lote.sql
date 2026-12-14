-- Painel de Solicitações GMAP — criação atômica de triagens em lote.
-- Escopo: somente o Supabase próprio yalowuzaeppcthxdvjgv.

BEGIN;

CREATE OR REPLACE FUNCTION public.ps_criar_triagens_lote(p_payload jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_perfil public.ps_perfis;
  v_entidade text;
  v_material text;
  v_entidades text[];
  v_materiais text[];
  v_solicitacao public.ps_solicitacoes;
  v_itens jsonb;
  v_resultados jsonb := '[]'::jsonb;
BEGIN
  IF p_payload IS NULL OR jsonb_typeof(p_payload) <> 'object' THEN
    RAISE EXCEPTION 'Payload do lote deve ser um objeto JSON'
      USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_perfil
    FROM public.ps_perfis
   WHERE user_id = auth.uid()
     AND situacao = 'aprovado';

  IF NOT FOUND OR v_perfil.perfil <> 'APROV' THEN
    RAISE EXCEPTION 'Apenas APROV pode criar triagens em lote'
      USING ERRCODE = '42501';
  END IF;

  v_entidades := ARRAY(
    SELECT DISTINCT btrim(value)
      FROM jsonb_array_elements_text(COALESCE(p_payload->'entidade_refs', '[]'::jsonb))
     WHERE btrim(value) <> ''
  );
  v_materiais := ARRAY(
    SELECT DISTINCT btrim(value)
      FROM jsonb_array_elements_text(COALESCE(p_payload->'material_refs', '[]'::jsonb))
     WHERE btrim(value) <> ''
  );

  IF cardinality(v_entidades) IS NULL OR cardinality(v_entidades) = 0 THEN
    RAISE EXCEPTION 'Selecione ao menos uma entidade'
      USING ERRCODE = '22023';
  END IF;
  IF cardinality(v_materiais) IS NULL OR cardinality(v_materiais) = 0 THEN
    RAISE EXCEPTION 'Selecione ao menos um material'
      USING ERRCODE = '22023';
  END IF;

  FOREACH v_entidade IN ARRAY v_entidades LOOP
    INSERT INTO public.ps_solicitacoes (entidade_ref, status, criado_por)
    VALUES (v_entidade, 'TRIAGEM', auth.uid())
    RETURNING * INTO v_solicitacao;

    FOREACH v_material IN ARRAY v_materiais LOOP
      INSERT INTO public.ps_itens_solicitacao (
        solicitacao_id, material_ref, material_descricao_snapshot
      ) VALUES (
        v_solicitacao.id, v_material, NULL
      );
    END LOOP;

    SELECT COALESCE(jsonb_agg(to_jsonb(i) ORDER BY i.id), '[]'::jsonb)
      INTO v_itens
      FROM public.ps_itens_solicitacao AS i
     WHERE i.solicitacao_id = v_solicitacao.id;

    INSERT INTO public.ps_auditoria (
      tabela, registro, operacao, campos, depois, usuario_id, usuario_nome, origem
    ) VALUES (
      'ps_solicitacoes', v_solicitacao.id::text, 'inclusao',
      ARRAY['entidade_ref', 'status', 'itens', 'lote'],
      jsonb_build_object('solicitacao', to_jsonb(v_solicitacao), 'itens', v_itens),
      auth.uid(), COALESCE(v_perfil.nome, v_perfil.email), 'interface'
    );

    v_resultados := v_resultados || jsonb_build_array(
      jsonb_build_object('solicitacao', to_jsonb(v_solicitacao), 'itens', v_itens)
    );
  END LOOP;

  RETURN jsonb_build_object(
    'total', cardinality(v_entidades),
    'solicitacoes', v_resultados
  );
END;
$$;

REVOKE ALL ON FUNCTION public.ps_criar_triagens_lote(jsonb)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ps_criar_triagens_lote(jsonb)
  TO authenticated;

COMMIT;
