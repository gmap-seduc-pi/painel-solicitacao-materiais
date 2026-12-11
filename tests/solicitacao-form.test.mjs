import assert from 'node:assert/strict';
import test from 'node:test';
import {
  AMBIENTES_SOLICITACAO,
  MOTIVOS_SOLICITACAO,
  ORIGENS_LOCALIZADOR,
  validarSolicitacaoCompleta,
  validarSolicitacaoEdicao,
} from '../docs/solicitacao-form.mjs';

const input = {
  entidadeRef: 'entidade-canonica-1',
  localizadorOrigem: 'REDMINE',
  observacaoN1: 'Conferir a necessidade com a entidade.',
  itens: [{
    materialRef: 'MAT-001',
    quantidadeSolicitada: '2.5',
    prioridade: 'ALTA',
    motivoSolicitacao: MOTIVOS_SOLICITACAO[2],
    ambiente: AMBIENTES_SOLICITACAO[15],
    localizadorValor: '#1234',
  }],
};

test('valida e normaliza o payload de cabeçalho e itens sem persistir', () => {
  assert.deepEqual(validarSolicitacaoCompleta(input), {
    status: 'NOVA',
    entidade_ref: 'entidade-canonica-1',
    localizador_origem: 'REDMINE',
    observacao_n1: 'Conferir a necessidade com a entidade.',
    itens: [{
      material_ref: 'MAT-001',
      quantidade_solicitada: 2.5,
      prioridade: 'ALTA',
      motivo_solicitacao: 'Atender Necessidade',
      ambiente: 'Sala AEE',
      localizador_valor: '1234',
      observacao_material: null,
      provas_visuais: [],
    }],
  });
});

test('mantém os vocabulários atuais do formulário', () => {
  assert.ok(MOTIVOS_SOLICITACAO.includes('Extravio/Furto'));
  assert.equal(MOTIVOS_SOLICITACAO.includes('Furto'), false);
  assert.deepEqual(ORIGENS_LOCALIZADOR, ['REDMINE', 'SEI', 'GMAP', 'OUTRA']);
  assert.throws(() => validarSolicitacaoCompleta({
    ...input,
    localizadorOrigem: 'DELIBERACAO',
  }), /Origem do localizador inválido/);
});

test('rejeita vocabulário inválido, item ausente e quantidade inválida', () => {
  assert.throws(() => validarSolicitacaoCompleta({
    ...input,
    itens: [{ ...input.itens[0], ambiente: 'Sala inexistente' }],
  }), /Ambiente do item 1 inválido/);
  assert.throws(() => validarSolicitacaoCompleta({ ...input, itens: [] }), /ao menos um item/);
  assert.throws(() => validarSolicitacaoCompleta({ ...input, itens: [{ ...input.itens[0], quantidadeSolicitada: 0 }] }), /quantidade do item 1/);
  assert.throws(() => validarSolicitacaoCompleta({
    ...input,
    localizadorOrigem: null,
    itens: [{ ...input.itens[0], localizadorValor: '1234' }],
  }), /Defina a origem do localizador/);
});

test('permite o mesmo localizador em itens diferentes da mesma solicitação', () => {
  const payload = validarSolicitacaoCompleta({
    ...input,
    itens: [
      input.itens[0],
      { ...input.itens[0], materialRef: 'MAT-002' },
    ],
  });

  assert.deepEqual(payload.itens.map((item) => item.localizador_valor), ['1234', '1234']);
});

test('permite editar uma triagem ainda incompleta', () => {
  const payload = validarSolicitacaoEdicao({
    status: 'TRIAGEM',
    solicitacaoId: 12,
    entidadeRef: 'entidade-canonica-1',
    itens: [{ itemId: '11111111-1111-4111-8111-111111111111', materialRef: 'MAT-001' }],
  });

  assert.equal(payload.status, 'TRIAGEM');
  assert.equal(payload.solicitacao_id, 12);
  assert.equal(payload.itens[0].quantidade_solicitada, null);
});

test('bloqueia edição de solicitação já analisada', () => {
  assert.throws(() => validarSolicitacaoEdicao({
    status: 'ANALISADA',
    entidadeRef: 'entidade-canonica-1',
    itens: [],
  }), /TRIAGEM ou NOVA/);
});
