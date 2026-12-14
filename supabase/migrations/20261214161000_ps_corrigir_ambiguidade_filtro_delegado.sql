-- Corrige a sobreposição entre as assinaturas antiga e nova do filtro de solicitações.
-- Aplicar somente no projeto autorizado yalowuzaeppcthxdvjgv.

BEGIN;

DROP FUNCTION IF EXISTS public.ps_pesquisar_solicitacoes_com_material_localizador(
  integer, integer, text, text[], text, text[], text
);

COMMIT;
