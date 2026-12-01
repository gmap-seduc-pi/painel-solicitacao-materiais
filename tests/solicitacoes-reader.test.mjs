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
    rpc(name, args) { calls.push(['rpc', name, args]); return query; },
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

test('reader local consulta somente as solicitações do usuário por RPC', () => {
  const client = fakeClient();
  const reader = createSolicitacoesReader(client);

  reader.listMySolicitations({ limit: 20, offset: 10 });

  assert.deepEqual(client.calls, [
    ['rpc', 'ps_minhas_solicitacoes', { p_limit: 20, p_offset: 10 }],
  ]);
});

test('reader local consulta a fila de trabalho por RPC protegida', () => {
  const client = fakeClient();
  const reader = createSolicitacoesReader(client);

  reader.listWorkQueue({ limit: 15, offset: 5 });

  assert.deepEqual(client.calls, [
    ['rpc', 'ps_fila_solicitacoes', { p_limit: 15, p_offset: 5 }],
  ]);
});

test('reader local consulta detalhe e itens por RPC protegida', () => {
  const client = fakeClient();
  const reader = createSolicitacoesReader(client);

  reader.getMySolicitationDetail('request-1');

  assert.deepEqual(client.calls, [
    ['rpc', 'ps_detalhe_minhas_solicitacoes', { p_solicitacao_id: 'request-1' }],
  ]);
  assert.throws(() => reader.getMySolicitationDetail(), /solicitationId é obrigatório/);
});
