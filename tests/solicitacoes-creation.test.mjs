import assert from 'node:assert/strict';
import test from 'node:test';
import { AMBIENTES_SOLICITACAO, MOTIVOS_SOLICITACAO } from '../docs/solicitacao-form.mjs';
import { createSolicitacoesCreation } from '../docs/solicitacoes-creation.mjs';

const input = {
  entidadeRef: 'ENT-001',
  localizadorOrigem: null,
  itens: [{
    materialRef: 'MAT-001',
    quantidadeSolicitada: 2,
    prioridade: 'ALTA',
    motivoSolicitacao: MOTIVOS_SOLICITACAO[2],
    ambiente: AMBIENTES_SOLICITACAO[15],
  }],
};

function setup({ entity = { id: 'ENT-001' }, material = { codigo: 'MAT-001' } } = {}) {
  const calls = [];
  return {
    calls,
    service: createSolicitacoesCreation({
      gateway: {
        getEntity(id) { calls.push(['entity', id]); return Promise.resolve(entity); },
        getMaterial(code) { calls.push(['material', code]); return Promise.resolve(material); },
      },
      writer: {
        create(payload) { calls.push(['create', payload]); return Promise.resolve({ data: payload, error: null }); },
      },
    }),
  };
}

test('criação resolve entidade e materiais antes de chamar o writer local', async () => {
  const { service, calls } = setup();

  await service.create(input);

  assert.deepEqual(calls.map(([kind, value]) => [kind, typeof value === 'string' ? value : value.status]), [
    ['entity', 'ENT-001'],
    ['material', 'MAT-001'],
    ['create', 'NOVA'],
  ]);
});

test('criação não persiste quando a entidade canônica não é encontrada', async () => {
  const { service, calls } = setup({ entity: null });

  await assert.rejects(service.create(input), /Entidade não foi encontrada/);
  assert.deepEqual(calls, [['entity', 'ENT-001']]);
});

test('criação não persiste quando um material canônico não é encontrado', async () => {
  const { service, calls } = setup({ material: null });

  await assert.rejects(service.create(input), /Materiais não foram encontrados/);
  assert.deepEqual(calls, [['entity', 'ENT-001'], ['material', 'MAT-001']]);
});
