# Contratos de integração — Slice 0

Este documento registra o diagnóstico do contrato entre o Painel de Solicitações e o Supabase compartilhado com o Painel O.S. de Climatização.

## Estado do diagnóstico

| Área | Estado | Evidência atual |
|---|---|---|
| Projeto Supabase | Identificado | Fonte única: `kwxdctyrxfkpgmkigrao` (`https://kwxdctyrxfkpgmkigrao.supabase.co`). |
| `auth.users` | Confirmado | `public.perfis.user_id` é `UUID` e referencia `auth.users(id)`; trigger `ao_criar_usuario` chama `public.novo_usuario()`. |
| `public.entidades` | Confirmado | `id TEXT` é PK; `tipo` é limitado a `escola`/`outra`; há policy `ent_leitura` para usuário com perfil. |
| `public.perfis` | Confirmado | `user_id UUID` é PK/FK de `auth.users`; perfis permitidos: `gmap`, `tecnico`, `consultivo`, `empresa`; `situacao` e `ativo` existem. |
| Fonte de autorização N1/N2/N3 | Bloqueante confirmado | `public.acessos` é somente log de acesso; `public.perfis` não possui campos de ilha ou nível N1/N2/N3; a fonte canônica ainda não foi identificada. |
| RLS e policies | Confirmado | Todas as tabelas públicas existentes consultadas têm RLS habilitada; policies do O.S. permanecem intocadas. |
| Catálogo de materiais | Bloqueante confirmado | Não existe `public.materiais` nem tabela genérica equivalente; `public.contrato_itens` é contratual, com `id BIGINT`, e não será reutilizada. |
| Storage | Confirmado | Existe apenas bucket privado `os-assinadas`, PDF até 10 MiB; não reutilizar para provas de Solicitações. |

O fato de o projeto Supabase ter sido criado não autoriza ainda migrations de domínio, criação de tabelas `ps_*` ou uso de `public.contrato_itens` como catálogo de materiais.

## Guardrail de escrita

Mesmo com a centralização dos projetos no Supabase de Felipe, os agentes deste repositório têm autorização de escrita somente para:

- `public.ps_solicitacoes`;
- `public.ps_itens_solicitacao`.

O domínio de O.S. e os cadastros compartilhados de usuários, perfis, entidades e materiais permanecem somente leitura para agentes. Qualquer autorização excepcional deve ser solicitada pelo responsável diretamente ao Felipe e executada manualmente pelo responsável. O agente pode preparar diagnóstico, SQL ou instruções, mas não aplicar a exceção.

## Evidência do diagnóstico remoto

Executado em 24/11/2026 com `npx supabase db query --remote --read-only` no projeto `kwxdctyrxfkpgmkigrao`, sem alteração de dados ou schema:

- PostgreSQL `17.11`; `gen_random_uuid()` disponível.
- Não existem tabelas `public.ps_*`.
- `public.entidades` tem PK `id TEXT` e check `tipo IN ('escola','outra')`.
- `public.perfis` tem PK/FK `user_id UUID`, check de perfil (`gmap`, `tecnico`, `consultivo`, `empresa`) e situação (`pendente`, `aprovado`, `recusado`, `bloqueado`).
- `auth.users` possui trigger `ao_criar_usuario`, que executa `public.novo_usuario()` e insere perfil inicialmente `pendente`.
- `public.eh_equipe()` e `public.eh_gestao()` consideram o perfil-base ativo, mas não existe evidência de atribuição individual N1/N2/N3.
- `public.acessos` contém somente `id BIGINT`, `user_id UUID`, `acessado_em TIMESTAMPTZ` e `agente TEXT`; sua única constraint é a chave primária de `id`.
- `public.perfis` contém `perfil`, `empresa`, `funcao`, `todas_empresas` e `empresas TEXT[]`, mas não contém coluna de ilha, N1, N2 ou N3; suas constraints existentes tratam identidade, perfil, situação e empresa.
- As policies encontradas são `acessos_insere`/`acessos_leitura` e `perfis_leitura`; elas não implementam autorização granular por ilha.
- A busca no catálogo de colunas públicas não encontrou nomes relacionados a `ilha`, `n1`, `n2`, `n3`, `nivel` ou `regional`. Algumas funções legadas do O.S. possuem referências textuais a “ilha”, mas não foi confirmada uma função de autorização reutilizável para Solicitações.
- `public.entidades` e `public.perfis` possuem leitura protegida por RLS/policies existentes; nenhuma policy foi modificada.
- O projeto possui somente o bucket privado `os-assinadas` para PDFs do O.S.

### Consequência para a migration

A `ps_001` continua sem FKs para os cadastros mestres e usa referências `TEXT`, embora os tipos de entidade e usuário já tenham sido observados. Isso preserva o guardrail e evita acoplamento antes de definir a autorização das ilhas. A migration foi reforçada com `REVOKE ALL` para `anon` e `authenticated` nas duas tabelas novas, mantendo RLS fechada até o próximo slice de RBAC.

## Projetos Supabase identificados e decisão de fonte única

Os project refs informados identificaram dois projetos, mas a decisão atual utiliza somente o projeto de Felipe:

| Projeto | Project ref | URL |
|---|---|---|
| Painel O.S. / Felipe — fonte única ativa | `kwxdctyrxfkpgmkigrao` | `https://kwxdctyrxfkpgmkigrao.supabase.co` |
| Painel de Solicitações — excluído do escopo | `yalowuzaeppcthxdvjgv` | Não acessar, configurar ou migrar |

A decisão atual é utilizar exclusivamente o projeto de Felipe para o Painel O.S., os cadastros mestres e o domínio de Solicitações. O segundo projeto não faz parte da implementação.

Consequências:

- `entidade_ref`, `material_ref` e referências de usuários permanecem identificadores lógicos `TEXT`;
- não haverá `FOREIGN KEY` entre os projetos;
- o Supabase de Felipe será a fonte única, com escrita limitada às duas tabelas do domínio de Solicitações;
- o projeto `yalowuzaeppcthxdvjgv` não deve ser acessado por agentes;
- a autorização GitHub informada para a integração Supabase não comprova, sozinha, os contratos de schema, RLS, Auth ou a fonte das ilhas N1/N2/N3;
- nenhuma chave secreta foi adicionada ao repositório; o `.env.local` contém apenas refs e URLs e está ignorado pelo Git.

## Atualização pela SPEC v1.2

A SPEC `SPEC_MODELO_DADOS_SOLICITACOES_GMAP_v1.2.md` passa a prevalecer sobre a v1.1 exclusivamente em modelagem, persistência e localização dos bancos. A implementação local foi preparada com a migration [`supabase/migrations/ps_001_duas_tabelas_solicitacoes.sql`](../supabase/migrations/ps_001_duas_tabelas_solicitacoes.sql), ainda não executada.

O Excel `Base Modelo Solicitações GMAP.xlsx` não foi localizado em `C:\DevFelipeGMAP` nesta etapa. Os números e mapeamentos quantitativos descritos pela SPEC v1.2 foram tratados como evidência documental fornecida, não como uma nova leitura independente do arquivo. O nome do Excel está protegido no `.gitignore`; ele não deve ser movido para o Git nem importado no Supabase.

Decisões incorporadas:

- somente `public.ps_solicitacoes` e `public.ps_itens_solicitacao` podem ser criadas;
- referências a entidades, materiais e usuários permanecem `TEXT` lógicas até confirmar os projetos e contratos externos;
- a única FK SQL é `ps_itens_solicitacao.solicitacao_id → ps_solicitacoes.id`;
- localizadores, provas visuais e histórico permanecem em JSONB nas duas tabelas;
- RLS permanece habilitada e sem policies permissivas até validar Auth/RBAC entre projetos;
- o Supabase de Felipe não será modificado.

## Referência arquitetural

O repositório público [gmap-seduc-pi/painel-os-climatizacao](https://github.com/gmap-seduc-pi/painel-os-climatizacao) é referência de organização e infraestrutura: site em `docs/` com HTML/CSS/JavaScript puros, Supabase com PostgreSQL/RLS/Storage, migrations versionadas, scripts administrativos, manual e changelog.

Esses padrões serão adaptados ao novo bounded context. Regras de negócio de O.S., tabelas de contratos, medição, glosa ou faturamento não serão copiadas para Solicitações.

## Inventário necessário

O script [`supabase/scripts/diagnostico_integracao.sql`](../supabase/scripts/diagnostico_integracao.sql) contém consultas somente leitura para executar no SQL Editor do projeto correto. O resultado deve ser salvo fora do Git ou resumido neste documento sem dados operacionais ou credenciais.

O inventário precisa confirmar:

1. projeto, ambiente e versão do PostgreSQL;
2. tabelas, views, colunas e tipos efetivos no schema `public`;
3. PKs, FKs, checks e índices de `public.entidades`, `public.perfis` e candidatos a catálogo;
4. RLS, policies e escopo de leitura das entidades;
5. funções e triggers relacionados a `novo_usuario`, perfil, gestão e equipe;
6. buckets e policies do Storage;
7. existência de `public.materiais`, `public.material`, views ou outro catálogo institucional;
8. diferença semântica entre qualquer catálogo encontrado e `public.contrato_itens`.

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

- [ ] Registrar project ref, URL e ambiente do Supabase.
- [x] Executar o diagnóstico somente leitura no projeto correto.
- [x] Comparar os resultados com os contratos descritos na especificação.
- [ ] Obter a definição aprovada do catálogo de materiais.
- [ ] Obter com Felipe a fonte canônica e o contrato de autorização granular N1/N2/N3/ilhas.
- [ ] Registrar divergências e decisões com evidência.
