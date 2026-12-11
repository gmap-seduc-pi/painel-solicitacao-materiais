import { validarSolicitacaoEdicao } from './solicitacao-form.mjs';

function requireDependencies({ gateway, writer } = {}) {
  if (!gateway || typeof gateway.getEntity !== 'function' || typeof gateway.getMaterial !== 'function') {
    throw new TypeError('Um gateway de catálogos com resolução canônica é necessário.');
  }
  if (!writer || typeof writer.update !== 'function') {
    throw new TypeError('Um writer local de solicitações com edição é necessário.');
  }
}

function requireSolicitationId(value) {
  const normalized = String(value ?? '').trim();
  if (!/^[1-9]\d*$/.test(normalized)) throw new TypeError('solicitationId deve ser um inteiro positivo.');
  return Number(normalized);
}

export function createSolicitacoesEdition(dependencies) {
  requireDependencies(dependencies);
  const { gateway, writer } = dependencies;

  return Object.freeze({
    update({ solicitationId, payload, expectedStatus } = {}) {
      const normalizedPayload = validarSolicitacaoEdicao({
        ...(payload || {}),
        solicitacaoId: solicitationId,
      });
      const status = String(expectedStatus ?? normalizedPayload.status).trim();
      if (!['TRIAGEM', 'NOVA'].includes(status)) {
        throw new TypeError('expectedStatus deve ser TRIAGEM ou NOVA.');
      }
      return Promise.all([
        gateway.getEntity(normalizedPayload.entidade_ref),
        ...normalizedPayload.itens.map((item) => gateway.getMaterial(item.material_ref)),
      ]).then(([entity, ...materials]) => {
        if (!entity) throw new Error('A Entidade não foi encontrada no cadastro canônico.');
        if (materials.some((material) => !material)) {
          throw new Error('Um ou mais Materiais não foram encontrados no cadastro canônico.');
        }
        return writer.update({
          solicitationId: requireSolicitationId(solicitationId),
          payload: normalizedPayload,
          expectedStatus: status,
        });
      });
    },
  });
}
