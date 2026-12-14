import { createClient } from 'npm:@supabase/supabase-js@2';

const LOCAL_SUPABASE_URL = Deno.env.get('SUPABASE_URL');
const LOCAL_PUBLIC_KEY = getLocalPublicKey();
const CATALOG_SUPABASE_URL = Deno.env.get('CADASTROS_GMAP_URL')
  || 'https://lqcociwpsuzgfebhkyzf.supabase.co';
const CATALOG_READ_KEY = Deno.env.get('CADASTROS_GMAP_READ_KEY');

const ALLOWED_ORIGINS = new Set([
  'https://gmap-seduc-pi.github.io',
  'http://localhost:3000',
  'http://localhost:5173',
  'http://localhost:8000',
  'http://localhost:8080',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:8000',
  'http://127.0.0.1:8080',
]);

const ENTITY_SELECT = 'id,nome_inep,nome,inep,municipio,gre_rotulo,tipologia,eh_escola,zona,endereco,ativo';
const MATERIAL_SELECT = 'codigo,descricao,classe,tipo_controle,ativo';
const MAX_RESOLUTION_ITEMS = 20;
const MAX_LIST_ITEMS = 100;

function getLocalPublicKey() {
  const legacyKey = Deno.env.get('SUPABASE_ANON_KEY');
  if (legacyKey) return legacyKey;

  const publishableKeys = Deno.env.get('SUPABASE_PUBLISHABLE_KEYS');
  if (publishableKeys) {
    const parsed = JSON.parse(publishableKeys);
    if (parsed.default) return parsed.default;
  }

  throw new Error('A chave pública do Supabase local não está disponível.');
}

function corsHeaders(request) {
  const origin = request.headers.get('Origin');
  const headers = {
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
  if (origin && ALLOWED_ORIGINS.has(origin)) headers['Access-Control-Allow-Origin'] = origin;
  return headers;
}

function jsonResponse(request, body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders(request),
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function getBearerToken(request) {
  const authorization = request.headers.get('Authorization') || '';
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  return match?.[1] || null;
}

async function requireApprovedLocalUser(request) {
  if (!LOCAL_SUPABASE_URL) throw new Error('SUPABASE_URL não está disponível.');

  const accessToken = getBearerToken(request);
  if (!accessToken) {
    return { error: jsonResponse(request, { error: 'Autenticação obrigatória.' }, 401) };
  }

  const localClient = createClient(LOCAL_SUPABASE_URL, LOCAL_PUBLIC_KEY, {
    auth: { autoRefreshToken: false, detectSessionInUrl: false, persistSession: false },
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
  });
  const { data: userData, error: userError } = await localClient.auth.getUser(accessToken);
  if (userError || !userData.user) {
    return { error: jsonResponse(request, { error: 'Sessão local inválida.' }, 401) };
  }

  const { data: profile, error: profileError } = await localClient
    .from('ps_perfis')
    .select('user_id,situacao')
    .eq('user_id', userData.user.id)
    .eq('situacao', 'aprovado')
    .maybeSingle();

  if (profileError) {
    console.error('Falha ao validar perfil local:', profileError.message);
    return { error: jsonResponse(request, { error: 'Não foi possível validar o perfil local.' }, 502) };
  }
  if (!profile) {
    return { error: jsonResponse(request, { error: 'Usuário não aprovado no Painel de Solicitações.' }, 403) };
  }

  return { user: userData.user };
}

function parseValues(searchParams, name) {
  return [...new Set(
    (searchParams.get(name) || '')
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean),
  )];
}

async function queryCanonicalValues({ view, column, values, select }) {
  if (values.length === 0) return [];
  if (values.length > MAX_RESOLUTION_ITEMS) {
    throw new Error(`A resolução aceita no máximo ${MAX_RESOLUTION_ITEMS} referências por chamada.`);
  }
  const catalogKey = CATALOG_READ_KEY;
  if (!catalogKey) throw new Error('O secret do gateway canônico não está configurado.');

  const responses = await Promise.all(values.map(async (value) => {
    const url = new URL(`${CATALOG_SUPABASE_URL}/rest/v1/${view}`);
    url.searchParams.set('select', select);
    url.searchParams.set('ativo', 'eq.true');
    url.searchParams.set(column, `eq.${value}`);
    url.searchParams.set('limit', '1');

    const response = await fetch(url, {
      headers: {
        apikey: catalogKey,
        Authorization: `Bearer ${catalogKey}`,
        Accept: 'application/json',
      },
    });
    if (!response.ok) {
      console.error(`Falha no Shared Kernel (${response.status}) para ${view}.`);
      throw new Error('Falha ao consultar o cadastro canônico.');
    }
    const rows = await response.json();
    return rows[0] || null;
  }));

  return responses.filter(Boolean);
}

function parseLimit(searchParams) {
  const requested = Number.parseInt(searchParams.get('limit') || '', 10);
  if (!Number.isFinite(requested) || requested <= 0) return 50;
  return Math.min(requested, MAX_LIST_ITEMS);
}

function parseOffset(searchParams) {
  const requested = Number.parseInt(searchParams.get('offset') || '', 10);
  if (!Number.isFinite(requested) || requested < 0) return 0;
  return requested;
}

function normalizeSearch(value) {
  return String(value || '')
    .trim()
    .replace(/[*,(),]/g, ' ')
    .replace(/\s+/g, ' ')
    .slice(0, 80);
}

async function queryCanonicalList({ view, select, orderColumn, search, searchColumns = [orderColumn], limit, offset }) {
  const catalogKey = CATALOG_READ_KEY;
  if (!catalogKey) throw new Error('O secret do gateway canônico não está configurado.');

  const url = new URL(`${CATALOG_SUPABASE_URL}/rest/v1/${view}`);
  url.searchParams.set('select', select);
  url.searchParams.set('ativo', 'eq.true');
  url.searchParams.set('order', `${orderColumn}.asc`);
  url.searchParams.set('limit', String(limit));
  url.searchParams.set('offset', String(offset));
  const normalizedSearch = normalizeSearch(search);
  if (normalizedSearch) {
    const searchFilters = searchColumns
      .map((column) => `${column}.ilike.*${normalizedSearch}*`)
      .join(',');
    url.searchParams.set('or', `(${searchFilters})`);
  }

  const response = await fetch(url, {
    headers: {
      apikey: catalogKey,
      Authorization: `Bearer ${catalogKey}`,
      Accept: 'application/json',
    },
  });
  if (!response.ok) {
    console.error(`Falha no Shared Kernel (${response.status}) para ${view}.`);
    throw new Error('Falha ao consultar o cadastro canônico.');
  }
  return response.json();
}

async function handleCatalogRequest(request, pathname) {
  const url = new URL(request.url);
  if (pathname === '/health') {
    return jsonResponse(request, { ok: true, catalog_configured: Boolean(CATALOG_READ_KEY) });
  }

  if (!CATALOG_READ_KEY) {
    return jsonResponse(request, { error: 'O secret do gateway canônico não está configurado.' }, 503);
  }

  if (pathname === '/entities') {
    const values = parseValues(url.searchParams, 'ids');
    if (values.length > 0) {
      const data = await queryCanonicalValues({
        view: 'v_entidades',
        column: 'id',
        values,
        select: ENTITY_SELECT,
      });
      return jsonResponse(request, data);
    }
    const data = await queryCanonicalList({
      view: 'v_entidades',
      select: ENTITY_SELECT,
      orderColumn: 'nome',
      searchColumns: ['nome', 'inep'],
      search: url.searchParams.get('search'),
      limit: parseLimit(url.searchParams),
      offset: parseOffset(url.searchParams),
    });
    return jsonResponse(request, data);
  }

  if (pathname === '/materials') {
    const values = parseValues(url.searchParams, 'codes');
    if (values.length > 0) {
      const data = await queryCanonicalValues({
        view: 'v_materiais',
        column: 'codigo',
        values,
        select: MATERIAL_SELECT,
      });
      return jsonResponse(request, data);
    }
    const data = await queryCanonicalList({
      view: 'v_materiais',
      select: MATERIAL_SELECT,
      orderColumn: 'descricao',
      searchColumns: ['descricao', 'codigo'],
      search: url.searchParams.get('search'),
      limit: parseLimit(url.searchParams),
      offset: parseOffset(url.searchParams),
    });
    return jsonResponse(request, data);
  }

  return jsonResponse(request, { error: 'Rota não encontrada.' }, 404);
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders(request) });
  if (request.method !== 'GET') return jsonResponse(request, { error: 'Método não permitido.' }, 405);

  try {
    const pathname = new URL(request.url).pathname.replace(/\/$/, '').split('/').slice(-1)[0];
    const route = pathname === 'health' ? '/health' : `/${pathname}`;
    const auth = await requireApprovedLocalUser(request);
    if ('error' in auth) return auth.error;
    return await handleCatalogRequest(request, route);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error('Erro inesperado no catalog-gateway:', message);
    return jsonResponse(request, { error: 'Erro interno do gateway.' }, 500);
  }
});
