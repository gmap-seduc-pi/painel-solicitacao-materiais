export function createSolicitacoesWriter(client) {
  if (!client || typeof client.rpc !== 'function') {
    throw new TypeError('Um cliente Supabase válido é necessário para criar solicitações.');
  }

  return Object.freeze({
    create(payload) {
      if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
        throw new TypeError('O payload da solicitação deve ser um objeto.');
      }
      return client.rpc('ps_criar_solicitacao', { p_payload: payload });
    },

    createBulk(payload) {
      if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
        throw new TypeError('O payload das solicitações em lote deve ser um objeto.');
      }
      return client.rpc('ps_criar_solicitacoes_lote', { p_payload: payload });
    },

    update({ solicitationId, payload, expectedStatus } = {}) {
      if (!solicitationId) throw new TypeError('solicitationId é obrigatório.');
      if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
        throw new TypeError('O payload da edição deve ser um objeto.');
      }
      return client.rpc('ps_editar_solicitacao', {
        p_solicitacao_id: solicitationId,
        p_payload: payload,
        p_status_esperado: expectedStatus,
      });
    },

    attachProofs({ solicitationId, items } = {}) {
      if (!solicitationId) throw new TypeError('solicitationId é obrigatório.');
      if (!Array.isArray(items)) throw new TypeError('items deve ser um array.');
      return client.rpc('ps_anexar_provas_solicitacao', {
        p_solicitacao_id: solicitationId,
        p_itens: items,
      });
    },
  });
}
