import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createCadastrosGmapClient,
  isCadastrosGmapConfigured,
} from '../docs/supabase-client.mjs';

const config = {
  cadastrosGmapSupabaseUrl: 'https://cadastros.example.supabase.co',
  cadastrosGmapSupabaseAnonKey: 'public-key',
};

test('detecta configuração incompleta sem criar cliente', () => {
  assert.equal(isCadastrosGmapConfigured({}), false);
  assert.equal(createCadastrosGmapClient({}), null);
});

test('cria cliente do Shared Kernel com sessão persistente', () => {
  const calls = [];
  const library = {
    createClient(url, key, options) {
      calls.push({ url, key, options });
      return { kind: 'client' };
    },
  };

  assert.deepEqual(createCadastrosGmapClient(config, library), { kind: 'client' });
  assert.deepEqual(calls, [{
    url: config.cadastrosGmapSupabaseUrl,
    key: config.cadastrosGmapSupabaseAnonKey,
    options: { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } },
  }]);
});

test('exige biblioteca Supabase quando há configuração', () => {
  assert.throws(() => createCadastrosGmapClient(config, null), /biblioteca Supabase/);
});
