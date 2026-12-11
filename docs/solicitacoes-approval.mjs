function requireSolicitationId(value) {
  const normalized = String(value ?? '').trim();
  if (!/^[1-9]\d*$/.test(normalized)) throw new TypeError('solicitationId deve ser um inteiro positivo.');
  return Number(normalized);
}

export function createSolicitacoesApproval(client) {
  if (!client || typeof client.rpc !== 'function') {
    throw new TypeError('Um cliente Supabase válido é necessário para aprovar solicitações.');
  }

  return Object.freeze({
    approve({ solicitationId, decisions, observation = null }) {
      if (!solicitationId) throw new TypeError('solicitationId é obrigatório.');
      if (!Array.isArray(decisions) || decisions.length === 0) {
        throw new TypeError('decisions deve ser um array não vazio.');
      }
      return client.rpc('ps_aprovar_solicitacao', {
        p_solicitacao_id: requireSolicitationId(solicitationId),
        p_decisoes: decisions,
        p_observacao: observation,
      });
    },
  });
}
