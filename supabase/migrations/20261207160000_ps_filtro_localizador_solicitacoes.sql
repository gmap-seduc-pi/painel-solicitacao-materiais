-- Painel de Solicitações GMAP — filtro por localizador
-- Escopo: somente o Supabase próprio yalowuzaeppcthxdvjgv.
-- O filtro pesquisa localizador_valor nos itens da solicitação.

BEGIN;

CREATE OR REPLACE FUNCTION public.ps_pesquisar_solicitacoes_com_material_localizador(
  p_limit integer DEFAULT 10,
  p_offset integer DEFAULT 0,
  p_codigo text DEFAULT NULL,
  p_entidade_refs text[] DEFAULT NULL,
  p_status text DEFAULT NULL,
  p_material_refs text[] DEFAULT NULL,
  p_localizador text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_limit integer;
  v_offset integer;
  v_codigo text;
  v_status text;
  v_localizador text;
  v_registros jsonb;
  v_total bigint;
  v_contadores jsonb;
BEGIN
  IF NOT public.ps_eh_usuario() THEN
    RAISE EXCEPTION 'Usuário não aprovado no Painel de Solicitações'
      USING ERRCODE = '42501';
  END IF;

  v_limit := LEAST(GREATEST(COALESCE(p_limit, 10), 1), 50);
  v_offset := GREATEST(COALESCE(p_offset, 0), 0);
  v_codigo := NULLIF(btrim(COALESCE(p_codigo, '')), '');
  v_status := NULLIF(upper(btrim(COALESCE(p_status, ''))), '');
  v_localizador := NULLIF(btrim(COALESCE(p_localizador, '')), '');

  IF v_status IS NOT NULL
     AND v_status NOT IN ('TRIAGEM', 'NOVA', 'ANALISADA', 'DESPACHADA', 'FINALIZADA') THEN
    RAISE EXCEPTION 'Status de solicitação inválido'
      USING ERRCODE = '22023';
  END IF;

  SELECT count(*)
    INTO v_total
    FROM public.ps_solicitacoes AS s
   WHERE public.ps_eh_usuario()
     AND (v_codigo IS NULL OR s.codigo ILIKE '%' || v_codigo || '%')
     AND (p_entidade_refs IS NULL OR s.entidade_ref = ANY(p_entidade_refs))
     AND (v_status IS NULL OR s.status = v_status)
     AND (p_material_refs IS NULL OR EXISTS (
       SELECT 1
         FROM public.ps_itens_solicitacao AS i
        WHERE i.solicitacao_id = s.id
          AND i.material_ref = ANY(p_material_refs)
     ))
     AND (v_localizador IS NULL OR EXISTS (
       SELECT 1
         FROM public.ps_itens_solicitacao AS i
        WHERE i.solicitacao_id = s.id
          AND i.localizador_valor ILIKE '%' || v_localizador || '%'
     ));

  SELECT COALESCE(jsonb_agg(to_jsonb(page_row) ORDER BY page_row.criado_em DESC, page_row.id DESC), '[]'::jsonb)
    INTO v_registros
    FROM (
      SELECT s.*,
             COALESCE((
               SELECT array_agg(DISTINCT i.localizador_valor ORDER BY i.localizador_valor)
                 FROM public.ps_itens_solicitacao AS i
                WHERE i.solicitacao_id = s.id
                  AND i.localizador_valor IS NOT NULL
                  AND btrim(i.localizador_valor) <> ''
             ), ARRAY[]::text[]) AS localizadores
        FROM public.ps_solicitacoes AS s
       WHERE public.ps_eh_usuario()
         AND (v_codigo IS NULL OR s.codigo ILIKE '%' || v_codigo || '%')
         AND (p_entidade_refs IS NULL OR s.entidade_ref = ANY(p_entidade_refs))
         AND (v_status IS NULL OR s.status = v_status)
         AND (p_material_refs IS NULL OR EXISTS (
           SELECT 1
             FROM public.ps_itens_solicitacao AS i
            WHERE i.solicitacao_id = s.id
              AND i.material_ref = ANY(p_material_refs)
         ))
         AND (v_localizador IS NULL OR EXISTS (
           SELECT 1
             FROM public.ps_itens_solicitacao AS i
            WHERE i.solicitacao_id = s.id
              AND i.localizador_valor ILIKE '%' || v_localizador || '%'
         ))
       ORDER BY s.criado_em DESC, s.id DESC
       LIMIT v_limit
      OFFSET v_offset
    ) AS page_row;

  SELECT jsonb_build_object(
    'TRIAGEM', count(*) FILTER (WHERE s.status = 'TRIAGEM'),
    'NOVA', count(*) FILTER (WHERE s.status = 'NOVA'),
    'ANALISADA', count(*) FILTER (WHERE s.status = 'ANALISADA'),
    'DESPACHADA', count(*) FILTER (WHERE s.status = 'DESPACHADA'),
    'FINALIZADA', count(*) FILTER (WHERE s.status = 'FINALIZADA')
  )
    INTO v_contadores
    FROM public.ps_solicitacoes AS s
   WHERE public.ps_eh_usuario();

  RETURN jsonb_build_object(
    'registros', v_registros,
    'total', v_total,
    'limite', v_limit,
    'offset', v_offset,
    'contadores', v_contadores
  );
END;
$$;

REVOKE ALL ON FUNCTION public.ps_pesquisar_solicitacoes_com_material_localizador(integer, integer, text, text[], text, text[], text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ps_pesquisar_solicitacoes_com_material_localizador(integer, integer, text, text[], text, text[], text)
  TO authenticated;

COMMIT;
