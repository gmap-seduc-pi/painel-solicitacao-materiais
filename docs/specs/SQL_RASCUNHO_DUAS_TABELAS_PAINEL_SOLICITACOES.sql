-- SPEC v1.2 / PAINEL DE SOLICITACOES GMAP
-- OBSOLETO: o contrato executável atual é cabeçalho + N itens, definido por
-- 20261204130000_ps_cabecalho_itens_solicitacao.sql. Não usar este rascunho
-- para aplicar schema; ele é mantido apenas como histórico de discussão.
-- RASCUNHO PARA REVISÃO - NÃO EXECUTAR EM PRODUÇÃO SEM VALIDAÇÃO.
-- RESTRIÇÃO: somente duas tabelas de negócio, no Supabase DO PROPRIETÁRIO.
-- Identificadores de Entidades e Materiais são os IDs canônicos TEXT do
-- Shared Kernel cadastros-gmap; referências de Usuários usam UUID quando aplicável.
-- A migração NÃO cria nem altera cadastros do Shared Kernel nem tabelas auxiliares ps_*.
-- RLS deliberadamente FECHADA: sem policies de acesso do frontend até que Auth/RBAC
-- até que a integração com cadastros-gmap e a fonte de papéis N1/N2/N3 sejam validadas.

BEGIN;

CREATE SEQUENCE public.ps_solicitacoes_id_seq;

CREATE TABLE public.ps_solicitacoes (
    id bigint PRIMARY KEY DEFAULT nextval('public.ps_solicitacoes_id_seq'),
    legado_id text UNIQUE,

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
    solicitacao_id bigint NOT NULL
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

-- Índices APENAS nas duas tabelas recém-criadas.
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

ALTER TABLE public.ps_solicitacoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ps_itens_solicitacao ENABLE ROW LEVEL SECURITY;

-- Não definir políticas permissivas nem conceder acesso ao papel anon/authenticated.
-- Até a conclusão do desenho de autenticação/RBAC, o acesso à API de dados
-- permanece negado por RLS para clientes comuns. Chaves privilegiadas ficam
-- APENAS no backend, com verificação rigorosa de identidade e autorização.
-- Não realizar INSERT/UPDATE direto no navegador. RPC/gateway e validação de
-- transições, integridade dos JSONB e auditoria ficam para slice seguinte.

COMMIT;

-- Consulta de verificação SOMENTE LEITURA após a instalação em ambiente autorizado:
-- SELECT schemaname, tablename, rowsecurity FROM pg_tables
-- WHERE schemaname='public' AND tablename IN ('ps_solicitacoes','ps_itens_solicitacao');
-- SELECT tablename, policyname, roles, cmd FROM pg_policies
-- WHERE schemaname='public' AND tablename IN ('ps_solicitacoes','ps_itens_solicitacao');
-- O tratamento de JSONB (array com objetos válidos), mínimo de 1 item,
-- transições, papéis e garantia de histórico append-only exige validação transacional
-- adicional ainda NÃO IMPLEMENTADA neste rascunho. Não liberar para produção assim.
