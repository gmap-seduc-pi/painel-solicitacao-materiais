import assert from 'node:assert/strict';
import test from 'node:test';
import {
  AMBIENTES_SOLICITACAO,
  MOTIVOS_SOLICITACAO,
  validarSolicitacaoCompleta,
} from '../docs/solicitacao-form.mjs';

const input = {
  entidadeRef: 'entidade-canonica-1',
  motivoSolicitacao: MOTIVOS_SOLICITACAO[2],
  ambiente: AMBIENTES_SOLICITACAO[15],
  localizadores: [{ origem: 'REDMINE', valor: '#1234' }],
  itens: [{ materialRef: 'MAT-001', quantidadeSolicitada: '2.5', prioridade: 'ALTA' }],
};

test('valida e normaliza o payload da nova solicitação sem persistir', () => {
  assert.deepEqual(validarSolicitacaoCompleta(input), {
    status: 'NOVA',
    entidade_ref: 'entidade-canonica-1',
    motivo_solicitacao: 'Atender Necessidade',
    ambiente: 'Sala AEE',
    localizadores: [{ origem: 'REDMINE', valor: '1234' }],
    itens: [{
      material_ref: 'MAT-001',
      quantidade_solicitada: 2.5,
      prioridade: 'ALTA',
      observacao_material: null,
    }],
  });
});

test('rejeita vocabulário inválido, item ausente e quantidade inválida', () => {
  assert.throws(() => validarSolicitacaoCompleta({ ...input, ambiente: 'Sala inexistente' }), /Ambiente inválido/);
  assert.throws(() => validarSolicitacaoCompleta({ ...input, itens: [] }), /ao menos um item/);
  assert.throws(() => validarSolicitacaoCompleta({ ...input, itens: [{ ...input.itens[0], quantidadeSolicitada: 0 }] }), /quantidade do item 1/);
});
