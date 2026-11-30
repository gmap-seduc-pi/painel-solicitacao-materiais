# Painel de Solicitações de Materiais — GMAP/SEDUC-PI

Aplicação HTML/CSS/JavaScript para o domínio de Solicitações de Materiais, preservando a identidade visual do Painel O.S. sem acoplar os dois painéis.

## Arquitetura

O Shared Kernel canônico de Entidades, Materiais e Usuários é o repositório [`cadastros-gmap`](https://github.com/gmap-seduc-pi/cadastros-gmap), no Supabase `lqcociwpsuzgfebhkyzf`.

O painel consome somente:

- `public.v_entidades`, identificador `id TEXT`;
- `public.v_materiais`, identificador `codigo TEXT`;
- `public.perfis`, identificador `user_id UUID`.

As tabelas `ps_solicitacoes` e `ps_itens_solicitacao` pertencem ao domínio de Solicitações. Não duplicar cadastros compartilhados e não usar o Painel O.S. como fonte de Entidades, Materiais ou Usuários.

## Desenvolvimento

```powershell
npm install
npm test
```

O navegador usa `docs/config.js`, criado localmente a partir de `docs/config.example.js`. Nunca colocar chaves secretas ou `service_role` no frontend.

As variáveis de integração estão documentadas em `.env.example`. A persistência própria das tabelas `ps_*` usa o Supabase `yalowuzaeppcthxdvjgv`; a escrita do agente permanece limitada às duas tabelas do domínio de Solicitações. O Shared Kernel `cadastros-gmap` continua somente leitura.

## Guardrails

- Executar migrations remotas somente no projeto `yalowuzaeppcthxdvjgv`, restritas às duas tabelas do domínio; qualquer outro projeto exige autorização do responsável.
- Não alterar o `cadastros-gmap` nem o domínio do Painel O.S.
- Não criar Entidades, Materiais ou Usuários duplicados.
- Implementar somente o domínio de Solicitações neste repositório.
- Registrar cada incremento no ai-memory e pausar para revisão/commit.

Documentação de integração: [`manual/CONTRATOS_DE_INTEGRACAO.md`](manual/CONTRATOS_DE_INTEGRACAO.md).
