import assert from 'node:assert/strict';
import test from 'node:test';
import { canEditSolicitacao, getSolicitacaoAction } from '../docs/solicitacoes-flow.mjs';

test('expõe aprovação somente para APROV em solicitação NOVA', () => {
  assert.equal(getSolicitacaoAction({ perfil: 'APROV', situacao: 'aprovado' }, { status: 'NOVA' }), 'approve');
  assert.equal(getSolicitacaoAction({ perfil: 'APROV', situacao: 'aprovado' }, { status: 'ANALISADA' }), null);
});

test('expõe despacho e finalização apenas aos papéis e estados correspondentes', () => {
  assert.equal(getSolicitacaoAction({ perfil: 'N2', situacao: 'aprovado' }, { status: 'ANALISADA' }), 'dispatch');
  assert.equal(getSolicitacaoAction({ perfil: 'N3', situacao: 'aprovado' }, { status: 'DESPACHADA' }), 'finalize');
  assert.equal(getSolicitacaoAction({ perfil: 'N3', situacao: 'pendente' }, { status: 'DESPACHADA' }), null);
});

test('expõe execução de triagem somente para N1 em TRIAGEM', () => {
  assert.equal(getSolicitacaoAction({ perfil: 'N1', situacao: 'aprovado' }, { status: 'TRIAGEM' }), 'complete-triage');
  assert.equal(getSolicitacaoAction({ perfil: 'N2', situacao: 'aprovado' }, { status: 'TRIAGEM' }), null);
  assert.equal(getSolicitacaoAction({ perfil: 'N1', situacao: 'pendente' }, { status: 'TRIAGEM' }), null);
});

test('expõe edição para qualquer papel aprovado somente em TRIAGEM ou NOVA', () => {
  assert.equal(canEditSolicitacao({ perfil: 'N1', situacao: 'aprovado' }, { status: 'TRIAGEM' }), true);
  assert.equal(canEditSolicitacao({ perfil: 'APROV', situacao: 'aprovado' }, { status: 'NOVA' }), true);
  assert.equal(canEditSolicitacao({ perfil: 'N2', situacao: 'aprovado' }, { status: 'NOVA' }), true);
  assert.equal(canEditSolicitacao({ perfil: 'N3', situacao: 'aprovado' }, { status: 'ANALISADA' }), false);
  assert.equal(canEditSolicitacao({ perfil: 'N1', situacao: 'pendente' }, { status: 'NOVA' }), false);
});
