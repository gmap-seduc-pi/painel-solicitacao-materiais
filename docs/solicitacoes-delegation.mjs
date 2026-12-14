function requireClient(client) {
  if (!client || typeof client.rpc !== 'function') {
    throw new TypeError('Um cliente Supabase válido é necessário para delegar solicitações.');
  }
}

function requireSolicitationIds(ids) {
  if (!Array.isArray(ids) || ids.length === 0) {
    throw new TypeError('solicitationIds deve ser um array não vazio.');
  }
  const normalized = ids.map((value) => Number(String(value ?? '').trim()));
  if (normalized.some((value) => !Number.isInteger(value) || value <= 0)) {
    throw new TypeError('Cada solicitação deve possuir um ID inteiro positivo.');
  }
  return [...new Set(normalized)];
}

export function createSolicitacoesDelegation(client) {
  requireClient(client);
  return Object.freeze({
    listTargets() {
      return client.rpc('ps_listar_delegados_n2');
    },

    delegate({ solicitationIds, delegatedTo } = {}) {
      if (!delegatedTo) throw new TypeError('delegatedTo é obrigatório.');
      return client.rpc('ps_delegar_solicitacoes_lote', {
        p_solicitacao_ids: requireSolicitationIds(solicitationIds),
        p_delegado_para: delegatedTo,
      });
    },
  });
}
