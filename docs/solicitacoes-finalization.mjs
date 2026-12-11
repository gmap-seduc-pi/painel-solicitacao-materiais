function requireSolicitationId(value) {
  const normalized = String(value ?? '').trim();
  if (!/^[1-9]\d*$/.test(normalized)) throw new TypeError('solicitationId deve ser um inteiro positivo.');
  return Number(normalized);
}

export function createSolicitacoesFinalization(client) {
  if (!client || typeof client.rpc !== 'function') {
    throw new TypeError('Um cliente Supabase válido é necessário para finalizar solicitações.');
  }

  return Object.freeze({
    finalize({ solicitationId, observation = null }) {
      if (!solicitationId) throw new TypeError('solicitationId é obrigatório.');
      return client.rpc('ps_finalizar_solicitacao', {
        p_solicitacao_id: requireSolicitationId(solicitationId),
        p_observacao: observation,
      });
    },
  });
}
