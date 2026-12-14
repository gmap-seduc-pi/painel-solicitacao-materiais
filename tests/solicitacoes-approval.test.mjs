import assert from 'node:assert/strict';
import test from 'node:test';
import { createSolicitacoesApproval } from '../docs/solicitacoes-approval.mjs';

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

test('adapter encaminha aprovação granular à RPC local', async () => {
  const client = fakeClient();
  const approval = createSolicitacoesApproval(client);
  const decisions = [{ item_id: 'item-1', quantidade_liberada: 2 }];

  await approval.approve({ solicitationId: 1, decisions, observation: 'Validado' });

  assert.deepEqual(client.calls, [[
    'ps_aprovar_solicitacao',
    { p_solicitacao_id: 1, p_decisoes: decisions, p_observacao: 'Validado' },
  ]]);
});

test('adapter rejeita parâmetros incompletos', () => {
  assert.throws(() => createSolicitacoesApproval(), /cliente Supabase válido/);
  const approval = createSolicitacoesApproval(fakeClient());
  assert.throws(() => approval.approve({ decisions: [{}] }), /solicitationId é obrigatório/);
  assert.throws(() => approval.approve({ solicitationId: 'request-1', decisions: [] }), /array não vazio/);
});

test('adapter encaminha liberação de várias solicitações à RPC local', async () => {
  const client = fakeClient();
  const approval = createSolicitacoesApproval(client);
  const decisions = [{ item_id: 'item-1', quantidade_liberada: 0 }];

  await approval.approveBulk({
    requests: [{ solicitationId: 1, decisions }],
    observation: 'Lote validado',
  });

  assert.deepEqual(client.calls, [[
    'ps_aprovar_solicitacoes_lote',
    {
      p_solicitacoes: [{ solicitacao_id: 1, decisoes: decisions }],
      p_observacao: 'Lote validado',
    },
  ]]);
});
