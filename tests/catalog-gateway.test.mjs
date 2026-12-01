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
    listEntities(filters) { calls.push(['entities', filters]); return Promise.resolve(['entity']); },
    listMaterials(filters) { calls.push(['materials', filters]); return Promise.resolve(['material']); },
  });

  assert.deepEqual(await gateway.listEntities({ active: true }), ['entity']);
  assert.deepEqual(await gateway.listMaterials({ search: 'MAT' }), ['material']);
  assert.deepEqual(calls, [
    ['entities', { active: true }],
    ['materials', { search: 'MAT' }],
  ]);
});

test('gateway exige transporte somente leitura com os dois recursos', () => {
  assert.throws(() => createCatalogGateway(), /listEntities e listMaterials/);
  assert.throws(() => createCatalogGateway({ listEntities() {} }), /listEntities e listMaterials/);
});
