import { validarSolicitacaoCompleta } from './solicitacao-form.mjs';

export function createSolicitacoesCreation({ gateway, writer } = {}) {
  if (!gateway || typeof gateway.getEntity !== 'function' || typeof gateway.getMaterial !== 'function') {
    throw new TypeError('Um gateway de catálogos com resolução canônica é necessário.');
  }
  if (!writer || typeof writer.create !== 'function') {
    throw new TypeError('Um writer local de solicitações é necessário.');
  }

  return Object.freeze({
    async create(input) {
      const payload = validarSolicitacaoCompleta(input);
      const entity = await gateway.getEntity(payload.entidade_ref);
      if (!entity) throw new Error('A Entidade não foi encontrada no cadastro canônico.');

      const materials = await Promise.all(
        payload.itens.map((item) => gateway.getMaterial(item.material_ref)),
      );
      if (materials.some((material) => !material)) {
        throw new Error('Um ou mais Materiais não foram encontrados no cadastro canônico.');
      }

      return writer.create(payload);
    },
  });
}
