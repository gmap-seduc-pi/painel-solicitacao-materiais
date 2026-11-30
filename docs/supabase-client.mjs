export function isCadastrosGmapConfigured(config = {}) {
  return Boolean(config.cadastrosGmapSupabaseUrl && config.cadastrosGmapSupabaseAnonKey);
}

export function createCadastrosGmapClient(config = {}, supabaseLibrary = globalThis.supabase) {
  if (!isCadastrosGmapConfigured(config)) return null;
  if (!supabaseLibrary || typeof supabaseLibrary.createClient !== 'function') {
    throw new TypeError('A biblioteca Supabase não está disponível para cadastros-gmap.');
  }

  return supabaseLibrary.createClient(
    config.cadastrosGmapSupabaseUrl,
    config.cadastrosGmapSupabaseAnonKey,
    {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    },
  );
}
