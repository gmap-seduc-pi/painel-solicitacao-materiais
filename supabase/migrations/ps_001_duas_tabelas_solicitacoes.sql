-- Painel de Solicitações GMAP — preparação local da migration ps_001
-- Fonte normativa: docs/specs/SPEC_MODELO_DADOS_SOLICITACOES_GMAP_v1.2.md
-- NÃO EXECUTAR AUTOMATICAMENTE. Não aplicar em produção sem validação dos dois
-- projetos Supabase, integrações, autorização e revisão explícita.
--
-- Escopo deliberadamente limitado a duas tabelas locais:
--   public.ps_solicitacoes
--   public.ps_itens_solicitacao
-- O Shared Kernel cadastros-gmap é a fonte canônica de Entidades, Materiais e
-- Usuários. Os identificadores externos devem ser os IDs canônicos das views
-- public.v_entidades/public.v_materiais e de public.perfis quando aplicável.
-- Esta migration não altera o Shared Kernel nem cria cadastros duplicados.
-- Projeto autorizado de persistência: yalowuzaeppcthxdvjgv.
-- A escrita permanece restrita às duas tabelas desta migration.

BEGIN;

CREATE TABLE public.ps_solicitacoes (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    legado_id bigint UNIQUE,
    codigo text UNIQUE,

    entidade_ref text NOT NULL CHECK (btrim(entidade_ref) <> ''),
    entidade_nome_snapshot text,
    status text NOT NULL CHECK (status IN (
      'TRIAGEM', 'NOVA', 'ANALISADA', 'DESPACHADA', 'FINALIZADA'
    )),

    localizadores jsonb NOT NULL DEFAULT '[]'::jsonb
       CHECK (jsonb_typeof(localizadores) = 'array'),

    observacao_n1 text,
    observacao_aprov text,
    observacao_n2 text,
    observacao_n3 text,

    criado_por_ref text,
    aprovado_por_ref text,
    responsavel_por_ref text,
    delegado_para_ref text,
    executado_por_ref text,
    finalizado_por_ref text,
    ultima_atualizacao_por_ref text,
    ultima_atualizacao_por_nome text,

    criado_em timestamptz NOT NULL DEFAULT now(),
    aprovado_em timestamptz,
    executado_em timestamptz,
    finalizado_em timestamptz,
    atualizado_em timestamptz NOT NULL DEFAULT now(),

    finalizacao_modo text CHECK (
      finalizacao_modo IS NULL OR
      finalizacao_modo IN ('MANUAL', 'AUTOMATICA_REJEICAO_TOTAL')
    ),

    versao integer NOT NULL DEFAULT 1 CHECK (versao >= 1),
    historico jsonb NOT NULL DEFAULT '[]'::jsonb
       CHECK (jsonb_typeof(historico) = 'array'),
    legado_metadados jsonb NOT NULL DEFAULT '{}'::jsonb
       CHECK (jsonb_typeof(legado_metadados) = 'object')
);

CREATE TABLE public.ps_itens_solicitacao (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    legado_id bigint UNIQUE,
    solicitacao_id uuid NOT NULL
      REFERENCES public.ps_solicitacoes(id) ON DELETE RESTRICT,

    material_ref text NOT NULL CHECK (btrim(material_ref) <> ''),
    material_descricao_snapshot text,
    prioridade text CHECK (
      prioridade IS NULL OR prioridade IN ('CRITICA', 'ALTA', 'MEDIA', 'BAIXA')
    ),
    ambiente text,
    motivo_solicitacao text,
    observacao_material text,

    quantidade_solicitada numeric(14,3) NOT NULL
      CHECK (quantidade_solicitada > 0),
    quantidade_liberada numeric(14,3)
      CHECK (quantidade_liberada IS NULL OR quantidade_liberada >= 0),

    provas_visuais jsonb NOT NULL DEFAULT '[]'::jsonb
      CHECK (jsonb_typeof(provas_visuais) = 'array'),
    decidido_por_ref text,
    decidido_em timestamptz,
    justificativa_liberacao text,

    criado_em timestamptz NOT NULL DEFAULT now(),
    atualizado_em timestamptz NOT NULL DEFAULT now(),
    versao integer NOT NULL DEFAULT 1 CHECK (versao >= 1),
    historico jsonb NOT NULL DEFAULT '[]'::jsonb
      CHECK (jsonb_typeof(historico) = 'array'),
    legado_metadados jsonb NOT NULL DEFAULT '{}'::jsonb
      CHECK (jsonb_typeof(legado_metadados) = 'object')
);

-- Índices apenas nas duas tabelas recém-criadas.
CREATE INDEX ps_solicitacoes_entidade_status_idx
    ON public.ps_solicitacoes(entidade_ref, status);
CREATE INDEX ps_solicitacoes_status_criado_idx
    ON public.ps_solicitacoes(status, criado_em DESC);
CREATE INDEX ps_solicitacoes_localizadores_gin_idx
    ON public.ps_solicitacoes USING gin (localizadores jsonb_path_ops);
CREATE INDEX ps_itens_solicitacao_pai_idx
    ON public.ps_itens_solicitacao(solicitacao_id);
CREATE INDEX ps_itens_solicitacao_material_idx
    ON public.ps_itens_solicitacao(material_ref);

-- RLS fechada por padrão. Policies só entram após validar Auth/RBAC no projeto único.
ALTER TABLE public.ps_solicitacoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ps_itens_solicitacao ENABLE ROW LEVEL SECURITY;

-- Fechamento explícito para os papéis de cliente enquanto o RBAC de Solicitações
-- não estiver definido. O service_role/admin continua fora deste escopo.
REVOKE ALL ON TABLE public.ps_solicitacoes FROM anon, authenticated;
REVOKE ALL ON TABLE public.ps_itens_solicitacao FROM anon, authenticated;

-- Não definir policies permissivas nem conceder acesso ao papel anon/authenticated.
-- Não realizar INSERT/UPDATE direto no navegador. RPC/gateway, validação de
-- transições, integridade dos JSONB e auditoria ficam para slices seguintes.

COMMIT;

-- Verificação somente leitura, após instalação autorizada:
-- SELECT schemaname, tablename, rowsecurity FROM pg_tables
-- WHERE schemaname = 'public'
--   AND tablename IN ('ps_solicitacoes', 'ps_itens_solicitacao');
-- SELECT tablename, policyname, roles, cmd FROM pg_policies
-- WHERE schemaname = 'public'
--   AND tablename IN ('ps_solicitacoes', 'ps_itens_solicitacao');
