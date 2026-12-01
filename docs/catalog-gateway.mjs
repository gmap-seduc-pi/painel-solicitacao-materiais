export const CATALOG_GATEWAY_CONTRACT = Object.freeze({
  source: 'cadastros-gmap',
  projectRef: 'lqcociwpsuzgfebhkyzf',
  resources: Object.freeze({ entities: 'entities', materials: 'materials' }),
  ids: Object.freeze({ entity: 'id', material: 'codigo' }),
  access: 'server-side-read-only-gateway',
  frontendMustNotUseSharedSupabaseDirectly: true,
});

function requireTransport(transport) {
  if (!transport
    || typeof transport.listEntities !== 'function'
    || typeof transport.listMaterials !== 'function') {
    throw new TypeError('O gateway deve fornecer listEntities e listMaterials.');
  }
}

export function createCatalogGateway(transport) {
  requireTransport(transport);

  return Object.freeze({
    listEntities(filters = {}) {
      return transport.listEntities(filters);
    },

    listMaterials(filters = {}) {
      return transport.listMaterials(filters);
    },
  });
}
