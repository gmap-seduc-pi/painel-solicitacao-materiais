import assert from 'node:assert/strict';
import test from 'node:test';
import { createSolicitacoesDispatch } from '../docs/solicitacoes-dispatch.mjs';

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

test('adapter encaminha despacho para RPC local de N2', async () => {
  const client = fakeClient();
  const dispatch = createSolicitacoesDispatch(client);

  await dispatch.dispatch({ solicitationId: 'request-1', observation: 'Enviado ao almoxarifado' });

  assert.deepEqual(client.calls, [[
    'ps_despachar_solicitacao',
    { p_solicitacao_id: 'request-1', p_observacao: 'Enviado ao almoxarifado' },
  ]]);
});

test('adapter rejeita cliente e solicitação ausentes', () => {
  assert.throws(() => createSolicitacoesDispatch(), /cliente Supabase válido/);
  assert.throws(() => createSolicitacoesDispatch(fakeClient()).dispatch({}), /solicitationId é obrigatório/);
});
