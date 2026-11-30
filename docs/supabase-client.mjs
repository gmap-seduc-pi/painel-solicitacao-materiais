export function isSolicitacoesConfigured(config = {}) {
  return Boolean(config.solicitacoesSupabaseUrl && config.solicitacoesSupabaseAnonKey);
}

export function createSolicitacoesClient(config = {}, supabaseLibrary = globalThis.supabase) {
  if (!isSolicitacoesConfigured(config)) return null;
  if (!supabaseLibrary || typeof supabaseLibrary.createClient !== 'function') {
    throw new TypeError('A biblioteca Supabase não está disponível para o Painel de Solicitações.');
  }

  return supabaseLibrary.createClient(
    config.solicitacoesSupabaseUrl,
    config.solicitacoesSupabaseAnonKey,
    {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    },
  );
}
