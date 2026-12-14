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

    approveBulk({ requests, observation = null } = {}) {
      if (!Array.isArray(requests) || requests.length === 0) {
        throw new TypeError('requests deve ser um array não vazio.');
      }
      const normalized = requests.map((request) => ({
        solicitacao_id: requireSolicitationId(request?.solicitationId),
        decisoes: request?.decisions,
      }));
      if (normalized.some((request) => !Array.isArray(request.decisoes) || request.decisoes.length === 0)) {
        throw new TypeError('Cada solicitação deve possuir decisões para todos os itens.');
      }
      return client.rpc('ps_aprovar_solicitacoes_lote', {
        p_solicitacoes: normalized,
        p_observacao: observation,
      });
    },
  });
}
