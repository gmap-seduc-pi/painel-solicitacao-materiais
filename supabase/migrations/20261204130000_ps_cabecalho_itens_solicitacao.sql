-- Reorganiza a fronteira entre o cabeçalho e os itens da Solicitação.
-- Aplicar somente no projeto autorizado yalowuzaeppcthxdvjgv.
-- Não altera cadastros-gmap nem o domínio de O.S.

BEGIN;

-- A versão anterior ainda não deve conter dados nativos. Se já houver dados,
-- interromper para que a migração histórica seja planejada sem perda.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.ps_solicitacoes LIMIT 1)
     OR EXISTS (SELECT 1 FROM public.ps_itens_solicitacao LIMIT 1) THEN
    RAISE EXCEPTION 'Migração interrompida: ps_solicitacoes/ps_itens_solicitacao já possuem dados; faça uma conversão controlada antes de alterar o contrato.';
  END IF;
END;
$$;

ALTER TABLE public.ps_solicitacoes
  ADD COLUMN localizador_origem text;

ALTER TABLE public.ps_itens_solicitacao
  ADD COLUMN motivo_solicitacao text,
  ADD COLUMN ambiente text,
  ADD COLUMN localizador_valor text;

DROP INDEX IF EXISTS public.ps_solicitacoes_localizadores_gin_idx;

ALTER TABLE public.ps_solicitacoes
  DROP COLUMN motivo_solicitacao,
  DROP COLUMN ambiente,
  DROP COLUMN localizadores;

ALTER TABLE public.ps_solicitacoes
  ADD CONSTRAINT ps_solicitacoes_localizador_origem_check
    CHECK (localizador_origem IS NULL OR localizador_origem IN (
      'REDMINE', 'SEI', 'GMAP', 'DELIBERACAO', 'OUTRA'
    ));

ALTER TABLE public.ps_itens_solicitacao
  ALTER COLUMN motivo_solicitacao SET NOT NULL,
  ALTER COLUMN ambiente SET NOT NULL;

ALTER TABLE public.ps_itens_solicitacao
  ADD CONSTRAINT ps_itens_solicitacao_motivo_check CHECK (motivo_solicitacao IN (
    'Adequação/Ampliação de Entidade',
    'Atender Denúncia',
    'Atender Necessidade',
    'Determinação Superior',
    'Furto',
    'Inauguração de Entidade',
    'Substituição Patrimonial'
  )),
  ADD CONSTRAINT ps_itens_solicitacao_ambiente_check CHECK (ambiente IN (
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
  ));

CREATE INDEX ps_solicitacoes_localizador_origem_idx
  ON public.ps_solicitacoes(localizador_origem);
CREATE INDEX ps_itens_solicitacao_localizador_valor_idx
  ON public.ps_itens_solicitacao(localizador_valor);

COMMIT;
