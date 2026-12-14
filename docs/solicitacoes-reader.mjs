export const SOLICITACOES_LOCAL_CONTRACT = Object.freeze({
  profilesTable: 'ps_perfis',
  ids: Object.freeze({ user: 'user_id' }),
});

const PROFILE_COLUMNS = 'user_id,email,nome,perfil,situacao';
const PROFILE_ADMIN_COLUMNS = `${PROFILE_COLUMNS},criado_em,decidido_em,atualizado_em`;

function requireSolicitationId(value) {
  const normalized = String(value ?? '').trim();
  if (!/^[1-9]\d*$/.test(normalized)) throw new TypeError('solicitationId deve ser um inteiro positivo.');
  return Number(normalized);
}

export function createSolicitacoesReader(client) {
  if (!client || typeof client.from !== 'function') {
    throw new TypeError('Um cliente Supabase válido é necessário para ler o perfil local.');
  }

  return Object.freeze({
    getProfile(userId) {
      if (!userId) throw new TypeError('userId é obrigatório para consultar um perfil local.');
      return client
        .from(SOLICITACOES_LOCAL_CONTRACT.profilesTable)
        .select(PROFILE_COLUMNS)
        .eq('user_id', userId)
        .maybeSingle();
    },

    listProfiles() {
      return client
        .from(SOLICITACOES_LOCAL_CONTRACT.profilesTable)
        .select(PROFILE_ADMIN_COLUMNS)
        .order('criado_em');
    },

    searchSolicitations({
      limit = 10,
      offset = 0,
      codigo = '',
      entidadeRefs = null,
      status = '',
      materialRefs = null,
      localizador = '',
      delegadoPara = null,
    } = {}) {
      const params = {
        p_codigo: codigo || null,
        p_entidade_refs: entidadeRefs,
        p_status: status || null,
        p_material_refs: materialRefs,
        p_localizador: localizador || null,
        p_limit: limit,
        p_offset: offset,
      };
      if (delegadoPara) params.p_delegado_para = delegadoPara;
      return client.rpc('ps_pesquisar_solicitacoes_com_material_localizador', params);
    },

    listDelegationTargets() {
      return client.rpc('ps_listar_delegados_n2');
    },

    getBiSummary({ dataInicio = null, dataFim = null, statuses = null, entidadeRefs = null } = {}) {
      return client.rpc('ps_bi_resumo_solicitacoes', {
        p_data_inicio: dataInicio || null,
        p_data_fim: dataFim || null,
        p_statuses: statuses,
        p_entidade_refs: entidadeRefs,
      });
    },

    listWorkQueue({ limit = 50, offset = 0 } = {}) {
      return client.rpc('ps_fila_solicitacoes', {
        p_limit: limit,
        p_offset: offset,
      });
    },

    getSolicitationDetail(solicitationId) {
      if (!solicitationId) throw new TypeError('solicitationId é obrigatório.');
      return client.rpc('ps_detalhe_solicitacao', {
        p_solicitacao_id: requireSolicitationId(solicitationId),
      });
    },
  });
}
