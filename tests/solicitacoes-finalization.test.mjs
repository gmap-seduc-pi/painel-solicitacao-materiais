import assert from 'node:assert/strict';
import test from 'node:test';
import { createSolicitacoesFinalization } from '../docs/solicitacoes-finalization.mjs';

function fakeClient() {
  const calls = [];
  return {
    calls,
    rpc(name, args) {
      calls.push([name, args]);
      return Promise.resolve({ data: null, error: null });
    },
  };
}

test('adapter encaminha finalização para RPC local de N3', async () => {
  const client = fakeClient();
  const finalization = createSolicitacoesFinalization(client);

  await finalization.finalize({
    solicitationId: 'request-1',
    observation: 'Execução confirmada',
  });

  assert.deepEqual(client.calls, [[
    'ps_finalizar_solicitacao',
    { p_solicitacao_id: 'request-1', p_observacao: 'Execução confirmada' },
  ]]);
});

test('adapter rejeita cliente e solicitação ausentes', () => {
  assert.throws(() => createSolicitacoesFinalization(), /cliente Supabase válido/);
  assert.throws(
    () => createSolicitacoesFinalization(fakeClient()).finalize({}),
    /solicitationId é obrigatório/,
  );
});
