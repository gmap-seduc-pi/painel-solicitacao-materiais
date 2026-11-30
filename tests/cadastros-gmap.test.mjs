import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CADASTROS_GMAP_CONTRACT,
  createCadastrosGmapReader,
} from '../docs/cadastros-gmap.mjs';

function fakeClient() {
  const calls = [];
  const query = {
    select(columns) { calls.push(['select', columns]); return this; },
    order(column) { calls.push(['order', column]); return this; },
    eq(column, value) { calls.push(['eq', column, value]); return this; },
    limit(value) { calls.push(['limit', value]); return this; },
    maybeSingle() { calls.push(['maybeSingle']); return this; },
  };
  return {
    calls,
    from(table) { calls.push(['from', table]); return query; },
  };
}

test('contrato aponta para o Shared Kernel cadastros-gmap', () => {
  assert.equal(CADASTROS_GMAP_CONTRACT.projectRef, 'lqcociwpsuzgfebhkyzf');
  assert.equal(CADASTROS_GMAP_CONTRACT.entitiesView, 'v_entidades');
  assert.equal(CADASTROS_GMAP_CONTRACT.materialsView, 'v_materiais');
  assert.equal(CADASTROS_GMAP_CONTRACT.profilesTable, 'perfis');
  assert.deepEqual(CADASTROS_GMAP_CONTRACT.ids, {
    entity: 'id', material: 'codigo', user: 'user_id',
  });
});

test('adapter lê entidades e materiais pelas views canônicas', () => {
  const client = fakeClient();
  const reader = createCadastrosGmapReader(client);

  reader.listEntities({ limit: 5 });
  reader.listMaterials({ onlyActive: false });

  assert.deepEqual(client.calls, [
    ['from', 'v_entidades'],
    ['select', 'id,inep,nome,municipio,gre_rotulo,tipologia,eh_escola,zona,endereco,ativo'],
    ['order', 'id'],
    ['eq', 'ativo', true],
    ['limit', 5],
    ['from', 'v_materiais'],
    ['select', 'codigo,descricao,classe,tipo_controle,ativo'],
    ['order', 'codigo'],
  ]);
});

test('adapter consulta perfil pelo user_id canônico', () => {
  const client = fakeClient();
  createCadastrosGmapReader(client).getProfile('user-1');

  assert.deepEqual(client.calls, [
    ['from', 'perfis'],
    ['select', 'user_id,email,nome,perfil,situacao'],
    ['eq', 'user_id', 'user-1'],
    ['maybeSingle'],
  ]);
});

test('adapter exige cliente e user_id', () => {
  assert.throws(() => createCadastrosGmapReader(), /cliente Supabase válido/);
  assert.throws(() => createCadastrosGmapReader(fakeClient()).getProfile(), /userId é obrigatório/);
});
