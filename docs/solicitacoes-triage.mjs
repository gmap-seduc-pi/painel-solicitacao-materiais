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

    complete({ solicitationId, payload, observation = null } = {}) {
      return client.rpc('ps_completar_triagem', {
        p_solicitacao_id: requireSolicitationId(solicitationId, 'solicitationId'),
        p_payload: payload,
        p_observacao: observation,
      });
    },
  });
}
