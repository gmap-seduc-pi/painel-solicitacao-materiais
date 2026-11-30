export const SOLICITACOES_LOCAL_CONTRACT = Object.freeze({
  profilesTable: 'ps_perfis',
  ids: Object.freeze({ user: 'user_id' }),
});

const PROFILE_COLUMNS = 'user_id,email,nome,perfil,situacao';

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
  });
}
