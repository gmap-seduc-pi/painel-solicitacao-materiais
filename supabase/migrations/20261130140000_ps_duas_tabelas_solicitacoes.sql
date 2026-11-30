-- Painel de Solicitações GMAP — migration inicial do domínio
-- Fonte normativa: docs/specs/SPEC_MODELO_DADOS_SOLICITACOES_GMAP_v1.2.md
-- Aplicar somente no projeto autorizado yalowuzaeppcthxdvjgv.
-- Nunca aplicar no Shared Kernel cadastros-gmap ou no domínio de O.S.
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
    status text NOT NULL CHECK (status IN (
      'TRIAGEM', 'NOVA', 'ANALISADA', 'DESPACHADA', 'FINALIZADA'
    )),

    motivo_solicitacao text NOT NULL CHECK (motivo_solicitacao IN (
      'Adequação/Ampliação de Entidade',
      'Atender Denúncia',
      'Atender Necessidade',
      'Determinação Superior',
      'Furto',
      'Inauguração de Entidade',
      'Substituição Patrimonial'
    )),
    ambiente text NOT NULL CHECK (ambiente IN (
      'Administrativo',
      'Área de Convivência',
      'Área Poliesportiva',
      'Auditório',
      'Biblioteca',
      'Cozinha',
      'Dormitório',
      'Laboratório de Ciências',
      'Laboratório de Enfermagem',
      'Laboratório de Informática',
      'Laboratório de Matemática',
      'Laboratório de Robótica',
      'Laboratório Outros',
      'Pátio',
      'Refeitório',
      'Sala AEE',
      'Sala de Aula',
      'Sala de Descanso',
      'Sala Mediação Tecnológica',
      'Sala Professores',
      'Saúde Digital',
      'Vestiário'
    )),

    localizadores jsonb NOT NULL DEFAULT '[]'::jsonb
       CHECK (jsonb_typeof(localizadores) = 'array'),

    observacao_n1 text,
    observacao_aprov text,
    observacao_n2 text,
    observacao_n3 text,

    criado_por uuid,
    aprovado_por uuid,
    responsavel_por uuid,
    delegado_para uuid,
    executado_por uuid,
    finalizada_por uuid,

    criado_em timestamptz NOT NULL DEFAULT now(),
    aprovado_em timestamptz,
    executado_em timestamptz,
    finalizado_em timestamptz,
    atualizado_em timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.ps_itens_solicitacao (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    solicitacao_id uuid NOT NULL
      REFERENCES public.ps_solicitacoes(id) ON DELETE RESTRICT,

    material_ref text NOT NULL CHECK (btrim(material_ref) <> ''),
    material_descricao_snapshot text,
    prioridade text CHECK (
      prioridade IS NULL OR prioridade IN ('CRITICA', 'ALTA', 'MEDIA', 'BAIXA')
    ),
    observacao_material text,

    quantidade_solicitada numeric(14,3) NOT NULL
      CHECK (quantidade_solicitada > 0),
    quantidade_liberada numeric(14,3)
      CHECK (quantidade_liberada IS NULL OR quantidade_liberada >= 0),

    provas_visuais jsonb NOT NULL DEFAULT '[]'::jsonb
      CHECK (jsonb_typeof(provas_visuais) = 'array'),
    justificativa_liberacao text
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

-- RLS fechada por padrão. Policies só entram após validar Auth/RBAC no projeto.
ALTER TABLE public.ps_solicitacoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ps_itens_solicitacao ENABLE ROW LEVEL SECURITY;

-- Fechamento explícito para os papéis de cliente enquanto o RBAC de Solicitações
-- não estiver definido. O service_role/admin continua fora deste escopo.
REVOKE ALL ON TABLE public.ps_solicitacoes FROM anon, authenticated;
REVOKE ALL ON TABLE public.ps_itens_solicitacao FROM anon, authenticated;

-- Não definir policies permissivas nem conceder acesso ao papel anon/authenticated.
-- RPC/gateway, validação de transições e auditoria ficam para slices seguintes.

COMMIT;

-- Verificação somente leitura, após instalação autorizada:
-- SELECT schemaname, tablename, rowsecurity FROM pg_tables
-- WHERE schemaname = 'public'
--   AND tablename IN ('ps_solicitacoes', 'ps_itens_solicitacao');
-- SELECT tablename, policyname, roles, cmd FROM pg_policies
-- WHERE schemaname = 'public'
--   AND tablename IN ('ps_solicitacoes', 'ps_itens_solicitacao');
