# Guardrails do projeto

## Escopo autorizado

Os agentes deste repositório podem implementar somente o domínio de Solicitações de Materiais.

O único projeto Supabase ativo e autorizado para este projeto é o Supabase de Felipe (`kwxdctyrxfkpgmkigrao`). O projeto `yalowuzaeppcthxdvjgv`, anteriormente considerado para o Painel de Solicitações, está excluído do escopo operacional e não deve ser acessado, configurado ou migrado.

O único escopo de escrita autorizado para agentes no Supabase centralizado é:

- `public.ps_solicitacoes`;
- `public.ps_itens_solicitacao`.

O domínio de O.S. e os cadastros compartilhados originalmente mantidos pelo projeto de O.S. são somente leitura para agentes: usuários, perfis, entidades e materiais, além de contratos, medição, fiscalização, faturamento, estoque, Storage, funções e policies existentes.

Não criar tabelas duplicadas, não alterar schema compartilhado e não ampliar permissões para contornar uma limitação de integração.

## Exceções

Qualquer alteração nos domínios somente leitura depende de autorização direta do Felipe, solicitada pelo responsável do projeto. Essa autorização é excepcional e não se transfere automaticamente aos agentes.

O agente não executa a exceção nem aplica a alteração. Pode preparar diagnóstico, SQL ou instruções para que o responsável execute manualmente a operação autorizada e registre sua evidência.

## Regras operacionais

- Não executar migrations remotas sem autorização explícita do responsável.
- Não usar `service_role` no frontend, no Git ou no chat.
- Tratar entidades, materiais, usuários e perfis como contratos externos somente leitura.
- Se uma funcionalidade exigir escrita em uma base protegida por este guardrail, parar e documentar o bloqueio.
- Ao concluir cada demanda, registrar o incremento no ai-memory e pausar para revisão/commit do responsável.
