const ORIGENS_LOCALIZADOR = new Set([
  'REDMINE',
  'SEI',
  'GMAP',
  'DELIBERACAO',
  'OUTRA',
]);

export const STATUS_SOLICITACAO = Object.freeze([
  'TRIAGEM',
  'NOVA',
  'ANALISADA',
  'DESPACHADA',
  'FINALIZADA',
]);

export function derivarTipoLiberacao(quantidadeSolicitada, quantidadeLiberada) {
  const solicitada = Number(quantidadeSolicitada);

  if (!Number.isFinite(solicitada) || solicitada <= 0) {
    throw new Error('A quantidade solicitada deve ser maior que zero.');
  }

  if (quantidadeLiberada === null || quantidadeLiberada === undefined || quantidadeLiberada === '') {
    return 'PENDENTE';
  }

  const liberada = Number(quantidadeLiberada);
  if (!Number.isFinite(liberada) || liberada < 0) {
    throw new Error('A quantidade liberada deve ser nula ou maior ou igual a zero.');
  }

  if (liberada === 0) return 'REJEITADA';
  if (liberada < solicitada) return 'PARCIAL';
  if (liberada === solicitada) return 'TOTAL';
  return 'ACIMA_SOLICITADO';
}

export function normalizarLocalizadores(localizadores) {
  if (!Array.isArray(localizadores)) {
    throw new Error('Localizadores devem ser um array.');
  }

  const vistos = new Set();
  return localizadores.map((tag) => {
    if (!tag || typeof tag !== 'object' || Array.isArray(tag)) {
      throw new Error('Cada localizador deve ser um objeto.');
    }

    const origem = String(tag.origem ?? '').trim().toUpperCase();
    const valorBruto = String(tag.valor ?? '').trim();
    if (!ORIGENS_LOCALIZADOR.has(origem)) {
      throw new Error(`Origem de localizador inválida: ${origem || 'vazia'}.`);
    }
    if (!valorBruto) {
      throw new Error('O valor do localizador não pode ser vazio.');
    }

    const valor = origem === 'REDMINE' ? valorBruto.replace(/^#/, '') : valorBruto;
    if (origem === 'REDMINE' && !/^\d+$/.test(valor)) {
      throw new Error('Número Redmine inválido.');
    }

    const chave = `${origem}\u0000${valor}`;
    if (vistos.has(chave)) {
      throw new Error(`Localizador duplicado: ${origem}:${valor}.`);
    }
    vistos.add(chave);

    const normalizado = { origem, valor };
    for (const campo of ['processo', 'documento']) {
      if (tag[campo] !== undefined && tag[campo] !== null && String(tag[campo]).trim()) {
        normalizado[campo] = String(tag[campo]).trim();
      }
    }
    return normalizado;
  });
}

export function validarRascunhoSolicitacao({ status = 'TRIAGEM', itens = [] } = {}) {
  if (!STATUS_SOLICITACAO.includes(status)) {
    throw new Error(`Status inválido: ${status}.`);
  }
  if (!Array.isArray(itens)) {
    throw new Error('Itens devem ser um array.');
  }
  if (status === 'NOVA' && itens.length === 0) {
    throw new Error('Uma solicitação NOVA deve possuir ao menos um item.');
  }
  return true;
}
