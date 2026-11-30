# Guardrails do projeto

## Escopo autorizado

Os agentes deste repositório podem implementar somente o domínio de Solicitações de Materiais.

O domínio canônico dos cadastros compartilhados é o repositório [`cadastros-gmap`](https://github.com/gmap-seduc-pi/cadastros-gmap), no Supabase `lqcociwpsuzgfebhkyzf` (`https://lqcociwpsuzgfebhkyzf.supabase.co`). O Painel O.S. não é mais fonte de Entidades, Materiais ou Usuários.

O projeto `yalowuzaeppcthxdvjgv` é o Supabase autorizado para a persistência exclusiva do domínio de Solicitações deste repositório (`https://yalowuzaeppcthxdvjgv.supabase.co`). O agente pode criar e alterar somente as tabelas próprias do Painel de Solicitações nesse projeto.

O escopo de escrita autorizado para agentes no Supabase de Solicitações é:

- `public.ps_solicitacoes`;
- `public.ps_itens_solicitacao`.
- `public.ps_perfis`;
- `public.ps_perfis_log`;
- `public.ps_acessos`;
- `public.ps_auditoria`.

O domínio de O.S. e o Shared Kernel de cadastros são somente leitura para agentes. Entidades e Materiais devem ser consumidos do `cadastros-gmap`, por suas views/tabelas de leitura autorizadas: `public.v_entidades` e `public.v_materiais`. Usuários, perfis, login, acessos e auditoria do Painel de Solicitações são próprios deste projeto e não devem ser consultados ou duplicados a partir do `cadastros-gmap` ou do Painel O.S. O Shared Kernel permanece no projeto `lqcociwpsuzgfebhkyzf`; nenhuma alteração de schema, tabela, policy, função ou dado é autorizada ali.

O domínio de Solicitações permanece próprio deste projeto: solicitações, itens, fluxo, aprovação por item, papéis N1/N2/N3/APROV e regras de auditoria específicas.

Não criar tabelas duplicadas, não alterar schema compartilhado e não ampliar permissões para contornar uma limitação de integração.

## Exceções

Qualquer alteração nos domínios somente leitura depende de autorização direta do Felipe, solicitada pelo responsável do projeto. Essa autorização é excepcional e não se transfere automaticamente aos agentes.

O agente não executa a exceção nem aplica a alteração. Pode preparar diagnóstico, SQL ou instruções para que o responsável execute manualmente a operação autorizada e registre sua evidência.

## Regras operacionais

- Migrations remotas do domínio de Solicitações podem ser executadas somente no projeto `yalowuzaeppcthxdvjgv` e dentro das tabelas próprias autorizadas; migrations em qualquer outro projeto exigem autorização explícita do respectivo responsável.
- Não usar `service_role` no frontend, no Git ou no chat.
- Tratar Entidades e Materiais do `cadastros-gmap` como contratos externos somente leitura; não tratar Usuários, perfis ou Auth do Shared Kernel como identidade deste painel.
- Não usar o Supabase/Painel O.S. como origem dos cadastros compartilhados e não criar integração direta painel-a-painel.
- Se uma funcionalidade exigir escrita no Shared Kernel `lqcociwpsuzgfebhkyzf` ou no domínio de O.S., parar e documentar o bloqueio.
- Ao concluir cada demanda, registrar o incremento no ai-memory e pausar para revisão/commit do responsável.
