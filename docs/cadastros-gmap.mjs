export const CADASTROS_GMAP_CONTRACT = Object.freeze({
  projectRef: 'lqcociwpsuzgfebhkyzf',
  supabaseUrl: 'https://lqcociwpsuzgfebhkyzf.supabase.co',
  entitiesView: 'v_entidades',
  materialsView: 'v_materiais',
  profilesTable: 'perfis',
  ids: Object.freeze({
    entity: 'id',
    material: 'codigo',
    user: 'user_id',
  }),
});

const ENTITY_COLUMNS = 'id,inep,nome,municipio,gre_rotulo,tipologia,eh_escola,zona,endereco,ativo';
const MATERIAL_COLUMNS = 'codigo,descricao,classe,tipo_controle,ativo';
const PROFILE_COLUMNS = 'user_id,email,nome,perfil,situacao';

export function createCadastrosGmapReader(client) {
  if (!client || typeof client.from !== 'function') {
    throw new TypeError('Um cliente Supabase válido é necessário para ler cadastros-gmap.');
  }

  return Object.freeze({
    listEntities({ onlyActive = true, limit = null } = {}) {
      let query = client
        .from(CADASTROS_GMAP_CONTRACT.entitiesView)
        .select(ENTITY_COLUMNS)
        .order('id');
      if (onlyActive) query = query.eq('ativo', true);
      if (Number.isInteger(limit) && limit > 0) query = query.limit(limit);
      return query;
    },

    listMaterials({ onlyActive = true, limit = null } = {}) {
      let query = client
        .from(CADASTROS_GMAP_CONTRACT.materialsView)
        .select(MATERIAL_COLUMNS)
        .order('codigo');
      if (onlyActive) query = query.eq('ativo', true);
      if (Number.isInteger(limit) && limit > 0) query = query.limit(limit);
      return query;
    },

    getProfile(userId) {
      if (!userId) throw new TypeError('userId é obrigatório para consultar um perfil.');
      return client
        .from(CADASTROS_GMAP_CONTRACT.profilesTable)
        .select(PROFILE_COLUMNS)
        .eq('user_id', userId)
        .maybeSingle();
    },
  });
}
