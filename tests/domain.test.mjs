import assert from 'node:assert/strict';
import test from 'node:test';
import {
  derivarTipoLiberacao,
  normalizarLocalizadores,
  validarRascunhoSolicitacao,
} from '../docs/domain.mjs';

test('distingue pendente, rejeitada, parcial, total e acima do solicitado', () => {
  assert.equal(derivarTipoLiberacao(10, null), 'PENDENTE');
  assert.equal(derivarTipoLiberacao(10, 0), 'REJEITADA');
  assert.equal(derivarTipoLiberacao(10, 5), 'PARCIAL');
  assert.equal(derivarTipoLiberacao(10, 10), 'TOTAL');
  assert.equal(derivarTipoLiberacao(10, 15), 'ACIMA_SOLICITADO');
});

test('rejeita quantidade solicitada inválida', () => {
  assert.throws(() => derivarTipoLiberacao(0, null), /maior que zero/);
  assert.throws(() => derivarTipoLiberacao(10, -1), /maior ou igual a zero/);
});

test('normaliza tags Redmine e preserva dados opcionais SEI', () => {
  assert.deepEqual(normalizarLocalizadores([
    { origem: 'redmine', valor: '#84219' },
    { origem: 'sei', valor: 'processo - documento', processo: 'processo', documento: 'documento' },
  ]), [
    { origem: 'REDMINE', valor: '84219' },
    { origem: 'SEI', valor: 'processo - documento', processo: 'processo', documento: 'documento' },
  ]);
});

test('permite localizador repetido na mesma solicitação e rejeita origem inválida', () => {
  assert.deepEqual(normalizarLocalizadores([
    { origem: 'REDMINE', valor: '84219' },
    { origem: 'REDMINE', valor: '#84219' },
  ]), [
    { origem: 'REDMINE', valor: '84219' },
    { origem: 'REDMINE', valor: '84219' },
  ]);
  assert.throws(() => normalizarLocalizadores([{ origem: 'OUTRO', valor: '1' }]), /inválida/);
  assert.throws(() => normalizarLocalizadores([{ origem: 'DELIBERACAO', valor: '1' }]), /inválida/);
});

test('exige item ao passar para NOVA, mas aceita triagem vazia', () => {
  assert.equal(validarRascunhoSolicitacao({ status: 'TRIAGEM', itens: [] }), true);
  assert.throws(() => validarRascunhoSolicitacao({ status: 'NOVA', itens: [] }), /ao menos um item/);
});
