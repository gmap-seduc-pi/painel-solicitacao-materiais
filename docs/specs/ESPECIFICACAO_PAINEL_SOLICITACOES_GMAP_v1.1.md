# PAINEL DE SOLICITAÇÕES — GMAP / SEDUC-PI

> **GUARDRAIL DE AUTORIZAÇÃO:** agentes deste projeto podem escrever somente no domínio de Solicitações de Materiais. O domínio de O.S. e os cadastros compartilhados de usuários, perfis, entidades e materiais, originalmente mantidos no projeto de O.S., são somente leitura para agentes. Exceções dependem de autorização direta do Felipe ao responsável e devem ser executadas manualmente pelo responsável, não pelo agente.

**Especificação funcional, arquitetural e de integração**  
**Versão:** 1.1 (resolução dos quatro conflitos; demais especificações preservadas)  
**Data de referência:** 19/11/2026  
**Aplicação de origem:** GMAP Aprovações (SharePoint / Power Apps / Power Automate)  
**Aplicação de referência:** Painel de O.S. de Climatização — https://github.com/gmap-seduc-pi/painel-os-climatizacao  
**Repositório proposto:** `painel-solicitacoes`

> **Convenção de rastreabilidade:** **[DOC]** = exigência contida na documentação funcional do GMAP Aprovações; **[OS]** = observado no repositório do Painel O.S.; **[DECISÃO]** = decisão proposta para compatibilizar; **[VALIDAR]** = depende de inspeção do banco de produção, de aprovação da GMAP ou de dado não presente nas fontes. Essas categorias impedem que recomendações sejam confundidas com fatos implementados.

## 1. Resumo executivo

Implementar um painel web independente para controlar o ciclo de solicitação de materiais destinados às entidades atendidas pela SEDUC-PI, desde a triagem até a liberação item a item, despacho físico e finalização. Substituir a interface de Power Apps/SharePoint sem alterar o domínio funcional essencial. Reutilizar a **mesma instância Supabase**, **Supabase Auth**, a **base `public.entidades`** e, após validação, o **catálogo institucional de materiais**, além do design system e padrões de implantação do Painel O.S.

**Regra-matriz:** compartilhar identidade e cadastros mestres; isolar processos, permissões, transações, arquivos e histórico de cada aplicação. Não criar novas permissões de acesso ao Painel O.S. para habilitar usuários do Painel de Solicitações.

### 1.1 Dentro do escopo da versão 1.0

- Login, acesso ao Painel de Solicitações por perfis-base compartilhados (`tecnico` → ilhas N1/N2/N3; `gmap` → APROV), papel administrativo MASTER específico e concessão/bloqueio próprios do módulo.
- Cadastro individual e em lote de solicitações e triagens.
- Consulta do catálogo de entidades do Painel O.S. e do catálogo de materiais compartilhado validado.
- Cadastro de itens e informações de prioridade, ambiente, motivo e foto opcional.
- Referências múltiplas SEI, Redmine e deliberação.
- Ciclo TRIAGEM → NOVA → ANALISADA → DESPACHADA → FINALIZADA, com desvio automático para FINALIZADA quando todos os itens são rejeitados.
- Aprovação individual e em massa por quantidade liberada; liberação abaixo, igual ou acima da quantidade solicitada.
- Despacho físico pelo N2, finalização pelo N3 e auditoria de todas as transições.
- Listagem sintética com filtros e detalhes analíticos; painel de indicadores; exportação básica CSV/XLSX e impressão.
- Migrações, RLS, funções SQL transacionais, Storage privado, documentação, testes de permissão e integração.

### 1.2 Fora do escopo por padrão

- Gerar O.S. de climatização automaticamente.
- Aplicar regras de medição, glosa, saldo de contrato ou faturamento à liberação de materiais.
- Gestão contábil ou quantitativos físicos de estoque; reserva, baixa, transporte e comprovante de entrega além do registro de despacho/finalização; só implementar após integração formal com um sistema de estoque.
- Modificar fluxos ou perfis do Painel O.S.
- Alterar o importador `Entidades.gs`, salvo revisão coordenada de contrato de dados.
- Remover imediatamente o SharePoint/Power Apps ou importar dados históricos sem etapa de mapeamento e reconciliação.

## 2. Fontes e evidência

### 2.1 Documentação funcional de origem [DOC]

Arquivo fornecido: `GMAP_Documentacao_Completa.docx`, 9 páginas, com: visão geral, linguagem ubíqua, papéis, entidades, regras de quantidade liberada, controles de edição, fluxos A/B, casos de uso individuais/em massa, despacho e auditoria.

**Fontes funcionais verificadas:**
- Páginas 1–2: conceitos, EntidadesSolicitantes, Materiais, Aprovacoes, ListaMateriaisAprovacao e Usuarios.
- Páginas 3–4: papéis e informações de itens.
- Páginas 5–7: regras de edição e aprovações pela quantidade liberada, inclusive acima do solicitado.
- Páginas 7–9: triagem, fluxos A/B, lote, auto-finalização em rejeição total, modelo de dados.

### 2.2 Repositório de referência [OS]

- README: https://github.com/gmap-seduc-pi/painel-os-climatizacao/blob/main/README.md
- Manual: https://github.com/gmap-seduc-pi/painel-os-climatizacao/blob/main/manual/IMPLANTACAO.md
- Migração 003: https://github.com/gmap-seduc-pi/painel-os-climatizacao/blob/main/supabase/migrations/003_emissao_de_os.sql
- Migração 008: https://github.com/gmap-seduc-pi/painel-os-climatizacao/blob/main/supabase/migrations/008_medicao.sql
- Migração 009: https://github.com/gmap-seduc-pi/painel-os-climatizacao/blob/main/supabase/migrations/009_correcao_configuracoes.sql
- Design: https://github.com/gmap-seduc-pi/painel-os-climatizacao/blob/main/docs/style.css
- Interface/dependências: https://github.com/gmap-seduc-pi/painel-os-climatizacao/blob/main/docs/index.html
- Histórico: https://github.com/gmap-seduc-pi/painel-os-climatizacao/blob/main/CHANGELOG.md

**Limite de verificação:** arquivos públicos consultados via navegação web; não houve acesso ao Supabase operacional nem clone completo do repositório. O código publicado e o banco operacional podem divergir. **Não executar nenhuma migração antes do diagnóstico do projeto Supabase real.**

## 3. Stack, design e princípios de implementação

### 3.1 Stack obrigatória [DECISÃO]

| Camada | Tecnologia/regra |
|---|---|
| Interface | HTML5, CSS3, JavaScript puro, sem migração para React/Vue/Angular |
| SDK | `@supabase/supabase-js@2.45.4` (versão de referência; atualização só por decisão separada) |
| Gráficos | Chart.js `4.4.1` |
| Excel | SheetJS `xlsx@0.18.5` (validar distribuição/licença/segurança antes de produção) |
| Autenticação | Mesmo Supabase Auth; IDs `auth.users.id` compartilhados |
| Persistência | PostgreSQL existente, via Supabase; RLS + RPC/SQL |
| Arquivos | Supabase Storage, bucket privado exclusivo para solicitações |
| Jobs externos | Apps Script apenas se uma integração realmente exigir; não criar dependência desnecessária |
| Publicação | GitHub Pages a partir da pasta `/docs` da branch `main` |
| Qualidade | Migrações versionadas, testes SQL de segurança e casos funcionais |

**Sem servidor próprio e sem etapa de build obrigatória**, conforme projeto de referência. Não copiar a lógica de O.S.: copiar padrões, estilos e utilitários com adaptação explícita.

### 3.2 Design system a preservar [OS]

Fonte: **Montserrat** (pesos 400/500/600/700/800), fallback Segoe UI/Arial. Tokens extraídos de `docs/style.css`:

| Token | Cor |
|---|---|
| `--bg` | `#F3F5F8` |
| `--card` | `#FFFFFF` |
| `--ink` | `#231F20` |
| `--muted` | `#5C6670` |
| `--line` | `#DCE1E7` |
| `--brand` | `#034EA2` |
| `--soft` | `#E8F0FA` |
| `--ok` | `#007932` |
| Amarelo institucional | `#FDB913` |
| Vermelho institucional | `#EF4123` |

Reutilizar: logo institucional autorizado, cabeçalho branco, tabs, filtros recolhíveis, chips de filtros ativos, cartões KPI, tabelas compactas, detalhes em drawer/painel lateral, badges de status, botões de ação, mensagens de erro e loading, responsividade até telas pequenas. Preservar comportamento de listagem sintética → detalhe analítico para evitar sobrecarga informacional.

Não reutilizar indiscriminadamente o texto das telas ou estilos de status de O.S.; status de solicitação têm semântica própria. Evitar CSS/JS remoto de outra aplicação como dependência runtime: copiar uma versão estável com atribuição e mantê-la localmente.

## 4. Integração com o Supabase do Painel O.S.

### 4.1 Inventário confirmado [OS]

**`public.entidades`:**
- `id TEXT PRIMARY KEY` — corresponde à coluna **ID SISTEMA** da planilha ENTIDADES; identificador estável.
- `inep TEXT`, `nome TEXT NOT NULL`, `tipologia TEXT`, `tipo TEXT CHECK (tipo IN ('escola','outra'))`.
- `municipio TEXT`, `gre TEXT`, `zona TEXT`, `endereco TEXT`, `ativo BOOLEAN`, `atualizado_em TIMESTAMPTZ`.
- Atualização por integração de `Entidades.gs`; entidades ausentes podem ser inativadas, não necessariamente excluídas.
- `public.entidades_mudancas` armazena diferenças; `public.entidade_contatos` contém contato associado ao `id`.

**`public.perfis` e `auth.users`:**
- Perfis do Painel O.S. observados: `gmap`, `tecnico`, `diretoria`, `empresa`.
- **[DECISÃO CONFIRMADA — conflito 1]** Correspondência institucional: `tecnico` corresponde às ilhas funcionais **N1, N2 e N3**; `gmap` corresponde a **APROV** (gerência). Os perfis `diretoria` e `empresa` não são tocados nem recebem equivalência funcional no novo painel.
- Usuários podem estar pendentes, aprovados, bloqueados etc.; os nomes e semântica exata das colunas de situação precisam ser auditados no banco atual.
- Não adicionar N1/N2/N3/APROV/MASTER ao CHECK de `public.perfis.perfil`.

**`public.contrato_itens`:**
- Criado pela migração 008, FK a `public.contratos`, campos `grupo` (`Serviço` ou `Peça`), `item`, `tipo`, `faixa`, `unidade`, `ativo`.
- **Não é cadastro genérico de materiais**; serve para a medição contratual de climatização.

**`public.os_modelo`:** mantém listas configuráveis de motivos e ambientes em JSONB; é um modelo de O.S., não a configuração global obrigatória de Solicitações.

### 4.2 Contrato de integração de entidades [DECISÃO]

- Cada solicitação registra `entidade_id TEXT NOT NULL REFERENCES public.entidades(id)`.
- Seleção e filtros utilizam o **ID SISTEMA**, não INEP ou nome como chave. INEP pode ser ausente/ambíguo.
- Para novas solicitações, listar por padrão apenas entidades `ativo = TRUE`; registros antigos de entidades inativadas continuam visíveis.
- Persistir **snapshot no momento da criação** (`entidade_nome`, `entidade_inep`, `entidade_municipio`, `entidade_gre`, `entidade_tipologia`, opcionalmente `endereco`) para preservar o significado histórico.
- A referência guarda o cadastro **atual**; o snapshot guarda os dados **do momento da solicitação**. Mostrar divergências como informação, sem modificar automaticamente o snapshot.
- Nunca alterar `public.entidades`, `public.entidades_mudancas`, `public.entidade_contatos` nem chamar o importador a partir de um formulário comum de Solicitações.
- **[DECISÃO CONFIRMADA — conflito 4]** Preservar a classificação compartilhada `tipo IN ('escola','outra')`. Em Solicitações, `outra` abrange todas as demais categorias atendidas com materiais (incluindo unidades administrativas, GREs e entidades terceiras cadastradas), **sem restringi-las à SEDE física** como pode ocorrer no fluxo de O.S.; preservar `tipologia` para distinguir a categoria real e não impor INEP obrigatório. A entidade precisa existir no cadastro mestre; o módulo não cria cadastros paralelos.
- Respeitar políticas RLS existentes. Caso N1/N2/N3 não possam ler `public.entidades`, fornecer **RPC de consulta somente-leitura** com autorização explícita por papel de Solicitações; não ampliar `eh_gestao()`/`eh_equipe()` do Painel O.S.
- Desconhecimento das políticas atuais de entidade é **bloqueio de implantação**, não motivo para habilitar acesso irrestrito.

### 4.3 Contrato de integração de materiais [VALIDAR — bloqueio de modelo]

O arquivo antigo contém catálogo `Materiais`; o repositório O.S. não prova a existência de um catálogo institucional genérico `public.materiais`. Somente `public.contrato_itens` foi identificado na medição — e **não é substituto semântico**.

**Ordem de decisão obrigatória:**
1. Inventariar todas as tabelas, views e funções de catálogo no Supabase operacional.
2. Se existir um catálogo mestre institucional de materiais, reutilizar **sua tabela real**, ID, unidade e indicador de atividade, com **FK do tipo exato**; jamais criar cópia com nomes/IDs próprios.
3. Se só houver `public.contrato_itens`, **não** vinculá-lo ao domínio de Solicitações; definir e aprovar um **novo catálogo mestre GMAP** (sugestão: `public.materiais`) para compartilhar entre aplicações futuras e migrar os materiais antigos com deduplicação.
4. Se houver sistemas em projetos Supabase diferentes, interromper a hipótese de FK direta; escolher explicitamente entre migração para a instância comum ou sincronização de catálogo via serviço controlado, com identidade canônica e origem autoritativa.
5. Em todos os casos, os itens da solicitação possuem FK para o material canônico **e snapshot** de descrição/unidade no momento da solicitação.

**Não criar `ps_materiais` se já existe um catálogo mestre corporativo.** O mapeamento do arquivo SharePoint/CSV é um passo de migração de dados, não o modelo canônico definitivo.

**[DECISÃO CONFIRMADA — conflito 2]** A liberação de materiais por `quantidade_liberada` não se confunde com aprovação, glosa, medição, saldo ou regras de itens de contratos de climatização do Painel O.S. A modelagem futura de contratos de fornecimento de materiais permanece **indefinida e fora desta integração**, sem alteração das regras de aprovação atuais.

### 4.4 Autenticação e autorização compartilhadas [DECISÃO CONFIRMADA — conflito 1]

- Um mesmo usuário deve autenticar-se com as mesmas credenciais Supabase Auth nos dois sites.
- **A mesma credencial não é sessão SSO automática entre origens do GitHub Pages**; cada frontend mantém sua sessão no seu domínio/origem, a menos que se implemente explicitamente SSO.
- Criar tabela nova `public.ps_usuarios` (vínculo à conta, nome de exibição próprio do módulo, situação) e `public.ps_usuarios_papeis` (`user_id`,`papel`, `ativo`, concedido_por/em). Admite um ou mais papéis funcionais **compatíveis com o perfil-base** por pessoa, sem alterar `public.perfis`.
- **Correspondência obrigatória:** `public.perfis.perfil = 'tecnico'` permite designar N1, N2 e/ou N3; `= 'gmap'` permite designar APROV. `diretoria` e `empresa` permanecem inalterados e não são automaticamente elegíveis a funções do novo domínio. Validar a correspondência **no banco** ao conceder e ao executar ações, inclusive após mudanças do perfil-base.
- O acesso ao novo painel exige habilitação explícita em `ps_usuarios` e o papel funcional correspondente em `ps_usuarios_papeis`; ter `tecnico` ou `gmap` no Painel O.S. **não abre automaticamente o Painel de Solicitações**. O papel **MASTER** é administração exclusiva do novo sistema, concedida separadamente; `gmap` não equivale a MASTER.
- Não criar nem promover um perfil em `public.perfis` apenas para habilitar o novo painel: isso pode ampliar permissões no Painel O.S. Para contas sem perfil-base compatível, registrar a necessidade de enquadramento e avaliação do impacto de acesso antes da concessão funcional. Avaliar efeitos do trigger `public.novo_usuario()` ao criar uma conta compartilhada.
- Bloqueios globais de conta, se definidos pela GMAP, devem valer para ambas as aplicações. Confirmar os campos reais de situação/atividade de `public.perfis` e `ps_usuarios` antes de especificar a checagem final.
- Na configuração do Supabase Auth, adicionar o endereço do novo aplicativo às URLs de redirecionamento autorizadas sem substituir ou invalidar a URL atual do Painel O.S.

### 4.5 Limite de integração

Não escrever em `public.os`, `public.os_eventos`, `public.contratos`, `public.contrato_itens`, `public.item_precos`, `public.os_itens`, `public.sistema_config` nem `public.email_fila` a partir do fluxo de Solicitações.

Manter nomes de funções, policies e arquivos de migração sob prefixo `ps_` para minimizar colisão no mesmo schema `public`. A enumeração de usuários do módulo é local; `public.perfis` permanece de propriedade do Painel O.S.

## 5. Linguagem ubíqua

| Termo | Definição operacional |
|---|---|
| Entidade | Escola, CETI, CEJA, GRE, unidade administrativa ou entidade terceira atendida |
| Material | Item do cadastro institucional de materiais (não confundir com item de contrato O.S.) |
| Solicitação | Processo formal de demanda de um ou mais materiais para uma entidade |
| Item de Solicitação | Linha de material com quantidade solicitada, liberada, motivo, prioridade, ambiente e foto opcional |
| Triagem | Solicitação iniciada por APROV e complementada por N1 antes de NOVA |
| Nova | Solicitação completa, pronta para decisão da APROV |
| Aprovação/Análise | Ato de APROV decidir quantidade liberada item a item |
| Liberação | Resultado por item da aprovação, distinto de expedição física |
| Despacho | Expedição física dos itens aprovados registrada por N2 |
| Finalização | Encerramento da demanda por N3, ou automático quando não houver item aprovado |
| Referência SEI | Referência a processo/documento administrativo; pode haver várias |
| Referência Redmine | Identificador de ticket; pode haver várias |
| Deliberação | Referência/registro da decisão administrativa; pode haver várias |

**Regra de nomenclatura:** evitar nome genérico `aprovacao` para O.S. e Solicitações na mesma função/tabela. Usar `ps_aprovar`, `ps_itens` e `ps_eventos` para o novo domínio; os nomes e SQL do Painel O.S. permanecem intactos.

## 6. Papéis e matriz de permissões

### 6.1 Papéis [DOC + DECISÃO CONFIRMADA — conflito 1]

- **N1** (ilha do perfil-base `tecnico`): cria, edita antes da aprovação, executa triagem e complementa informações.
- **N2** (ilha do perfil-base `tecnico`): cria, edita antes da aprovação, executa despacho e participa de NOVA.
- **N3** (ilha do perfil-base `tecnico`): finaliza e registra encerramento.
- **APROV** (correspondente ao perfil-base `gmap`, gerência): cria triagens, aprova/rejeita materiais, define quantidades, trabalha em massa.
- **MASTER**: administra usuários e configurações do novo sistema. **[DECISÃO]** É um papel administrativo independente, sem equivalência automática a `gmap` e sem ações N1/N2/N3/APROV, salvo concessão expressa de um papel funcional **compatível com o perfil-base**.

### 6.2 Matriz de ações

| Ação | N1 | N2 | N3 | APROV | MASTER |
|---|:---:|:---:|:---:|:---:|:---:|
| Consultar solicitações autorizadas | ✓ | ✓ | ✓ | ✓ | ✓ |
| Criar diretamente em NOVA | ✓ | ✓ | — | — | — |
| Criar TRIAGEM | — | — | — | ✓ | — |
| Complementar TRIAGEM e enviar à NOVA | ✓ | — | — | — | — |
| Editar NOVA antes da aprovação | ✓ | ✓ | — | — | — |
| Aprovar/rejeitar item | — | — | — | ✓ | — |
| Aprovação em massa | — | — | — | ✓ | — |
| Despachar | — | ✓ | — | — | — |
| Finalizar após despacho | — | — | ✓ | — | — |
| Gerenciar papéis da aplicação | — | — | — | — | ✓ |
| Consultar auditoria completa | conforme autorização | conforme autorização | conforme autorização | conforme autorização | ✓ |

**[DECISÃO CONFIRMADA — conflito 1]** As ilhas **N1/N2/N3 podem acumular** entre usuários de perfil-base `tecnico`; APROV exige perfil-base `gmap`; MASTER é autorização administrativa separada. Toda ação exige simultaneamente usuário habilitado no módulo, papel funcional ativo, compatibilidade com `public.perfis` e verificação no servidor. O escopo exato de leitura (todas as solicitações do setor ou por equipe) não está delimitado na fonte; para o MVP, leitura institucional para usuários ativos de Solicitações, sem exposição aos perfis `empresa` ou `diretoria` do Painel O.S. Refinar se a GMAP demandar restrições por unidade.

## 7. Processo e máquina de estados

### 7.1 Estados persistidos [DECISÃO que conserva as fases DOC]

`TRIAGEM` → `NOVA` → `ANALISADA` → `DESPACHADA` → `FINALIZADA`

A origem usa as denominações de **fases** TRIAGEM → NOVA → APROVAÇÃO → DESPACHO → FINALIZAÇÃO. O estado **ANALISADA** representa o resultado persistido da fase APROVAÇÃO; não é criado um segundo estado `APROVACAO` sem necessidade. Manter evento `APROVACAO_REALIZADA` como registro do ato.

### 7.2 Transições

| De | Evento/ação | Para | Quem | Condição |
|---|---|---|---|---|
| — | Criar triagem | TRIAGEM | APROV | Entidade + um ou mais itens (mínimo da triagem) |
| — | Criar solicitação completa | NOVA | N1/N2 | Dados obrigatórios completos |
| TRIAGEM | Completar triagem | NOVA | N1 | Validações completas |
| NOVA | Registrar decisão de todos os itens | ANALISADA | APROV | Pelo menos um item liberado `> 0` |
| NOVA | Registrar decisão de todos os itens | FINALIZADA | APROV/sistema | Todos os itens liberados `= 0`; evento de finalização automática |
| ANALISADA | Despachar itens aprovados | DESPACHADA | N2 | Existe aprovação e despacho válido |
| DESPACHADA | Finalizar demanda | FINALIZADA | N3 | Registro de encerramento |

**[DECISÃO CONFIRMADA — conflito 3]** O bloqueio de edição é regra exclusiva do ciclo do **Painel de Solicitações**: **não permitir** voltar da etapa de aprovação para edição direta de itens, nem de DESPACHADA para estados anteriores por controles comuns. Isso **não altera** as regras de edição, revisão ou cancelamento do Painel O.S., pertencentes a outro domínio. A origem documental não define reabertura, cancelamento nem envio parcial em Solicitações; tratar como **fora do MVP / pendente de regra aprovada**. Correções excepcionais podem seguir mecanismo de retificação com motivo e trilha de auditoria, sem sobrescrever registros anteriores.

### 7.3 Decisão granular por quantidade [DOC]

- `quantidade_solicitada > 0`, compatível com unidade de medida do catálogo.
- `quantidade_liberada = NULL` significa **ainda não analisado**; `= 0` significa **rejeitado**.
- `0 < quantidade_liberada < quantidade_solicitada`: **aprovado parcialmente**.
- `quantidade_liberada = quantidade_solicitada`: **aprovado integralmente**.
- `quantidade_liberada > quantidade_solicitada`: **aprovado acima do solicitado** (permitido pela regra original).
- Não tratar `NULL` como rejeição e não converter zeros em valores vazios.
- Persistir `quem`, `quando`, `quantidade anterior`, `quantidade nova` e `justificativa` na auditoria.
- **[DECISÃO]** Quando `liberada > solicitada`, exigir justificativa textual como salvaguarda administrativa, **sem proibir** a aprovação. Caso a GMAP não aceite esta exigência, removê-la de maneira consciente.
- A decisão da solicitação é **derivada** dos itens: `REJEITADA_TOTAL` se todos 0; `APROVADA_INTEGRAL` se todos iguais ao solicitado; `APROVADA_ACIMA` se houver excedente; `APROVADA_PARCIAL` em demais situações mistas. Não confundir esse resultado com status do fluxo.
- Aprovação só conclui quando **todos** os itens possuem decisão explícita (incluindo zero).

### 7.4 Despacho [DOC + DECISÃO]

Apenas N2 registra a expedição. A fonte não esclarece múltiplos despachos parciais. **MVP proposto:** um despacho por solicitação, contendo todos os itens com `quantidade_liberada > 0`, na quantidade liberada. Guardar data/hora, N2 responsável, referências e observação; não criar baixa de estoque automaticamente. Se houver despacho parcial real, é necessário um fluxo novo de expedições fracionadas e saldo de expedição antes do lançamento de produção.

### 7.5 Finalização [DOC]

- Com itens liberados: ocorre após DESPACHADA, por N3.
- Todos os itens rejeitados: encerramento automático ao finalizar a decisão de APROV, **sem despacho**.
- Guardar motivo/observações e autor. Finalização automática registra ator sistema + APROV que desencadeou o evento.

## 8. Requisitos funcionais (RF)

| ID | Requisito | Prioridade | Evidência |
|---|---|---|---|
| RF-01 | Autenticar via projeto Supabase compartilhado | P0 | Integração [DECISÃO] |
| RF-02 | Controlar habilitação no módulo e papéis N1/N2/N3 (base `tecnico`), APROV (base `gmap`) e MASTER separado, sem modificar os perfis do O.S. | P0 | [DOC] + [DECISÃO CONFIRMADA] |
| RF-03 | Listar e selecionar entidades ativas da base `public.entidades` | P0 | [DOC] + [OS] |
| RF-04 | Utilizar catálogo de materiais institucional validado, sem cadastros paralelos | P0 | [DOC] + [VALIDAR] |
| RF-05 | Criar solicitação NOVA por N1/N2, com entidade e ≥1 item | P0 | [DOC] |
| RF-06 | Criar triagem por APROV e complementar por N1 | P0 | [DOC] |
| RF-07 | Registrar múltiplos SEI, Redmine e deliberações | P0 | [DOC] |
| RF-08 | Registrar quantidade solicitada, motivo, prioridade, ambiente e foto opcional por item | P0 | [DOC] |
| RF-09 | Editar dados antes do início da decisão, bloqueando após | P0 | [DOC] |
| RF-10 | Aprovar/rejeitar cada item por quantidade liberada, inclusive parcial/excedente | P0 | [DOC] |
| RF-11 | Aprovar solicitações em lote com resultados por solicitação | P0 | [DOC] |
| RF-12 | Criar triagens e solicitações em lote | P0 | [DOC] |
| RF-13 | Auto-finalizar quando todos os itens forem rejeitados | P0 | [DOC] |
| RF-14 | Executar despacho exclusivamente por N2 | P0 | [DOC] |
| RF-15 | Registrar finalização exclusivamente por N3 | P0 | [DOC] |
| RF-16 | Auditar ações, campos afetados, usuário, hora, fase e motivo | P0 | [DOC] + [OS] |
| RF-17 | Listar solicitações de forma sintética, filtrar/ordenar e abrir detalhe analítico | P1 | UX [DECISÃO] |
| RF-18 | Exibir indicadores por fase, entidade, GRE, período e pendências | P1 | UI [DECISÃO] |
| RF-19 | Exportar listagem/relatório e imprimir detalhes | P1 | UI [DECISÃO] |
| RF-20 | Gerenciar configurações locais e usuários do módulo | P1 | [DOC] + [DECISÃO] |
| RF-21 | Preservar consulta histórica quando entidade ou material for inativado | P0 | Integração [DECISÃO] |
| RF-22 | Exibir feed/histórico cronológico e filtros das alterações | P1 | Padrão [OS] |

**P0** necessário para liberar produção; **P1** desejável para versão 1.0 e pode ser entregue em incrementos. O documento de origem menciona lote, mas não define o formato de entrada: implementar edição em grade/formulário com repetição; importação por XLSX pode ser acrescentada somente mediante contrato de colunas.

## 9. Modelo de domínio e dados proposto

### 9.1 Tabelas existentes e propriedade dos dados

| Tabela | Proprietário | Tipo de uso |
|---|---|---|
| `auth.users` | Supabase Auth | ID e autenticação compartilhados |
| `public.perfis` | Painel O.S. | Referência eventual à identidade/perfil do O.S.; não alterar |
| `public.entidades` | Importador/Painel O.S. | FK e leitura |
| `public.entidade_contatos` | Painel O.S./GMAP | Leitura autorizada, sem edição implícita |
| `public.materiais` **OU nome real** | Cadastro corporativo a descobrir | FK e leitura, se confirmado |
| `public.contrato_itens` | Painel O.S. | **Não usar como catálogo genérico** |

### 9.2 Tabelas novas (prefixo `ps_`)

**`ps_usuarios`**: `user_id UUID PK REFERENCES auth.users(id)`, `nome_exibicao TEXT`, `situacao TEXT` (`pendente`,`aprovado`,`bloqueado`,`recusado`), `criado_em`, `decidido_por`, `decidido_em`.

**`ps_usuarios_papeis`**: `user_id UUID FK`, `papel TEXT` (`N1`,`N2`,`N3`,`APROV`,`MASTER`), `ativo BOOLEAN`, `atribuido_por UUID`, `atribuido_em TIMESTAMPTZ`, PK (`user_id`,`papel`). **Regra de autorização:** N1/N2/N3 somente para `public.perfis.perfil = 'tecnico'`; APROV somente para `= 'gmap'`; MASTER sem equivalência automática. Checar em concessões e operações (não confiar apenas na UI), sem alterar o CHECK existente em `public.perfis`.

**`ps_solicitacoes`**: `id UUID PK`, `codigo TEXT UNIQUE` (gerado no banco, sugestão `PS-2026-00001`), `entidade_id TEXT FK`, `entidade_snapshot JSONB`, `status TEXT CHECK`, `resultado_aprovacao TEXT NULL` (preferir derivar), `criado_por UUID`, `criado_em TIMESTAMPTZ`, `atualizado_em`, `aprovado_em`, `despachado_em`, `finalizado_em`, `versao INTEGER` para concorrência. **Não aplicar `ON DELETE CASCADE` à entidade compartilhada**; adotar `RESTRICT` e inativação lógica do mestre.

**`ps_itens`**: `id UUID PK`, `solicitacao_id UUID FK`, `material_id <TIPO REAL DO CADASTRO MESTRE> FK`, `material_snapshot JSONB`, `quantidade_solicitada NUMERIC(14,3)`, `quantidade_liberada NUMERIC(14,3) NULL`, `motivo TEXT`, `prioridade TEXT`, `ambiente TEXT`, `observacao TEXT`, `decidido_por UUID`, `decidido_em TIMESTAMPTZ`.

**`ps_referencias`**: `id UUID PK`, `solicitacao_id UUID FK`, `tipo TEXT CHECK (tipo IN ('SEI','REDMINE','DELIBERACAO'))`, `valor TEXT`, `descricao TEXT NULL`, `criado_por`, `criado_em`. Permitir várias referências por tipo e impedir duplicidade exata na mesma solicitação conforme validação.

**`ps_anexos`**: `id UUID PK`, `solicitacao_id UUID FK`, `item_id UUID NULL FK`, `tipo TEXT`, `storage_path TEXT`, `nome_original TEXT`, `mime_type TEXT`, `tamanho_bytes BIGINT`, `enviado_por UUID`, `enviado_em`. Item vinculado obrigatório para foto comprobatória.

**`ps_decisoes_itens`** (opcional mas recomendado): `id UUID`, `item_id UUID`, `quantidade_anterior`, `quantidade_nova`, `motivo`, `decidido_por`, `decidido_em` — trilha granular imutável de decisões/retificações. Se `ps_eventos` já armazenar snapshots suficientes, evitar redundância.

**`ps_despachos`**: `id UUID PK`, `solicitacao_id UUID FK`, `despachado_por UUID`, `despachado_em`, `observacao TEXT`, `referencia_documental TEXT NULL`. Para MVP, UNIQUE(`solicitacao_id`).

**`ps_despacho_itens`**: `despacho_id UUID FK`, `item_id UUID FK`, `quantidade NUMERIC(14,3)`, PK composta. No MVP, despacho total dos itens liberados, com validação transacional no banco.

**`ps_finalizacoes`**: `id UUID PK`, `solicitacao_id UUID UNIQUE FK`, `modo TEXT CHECK ('MANUAL','AUTOMATICA_REJEICAO_TOTAL')`, `responsavel UUID NULL`, `finalizada_em`, `observacao TEXT`.

**`ps_eventos`**: `id BIGSERIAL PK`, `solicitacao_id UUID FK`, `item_id UUID NULL`, `quando TIMESTAMPTZ DEFAULT now()`, `quem UUID NULL`, `quem_nome TEXT` (snapshot), `papel TEXT`, `fase_anterior`, `fase_nova`, `acao TEXT`, `detalhe TEXT`, `antes JSONB`, `depois JSONB`, `correlation_id UUID`, `interno BOOLEAN`. **Append-only**, sem deleção/correção comum.

**`ps_lotes`** e **`ps_lote_itens`**: processamento em massa com `operation_key UNIQUE`, `tipo`, `solicitacao_id`, `status`, `resultado_json`, `erro`, timestamps. São recomendados se o uso simultâneo ou o tamanho dos lotes exigir acompanhamento/repetição idempotente; podem ficar fora do primeiro slice.

**`ps_config`**: parâmetros específicos do domínio, não reutilizar `public.sistema_config` do Painel O.S.

### 9.3 Diagrama conceitual

```mermaid
erDiagram
    ENTIDADES ||--o{ PS_SOLICITACOES : solicita_para
    AUTH_USERS ||--o{ PS_USUARIOS_PAPEIS : tem
    AUTH_USERS ||--o{ PS_SOLICITACOES : cria
    PS_SOLICITACOES ||--|{ PS_ITENS : contem
    MATERIAIS ||--o{ PS_ITENS : selecionado_em
    PS_SOLICITACOES ||--o{ PS_REFERENCIAS : referencia
    PS_SOLICITACOES ||--o{ PS_ANEXOS : tem
    PS_ITENS ||--o{ PS_ANEXOS : evidencia
    PS_SOLICITACOES ||--o{ PS_EVENTOS : gera
    PS_SOLICITACOES ||--o| PS_DESPACHOS : possui
    PS_DESPACHOS ||--|{ PS_DESPACHO_ITENS : inclui
    PS_ITENS ||--o{ PS_DESPACHO_ITENS : expedido
    PS_SOLICITACOES ||--o| PS_FINALIZACOES : encerra
```

`ENTIDADES`, `AUTH_USERS` e `MATERIAIS` no diagrama são conceitos externos compartilhados; **`MATERIAIS` só terá FK física após descoberta de sua tabela real**.

### 9.4 Regras de integridade

- Uma solicitação pertence a uma entidade; uma solicitação tem **≥1** item.
- `quantidade_solicitada > 0`; `quantidade_liberada IS NULL OR quantidade_liberada >= 0`.
- Unidades fracionáveis ou não fracionáveis determinadas pelo cadastro mestre; **[VALIDAR]** não bloquear décimais em todos os itens indiscriminadamente.
- Após analisada, todos os itens devem ter `quantidade_liberada NOT NULL`.
- Despacho só com aprovação positiva e quantidades compatíveis.
- Nenhuma gravação operacional pode contornar validação de papel/status no servidor.
- Nunca excluir por cascata uma solicitação auditada para resolver edição/cancelamento.
- IDs históricos permanecem íntegros após inativação de entidade/material; snapshots permanecem estáveis.

## 10. Serviços, RPC e segurança

### 10.1 Estratégia transacional

Todas as operações que alteram estados ou múltiplas linhas devem ser **RPC SQL/PLpgSQL atômicas**, não sequências de `insert/update` no JavaScript. Nomes propostos:

- `ps_criar_solicitacao(payload JSONB, operation_key TEXT)`;
- `ps_completar_triagem(id UUID, payload JSONB, versao INT)`;
- `ps_editar_solicitacao(id UUID, payload JSONB, versao INT)`;
- `ps_aprovar(id UUID, decisoes JSONB, versao INT)`;
- `ps_aprovar_lote(lote JSONB, operation_key TEXT)` (resultado individual por solicitação; não transação global gigante);
- `ps_despachar(id UUID, payload JSONB, versao INT)`;
- `ps_finalizar(id UUID, observacao TEXT, versao INT)`;
- `ps_conceder_papel(user_id UUID, papel TEXT)` / `ps_revogar_papel(...)`;
- `ps_listar_entidades(filtro, limite, cursor)` em caso de RLS existente incompatível;
- `ps_listar_materiais(...)` somente após descobrir catálogo e RLS.

**Requisitos de cada RPC:** `auth.uid()` obrigatório, verificar conta/papel ativo **e compatibilidade do papel funcional com o perfil-base (`tecnico` para N1/N2/N3; `gmap` para APROV; MASTER isolado)**, validar estado e payload, bloquear a linha com `SELECT ... FOR UPDATE`, aplicar escrita e inserir evento na **mesma transação**, verificar versão esperada, retornar erro de conflito explícito se o registro mudou. Funções `SECURITY DEFINER` devem ter `SET search_path = ''` e referências qualificadas (ou estratégia segura equivalente), acesso mínimo, `REVOKE EXECUTE FROM PUBLIC, anon` e `GRANT EXECUTE TO authenticated` apenas nas funções permitidas. Atenção: **`SECURITY DEFINER` não substitui a checagem explícita de autorização dentro da função**.

### 10.2 RLS

- Habilitar RLS em **todas** as tabelas `ps_*` acessíveis pela API.
- Política de leitura apenas aos usuários do painel com papéis ativos e escopo permitido.
- **Nenhuma policy de escrita direta** para `authenticated` nas tabelas de solicitação, itens, decisões, despachos, finalizações e eventos; escrita só pelas RPCs autorizadas.
- Acesso por papel validado **no banco**, nunca apenas em abas/botões ocultados no frontend.
- Storage: bucket privado `ps-anexos`, paths por `solicitacao_id/item_id`, leitura somente após verificação de autorização ao processo, upload com validação de tipo, tamanho e vínculo; gerar URLs assinadas de curta duração se necessário.
- Permissões do Painel O.S. não devem ser ampliadas como efeito colateral. Não usar `service_role` no navegador ou no repositório.

### 10.3 Auditoria e confiabilidade

- Guardar quem, quando, ação, estado anterior/novo, fase, valores alterados e motivos.
- Exibir linha do tempo da solicitação; auditoria não substitui estado atual, e vice-versa.
- Lotes idempotentes; repetir a mesma chave de operação não cria novas solicitações ou decisões duplicadas.
- Usar `TIMESTAMPTZ` (UTC no banco) e apresentar horário de Brasília na UI conforme contexto institucional.
- Nunca liberar ao usuário conteúdo protegido pela RLS apenas por conhecer UUID, caminho Storage, nome da entidade ou número da solicitação.

## 11. UX e telas

### 11.1 Navegação

1. **Visão Geral:** KPIs e distribuição por fase, por período/GRE; atalhos por papel.
2. **Solicitações:** tabela sintética com código, entidade, GRE, município, itens, status, resultado, criado em, última movimentação; filtros por fase, período, entidade, material, GRE, município, prioridade, criador. Abrir detalhe em **drawer** com tabs Dados, Itens, Referências, Despacho, Histórico.
3. **Nova Solicitação:** formulário de entidade e itens, referência, fotos; criação individual e em lote para N1/N2.
4. **Triagens:** fila para N1 completar, criação individual/em lote por APROV.
5. **Aprovações:** fila de NOVA para APROV; grade dos itens `solicitado → liberado`; comentário por ajuste; decisão individual e em massa.
6. **Despachos:** fila ANALISADA com aprovação positiva, ação N2 de expedição.
7. **Finalizações:** fila DESPACHADA, ação N3 para encerrar.
8. **Feed/Auditoria:** linha do tempo, filtros por ação, período, papel e solicitação.
9. **Administração:** usuários, papéis, configurações específicas e monitor de integrações (MASTER).

Mostrar somente as seções autorizadas para cada papel, **além de RLS/RPC no banco**. Status e indicadores devem ser semanticamente distintos dos do Painel O.S.

### 11.2 Regras de interação

- Listas principais exibem dados **sintéticos**; detalhe mostra dados **analíticos** sem exigir navegação integral.
- Favoritar/buscar filtros é opcional; busca com debounce e paginação no banco para grandes volumes.
- Impedir ação duplicada durante carregamento; mensagens de sucesso/erro específicas.
- Confirmações antes de aprovar em massa, despachar e finalizar.
- Mostrar explicitamente o resultado por item: Rejeitado / Parcial / Integral / Acima do solicitado.
- Foto opcional com visualização autorizada, sem disponibilizar URL pública permanente.
- Foco e navegação por teclado, labels e contraste adequados; design responsivo.

## 12. Requisitos não funcionais (RNF)

| ID | Critério de aceite |
|---|---|
| RNF-01 Segurança | Perfis do novo painel não acessam O.S. sem permissão própria; e vice-versa. |
| RNF-02 Integridade | Criar/aprovar/despachar/finalizar são operações atômicas e auditadas. |
| RNF-03 Concorrência | Duas decisões simultâneas sobre a mesma NOVA não se sobrepõem silenciosamente. |
| RNF-04 Consistência do mestre | Entidades e materiais são selecionados pelo ID canônico; inativação não rompe histórico. |
| RNF-05 Disponibilidade | Em falha de Supabase, não simular sucesso nem armazenar transação sem controle. |
| RNF-06 Performance | Busca paginada por entidade e solicitações; índices nos filtros frequentes. |
| RNF-07 Responsividade | Desktop e mobile com a mesma linguagem de interface institucional. |
| RNF-08 Auditoria | Eventos imutáveis acessíveis a papéis autorizados; timestamps confiáveis. |
| RNF-09 Privacidade | Dados e anexos não publicados no GitHub Pages e não servidos por buckets públicos. |
| RNF-10 Evolução | Migrações incrementais versionadas, sem editar migrations já aplicadas. |
| RNF-11 Recuperação | Documentar backup/restore e recuperação de migração antes da produção. |
| RNF-12 Compatibilidade | Abertura e operação do Painel O.S. seguem funcionando após cada release. |
| RNF-13 Acessibilidade | Usabilidade com teclado, labels e contrastes; verificar WCAG/eMAG aplicáveis. |
| RNF-14 Observabilidade | Logar falhas de RPC, importação e lote sem vazar dados sigilosos ao console. |

## 13. Estrutura proposta do repositório

```text
painel-solicitacoes/
├── .github/
│   ├── ISSUE_TEMPLATE/
│   └── workflows/                      # testes/publicação se habilitados
├── docs/                               # raiz do GitHub Pages
│   ├── index.html
│   ├── style.css                       # derivado dos tokens do Painel O.S.
│   ├── config.js                       # SOMENTE URL + chave pública
│   ├── ui.js                           # utilitários de UI
│   ├── auth.js                         # sessão e autorização frontend
│   ├── entidades.js                    # somente leitura de base compartilhada
│   ├── materiais.js                    # adapter do catálogo validado
│   ├── solicitacoes.js                 # listagem, filtros, detalhe
│   ├── emissao.js                      # formulários de inserção/triagem
│   ├── aprovacao.js                    # decisão item a item e em lote
│   ├── despacho.js
│   ├── finalizacao.js
│   ├── feed.js
│   ├── usuarios.js
│   ├── app.js                           # inicialização e navegação
│   └── assets/                          # logo e recursos licenciados
├── supabase/
│   ├── migrations/
│   │   ├── ps_001_base.sql
│   │   ├── ps_002_permissoes_e_rpc.sql
│   │   ├── ps_003_storage.sql
│   │   └── ps_004_lotes.sql
│   ├── scripts/
│   │   ├── diagnostico_integracao.sql
│   │   ├── teste_acessos.sql
│   │   └── consultas_operacionais.sql
│   └── tests/
│       ├── integridade.sql
│       └── permissoes.sql
├── manual/
│   ├── IMPLANTACAO.md
│   ├── CONTRATOS_DE_INTEGRACAO.md
│   ├── MATRIZ_PERMISSOES.md
│   └── MIGRACAO_LEGADO.md
├── README.md
├── CHANGELOG.md
└── .gitignore
```

**Nota:** numeração `ps_###` diferencia a linha de migração do novo repositório, mas o Supabase compartilhado precisa de **registro único de ordem de aplicação**. Não presumir que `ps_001` deve rodar antes da `009` já existente; são prefixos de módulos, não sequências globais. Migrações executadas via SQL Editor devem ser registradas com data e hash em controle de implantação conjunto.

## 14. Lançamento, migração e compatibilidade

### 14.1 Etapa zero — Gate obrigatório

Antes de iniciar o schema de Solicitações:

1. Confirmar URL/identificador do **mesmo** projeto Supabase e ambiente (dev, homologação, produção) usado pelo Painel O.S.
2. Consultar `information_schema`, RLS e migrações aplicadas; confirmar `public.entidades` e verificar estrutura real de `public.perfis`.
3. Descobrir onde está o catálogo de materiais do setor; inspecionar coluna de ID, unidade, nome, ativo, duplicidades, permissões e origem autoritativa.
4. Verificar se existe `public.materiais`, `public.material`, views/serviços de catálogo, ou apenas `public.contrato_itens`.
5. Validar se o trigger `novo_usuario()` do O.S. afeta o fluxo de cadastro de usuários do novo sistema.
6. Capturar snapshot/schema e plano de rollback. Não tocar em produção sem autorização e backup.
7. Registrar resultados em `manual/CONTRATOS_DE_INTEGRACAO.md` com os tipos de PK/FK efetivos e responsável por cada tabela.

**Gate de saída:** entidades e materiais possuem contrato de leitura e tipagem real; nenhuma tabela de domínio antiga será alterada sem justificativa e revisão cruzada.

### 14.2 Migração do SharePoint/Power Apps [DOC + DECISÃO]

O documento original cita `EntidadesSolicitantes`, `Materiais`, `Aprovacoes`, `ListaMateriaisAprovacao`, `Usuarios`. Os arquivos CSV/Excel **não foram disponibilizados nesta solicitação**, portanto ainda não é possível validar formato, dados e volume.

Plano futuro:
- Ler um export de cada lista, preservar ID legado e criar mapeamento `legado_entidade_id → entidades.id` e `legado_material_id → material_canonico_id`.
- Reconciliação por nomes/INEP é **assistida**, não automática quando houver ambiguidade.
- Importar solicitações históricas em tabelas do novo domínio com ID original em coluna de origem, preservando status/ações/datas/evidências disponíveis.
- Destacar registros sem correspondência em fila de tratamento; nunca inventar entidade/material.
- Executar importação idempotente em homologação, comparar totais e amostrar casos de aprovação parcial/acima do solicitado.
- Só desativar o legado após aceite e validação documental do setor.

### 14.3 Deploy

- Branch de desenvolvimento + pull request, `main` para publicação, tags SemVer, changelog.
- Configuração pública em `docs/config.js`; nenhum `service_role`, senha, exportação ou dado operacional versionado.
- Configurar páginas GitHub em `/docs` e autorizar redirects de autenticação para o novo URL.
- Rodar migrações `ps_*` primeiro em ambiente de homologação; testar regressão do Painel O.S. depois de cada migração.
- Publicar frontend somente depois de testes de segurança e workflow concluídos.

## 15. Testes de aceite prioritários

| CT | Dado / ação | Resultado esperado |
|---|---|---|
| CT-01 | Usuário com perfil-base `tecnico` é habilitado como N1 no novo painel | Executa somente funções de N1 em Solicitações; N2/N3/APROV não são concedidos implicitamente e o perfil do O.S. permanece inalterado |
| CT-02 | Usuário com perfil `empresa` em O.S. sem papel `ps_*` | Não vê solicitações nem cadastros expostos pelo novo sistema |
| CT-03 | Selecionar entidade pelo ID SISTEMA | Entidade vinculada, snapshot gravado; INEP não é chave |
| CT-04 | Entidade é inativada após criação | Solicitação antiga mantém FK/snapshot e continua consultável |
| CT-05 | APROV cria TRIAGEM e N1 completa | TRIAGEM → NOVA, com eventos distintos |
| CT-06 | N1/N2 cria NOVA com mais de um item | Material referenciado por ID canônico, dados obrigatórios presentes |
| CT-07 | Aprovar 10 solicitados com 0 liberados | Item rejeitado |
| CT-08 | Aprovar 10 com 5 liberados | Item parcialmente aprovado |
| CT-09 | Aprovar 10 com 10 liberados | Item integralmente aprovado |
| CT-10 | Aprovar 10 com 15 liberados | Item acima do solicitado, justificativa armazenada conforme decisão |
| CT-11 | Aprovar todos os itens com zero | NOVA → FINALIZADA sem despacho, com auditoria |
| CT-12 | Aprovar pelo menos um item positivo | NOVA → ANALISADA e disponibilizar despacho N2 |
| CT-13 | N1 tenta aprovar, N3 tenta despachar ou APROV tenta finalizar | Banco nega as ações, mesmo chamando RPC diretamente |
| CT-14 | N2 despacha, N3 finaliza | ANALISADA → DESPACHADA → FINALIZADA com responsável e timestamp |
| CT-15 | Alterar quantidade após análise/despacho | Banco nega mutação normal, mantendo auditoria |
| CT-16 | Duas aprovações concorrentes | Uma vence; a segunda recebe erro de conflito e não sobrescreve |
| CT-17 | Repetir lote com a mesma chave | Nenhuma duplicação de solicitação/decisão/evento |
| CT-18 | Inserir referências múltiplas e foto | Referências preservadas, arquivo privado e autorização checada |
| CT-19 | Tentar baixar arquivo pelo caminho sem autorização | Negado |
| CT-20 | Após migrations `ps_*`, exercitar O.S., fiscalização e medição | Comportamentos e permissões existentes inalterados |
| CT-21 | Usuário com perfil-base `gmap` recebe habilitação APROV no novo painel | Mesma credencial Auth, aprova materiais em Solicitações, **não** recebe MASTER e mantém suas permissões de O.S. inalteradas |
| CT-23 | Usuário `tecnico` tenta obter/executar APROV (ou usuário `gmap` tenta executar N2 sem perfil compatível) | Banco nega designação/ação incompatível, mesmo com chamada direta de RPC |
| CT-24 | Usuário `tecnico`/`gmap` não habilitado em `ps_usuarios` tenta acessar Solicitações | Acesso negado; perfil-base de O.S. não habilita o novo módulo automaticamente |
| CT-25 | Perfil-base do O.S. é alterado após atribuição do papel funcional de Solicitações | Papel incompatível deixa de autorizar operações imediatamente; papéis de O.S. não são alterados pelo novo painel |
| CT-22 | Gerar listagem e relatório | Apenas dados permitidos, filtros e ordenação corretos |

## 16. Sequência de implementação sugerida para Codex

**Slice 0 — Descoberta e contrato de integração (sem alterações no banco).** Inventário de schema/RLS/funções, validação de materiais, diagnóstico do trigger Auth, documento de decisões e testes de regressão preliminares. **NÃO implementar catálogo fictício.**

**Slice 1 — Fundação.** Repo, UI com identidade GMAP, autenticação compartilhada, habilitação no módulo, atribuição N1/N2/N3 sob `tecnico` e APROV sob `gmap`, MASTER separado e RLS; seletor de entidades somente leitura, material adapter usando contrato validado. Testar que nenhuma concessão altera/amplia papéis no Painel O.S.

**Slice 2 — Domínio e fluxo inicial.** Tabelas de solicitação/item/referência/foto/evento, criar NOVA, criar TRIAGEM, complementar TRIAGEM, edição restrita.

**Slice 3 — Aprovações.** RPC transacional por item, resumo derivado, aprovação em massa, auto-finalização de rejeição total, bloqueio de mutações e concorrência.

**Slice 4 — Despacho e finalização.** Registro por N2 e encerramento por N3, com auditoria e proteção de repetição.

**Slice 5 — Operacionalização.** Dashboard, lista/drawer, Feed, exportação, filtros, manuais, smoke tests e regressão do Painel O.S.

**Slice 6 — Migração legada (condicional).** Somente após receber exports e aprovar mapeamentos; importar sem duplicar bases mestres.

Cada slice deve entregar migrações incrementais, critérios de aceite, testes positivos e negativos por papel, nota de reversão e atualização de changelog. Não começar o próximo slice se o anterior comprometer permissões do Painel O.S.

### 16.1 Registro obrigatório no ai-memory

Cada alteração realizada no projeto deve ser registrada no serviço `ai-memory-painel-gmap`, para apoiar a continuidade do desenvolvimento e preservar o contexto técnico entre incrementos. O registro deve ser feito junto da entrega da alteração e conter, no mínimo:

- objetivo e escopo do incremento;
- arquivos criados ou alterados;
- decisões técnicas e regras de negócio consideradas;
- validações executadas e seus resultados;
- riscos, pendências e próximo passo;
- referência ao commit Git correspondente, quando houver.

O registro no ai-memory complementa o histórico Git e não o substitui. Cada incremento deve manter a separação entre código versionado, estado do repositório e memória de apoio. Quando não houver commit Git por decisão do responsável pelo repositório, registrar explicitamente essa situação e o estado de validação no ai-memory.

Ao finalizar cada demanda isolada, o desenvolvimento deve ser interrompido para revisão do responsável e decisão sobre o commit Git. O agente não deve criar o commit automaticamente sem autorização explícita; depois do commit, o próximo incremento só começa com o estado do repositório conferido.

## 17. Registro de decisões e pendências

### Decisões adotadas nesta proposta

| Decisão | Justificativa |
|---|---|
| `auth.users` compartilhado + ilhas N1/N2/N3 vinculadas a `tecnico`, APROV vinculado a `gmap` e MASTER independente | Preserva a equivalência institucional decidida e evita alterar CHECK/rotinas `public.perfis` do O.S. |
| `public.entidades` sem clone; classificar apenas `escola`/`outra`, preservando `tipologia` | ID estável e classificação compartilhada; Solicitações pode atender todas as categorias de `outra` cadastradas, não somente a SEDE física |
| Não usar `public.contrato_itens` como catálogo de materiais, nem importar regras de medição para aprovação | Contratos/itens contratuais de O.S. são domínio distinto; contratos de materiais ainda não possuem regras definidas |
| Fluxo e bloqueio de edição da origem preservados em Solicitações, com `ANALISADA` após aprovação | Separa fase/ação de status persistido e não altera regras de edição/revisão do Painel O.S. |
| `NULL` ≠ `0` na quantidade liberada | Evita aprovação incompleta virar rejeição silenciosa |
| Aprovação acima do solicitado preservada | Exigência expressa do GMAP Aprovações |
| `ps_*` para tabelas/funções/eventos | Isola bounded context e evita colisões no mesmo Supabase |
| Snapshot histórico da entidade/material | Protege rastreabilidade após mudanças do cadastro mestre |
| Escrita via RPC com RLS de leitura | Consistência transacional e checagem de papéis no servidor |
| Design herdado por tokens e componentes adaptados | Uniformidade sem acoplamento runtime entre sites |

### Pendências a decidir com evidência antes da produção

- **P01 — Catálogo de materiais (bloqueante):** confirmar tabela fonte, PK/tipo, unidade, atividade, responsabilidade e existência na mesma instância Supabase.
- **P02 — Auth e perfis:** verificar situação/bloqueio de `public.perfis`, política institucional entre módulos, fluxo de convite de contas novas e impacto de enquadrar contas ainda sem perfil-base (`tecnico`/`gmap`) sem abrir acesso indevido ao O.S. A equivalência `tecnico` → N1/N2/N3 e `gmap` → APROV **já está decidida**.
- **P03 — Despacho físico parcial:** documento não define fracionamento de despacho; MVP trabalha com expedição integral do liberado.
- **P04 — Encerramento da entrega:** N3 registra finalização; exigir comprovante e assinatura é regra adicional, não documentada.
- **P05 — Unidades fracionáveis:** validar catálogo para definir inteiros/decimais por material.
- **P06 — Importação histórica:** receber exports completos e política de migração.
- **P07 — Referências/formatos SEI, Redmine, deliberação:** validar padrões institucionais sem bloquear legado legítimo.
- **P08 — Retificação/cancelamento/reabertura:** ações extraordinárias não especificadas na documentação inicial; não inventar fluxo.
- **P09 — Autorização de leitura:** confirmar se todos os N1/N2/N3/APROV veem todas as entidades/solicitações ou existem escopos por GRE/unidade.
- **P10 — Versionamento combinado:** definir quem aplica migrações e audita alterações no Supabase compartilhado.

### Regra para resolver conflitos futuros

1. **Identidade, acesso global, tabelas e contratos compartilhados:** seguir estrutura existente do Painel O.S., sem quebrar seus consumidores.
2. **Operações do ciclo de Solicitações:** seguir a documentação do GMAP Aprovações, inclusive regras de liberação por quantidade.
3. **Se a mesma palavra indicar conceitos diferentes:** separar bounded contexts e qualificar os nomes (`ps_...` versus `os_...`); não unificar regras artificialmente.
4. **Se a regra do novo módulo exigir mexer no schema compartilhado:** especificar impacto, migração e teste de regressão; aprovar conjuntamente antes de aplicar.
5. **Se a documentação não definir uma regra:** registrar como hipótese/pendência; não disfarçar decisão técnica como regra de negócio existente.

---

## 18. Prompt de partida para o Codex

> Você vai implementar o **Painel de Solicitações — GMAP/SEDUC-PI** com a stack e a identidade visual do repositório público `gmap-seduc-pi/painel-os-climatizacao`. Leia **integralmente** este documento, o README, o manual, as migrações 003/008/009, o index e style.css do repositório de referência. Não copie suas regras de negócio de O.S. para Solicitações.
>
> Comece **exclusivamente pelo Slice 0**: inventarie esquema/RLS/Auth do Supabase compartilhado, confirme `public.entidades`, verifique o real catálogo de materiais, identifique o tipo da PK e as permissões. A equivalência é **`tecnico` → ilhas N1/N2/N3; `gmap` → APROV; MASTER separado; `empresa`/`diretoria` intocados**. **Não presuma que `public.contrato_itens` é catálogo de materiais, não altere `public.perfis` e não crie cadastros duplicados.** Produza `manual/CONTRATOS_DE_INTEGRACAO.md`, com evidências, riscos, divergências, plano de migração e testes antes de escrever mudanças produtivas.
>
> Ao encontrar conflitos, priorize o **Painel O.S. apenas para infraestrutura, acesso e contratos compartilhados**, mas preserve o fluxo funcional do GMAP Aprovações. Use migrações prefixadas `ps_`, RLS, RPCs transacionais, auditoria e GitHub Pages sem framework frontend. Não implemente etapas posteriores sem validar o gate de integração.
