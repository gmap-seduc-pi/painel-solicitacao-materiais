export const PS_STORAGE_CONTRACT = Object.freeze({
  bucket: 'ps-provas',
  maxFileSize: 5 * 1024 * 1024,
  allowedMimeTypes: Object.freeze(['image/jpeg', 'image/png', 'image/webp']),
  pathPrefix: 'solicitacoes',
});

function requireClient(client) {
  if (!client?.storage || typeof client.storage.from !== 'function') {
    throw new TypeError('Um cliente Supabase com Storage é necessário.');
  }
}

function requireUuid(value, label) {
  const normalized = String(value ?? '').trim();
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(normalized)) {
    throw new TypeError(`${label} deve ser um UUID válido.`);
  }
  return normalized;
}

function requireSolicitationId(value, label) {
  const normalized = String(value ?? '').trim();
  if (!/^[1-9]\d*$/.test(normalized)) {
    throw new TypeError(`${label} deve ser um inteiro positivo.`);
  }
  return normalized;
}

function createUuid() {
  if (typeof globalThis.crypto?.randomUUID === 'function') return globalThis.crypto.randomUUID();
  throw new Error('O navegador não oferece UUID seguro para o upload.');
}

function safeFileName(name) {
  const normalized = String(name || 'imagem')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100);
  return normalized || 'imagem';
}

function validateFile(file) {
  const mimeType = String(file?.type || '').toLowerCase();
  const size = Number(file?.size || 0);
  if (!PS_STORAGE_CONTRACT.allowedMimeTypes.includes(mimeType)) {
    throw new Error('A prova visual deve ser JPG, PNG ou WebP.');
  }
  if (!Number.isFinite(size) || size <= 0 || size > PS_STORAGE_CONTRACT.maxFileSize) {
    throw new Error('Cada prova visual deve ter no máximo 5 MiB.');
  }
}

export function createSolicitacoesStorage(client, { uuidFactory = createUuid } = {}) {
  requireClient(client);
  if (typeof uuidFactory !== 'function') throw new TypeError('uuidFactory deve ser uma função.');

  const bucket = client.storage.from(PS_STORAGE_CONTRACT.bucket);

  async function remove(paths) {
    const normalizedPaths = [...new Set((paths || []).map((path) => String(path || '').trim()).filter(Boolean))];
    if (!normalizedPaths.length) return;
    if (typeof bucket.remove !== 'function') return;
    const { error } = await bucket.remove(normalizedPaths);
    if (error) throw error;
  }

  return Object.freeze({
    async uploadProofs({ userId, solicitationId, items = [] } = {}) {
      const ownerId = requireUuid(userId, 'userId');
      const requestId = requireSolicitationId(solicitationId, 'solicitationId');
      const uploadedPaths = [];
      const proofsByItem = {};

      try {
        for (const item of items) {
          const itemId = requireUuid(item?.itemId, 'itemId');
          const files = Array.isArray(item?.files) ? item.files : [];
          const proofs = [];

          for (const file of files) {
            validateFile(file);
            const path = `${PS_STORAGE_CONTRACT.pathPrefix}/${ownerId}/${requestId}/${itemId}/${uuidFactory()}-${safeFileName(file.name)}`;
            const { error } = await bucket.upload(path, file, {
              cacheControl: '3600',
              contentType: file.type,
              upsert: false,
            });
            if (error) throw error;
            uploadedPaths.push(path);
            proofs.push({
              bucket: PS_STORAGE_CONTRACT.bucket,
              path,
              name: String(file.name || 'imagem'),
              mime_type: String(file.type || ''),
              size: Number(file.size || 0),
              uploaded_em: new Date().toISOString(),
            });
          }

          proofsByItem[itemId] = proofs;
        }
      } catch (error) {
        try {
          await remove(uploadedPaths);
        } catch {
          // Preserve the original upload error; cleanup can be retried manually.
        }
        throw error;
      }

      return { proofsByItem, paths: uploadedPaths };
    },

    async createSignedUrl(path, expiresIn = 300) {
      const normalizedPath = String(path || '').trim();
      if (!normalizedPath) return null;
      if (typeof bucket.createSignedUrl !== 'function') return null;
      const { data, error } = await bucket.createSignedUrl(normalizedPath, expiresIn);
      if (error) throw error;
      return data?.signedUrl || null;
    },

    remove,
  });
}
