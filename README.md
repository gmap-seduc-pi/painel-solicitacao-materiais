# Painel de Solicitações de Materiais — GMAP/SEDUC-PI

Aplicação HTML/CSS/JavaScript para o domínio de Solicitações de Materiais, preservando a identidade visual do Painel O.S. sem acoplar os dois painéis.

## Arquitetura

O Shared Kernel canônico de Entidades e Materiais é o repositório [`cadastros-gmap`](https://github.com/gmap-seduc-pi/cadastros-gmap), no Supabase `lqcociwpsuzgfebhkyzf`.

O painel consome somente:

- `public.v_entidades`, identificador `id TEXT`;
- `public.v_materiais`, identificador `codigo TEXT`;

O login, os perfis, os acessos e a auditoria do Painel de Solicitações são próprios e ficam nas tabelas `ps_perfis`, `ps_perfis_log`, `ps_acessos` e `ps_auditoria`. As tabelas `ps_solicitacoes` e `ps_itens_solicitacao` pertencem ao domínio de Solicitações. Não duplicar Entidades ou Materiais e não usar o Painel O.S. como fonte dos cadastros compartilhados.

## Desenvolvimento

```powershell
npm install
npm test
```

O navegador usa `docs/config.js`, criado localmente a partir de `docs/config.example.js`. Nunca colocar chaves secretas ou `service_role` no frontend.

As variáveis de integração estão documentadas em `.env.example`. A persistência, identidade e auditoria próprias usam o Supabase `yalowuzaeppcthxdvjgv`; o Shared Kernel `cadastros-gmap` continua somente leitura para Entidades e Materiais.

## Guardrails

- Executar migrations remotas somente no projeto `yalowuzaeppcthxdvjgv`, restritas às tabelas próprias autorizadas; qualquer outro projeto exige autorização do responsável.
- Não alterar o `cadastros-gmap` nem o domínio do Painel O.S.
- Não criar Entidades, Materiais ou Usuários duplicados.
- Implementar somente o domínio de Solicitações neste repositório.
- Registrar cada incremento no ai-memory e pausar para revisão/commit.

Documentação de integração: [`manual/CONTRATOS_DE_INTEGRACAO.md`](manual/CONTRATOS_DE_INTEGRACAO.md).
