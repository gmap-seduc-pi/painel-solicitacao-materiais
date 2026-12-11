import assert from 'node:assert/strict';
import test from 'node:test';
import { AMBIENTES_SOLICITACAO, MOTIVOS_SOLICITACAO } from '../docs/solicitacao-form.mjs';
import { createSolicitacoesEdition } from '../docs/solicitacoes-edit.mjs';

test('edição resolve catálogo e encaminha status esperado à RPC local', async () => {
  const calls = [];
  const service = createSolicitacoesEdition({
    gateway: {
      async getEntity(value) { calls.push(['entity', value]); return { id: value }; },
      async getMaterial(value) { calls.push(['material', value]); return { codigo: value }; },
    },
    writer: {
      update(value) { calls.push(['update', value]); return { data: true, error: null }; },
    },
  });

  await service.update({
    solicitationId: 8,
    expectedStatus: 'NOVA',
    payload: {
      status: 'NOVA',
      entidadeRef: 'ENT-001',
      itens: [{
        itemId: '11111111-1111-4111-8111-111111111111',
        materialRef: 'MAT-001',
        quantidadeSolicitada: 2,
        prioridade: 'ALTA',
        motivoSolicitacao: MOTIVOS_SOLICITACAO[2],
        ambiente: AMBIENTES_SOLICITACAO[15],
      }],
    },
  });

  assert.deepEqual(calls.map(([kind, value]) => [kind, kind === 'update' ? value.expectedStatus : value]), [
    ['entity', 'ENT-001'],
    ['material', 'MAT-001'],
    ['update', 'NOVA'],
  ]);
});
