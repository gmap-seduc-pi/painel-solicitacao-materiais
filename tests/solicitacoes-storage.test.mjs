import assert from 'node:assert/strict';
import test from 'node:test';
import { createSolicitacoesStorage, PS_STORAGE_CONTRACT } from '../docs/solicitacoes-storage.mjs';

const ids = {
  user: '11111111-1111-4111-8111-111111111111',
  request: '22222222-2222-4222-8222-222222222222',
  item: '33333333-3333-4333-8333-333333333333',
};

function setup() {
  const calls = [];
  const bucket = {
    upload(path, file, options) {
      calls.push(['upload', path, file, options]);
      return Promise.resolve({ data: { path }, error: null });
    },
    remove(paths) {
      calls.push(['remove', paths]);
      return Promise.resolve({ data: [], error: null });
    },
    createSignedUrl(path, expiresIn) {
      calls.push(['createSignedUrl', path, expiresIn]);
      return Promise.resolve({ data: { signedUrl: `https://storage.test/${path}` }, error: null });
    },
  };
  return {
    calls,
    client: { storage: { from(name) { calls.push(['from', name]); return bucket; } } },
  };
}

test('storage envia provas visuais para caminho privado por usuário, solicitação e item', async () => {
  const { client, calls } = setup();
  const storage = createSolicitacoesStorage(client, { uuidFactory: () => '44444444-4444-4444-8444-444444444444' });
  const file = { name: 'fachada escola.png', type: 'image/png', size: 128 };

  const result = await storage.uploadProofs({
    userId: ids.user,
    solicitationId: ids.request,
    items: [{ itemId: ids.item, files: [file] }],
  });

  const expectedPath = `${PS_STORAGE_CONTRACT.pathPrefix}/${ids.user}/${ids.request}/${ids.item}/44444444-4444-4444-8444-444444444444-fachada-escola.png`;
  assert.equal(calls[0][0], 'from');
  assert.equal(calls[0][1], PS_STORAGE_CONTRACT.bucket);
  assert.equal(calls[1][1], expectedPath);
  assert.equal(result.paths[0], expectedPath);
  assert.deepEqual(result.proofsByItem[ids.item][0], {
    bucket: PS_STORAGE_CONTRACT.bucket,
    path: expectedPath,
    name: file.name,
    mime_type: file.type,
    size: file.size,
    uploaded_em: result.proofsByItem[ids.item][0].uploaded_em,
  });
});

test('storage rejeita tipo de arquivo não autorizado', async () => {
  const { client } = setup();
  const storage = createSolicitacoesStorage(client, { uuidFactory: () => ids.item });

  await assert.rejects(storage.uploadProofs({
    userId: ids.user,
    solicitationId: ids.request,
    items: [{ itemId: ids.item, files: [{ name: 'arquivo.gif', type: 'image/gif', size: 10 }] }],
  }), /JPG, PNG ou WebP/);
});

test('storage cria URL assinada para prova visual privada', async () => {
  const { client, calls } = setup();
  const storage = createSolicitacoesStorage(client);
  const path = `solicitacoes/${ids.user}/${ids.request}/${ids.item}/imagem.png`;

  const signedUrl = await storage.createSignedUrl(path, 600);

  assert.equal(signedUrl, `https://storage.test/${path}`);
  assert.deepEqual(calls.at(-1), ['createSignedUrl', path, 600]);
});
