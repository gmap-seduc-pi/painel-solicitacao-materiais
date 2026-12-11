export const MOTIVOS_SOLICITACAO = Object.freeze([
  'Adequação/Ampliação de Entidade',
  'Atender Denúncia',
  'Atender Necessidade',
  'Determinação Superior',
  'Extravio/Furto',
  'Inauguração de Entidade',
  'Substituição Patrimonial',
]);

export const AMBIENTES_SOLICITACAO = Object.freeze([
  'Administrativo',
  'Área de Convivência',
  'Área Poliesportiva',
  'Auditório',
  'Biblioteca',
  'Cozinha',
  'Dormitório',
  'Laboratório de Ciências',
  'Laboratório de Enfermagem',
  'Laboratório de Informática',
  'Laboratório de Matemática',
  'Laboratório de Robótica',
  'Laboratório Outros',
  'Pátio',
  'Refeitório',
  'Sala AEE',
  'Sala de Aula',
  'Sala de Descanso',
  'Sala Mediação Tecnológica',
  'Sala Professores',
  'Saúde Digital',
  'Vestiário',
]);

export const PRIORIDADES_SOLICITACAO = Object.freeze(['CRITICA', 'ALTA', 'MEDIA', 'BAIXA']);
export const ORIGENS_LOCALIZADOR = Object.freeze(['REDMINE', 'SEI', 'GMAP', 'OUTRA']);

function requiredText(value, label) {
  const normalized = String(value ?? '').trim();
  if (!normalized) throw new Error(`${label} é obrigatório.`);
  return normalized;
}

function optionalItemUuid(value, label) {
  const normalized = String(value ?? '').trim();
  if (!normalized) return null;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(normalized)) {
    throw new Error(`${label} deve ser um UUID válido.`);
  }
  return normalized;
}

function optionalSolicitationId(value, label) {
  const normalized = String(value ?? '').trim();
  if (!normalized) return null;
  if (!/^[1-9]\d*$/.test(normalized)) {
    throw new Error(`${label} deve ser um inteiro positivo.`);
  }
  return Number(normalized);
}

function option(value, options, label, { optional = false } = {}) {
  if (optional && (value === '' || value == null)) return null;
  const normalized = requiredText(value, label);
  if (!options.includes(normalized)) throw new Error(`${label} inválido.`);
  return normalized;
}

function normalizeLocalizadorValue(value, origin, itemIndex) {
  const normalized = String(value ?? '').trim();
  if (!normalized) return null;
  if (!origin) throw new Error(`Defina a origem do localizador antes do valor do item ${itemIndex}.`);
  if (origin === 'REDMINE') {
    const digits = normalized.replace(/^#/, '');
    if (!/^\d+$/.test(digits)) throw new Error(`Número Redmine do item ${itemIndex} inválido.`);
    return digits;
  }
  return normalized;
}

export function validarSolicitacaoCompleta(input = {}) {
  if (!Array.isArray(input.itens) || input.itens.length === 0) {
    throw new Error('Inclua ao menos um item na solicitação.');
  }

  const localizadorOrigem = option(
    input.localizadorOrigem,
    ORIGENS_LOCALIZADOR,
    'Origem do localizador',
    { optional: true },
  );
  const solicitacaoId = optionalSolicitationId(input.solicitacaoId, 'ID da solicitação');

  const itens = input.itens.map((item, index) => {
    const itemNumber = index + 1;
    const quantidade = Number(item.quantidadeSolicitada);
    if (!Number.isFinite(quantidade) || quantidade <= 0) {
      throw new Error(`A quantidade do item ${itemNumber} deve ser maior que zero.`);
    }

    const prioridade = option(item.prioridade, PRIORIDADES_SOLICITACAO, 'Prioridade', { optional: true });
    const motivo = option(item.motivoSolicitacao, MOTIVOS_SOLICITACAO, `Motivo da solicitação do item ${itemNumber}`);
    const ambiente = option(item.ambiente, AMBIENTES_SOLICITACAO, `Ambiente do item ${itemNumber}`);
    const itemId = optionalItemUuid(item.itemId, `ID do item ${itemNumber}`);

    const normalizedItem = {
      material_ref: requiredText(item.materialRef, `Material do item ${itemNumber}`),
      quantidade_solicitada: quantidade,
      prioridade,
      motivo_solicitacao: motivo,
      ambiente,
      localizador_valor: normalizeLocalizadorValue(item.localizadorValor, localizadorOrigem, itemNumber),
      observacao_material: String(item.observacaoMaterial ?? '').trim() || null,
      provas_visuais: Array.isArray(item.provasVisuais) ? item.provasVisuais : [],
    };
    if (itemId) normalizedItem.item_id = itemId;
    return normalizedItem;
  });

  const payload = {
    status: 'NOVA',
    entidade_ref: requiredText(input.entidadeRef, 'Entidade'),
    localizador_origem: localizadorOrigem,
    observacao_n1: String(input.observacaoN1 ?? '').trim() || null,
    itens,
  };
  if (solicitacaoId) payload.solicitacao_id = solicitacaoId;
  return payload;
}

export function validarSolicitacaoEdicao(input = {}) {
  const status = requiredText(input.status, 'Status');
  if (!['TRIAGEM', 'NOVA'].includes(status)) {
    throw new Error('Somente solicitações em TRIAGEM ou NOVA podem ser editadas.');
  }

  if (status === 'NOVA') {
    return {
      ...validarSolicitacaoCompleta(input),
      status,
    };
  }

  if (!Array.isArray(input.itens) || input.itens.length === 0) {
    throw new Error('Inclua ao menos um item na triagem.');
  }

  const localizadorOrigem = option(
    input.localizadorOrigem,
    ORIGENS_LOCALIZADOR,
    'Origem do localizador',
    { optional: true },
  );
  const itens = input.itens.map((item, index) => {
    const itemNumber = index + 1;
    const rawQuantity = String(item.quantidadeSolicitada ?? '').trim();
    const quantidade = rawQuantity ? Number(rawQuantity) : null;
    if (quantidade !== null && (!Number.isFinite(quantidade) || quantidade <= 0)) {
      throw new Error(`A quantidade do item ${itemNumber} deve ser maior que zero.`);
    }

    const prioridade = option(item.prioridade, PRIORIDADES_SOLICITACAO, 'Prioridade', { optional: true });
    const motivo = option(item.motivoSolicitacao, MOTIVOS_SOLICITACAO, `Motivo da solicitação do item ${itemNumber}`, { optional: true });
    const ambiente = option(item.ambiente, AMBIENTES_SOLICITACAO, `Ambiente do item ${itemNumber}`, { optional: true });
    const itemId = optionalItemUuid(item.itemId, `ID do item ${itemNumber}`);
    const normalizedItem = {
      material_ref: requiredText(item.materialRef, `Material do item ${itemNumber}`),
      quantidade_solicitada: quantidade,
      prioridade,
      motivo_solicitacao: motivo,
      ambiente,
      localizador_valor: normalizeLocalizadorValue(item.localizadorValor, localizadorOrigem, itemNumber),
      observacao_material: String(item.observacaoMaterial ?? '').trim() || null,
      provas_visuais: Array.isArray(item.provasVisuais) ? item.provasVisuais : [],
    };
    if (itemId) normalizedItem.item_id = itemId;
    return normalizedItem;
  });

  const payload = {
    status,
    entidade_ref: requiredText(input.entidadeRef, 'Entidade'),
    localizador_origem: localizadorOrigem,
    observacao_n1: String(input.observacaoN1 ?? '').trim() || null,
    itens,
  };
  const solicitationId = optionalSolicitationId(input.solicitacaoId, 'ID da solicitação');
  if (solicitationId) payload.solicitacao_id = solicitationId;
  return payload;
}
