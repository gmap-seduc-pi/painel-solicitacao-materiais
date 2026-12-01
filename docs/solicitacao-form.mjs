import { normalizarLocalizadores } from './domain.mjs';

export const MOTIVOS_SOLICITACAO = Object.freeze([
  'Adequação/Ampliação de Entidade',
  'Atender Denúncia',
  'Atender Necessidade',
  'Determinação Superior',
  'Furto',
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

function requiredText(value, label) {
  const normalized = String(value ?? '').trim();
  if (!normalized) throw new Error(`${label} é obrigatório.`);
  return normalized;
}

function option(value, options, label) {
  const normalized = requiredText(value, label);
  if (!options.includes(normalized)) throw new Error(`${label} inválido.`);
  return normalized;
}

export function validarSolicitacaoCompleta(input = {}) {
  if (!Array.isArray(input.itens) || input.itens.length === 0) {
    throw new Error('Inclua ao menos um item na solicitação.');
  }

  const itens = input.itens.map((item, index) => {
    const quantidade = Number(item.quantidadeSolicitada);
    if (!Number.isFinite(quantidade) || quantidade <= 0) {
      throw new Error(`A quantidade do item ${index + 1} deve ser maior que zero.`);
    }

    const prioridade = item.prioridade === '' || item.prioridade == null
      ? null
      : option(item.prioridade, PRIORIDADES_SOLICITACAO, 'Prioridade');

    return {
      material_ref: requiredText(item.materialRef, `Material do item ${index + 1}`),
      quantidade_solicitada: quantidade,
      prioridade,
      observacao_material: String(item.observacaoMaterial ?? '').trim() || null,
    };
  });

  return {
    status: 'NOVA',
    entidade_ref: requiredText(input.entidadeRef, 'Entidade'),
    motivo_solicitacao: option(input.motivoSolicitacao, MOTIVOS_SOLICITACAO, 'Motivo da solicitação'),
    ambiente: option(input.ambiente, AMBIENTES_SOLICITACAO, 'Ambiente'),
    localizadores: normalizarLocalizadores(input.localizadores ?? []),
    itens,
  };
}
