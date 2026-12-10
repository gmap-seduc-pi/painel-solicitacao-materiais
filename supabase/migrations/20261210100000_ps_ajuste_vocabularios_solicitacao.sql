-- Painel de Solicitações GMAP — ajuste dos vocabulários do formulário.
-- Aplicar somente no projeto autorizado yalowuzaeppcthxdvjgv.
-- Não aplicar no cadastros-gmap nem no domínio de O.S.

BEGIN;

-- Converte os valores legados para o vocabulário vigente antes de recriar
-- as constraints do contrato atual (cabeçalho + itens).
ALTER TABLE public.ps_solicitacoes
  DROP CONSTRAINT IF EXISTS ps_solicitacoes_localizador_origem_check;

ALTER TABLE public.ps_itens_solicitacao
  DROP CONSTRAINT IF EXISTS ps_itens_solicitacao_motivo_check;

UPDATE public.ps_solicitacoes
   SET localizador_origem = 'GMAP'
 WHERE localizador_origem = 'DELIBERACAO';

UPDATE public.ps_itens_solicitacao
   SET motivo_solicitacao = 'Extravio/Furto'
 WHERE motivo_solicitacao = 'Furto';

ALTER TABLE public.ps_solicitacoes
  ADD CONSTRAINT ps_solicitacoes_localizador_origem_check
    CHECK (localizador_origem IS NULL OR localizador_origem IN (
      'REDMINE', 'SEI', 'GMAP', 'OUTRA'
    ));

ALTER TABLE public.ps_itens_solicitacao
  ADD CONSTRAINT ps_itens_solicitacao_motivo_check CHECK (motivo_solicitacao IN (
    'Adequação/Ampliação de Entidade',
    'Atender Denúncia',
    'Atender Necessidade',
    'Determinação Superior',
    'Extravio/Furto',
    'Inauguração de Entidade',
    'Substituição Patrimonial'
  ));

COMMIT;
