import { validarSolicitacaoCompleta } from './solicitacao-form.mjs';

function requireClient(value, label) {
  if (!value || typeof value !== 'object') throw new TypeError(`${label} é obrigatório.`);
}

export function createSolicitacoesBulkCreation({ gateway, writer } = {}) {
  requireClient(gateway, 'Um gateway de catálogos');
  if (typeof gateway.getEntity !== 'function' || typeof gateway.getMaterial !== 'function') {
    throw new TypeError('O gateway de catálogos deve resolver Entidades e Materiais.');
  }
  requireClient(writer, 'Um writer local');
  if (typeof writer.createBulk !== 'function') {
    throw new TypeError('O writer local deve criar solicitações em lote.');
  }

  return Object.freeze({
    async create({ localizadorOrigem, observacaoN1, entidades } = {}) {
      if (!Array.isArray(entidades) || entidades.length === 0) {
        throw new TypeError('Selecione ao menos uma Entidade.');
      }

      const payloads = entidades.map((entity) => validarSolicitacaoCompleta({
        entidadeRef: entity?.entidadeRef,
        localizadorOrigem,
        observacaoN1,
        itens: entity?.itens,
      }));

      const entityResults = await Promise.all(
        payloads.map((payload) => gateway.getEntity(payload.entidade_ref)),
      );
      if (entityResults.some((entity) => !entity)) {
        throw new Error('Uma ou mais Entidades não foram encontradas no cadastro canônico.');
      }

      const materialRefs = [...new Set(payloads.flatMap((payload) => payload.itens.map((item) => item.material_ref)))];
      const materialResults = await Promise.all(materialRefs.map((material) => gateway.getMaterial(material)));
      if (materialResults.some((material) => !material)) {
        throw new Error('Um ou mais Materiais não foram encontrados no cadastro canônico.');
      }

      return writer.createBulk({
        localizador_origem: payloads[0].localizador_origem,
        observacao_n1: payloads[0].observacao_n1,
        entidades: payloads.map((payload) => ({
          entidade_ref: payload.entidade_ref,
          itens: payload.itens,
        })),
      });
    },
  });
}
