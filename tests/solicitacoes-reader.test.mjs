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

test('reader local consulta todas as solicitações por RPC protegida', () => {
  const client = fakeClient();
  const reader = createSolicitacoesReader(client);

  reader.searchSolicitations({
    limit: 20,
    offset: 10,
    codigo: 'PS-001',
    entidadeRefs: ['ENT-001'],
    status: 'NOVA',
    materialRefs: ['MAT-001'],
    localizador: '12345',
  });

  assert.deepEqual(client.calls, [
    ['rpc', 'ps_pesquisar_solicitacoes_com_material_localizador', {
      p_codigo: 'PS-001',
      p_entidade_refs: ['ENT-001'],
      p_status: 'NOVA',
      p_material_refs: ['MAT-001'],
      p_localizador: '12345',
      p_limit: 20,
      p_offset: 10,
    }],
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

test('reader local consulta o resumo BI com filtros', () => {
  const client = fakeClient();
  const reader = createSolicitacoesReader(client);

  reader.getBiSummary({
    dataInicio: '2026-01-01',
    dataFim: '2026-01-31',
    statuses: ['NOVA', 'ANALISADA'],
    entidadeRefs: ['ENT-001'],
  });

  assert.deepEqual(client.calls, [[
    'rpc', 'ps_bi_resumo_solicitacoes', {
      p_data_inicio: '2026-01-01',
      p_data_fim: '2026-01-31',
      p_statuses: ['NOVA', 'ANALISADA'],
      p_entidade_refs: ['ENT-001'],
    },
  ]]);
});

test('reader local consulta detalhe e itens por RPC protegida', () => {
  const client = fakeClient();
  const reader = createSolicitacoesReader(client);

  reader.getSolicitationDetail(1);

  assert.deepEqual(client.calls, [
    ['rpc', 'ps_detalhe_solicitacao', { p_solicitacao_id: 1 }],
  ]);
  assert.throws(() => reader.getSolicitationDetail(), /solicitationId é obrigatório/);
});
