# Contratos de integração — cadastros-gmap

Este documento registra o diagnóstico do contrato entre o Painel de Solicitações e o Shared Kernel de cadastros da GMAP.

## Estado do diagnóstico

| Área | Estado | Evidência atual |
|---|---|---|
| Shared Kernel | Confirmado | Repositório [`cadastros-gmap`](https://github.com/gmap-seduc-pi/cadastros-gmap), Supabase `lqcociwpsuzgfebhkyzf` (`https://lqcociwpsuzgfebhkyzf.supabase.co`). |
| `auth.users` | Confirmado | `public.perfis.user_id` é `UUID` e referencia `auth.users(id)`; trigger `ao_criar_usuario` chama `public.novo_usuario()`. |
| Entidades canônicas | Confirmado | `public.v_entidades` expõe `id TEXT`, `nome`, `inep`, `municipio`, `gre_rotulo`, `tipologia`, `eh_escola`, `zona`, `endereco` e `ativo`. |
| Materiais canônicos | Confirmado | `public.v_materiais` expõe `codigo TEXT`, `descricao`, `classe`, `tipo_controle` e `ativo`. |
| Usuários canônicos | Confirmado | `public.perfis` expõe `user_id UUID`, `email`, `nome`, `perfil` e `situacao`. |
| Fonte de autorização N1/N2/N3 | Bloqueante confirmado | `public.acessos` é somente log de acesso; `public.perfis` não possui campos de ilha ou nível N1/N2/N3; a fonte canônica ainda não foi identificada. |
| RLS e policies | Confirmado | Todas as tabelas públicas existentes consultadas têm RLS habilitada; policies do O.S. permanecem intocadas. |
| Catálogo de materiais | Confirmado | O catálogo canônico é `public.v_materiais` do `cadastros-gmap`; `public.contrato_itens` não deve ser reutilizada. |
| Storage | Confirmado | Existe apenas bucket privado `os-assinadas`, PDF até 10 MiB; não reutilizar para provas de Solicitações. |

O fato de o Shared Kernel estar identificado não autoriza migrations remotas, alteração dos cadastros canônicos ou uso de `public.contrato_itens` como catálogo de materiais.

## Guardrail de escrita

Os agentes deste repositório têm autorização de escrita somente para o domínio de Solicitações, no projeto Supabase `yalowuzaeppcthxdvjgv` (`https://yalowuzaeppcthxdvjgv.supabase.co`):

- `public.ps_solicitacoes`;
- `public.ps_itens_solicitacao`.

O domínio de O.S. e o Shared Kernel `cadastros-gmap` permanecem somente leitura para agentes. A autorização de escrita não se estende ao projeto `lqcociwpsuzgfebhkyzf`, onde qualquer alteração depende de autorização direta do responsável pelo Shared Kernel. O agente pode preparar diagnóstico, SQL ou instruções, mas não aplicar alterações nesse projeto.

## Incremento implementado — Slice 1.1

Foi implementado o bootstrap de autenticação do frontend contra o Supabase canônico do `cadastros-gmap`, usando exclusivamente a chave pública `anon` fornecida em configuração local. Após autenticação, a aplicação consulta somente leitura:

- `public.v_entidades`, com amostra limitada de entidades ativas;
- `public.v_materiais`, com amostra limitada de materiais ativos;
- `public.perfis`, para o perfil do usuário autenticado.

O adapter está em `docs/cadastros-gmap.mjs` e a criação segura do cliente está em `docs/supabase-client.mjs`. Não há escrita no Shared Kernel, não há uso de `service_role` e o Slice 1.1 não configura nem acessa a persistência `ps_*`. O próximo bloqueio funcional permanece sendo confirmar o contrato de autorização granular N1/N2/N3/APROV; o projeto autorizado para persistência própria é `yalowuzaeppcthxdvjgv`.

## Incremento implementado — Slice 1.2

A migration `supabase/migrations/20261130140000_ps_duas_tabelas_solicitacoes.sql` foi revisada contra o modelo corrigido do domínio e aplicada no projeto autorizado. Ela cria somente `public.ps_solicitacoes` e `public.ps_itens_solicitacao`, mantém apenas a FK local item → solicitação, usa referências lógicas aos IDs externos e remove as colunas residuais `finalizacao_modo`, `versao`, `historico`, `legado_metadados`, `decidido_por`, `decidido_em`, `criado_em` e `atualizado_em` do item. `motivo_solicitacao` e `ambiente` ficam na solicitação com vocabulário fechado.

A primeira tentativa foi bloqueada pelo estado `INACTIVE`; após a reativação, a migration foi aplicada com `supabase db push --remote=yalowuzaeppcthxdvjgv --yes`. A verificação somente leitura confirmou as tabelas, constraints, índices, RLS habilitada, zero policies e zero colunas residuais. Nenhum projeto externo foi modificado.

## Evidência do diagnóstico remoto

Executado em 30/11/2026 com `npx supabase db query --remote=lqcociwpsuzgfebhkyzf --read-only`, sem leitura de registros nem alteração de dados ou schema:

- PostgreSQL `17.11`; `gen_random_uuid()` disponível.
- `public.entidades.id` é `TEXT`; `public.materiais.codigo` é `TEXT`; `public.perfis.user_id` é `UUID`.
- As views `public.v_entidades` e `public.v_materiais` existem e são `security_invoker`.
- `public.entidades`, `public.materiais` e `public.perfis` possuem RLS habilitada.
- Entidades e materiais têm policy de leitura autenticada via `eh_usuario()`; perfis têm leitura do próprio usuário ou de administrador via `eh_admin()`.
- O contrato público de usuários é `public.perfis`; não expor `auth.users` diretamente no frontend.
- Não foi feita consulta de registros e nenhuma policy do Shared Kernel foi modificada.

### Consequência para a migration

A migration versionada foi aplicada no PostgreSQL próprio. Os identificadores externos usam os IDs canônicos do Shared Kernel: entidade `TEXT`, material `TEXT` e usuário `UUID` quando aplicável. Não há FKs cross-project; a validação deve ser feita por adapter/serviço autenticado.

## Projetos Supabase e decisão de fonte canônica

O repositório `cadastros-gmap` é a fonte canônica dos cadastros compartilhados:

| Projeto | Project ref | URL |
|---|---|---|
| `cadastros-gmap` — Shared Kernel ativo | `lqcociwpsuzgfebhkyzf` | `https://lqcociwpsuzgfebhkyzf.supabase.co` |
| Persistência própria de Solicitações | `yalowuzaeppcthxdvjgv` | Escrita autorizada somente em `public.ps_solicitacoes` e `public.ps_itens_solicitacao` |

A decisão atual é utilizar exclusivamente o `cadastros-gmap` como origem de Entidades, Materiais e Usuários. O Painel O.S. e o Painel de Solicitações são consumidores independentes do Shared Kernel.

Consequências:

- `entidade_ref` usa `public.v_entidades.id` (`TEXT`);
- `material_ref` usa `public.v_materiais.codigo` (`TEXT`);
- referências de usuários usam `public.perfis.user_id` (`UUID`) quando o modelo local exigir;
- não haverá FK entre projetos Supabase diferentes;
- o adapter do Painel de Solicitações consulta somente as views/tabela autorizadas do `cadastros-gmap`;
- o projeto `yalowuzaeppcthxdvjgv` é o destino autorizado para a persistência própria de Solicitações;
- nenhuma chave secreta foi adicionada ao repositório; o `.env.local` permanece ignorado pelo Git.

## Atualização pela SPEC v1.2

A SPEC `SPEC_MODELO_DADOS_SOLICITACOES_GMAP_v1.2.md` passa a prevalecer sobre a v1.1 exclusivamente em modelagem, persistência e localização dos bancos. A implementação foi aplicada com a migration [`supabase/migrations/20261130140000_ps_duas_tabelas_solicitacoes.sql`](../supabase/migrations/20261130140000_ps_duas_tabelas_solicitacoes.sql).

O Excel `Base Modelo Solicitações GMAP.xlsx` não foi localizado em `C:\DevFelipeGMAP` nesta etapa. Os números e mapeamentos quantitativos descritos pela SPEC v1.2 foram tratados como evidência documental fornecida, não como uma nova leitura independente do arquivo. O nome do Excel está protegido no `.gitignore`; ele não deve ser movido para o Git nem importado no Supabase.

Decisões incorporadas:

- somente `public.ps_solicitacoes` e `public.ps_itens_solicitacao` podem ser criadas;
- referências usam os IDs canônicos de `cadastros-gmap`, com tipos `TEXT` para entidade/material e `UUID` para usuário;
- a única FK SQL é `ps_itens_solicitacao.solicitacao_id → ps_solicitacoes.id`;
- localizadores, provas visuais e histórico permanecem em JSONB nas duas tabelas;
- RLS permanece habilitada e sem policies permissivas até validar Auth/RBAC entre projetos;
- o `cadastros-gmap` não será modificado por este projeto.

## Referência arquitetural

O repositório [gmap-seduc-pi/painel-os-climatizacao](https://github.com/gmap-seduc-pi/painel-os-climatizacao) permanece apenas referência visual e arquitetural. Ele não é fonte de Entidades, Materiais ou Usuários.

O repositório [gmap-seduc-pi/cadastros-gmap](https://github.com/gmap-seduc-pi/cadastros-gmap) é a referência do Shared Kernel: views de leitura, RLS, Auth e contratos dos cadastros.

Esses padrões serão adaptados ao novo bounded context. Regras de negócio de O.S., tabelas de contratos, medição, glosa ou faturamento não serão copiadas para Solicitações.

## Inventário necessário

O script [`supabase/scripts/diagnostico_integracao.sql`](../supabase/scripts/diagnostico_integracao.sql) contém consultas somente leitura para executar no SQL Editor do projeto correto. O resultado deve ser salvo fora do Git ou resumido neste documento sem dados operacionais ou credenciais.

O inventário precisa confirmar:

1. projeto, ambiente e versão do PostgreSQL;
2. tabelas, views, colunas e tipos efetivos no schema `public`;
3. PKs, FKs, checks e índices de `public.entidades`, `public.materiais` e `public.perfis` no `cadastros-gmap`;
4. RLS, policies e escopo de leitura das entidades;
5. funções e triggers relacionados a `novo_usuario`, perfil, gestão e equipe;
6. buckets e policies do Storage;
7. existência e contrato de `public.v_entidades` e `public.v_materiais`;
8. diferença semântica entre o catálogo canônico e objetos contratuais do O.S.

## Acesso e segurança

- A URL do projeto e a chave pública `anon` só serão necessárias quando o frontend precisar conectar ao Supabase para testes locais.
- A chave `service_role` não deve ser enviada no chat, gravada no Git ou colocada em `docs/config.js`.
- Para o inventário administrativo, usar o SQL Editor, Supabase CLI autenticado ou uma conexão temporária autorizada; registrar apenas resultados técnicos necessários.
- Se for criado um arquivo local de configuração, ele deve permanecer ignorado pelo Git e conter somente valores de desenvolvimento autorizados.

## Gate de saída do Slice 0

O Slice 0 só pode ser encerrado quando houver evidência suficiente para:

- identificar o projeto Supabase e o ambiente alvo;
- confirmar o contrato real de `public.entidades` e `public.perfis`;
- verificar as policies que atendem os papéis compartilhados;
- identificar o catálogo canônico de materiais ou registrar formalmente que ele ainda não existe;
- definir os tipos reais de todas as futuras FKs;
- documentar riscos, responsável pela validação e plano de rollback;
- demonstrar que nenhuma alteração amplia as permissões do Painel O.S.

Até esse gate, o próximo incremento deve permanecer em diagnóstico e documentação. Não criar catálogo fictício, não criar migration de domínio e não alterar tabelas do Painel O.S.

## Pendências

- [x] Registrar project ref, URL e ambiente do `cadastros-gmap`.
- [x] Executar o diagnóstico somente leitura no projeto correto.
- [x] Comparar os resultados com os contratos descritos na especificação.
- [x] Obter a definição do catálogo canônico de materiais no `cadastros-gmap`.
- [ ] Obter o contrato de autorização granular N1/N2/N3/APROV para o domínio de Solicitações.
- [x] Definir o Supabase de persistência própria das tabelas `ps_*`.
- [x] Registrar divergências e decisões com evidência.
- [x] Reativar o projeto `yalowuzaeppcthxdvjgv` e aplicar a migration revisada.
