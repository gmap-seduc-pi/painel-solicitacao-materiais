import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createSolicitacoesClient,
  isSolicitacoesConfigured,
} from '../docs/supabase-client.mjs';

const config = {
  solicitacoesSupabaseUrl: 'https://solicitacoes.example.supabase.co',
  solicitacoesSupabaseAnonKey: 'public-key',
};

test('detecta configuração incompleta sem criar cliente', () => {
  assert.equal(isSolicitacoesConfigured({}), false);
  assert.equal(createSolicitacoesClient({}), null);
});

test('cria cliente local com sessão persistente', () => {
  const calls = [];
  const library = {
    createClient(url, key, options) {
      calls.push({ url, key, options });
      return { kind: 'client' };
    },
  };

  assert.deepEqual(createSolicitacoesClient(config, library), { kind: 'client' });
  assert.deepEqual(calls, [{
    url: config.solicitacoesSupabaseUrl,
    key: config.solicitacoesSupabaseAnonKey,
    options: { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } },
  }]);
});

test('exige biblioteca Supabase quando há configuração', () => {
  assert.throws(() => createSolicitacoesClient(config, null), /biblioteca Supabase/);
});
