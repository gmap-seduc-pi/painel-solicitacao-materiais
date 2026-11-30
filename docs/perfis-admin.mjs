export const PAPEIS_LOCAIS = Object.freeze(['N1', 'N2', 'N3', 'APROV', 'MASTER']);

function requireUserId(userId) {
  if (typeof userId !== 'string' || userId.trim() === '') {
    throw new TypeError('userId é obrigatório.');
  }
  return userId.trim();
}

function requireRole(perfil) {
  if (!PAPEIS_LOCAIS.includes(perfil)) {
    throw new TypeError(`Papel local inválido: ${perfil}`);
  }
  return perfil;
}

function requireClient(client) {
  if (!client || typeof client.rpc !== 'function') {
    throw new TypeError('Um cliente Supabase válido é necessário para administrar perfis.');
  }
}

export function createPerfisAdmin(client) {
  requireClient(client);

  return Object.freeze({
    temPapel(perfil) {
      return client.rpc('ps_tem_papel', { p_papel: requireRole(perfil) });
    },

    aprovar({ userId, perfil, nome = null }) {
      return client.rpc('ps_aprovar_perfil', {
        p_user_id: requireUserId(userId),
        p_perfil: requireRole(perfil),
        p_nome: nome,
      });
    },

    recusar({ userId, motivo = null }) {
      return client.rpc('ps_recusar_perfil', {
        p_user_id: requireUserId(userId),
        p_motivo: motivo,
      });
    },

    bloquear({ userId, motivo = null }) {
      return client.rpc('ps_bloquear_perfil', {
        p_user_id: requireUserId(userId),
        p_motivo: motivo,
      });
    },

    desbloquear(userId) {
      return client.rpc('ps_desbloquear_perfil', { p_user_id: requireUserId(userId) });
    },
  });
}
