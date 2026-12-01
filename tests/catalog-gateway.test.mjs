import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CATALOG_GATEWAY_CONTRACT,
  createCatalogGateway,
} from '../docs/catalog-gateway.mjs';

test('contrato do gateway aponta para o Shared Kernel somente leitura', () => {
  assert.equal(CATALOG_GATEWAY_CONTRACT.source, 'cadastros-gmap');
  assert.equal(CATALOG_GATEWAY_CONTRACT.projectRef, 'lqcociwpsuzgfebhkyzf');
  assert.equal(CATALOG_GATEWAY_CONTRACT.access, 'server-side-read-only-gateway');
  assert.equal(CATALOG_GATEWAY_CONTRACT.frontendMustNotUseSharedSupabaseDirectly, true);
});

test('gateway delega consultas sem acoplar o frontend ao transporte', async () => {
  const calls = [];
  const gateway = createCatalogGateway({
    listEntities(filters) { calls.push(['entities', filters]); return Promise.resolve([{ id: 'entity-1' }]); },
    listMaterials(filters) { calls.push(['materials', filters]); return Promise.resolve([{ codigo: 'MAT-001' }]); },
  });

  assert.deepEqual(await gateway.listEntities({ active: true }), [{ id: 'entity-1' }]);
  assert.deepEqual(await gateway.listMaterials({ search: 'MAT' }), [{ codigo: 'MAT-001' }]);
  assert.deepEqual(await gateway.getEntity('entity-1'), { id: 'entity-1' });
  assert.deepEqual(await gateway.getMaterial('MAT-001'), { codigo: 'MAT-001' });
  assert.deepEqual(calls, [
    ['entities', { active: true }],
    ['materials', { search: 'MAT' }],
    ['entities', { ids: ['entity-1'], onlyActive: true }],
    ['materials', { codes: ['MAT-001'], onlyActive: true }],
  ]);
});

test('gateway exige transporte somente leitura com os dois recursos', () => {
  assert.throws(() => createCatalogGateway(), /listEntities e listMaterials/);
  assert.throws(() => createCatalogGateway({ listEntities() {} }), /listEntities e listMaterials/);
});
