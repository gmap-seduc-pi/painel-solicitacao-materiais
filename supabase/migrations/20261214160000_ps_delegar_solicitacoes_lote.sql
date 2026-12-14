-- Painel de Solicitações GMAP - delegação em lote por N2.
-- Aplicar somente no projeto autorizado yalowuzaeppcthxdvjgv.

BEGIN;

CREATE OR REPLACE FUNCTION public.ps_listar_delegados_n2()
RETURNS SETOF public.ps_perfis
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT public.ps_eh_usuario() THEN
    RAISE EXCEPTION 'Usuário não aprovado no Painel de Solicitações'
      USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT p.*
    FROM public.ps_perfis AS p
   WHERE p.perfil = 'N2'
     AND p.situacao = 'aprovado'
   ORDER BY COALESCE(p.nome, p.email), p.email;
END;
$$;

REVOKE ALL ON FUNCTION public.ps_listar_delegados_n2()
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ps_listar_delegados_n2()
  TO authenticated;

CREATE OR REPLACE FUNCTION public.ps_delegar_solicitacoes_lote(
  p_solicitacao_ids bigint[],
  p_delegado_para uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_perfil public.ps_perfis;
  v_destino public.ps_perfis;
  v_solicitacao public.ps_solicitacoes;
  v_id bigint;
  v_antes jsonb;
  v_depois jsonb;
  v_ids jsonb := '[]'::jsonb;
  v_total integer := 0;
BEGIN
  SELECT * INTO v_perfil
    FROM public.ps_perfis
   WHERE user_id = auth.uid()
     AND situacao = 'aprovado';

  IF NOT FOUND OR v_perfil.perfil <> 'N2' THEN
    RAISE EXCEPTION 'Apenas N2 pode realizar delegações'
      USING ERRCODE = '42501';
  END IF;

  IF p_delegado_para IS NULL OR p_delegado_para = auth.uid() THEN
    RAISE EXCEPTION 'Selecione outro usuário N2 para a delegação'
      USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_destino
    FROM public.ps_perfis
   WHERE user_id = p_delegado_para
     AND perfil = 'N2'
     AND situacao = 'aprovado';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'O usuário de destino não é um N2 aprovado'
      USING ERRCODE = '42501';
  END IF;

  IF p_solicitacao_ids IS NULL OR cardinality(p_solicitacao_ids) = 0 THEN
    RAISE EXCEPTION 'Selecione ao menos uma solicitação'
      USING ERRCODE = '22023';
  END IF;

  FOR v_id IN SELECT DISTINCT value FROM unnest(p_solicitacao_ids) AS value LOOP
    SELECT * INTO v_solicitacao
      FROM public.ps_solicitacoes
     WHERE id = v_id
     FOR UPDATE;

    IF NOT FOUND OR v_solicitacao.status <> 'ANALISADA' THEN
      RAISE EXCEPTION 'Todas as solicitações devem estar em ANALISADA'
        USING ERRCODE = '42501';
    END IF;

    v_antes := to_jsonb(v_solicitacao);

    UPDATE public.ps_solicitacoes
       SET delegado_para = p_delegado_para,
           atualizado_em = now()
     WHERE id = v_id
    RETURNING * INTO v_solicitacao;

    v_depois := to_jsonb(v_solicitacao);
    INSERT INTO public.ps_auditoria (
      tabela, registro, operacao, campos, antes, depois, usuario_id, usuario_nome, origem
    ) VALUES (
      'ps_solicitacoes', v_id::text, 'alteracao',
      ARRAY['delegado_para'], v_antes, v_depois,
      auth.uid(), COALESCE(v_perfil.nome, v_perfil.email), 'interface'
    );

    v_ids := v_ids || to_jsonb(v_id);
    v_total := v_total + 1;
  END LOOP;

  RETURN jsonb_build_object(
    'total', v_total,
    'solicitacao_ids', v_ids,
    'delegado_para', p_delegado_para
  );
END;
$$;

REVOKE ALL ON FUNCTION public.ps_delegar_solicitacoes_lote(bigint[], uuid)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ps_delegar_solicitacoes_lote(bigint[], uuid)
  TO authenticated;

CREATE OR REPLACE FUNCTION public.ps_pesquisar_solicitacoes_com_material_localizador(
  p_limit integer DEFAULT 10,
  p_offset integer DEFAULT 0,
  p_codigo text DEFAULT NULL,
  p_entidade_refs text[] DEFAULT NULL,
  p_status text DEFAULT NULL,
  p_material_refs text[] DEFAULT NULL,
  p_localizador text DEFAULT NULL,
  p_delegado_para uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_limit integer := LEAST(GREATEST(COALESCE(p_limit, 10), 1), 50);
  v_offset integer := GREATEST(COALESCE(p_offset, 0), 0);
  v_codigo text := NULLIF(btrim(COALESCE(p_codigo, '')), '');
  v_status text := NULLIF(upper(btrim(COALESCE(p_status, ''))), '');
  v_localizador text := NULLIF(btrim(COALESCE(p_localizador, '')), '');
  v_registros jsonb;
  v_total bigint;
  v_contadores jsonb;
BEGIN
  IF NOT public.ps_eh_usuario() THEN
    RAISE EXCEPTION 'Usuário não aprovado no Painel de Solicitações'
      USING ERRCODE = '42501';
  END IF;
  IF v_status IS NOT NULL
     AND v_status NOT IN ('TRIAGEM', 'NOVA', 'ANALISADA', 'DESPACHADA', 'FINALIZADA') THEN
    RAISE EXCEPTION 'Status de solicitação inválido'
      USING ERRCODE = '22023';
  END IF;

  SELECT count(*) INTO v_total
    FROM public.ps_solicitacoes AS s
   WHERE (v_codigo IS NULL OR s.id::text ILIKE '%' || v_codigo || '%' OR s.legado_id ILIKE '%' || v_codigo || '%')
     AND (p_entidade_refs IS NULL OR s.entidade_ref = ANY(p_entidade_refs))
     AND (v_status IS NULL OR s.status = v_status)
     AND (p_delegado_para IS NULL OR s.delegado_para = p_delegado_para)
     AND (p_material_refs IS NULL OR EXISTS (SELECT 1 FROM public.ps_itens_solicitacao AS i WHERE i.solicitacao_id = s.id AND i.material_ref = ANY(p_material_refs)))
     AND (v_localizador IS NULL OR EXISTS (SELECT 1 FROM public.ps_itens_solicitacao AS i WHERE i.solicitacao_id = s.id AND i.localizador_valor ILIKE '%' || v_localizador || '%'));

  SELECT COALESCE(jsonb_agg(to_jsonb(page_row) ORDER BY page_row.criado_em DESC, page_row.id DESC), '[]'::jsonb)
    INTO v_registros
    FROM (
      SELECT s.*,
             COALESCE((SELECT array_agg(DISTINCT i.localizador_valor ORDER BY i.localizador_valor)
                         FROM public.ps_itens_solicitacao AS i
                        WHERE i.solicitacao_id = s.id
                          AND i.localizador_valor IS NOT NULL
                          AND btrim(i.localizador_valor) <> ''), ARRAY[]::text[]) AS localizadores
        FROM public.ps_solicitacoes AS s
       WHERE (v_codigo IS NULL OR s.id::text ILIKE '%' || v_codigo || '%' OR s.legado_id ILIKE '%' || v_codigo || '%')
         AND (p_entidade_refs IS NULL OR s.entidade_ref = ANY(p_entidade_refs))
         AND (v_status IS NULL OR s.status = v_status)
         AND (p_delegado_para IS NULL OR s.delegado_para = p_delegado_para)
         AND (p_material_refs IS NULL OR EXISTS (SELECT 1 FROM public.ps_itens_solicitacao AS i WHERE i.solicitacao_id = s.id AND i.material_ref = ANY(p_material_refs)))
         AND (v_localizador IS NULL OR EXISTS (SELECT 1 FROM public.ps_itens_solicitacao AS i WHERE i.solicitacao_id = s.id AND i.localizador_valor ILIKE '%' || v_localizador || '%'))
       ORDER BY s.criado_em DESC, s.id DESC
       LIMIT v_limit OFFSET v_offset
    ) AS page_row;

  SELECT jsonb_build_object(
    'TRIAGEM', count(*) FILTER (WHERE s.status = 'TRIAGEM'),
    'NOVA', count(*) FILTER (WHERE s.status = 'NOVA'),
    'ANALISADA', count(*) FILTER (WHERE s.status = 'ANALISADA'),
    'DESPACHADA', count(*) FILTER (WHERE s.status = 'DESPACHADA'),
    'FINALIZADA', count(*) FILTER (WHERE s.status = 'FINALIZADA')
  ) INTO v_contadores FROM public.ps_solicitacoes AS s;

  RETURN jsonb_build_object('registros', v_registros, 'total', v_total, 'limite', v_limit, 'offset', v_offset, 'contadores', v_contadores);
END;
$$;

DROP FUNCTION IF EXISTS public.ps_pesquisar_solicitacoes_com_material_localizador(integer, integer, text, text[], text, text[], text);

REVOKE ALL ON FUNCTION public.ps_pesquisar_solicitacoes_com_material_localizador(integer, integer, text, text[], text, text[], text, uuid)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ps_pesquisar_solicitacoes_com_material_localizador(integer, integer, text, text[], text, text[], text, uuid)
  TO authenticated;

COMMIT;
