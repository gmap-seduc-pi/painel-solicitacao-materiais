import assert from 'node:assert/strict';
import test from 'node:test';
import { createSolicitacoesWriter } from '../docs/solicitacoes-writer.mjs';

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

test('writer encaminha criação para RPC transacional local', async () => {
  const client = fakeClient();
  const writer = createSolicitacoesWriter(client);
  const payload = { status: 'NOVA', entidade_ref: 'E00001', itens: [] };

  await writer.create(payload);

  assert.deepEqual(client.calls, [
    ['ps_criar_solicitacao', { p_payload: payload }],
  ]);
});

test('writer rejeita cliente e payload inválidos', () => {
  assert.throws(() => createSolicitacoesWriter(), /cliente Supabase válido/);
  assert.throws(() => createSolicitacoesWriter(fakeClient()).create(), /payload.*objeto/);
});
