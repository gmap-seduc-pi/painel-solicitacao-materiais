-- Painel de Solicitações GMAP — ID incremental e identificação legada.
-- Escopo: somente o Supabase próprio yalowuzaeppcthxdvjgv.
-- Esta migration exige que as tabelas estejam vazias: os IDs técnicos mudam
-- de UUID para BIGINT e os IDs legados passam a ser texto com prefixo '#'.

BEGIN;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.ps_solicitacoes)
     OR EXISTS (SELECT 1 FROM public.ps_itens_solicitacao) THEN
    RAISE EXCEPTION 'As tabelas de solicitações precisam estar vazias para alterar o tipo de ps_solicitacoes.id.'
      USING ERRCODE = '55006';
  END IF;
END;
$$;

ALTER TABLE public.ps_itens_solicitacao
  DROP CONSTRAINT IF EXISTS ps_itens_solicitacao_solicitacao_id_fkey;

ALTER TABLE public.ps_solicitacoes
  DROP CONSTRAINT IF EXISTS ps_solicitacoes_pkey;

ALTER TABLE public.ps_solicitacoes
  DROP COLUMN IF EXISTS codigo;

ALTER TABLE public.ps_solicitacoes
  ALTER COLUMN id DROP DEFAULT,
  ALTER COLUMN id TYPE bigint USING NULL::bigint,
  ALTER COLUMN legado_id TYPE text
    USING CASE
      WHEN legado_id IS NULL THEN NULL
      ELSE '#' || legado_id::text
    END;

ALTER TABLE public.ps_itens_solicitacao
  ALTER COLUMN solicitacao_id TYPE bigint USING NULL::bigint;

CREATE SEQUENCE IF NOT EXISTS public.ps_solicitacoes_id_seq;

ALTER SEQUENCE public.ps_solicitacoes_id_seq RESTART WITH 1;

ALTER TABLE public.ps_solicitacoes
  ALTER COLUMN id SET DEFAULT nextval('public.ps_solicitacoes_id_seq'::regclass);

ALTER SEQUENCE public.ps_solicitacoes_id_seq
  OWNED BY public.ps_solicitacoes.id;

ALTER TABLE public.ps_solicitacoes
  ADD CONSTRAINT ps_solicitacoes_pkey PRIMARY KEY (id);

ALTER TABLE public.ps_itens_solicitacao
  ADD CONSTRAINT ps_itens_solicitacao_solicitacao_id_fkey
  FOREIGN KEY (solicitacao_id)
  REFERENCES public.ps_solicitacoes(id)
  ON DELETE RESTRICT;

ALTER TABLE public.ps_solicitacoes
  ADD CONSTRAINT ps_solicitacoes_legado_id_format_check
  CHECK (legado_id IS NULL OR legado_id ~ '^#[0-9]+$');

-- Atualiza as RPCs existentes sem duplicar suas regras de negócio: somente o
-- parâmetro da solicitação muda de UUID para BIGINT.
DO $migrate$
DECLARE
  r record;
  v_definition text;
BEGIN
  FOR r IN
    SELECT p.oid,
           p.proname,
           pg_get_function_identity_arguments(p.oid) AS identity_args
      FROM pg_proc AS p
      JOIN pg_namespace AS n ON n.oid = p.pronamespace
     WHERE n.nspname = 'public'
       AND p.proname IN (
         'ps_aprovar_solicitacao',
         'ps_despachar_solicitacao',
         'ps_finalizar_solicitacao',
         'ps_detalhe_solicitacao',
         'ps_detalhe_minhas_solicitacoes',
         'ps_completar_triagem'
       )
       AND p.proargtypes[0] = 'uuid'::regtype::oid
  LOOP
    v_definition := pg_get_functiondef(r.oid);
    v_definition := regexp_replace(
      v_definition,
      'p_solicitacao_id[[:space:]]+uuid',
      'p_solicitacao_id bigint',
      'g'
    );
    IF r.proname IN ('ps_aprovar_solicitacao', 'ps_completar_triagem') THEN
      v_definition := replace(v_definition, 'uuid, jsonb, text', 'bigint, jsonb, text');
    ELSIF r.proname IN ('ps_despachar_solicitacao', 'ps_finalizar_solicitacao') THEN
      v_definition := replace(v_definition, 'uuid, text', 'bigint, text');
    ELSE
      v_definition := replace(v_definition, 'uuid)', 'bigint)');
    END IF;

    IF position('bigint' IN lower(v_definition)) = 0 THEN
      RAISE EXCEPTION 'Não foi possível converter a assinatura da função %.', r.oid::regprocedure
        USING ERRCODE = '55000';
    END IF;

    EXECUTE v_definition;

    IF NOT EXISTS (
      SELECT 1
        FROM pg_proc AS p
        JOIN pg_namespace AS n ON n.oid = p.pronamespace
       WHERE n.nspname = 'public'
         AND p.proname = r.proname
         AND p.proargtypes[0] = 'bigint'::regtype::oid
    ) THEN
      RAISE EXCEPTION 'A nova assinatura BIGINT da função % não foi criada.', r.proname
        USING ERRCODE = '55000';
    END IF;

    EXECUTE format('DROP FUNCTION public.%I(%s)', r.proname, r.identity_args);
  END LOOP;
END;
$migrate$;

-- Permite que o fluxo de criação continue aceitando explicitamente um ID,
-- agora numérico; o frontend nativo não envia esse campo e usa a sequence.
DO $migrate$
DECLARE
  v_definition text;
BEGIN
  SELECT pg_get_functiondef(p.oid)
    INTO v_definition
    FROM pg_proc AS p
    JOIN pg_namespace AS n ON n.oid = p.pronamespace
   WHERE n.nspname = 'public'
     AND p.proname = 'ps_criar_solicitacao'
     AND pg_get_function_identity_arguments(p.oid) = 'jsonb';

  IF v_definition IS NOT NULL THEN
    v_definition := replace(v_definition, 'v_solicitacao_id uuid;', 'v_solicitacao_id bigint;');
    v_definition := replace(
      v_definition,
      $$NULLIF(trim(p_payload->>'solicitacao_id'), '')::uuid$$,
      $$NULLIF(trim(p_payload->>'solicitacao_id'), '')::bigint$$
    );
    EXECUTE v_definition;
  END IF;
END;
$migrate$;

-- O filtro por código pesquisa a chave incremental e o identificador legado.
DO $migrate$
DECLARE
  r record;
  v_definition text;
BEGIN
  FOR r IN
    SELECT p.oid
      FROM pg_proc AS p
      JOIN pg_namespace AS n ON n.oid = p.pronamespace
     WHERE n.nspname = 'public'
       AND p.proname IN (
         'ps_pesquisar_solicitacoes',
         'ps_pesquisar_solicitacoes_com_material',
         'ps_pesquisar_solicitacoes_com_material_localizador'
       )
  LOOP
    v_definition := pg_get_functiondef(r.oid);
    v_definition := replace(
      v_definition,
      $$s.codigo ILIKE '%' || v_codigo || '%'$$,
      $$s.id::text ILIKE '%' || v_codigo || '%' OR s.legado_id ILIKE '%' || v_codigo || '%'$$
    );
    IF position('s.codigo' IN v_definition) > 0 THEN
      RAISE EXCEPTION 'Não foi possível atualizar a pesquisa de código da função %.', r.oid::regprocedure
        USING ERRCODE = '55000';
    END IF;
    EXECUTE v_definition;
  END LOOP;
END;
$migrate$;

-- Criação com ID gerado no banco e upload posterior de provas visuais.
CREATE OR REPLACE FUNCTION public.ps_anexar_provas_solicitacao(
  p_solicitacao_id bigint,
  p_itens jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_perfil public.ps_perfis;
  v_solicitacao public.ps_solicitacoes;
  v_item jsonb;
  v_item_id uuid;
  v_provas jsonb;
  v_itens jsonb;
BEGIN
  SELECT * INTO v_perfil
    FROM public.ps_perfis
   WHERE user_id = auth.uid()
     AND situacao = 'aprovado';

  IF NOT FOUND OR v_perfil.perfil NOT IN ('N1', 'N2') THEN
    RAISE EXCEPTION 'Somente N1 ou N2 pode anexar provas na criação'
      USING ERRCODE = '42501';
  END IF;

  SELECT s.* INTO v_solicitacao
    FROM public.ps_solicitacoes AS s
   WHERE s.id = p_solicitacao_id
     AND s.criado_por = auth.uid()
     AND s.status = 'NOVA'
   FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Solicitação não encontrada ou não autorizada para anexar provas'
      USING ERRCODE = '42501';
  END IF;

  IF p_itens IS NULL OR jsonb_typeof(p_itens) <> 'array' THEN
    RAISE EXCEPTION 'itens deve ser um array JSON'
      USING ERRCODE = '22023';
  END IF;

  FOR v_item IN SELECT value FROM jsonb_array_elements(p_itens) LOOP
    v_item_id := NULLIF(trim(v_item->>'item_id'), '')::uuid;
    v_provas := COALESCE(v_item->'provas_visuais', '[]'::jsonb);

    IF v_item_id IS NULL OR jsonb_typeof(v_provas) <> 'array' THEN
      RAISE EXCEPTION 'Cada anexo deve possuir item_id e provas_visuais'
        USING ERRCODE = '22023';
    END IF;

    IF NOT EXISTS (
      SELECT 1
        FROM public.ps_itens_solicitacao AS i
       WHERE i.id = v_item_id
         AND i.solicitacao_id = p_solicitacao_id
    ) THEN
      RAISE EXCEPTION 'Item não pertence à solicitação'
        USING ERRCODE = '42501';
    END IF;

    IF EXISTS (
      SELECT 1
        FROM jsonb_array_elements(v_provas) AS prova
       WHERE jsonb_typeof(prova) <> 'object'
          OR prova->>'bucket' <> 'ps-provas'
          OR NULLIF(prova->>'path', '') IS NULL
          OR (prova->>'path') !~ ('^solicitacoes/' || auth.uid()::text || '/' || p_solicitacao_id::text || '/' || v_item_id::text || '/')
    ) THEN
      RAISE EXCEPTION 'Referência de prova visual inválida'
        USING ERRCODE = '22023';
    END IF;

    UPDATE public.ps_itens_solicitacao
       SET provas_visuais = v_provas
     WHERE id = v_item_id
       AND solicitacao_id = p_solicitacao_id;
  END LOOP;

  SELECT COALESCE(jsonb_agg(to_jsonb(i) ORDER BY i.id), '[]'::jsonb)
    INTO v_itens
    FROM public.ps_itens_solicitacao AS i
   WHERE i.solicitacao_id = p_solicitacao_id;

  RETURN jsonb_build_object(
    'solicitacao', to_jsonb(v_solicitacao),
    'itens', v_itens
  );
END;
$$;

REVOKE ALL ON FUNCTION public.ps_anexar_provas_solicitacao(bigint, jsonb)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ps_anexar_provas_solicitacao(bigint, jsonb)
  TO authenticated;

REVOKE ALL ON FUNCTION public.ps_aprovar_solicitacao(bigint, jsonb, text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ps_aprovar_solicitacao(bigint, jsonb, text)
  TO authenticated;

REVOKE ALL ON FUNCTION public.ps_despachar_solicitacao(bigint, text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ps_despachar_solicitacao(bigint, text)
  TO authenticated;

REVOKE ALL ON FUNCTION public.ps_finalizar_solicitacao(bigint, text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ps_finalizar_solicitacao(bigint, text)
  TO authenticated;

REVOKE ALL ON FUNCTION public.ps_detalhe_solicitacao(bigint)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ps_detalhe_solicitacao(bigint)
  TO authenticated;

REVOKE ALL ON FUNCTION public.ps_detalhe_minhas_solicitacoes(bigint)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ps_detalhe_minhas_solicitacoes(bigint)
  TO authenticated;

REVOKE ALL ON FUNCTION public.ps_completar_triagem(bigint, jsonb, text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ps_completar_triagem(bigint, jsonb, text)
  TO authenticated;

COMMIT;
