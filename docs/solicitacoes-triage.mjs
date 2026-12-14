function requireClient(client) {
  if (!client || typeof client.rpc !== 'function') {
    throw new TypeError('Um cliente Supabase válido é necessário para operar triagens.');
  }
}

function requireSolicitationId(value, label) {
  const normalized = String(value ?? '').trim();
  if (!/^[1-9]\d*$/.test(normalized)) throw new TypeError(`${label} deve ser um inteiro positivo.`);
  return Number(normalized);
}

export function createSolicitacoesTriage(client) {
  requireClient(client);

  return Object.freeze({
    create(payload) {
      if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
        throw new TypeError('O payload da triagem deve ser um objeto.');
      }
      return client.rpc('ps_criar_triagem', { p_payload: payload });
    },

    createBulk({ entityRefs, materialRefs } = {}) {
      const normalizedEntityRefs = Array.isArray(entityRefs)
        ? [...new Set(entityRefs.map((value) => String(value).trim()).filter(Boolean))]
        : [];
      const normalizedMaterialRefs = Array.isArray(materialRefs)
        ? [...new Set(materialRefs.map((value) => String(value).trim()).filter(Boolean))]
        : [];
      if (normalizedEntityRefs.length === 0) {
        throw new TypeError('entityRefs deve ser um array não vazio.');
      }
      if (normalizedMaterialRefs.length === 0) {
        throw new TypeError('materialRefs deve ser um array não vazio.');
      }
      return client.rpc('ps_criar_triagens_lote', {
        p_payload: {
          entidade_refs: normalizedEntityRefs,
          material_refs: normalizedMaterialRefs,
        },
      });
    },

    complete({ solicitationId, payload, observation = null } = {}) {
      return client.rpc('ps_completar_triagem', {
        p_solicitacao_id: requireSolicitationId(solicitationId, 'solicitationId'),
        p_payload: payload,
        p_observacao: observation,
      });
    },
  });
}
