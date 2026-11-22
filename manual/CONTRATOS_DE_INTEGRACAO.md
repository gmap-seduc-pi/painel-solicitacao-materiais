# Contratos de integração — Slice 0

Este documento registra o diagnóstico do contrato entre o Painel de Solicitações e o Supabase compartilhado com o Painel O.S. de Climatização.

## Estado do diagnóstico

| Área | Estado | Evidência atual |
|---|---|---|
| Projeto Supabase | Identificado | Fonte única: `kwxdctyrxfkpgmkigrao` (`https://kwxdctyrxfkpgmkigrao.supabase.co`). |
| `auth.users` | Não verificado | Depende da inspeção do projeto Supabase operacional. |
| `public.entidades` | Não verificado | A especificação exige reutilização, mas a estrutura e as policies reais ainda não foram consultadas. |
| `public.perfis` | Não verificado | É necessário confirmar colunas de perfil, situação, bloqueio e o trigger de novos usuários. |
| RLS e policies | Não verificado | Nenhuma policy deve ser presumida a partir da documentação do projeto de referência. |
| Catálogo de materiais | Bloqueante | Ainda não foi confirmada a tabela canônica, sua PK, unidade, atividade e origem autoritativa. |
| Storage | Não verificado | É necessário confirmar buckets, privacidade e policies antes de definir anexos. |

O fato de o projeto Supabase ter sido criado não autoriza ainda migrations de domínio, criação de tabelas `ps_*` ou uso de `public.contrato_itens` como catálogo de materiais.

## Guardrail de escrita

Mesmo com a centralização dos projetos no Supabase de Felipe, os agentes deste repositório têm autorização de escrita somente para:

- `public.ps_solicitacoes`;
- `public.ps_itens_solicitacao`.

O domínio de O.S. e os cadastros compartilhados de usuários, perfis, entidades e materiais permanecem somente leitura para agentes. Qualquer autorização excepcional deve ser solicitada pelo responsável diretamente ao Felipe e executada manualmente pelo responsável. O agente pode preparar diagnóstico, SQL ou instruções, mas não aplicar a exceção.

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
- [ ] Executar o diagnóstico somente leitura no projeto correto.
- [ ] Comparar os resultados com os contratos descritos na especificação.
- [ ] Obter a definição aprovada do catálogo de materiais.
- [ ] Registrar divergências e decisões com evidência.
