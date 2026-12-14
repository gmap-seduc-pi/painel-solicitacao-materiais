import assert from 'node:assert/strict';
import test from 'node:test';
import { createSolicitacoesTriage } from '../docs/solicitacoes-triage.mjs';

function fakeClient() {
  const calls = [];
  return {
    calls,
    client: {
      rpc(name, params) {
        calls.push([name, params]);
        return Promise.resolve({ data: null, error: null });
      },
    },
  };
}

test('adapter cria triagem e completa triagem por RPC local', async () => {
  const { client, calls } = fakeClient();
  const triage = createSolicitacoesTriage(client);
  await triage.create({ entidade_ref: 'ENT-1', itens: [{ material_ref: 'MAT-1' }] });
  await triage.complete({ solicitationId: 1, payload: { itens: [] }, observation: 'Conferido' });

  assert.deepEqual(calls, [
    ['ps_criar_triagem', { p_payload: { entidade_ref: 'ENT-1', itens: [{ material_ref: 'MAT-1' }] } }],
    ['ps_completar_triagem', {
      p_solicitacao_id: 1,
      p_payload: { itens: [] },
      p_observacao: 'Conferido',
    }],
  ]);
});

test('adapter cria triagens em lote com referências normalizadas', async () => {
  const { client, calls } = fakeClient();
  const triage = createSolicitacoesTriage(client);
  await triage.createBulk({
    entityRefs: [' ENT-1 ', 'ENT-1', 'ENT-2'],
    materialRefs: [' MAT-1 ', 'MAT-1', 'MAT-2'],
  });

  assert.deepEqual(calls, [
    ['ps_criar_triagens_lote', {
      p_payload: {
        entidade_refs: ['ENT-1', 'ENT-2'],
        material_refs: ['MAT-1', 'MAT-2'],
      },
    }],
  ]);
});

test('adapter rejeita conclusão sem solicitação', () => {
  assert.throws(
    () => createSolicitacoesTriage(fakeClient().client).complete({ payload: {} }),
    /solicitationId deve ser um inteiro positivo/,
  );
});
