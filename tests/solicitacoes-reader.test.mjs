import assert from 'node:assert/strict';
import test from 'node:test';
import {
  SOLICITACOES_LOCAL_CONTRACT,
  createSolicitacoesReader,
} from '../docs/solicitacoes-reader.mjs';

function fakeClient() {
  const calls = [];
  const query = {
    select(columns) { calls.push(['select', columns]); return this; },
    eq(column, value) { calls.push(['eq', column, value]); return this; },
    maybeSingle() { calls.push(['maybeSingle']); return this; },
    order(column) { calls.push(['order', column]); return this; },
  };
  return {
    calls,
    from(table) { calls.push(['from', table]); return query; },
  };
}

test('contrato local usa ps_perfis e não o perfil do Shared Kernel', () => {
  assert.equal(SOLICITACOES_LOCAL_CONTRACT.profilesTable, 'ps_perfis');
  const client = fakeClient();
  createSolicitacoesReader(client).getProfile('user-1');
  assert.deepEqual(client.calls, [
    ['from', 'ps_perfis'],
    ['select', 'user_id,email,nome,perfil,situacao'],
    ['eq', 'user_id', 'user-1'],
    ['maybeSingle'],
  ]);
});

test('reader local exige cliente e user_id', () => {
  assert.throws(() => createSolicitacoesReader(), /cliente Supabase válido/);
  assert.throws(() => createSolicitacoesReader(fakeClient()).getProfile(), /userId é obrigatório/);
});

test('reader local lista perfis para a área administrativa protegida por RLS', () => {
  const client = fakeClient();
  const reader = createSolicitacoesReader(client);

  reader.listProfiles();

  assert.deepEqual(client.calls, [
    ['from', 'ps_perfis'],
    ['select', 'user_id,email,nome,perfil,situacao,criado_em,decidido_em,atualizado_em'],
    ['order', 'criado_em'],
  ]);
});
