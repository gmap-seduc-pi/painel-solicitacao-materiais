-- Painel de Solicitações GMAP — Auth, perfis e auditoria locais
-- Projeto autorizado: yalowuzaeppcthxdvjgv.
-- Não alterar o Shared Kernel cadastros-gmap nem o Painel O.S.

BEGIN;

CREATE TABLE public.ps_perfis (
    user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email text NOT NULL,
    nome text,
    perfil text CHECK (perfil IS NULL OR perfil IN ('N1', 'N2', 'N3', 'APROV', 'MASTER')),
    situacao text NOT NULL DEFAULT 'pendente'
      CHECK (situacao IN ('pendente', 'aprovado', 'recusado', 'bloqueado')),
    criado_em timestamptz NOT NULL DEFAULT now(),
    decidido_por uuid,
    decidido_em timestamptz,
    atualizado_em timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.ps_perfis_log (
    id bigserial PRIMARY KEY,
    registrado_em timestamptz NOT NULL DEFAULT now(),
    feito_por uuid,
    usuario uuid NOT NULL,
    acao text NOT NULL,
    detalhe text
);

CREATE TABLE public.ps_acessos (
    id bigserial PRIMARY KEY,
    user_id uuid NOT NULL,
    acessado_em timestamptz NOT NULL DEFAULT now(),
    agente text
);

CREATE TABLE public.ps_auditoria (
    id bigserial PRIMARY KEY,
    em timestamptz NOT NULL DEFAULT now(),
    tabela text NOT NULL,
    registro text NOT NULL,
    pai text,
    operacao text NOT NULL CHECK (operacao IN ('inclusao', 'alteracao', 'exclusao')),
    campos text[],
    antes jsonb,
    depois jsonb,
    usuario_id uuid,
    usuario_nome text,
    origem text NOT NULL
);

CREATE INDEX ps_perfis_situacao_idx ON public.ps_perfis(situacao, perfil);
CREATE INDEX ps_perfis_log_usuario_idx ON public.ps_perfis_log(usuario, registrado_em DESC);
CREATE INDEX ps_acessos_user_idx ON public.ps_acessos(user_id, acessado_em DESC);
CREATE INDEX ps_auditoria_registro_idx ON public.ps_auditoria(tabela, registro, em DESC);
CREATE INDEX ps_auditoria_em_idx ON public.ps_auditoria(em DESC);

-- Referências de atores pertencem ao Auth local do Painel de Solicitações.
ALTER TABLE public.ps_solicitacoes
  ADD CONSTRAINT ps_solicitacoes_criado_por_fkey
    FOREIGN KEY (criado_por) REFERENCES public.ps_perfis(user_id) ON DELETE SET NULL,
  ADD CONSTRAINT ps_solicitacoes_aprovado_por_fkey
    FOREIGN KEY (aprovado_por) REFERENCES public.ps_perfis(user_id) ON DELETE SET NULL,
  ADD CONSTRAINT ps_solicitacoes_responsavel_por_fkey
    FOREIGN KEY (responsavel_por) REFERENCES public.ps_perfis(user_id) ON DELETE SET NULL,
  ADD CONSTRAINT ps_solicitacoes_delegado_para_fkey
    FOREIGN KEY (delegado_para) REFERENCES public.ps_perfis(user_id) ON DELETE SET NULL,
  ADD CONSTRAINT ps_solicitacoes_executado_por_fkey
    FOREIGN KEY (executado_por) REFERENCES public.ps_perfis(user_id) ON DELETE SET NULL,
  ADD CONSTRAINT ps_solicitacoes_finalizada_por_fkey
    FOREIGN KEY (finalizada_por) REFERENCES public.ps_perfis(user_id) ON DELETE SET NULL;

CREATE OR REPLACE FUNCTION public.ps_meu_perfil()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT perfil
  FROM public.ps_perfis
  WHERE user_id = auth.uid() AND situacao = 'aprovado'
$$;

CREATE OR REPLACE FUNCTION public.ps_eh_usuario()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.ps_meu_perfil() IS NOT NULL
$$;

CREATE OR REPLACE FUNCTION public.ps_eh_master()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.ps_meu_perfil() = 'MASTER'
$$;

GRANT EXECUTE ON FUNCTION public.ps_meu_perfil(), public.ps_eh_usuario(), public.ps_eh_master()
  TO authenticated;

ALTER TABLE public.ps_perfis ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ps_perfis_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ps_acessos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ps_auditoria ENABLE ROW LEVEL SECURITY;

CREATE POLICY ps_perfis_leitura ON public.ps_perfis
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.ps_eh_master());

CREATE POLICY ps_perfis_log_leitura ON public.ps_perfis_log
  FOR SELECT TO authenticated
  USING (public.ps_eh_master());

CREATE POLICY ps_acessos_insercao ON public.ps_acessos
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND public.ps_eh_usuario());

CREATE POLICY ps_acessos_leitura ON public.ps_acessos
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.ps_eh_master());

CREATE POLICY ps_auditoria_leitura ON public.ps_auditoria
  FOR SELECT TO authenticated
  USING (public.ps_eh_master());

REVOKE ALL ON TABLE public.ps_perfis, public.ps_perfis_log, public.ps_acessos, public.ps_auditoria
  FROM anon, authenticated;
GRANT SELECT ON public.ps_perfis TO authenticated;
GRANT SELECT ON public.ps_perfis_log TO authenticated;
GRANT SELECT, INSERT ON public.ps_acessos TO authenticated;
GRANT SELECT ON public.ps_auditoria TO authenticated;
GRANT USAGE, SELECT ON SEQUENCE public.ps_acessos_id_seq TO authenticated;

CREATE OR REPLACE FUNCTION public.ps_novo_usuario()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  metadata jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
BEGIN
  IF metadata->>'origem' IS DISTINCT FROM 'painel-solicitacao-materiais' THEN
    RETURN new;
  END IF;

  INSERT INTO public.ps_perfis (user_id, email, nome)
  VALUES (new.id, new.email, nullif(trim(metadata->>'nome'), ''))
  ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO public.ps_perfis_log (feito_por, usuario, acao, detalhe)
  VALUES (new.id, new.id, 'solicitou', 'Cadastro local pendente de aprovação');
  RETURN new;
END;
$$;

DROP TRIGGER IF EXISTS ps_ao_criar_usuario ON auth.users;
CREATE TRIGGER ps_ao_criar_usuario
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.ps_novo_usuario();

REVOKE ALL ON FUNCTION public.ps_novo_usuario() FROM public, anon, authenticated;
GRANT USAGE, SELECT ON SEQUENCE public.ps_perfis_log_id_seq TO authenticated;

COMMIT;
