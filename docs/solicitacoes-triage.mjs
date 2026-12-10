function requireClient(client) {
  if (!client || typeof client.rpc !== 'function') {
    throw new TypeError('Um cliente Supabase válido é necessário para operar triagens.');
  }
}

function requireUuid(value, label) {
  const normalized = String(value || '').trim();
  if (!normalized) throw new TypeError(`${label} é obrigatório.`);
  return normalized;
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
        p_solicitacao_id: requireUuid(solicitationId, 'solicitationId'),
        p_payload: payload,
        p_observacao: observation,
      });
    },
  });
}
