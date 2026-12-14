function normalizeValues(value) {
  const values = Array.isArray(value) ? value : [value];
  return [...new Set(values
    .map((item) => String(item ?? '').trim())
    .filter(Boolean))];
}

function requireConfiguration({ url, client, fetchImpl }) {
  if (!url || typeof url !== 'string') {
    throw new TypeError('A URL do gateway de catálogos é obrigatória.');
  }
  if (!client?.auth || typeof client.auth.getSession !== 'function') {
    throw new TypeError('Um cliente Supabase local com Auth é obrigatório.');
  }
  if (typeof fetchImpl !== 'function') {
    throw new TypeError('Uma implementação de fetch é obrigatória.');
  }
}

export function createCatalogGatewayTransport({ url, client, fetchImpl = globalThis.fetch } = {}) {
  requireConfiguration({ url, client, fetchImpl });
  const baseUrl = url.replace(/\/+$/, '');

  async function request(path, parameters = {}) {
    const entries = Object.entries(parameters).filter(([, value]) => value !== '' && value != null);
    if (entries.length === 0) return [];

    const { data, error } = await client.auth.getSession();
    if (error) throw error;
    const accessToken = data?.session?.access_token;
    if (!accessToken) throw new Error('A sessão local expirou. Entre novamente.');

    const endpoint = new URL(`${baseUrl}/${path}`);
    for (const [parameter, value] of entries) {
      const normalizedValues = Array.isArray(value) ? normalizeValues(value) : String(value);
      if (Array.isArray(value) && normalizedValues.length === 0) return [];
      endpoint.searchParams.set(parameter, Array.isArray(value) ? normalizedValues.join(',') : normalizedValues);
    }
    const response = await fetchImpl(endpoint, {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
    });

    const responseText = await response.text();
    let body = null;
    if (responseText) {
      try {
        body = JSON.parse(responseText);
      } catch {
        body = null;
      }
    }
    if (!response.ok) {
      throw new Error(body?.error || `O gateway de catálogos respondeu HTTP ${response.status}.`);
    }
    if (!Array.isArray(body)) throw new Error('Resposta inválida do gateway de catálogos.');
    return body;
  }

  return Object.freeze({
    listEntities(filters = {}) {
      if (filters.ids != null) return request('entities', { ids: filters.ids });
      return request('entities', {
        search: filters.search || '',
        limit: filters.limit || 50,
        offset: filters.offset || 0,
      });
    },

    listMaterials(filters = {}) {
      if (filters.codes != null) return request('materials', { codes: filters.codes });
      return request('materials', {
        search: filters.search || '',
        limit: filters.limit || 50,
        offset: filters.offset || 0,
      });
    },
  });
}
