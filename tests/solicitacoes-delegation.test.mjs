import assert from 'node:assert/strict';
import test from 'node:test';
import { createSolicitacoesDelegation } from '../docs/solicitacoes-delegation.mjs';

function fakeClient() {
  const calls = [];
  return {
    calls,
    rpc(name, params) {
      calls.push([name, params]);
      return Promise.resolve({ data: null, error: null });
    },
  };
}

test('adapter encaminha delegação de várias solicitações', async () => {
  const client = fakeClient();
  const delegation = createSolicitacoesDelegation(client);
  await delegation.delegate({ solicitationIds: ['1', 2, 2], delegatedTo: 'user-n2' });

  assert.deepEqual(client.calls, [[
    'ps_delegar_solicitacoes_lote',
    { p_solicitacao_ids: [1, 2], p_delegado_para: 'user-n2' },
  ]]);
});

test('adapter rejeita seleção de delegação inválida', () => {
  const delegation = createSolicitacoesDelegation(fakeClient());
  assert.throws(() => delegation.delegate({ solicitationIds: [], delegatedTo: 'user-n2' }), /array não vazio/);
  assert.throws(() => delegation.delegate({ solicitationIds: [1], delegatedTo: '' }), /delegatedTo é obrigatório/);
});
