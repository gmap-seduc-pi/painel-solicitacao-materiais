import assert from 'node:assert/strict';
import test from 'node:test';
import { createPerfisAdmin, PAPEIS_LOCAIS } from '../docs/perfis-admin.mjs';

function fakeClient() {
  const calls = [];
  return {
    calls,
    rpc(name, args) {
      calls.push([name, args]);
      return Promise.resolve({ data: null, error: null });
    },
  };
}

test('adapter expõe somente papéis locais do domínio', () => {
  assert.deepEqual(PAPEIS_LOCAIS, ['N1', 'N2', 'N3', 'APROV', 'MASTER']);
});

test('adapter encaminha decisões de perfil para RPCs protegidas', async () => {
  const client = fakeClient();
  const admin = createPerfisAdmin(client);

  await admin.aprovar({ userId: 'user-1', perfil: 'N1', nome: 'Pessoa 1' });
  await admin.recusar({ userId: 'user-2', motivo: 'Sem autorização' });
  await admin.bloquear({ userId: 'user-3', motivo: 'Acesso suspenso' });
  await admin.desbloquear('user-3');
  await admin.temPapel('MASTER');

  assert.deepEqual(client.calls, [
    ['ps_aprovar_perfil', { p_user_id: 'user-1', p_perfil: 'N1', p_nome: 'Pessoa 1' }],
    ['ps_recusar_perfil', { p_user_id: 'user-2', p_motivo: 'Sem autorização' }],
    ['ps_bloquear_perfil', { p_user_id: 'user-3', p_motivo: 'Acesso suspenso' }],
    ['ps_desbloquear_perfil', { p_user_id: 'user-3' }],
    ['ps_tem_papel', { p_papel: 'MASTER' }],
  ]);
});

test('adapter rejeita cliente, usuário e papel inválidos', () => {
  assert.throws(() => createPerfisAdmin(), /cliente Supabase válido/);
  const admin = createPerfisAdmin(fakeClient());
  assert.throws(() => admin.temPapel('gmap'), /Papel local inválido/);
  assert.throws(() => admin.aprovar({ userId: '', perfil: 'N1' }), /userId é obrigatório/);
  assert.throws(() => admin.aprovar({ userId: 'user-1', perfil: 'tecnico' }), /Papel local inválido/);
});
