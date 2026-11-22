# SPEC — Modelo de Dados do Domínio de Solicitação de Materiais

**Projeto:** Painel de Solicitações — GMAP / SEDUC-PI  
**Versão:** 1.2 — 22/11/2026  
**Destinatário:** Codex (análise, migração e implementação)  
**Natureza:** contrato de modelagem; não é autorização para aplicar migrações em produção.

> **REGRA INEGOCIÁVEL:** criar, no Supabase do proprietário do Painel de Solicitações, **somente** as tabelas `public.ps_solicitacoes` e `public.ps_itens_solicitacao`. Não recriar, copiar, sincronizar como novas tabelas ou modificar as tabelas de **Entidades**, **Materiais**, **Usuários**, **perfis**, **O.S.**, contratos ou qualquer outra tabela existente no Supabase de Felipe. Índices, constraints, RLS, funções e políticas específicas para essas duas tabelas poderão ser propostos após validação, sem introduzir outras tabelas. Não executar em produção sem validação das integrações, credenciais e autorização.

> **GUARDRAIL DE AGENTES:** agentes deste projeto não têm autorização para editar o domínio de O.S. nem os cadastros compartilhados de usuários, perfis, entidades e materiais. Esses objetos são somente leitura para agentes. Qualquer autorização excepcional deve ser solicitada diretamente pelo responsável ao Felipe; mesmo que Felipe autorize o responsável, o agente não executará a alteração. O agente pode apenas preparar diagnóstico, SQL ou instruções para execução manual autorizada.

> **FONTE ÚNICA DE PERSISTÊNCIA:** o domínio de Solicitações será persistido no Supabase de Felipe (`kwxdctyrxfkpgmkigrao`). O projeto `yalowuzaeppcthxdvjgv`, anteriormente considerado para o Painel de Solicitações, está fora do escopo e não deve ser acessado ou alterado por agentes.

## 0. Hierarquia de fontes e decisões

1. **Base legada analisada**: `Base Modelo Solicitações GMAP.xlsx`, abas `Solicitações` (1.233 linhas de dados; 22 colunas) e `Lista de Materiais Solicitações` (1.674 linhas de dados; 12 colunas).
2. **Domínio**: `GMAP_Documentacao_Completa.docx` — Solicitação 1:N itens, entidade 1:N solicitações; triagem, aprovação granular, despacho e finalização.
3. **Especificação anterior**: `ESPECIFICACAO_PAINEL_SOLICITACOES_GMAP_v1.1.md` — linguagem ubíqua, estados, regras, perfis e padrão visual.
4. **Sistema de referência**: repositório `https://github.com/gmap-seduc-pi/painel-os-climatizacao` — estilo de projeto, frontend HTML/CSS/JavaScript, Supabase, regras compartilhadas, migrações SQL. A migração pública `003_emissao_de_os.sql` declara `public.entidades(id TEXT PRIMARY KEY)` e `public.perfis.perfil` com `gmap`, `tecnico`, `diretoria`, `empresa`. Esses fatos são do repositório, **não prova de que o banco em produção tenha exatamente o mesmo esquema**.
5. **Decisão atual do solicitante prevalece** sobre a v1.1 no **escopo de persistência** e na **localização dos bancos**: somente duas tabelas próprias; os três cadastros mestres já existem no projeto de Felipe; persistir o domínio de Solicitações no mesmo projeto Supabase de Felipe. As tabelas `ps_usuarios`, `ps_usuarios_papeis`, `ps_referencias`, `ps_anexos`, `ps_eventos`, `ps_despachos`, `ps_finalizacoes`, `ps_lotes` e outras propostas na v1.1 **NÃO DEVEM SER CRIADAS** nesta implementação. As regras funcionais e de papel da v1.1 seguem válidas, mas sua implementação deve caber nesse limite ou permanecer bloqueada até definição de integração confiável.

6. **Guardrail operacional:** a centralização no projeto Supabase de Felipe não concede aos agentes autorização para editar o domínio de O.S. ou os cadastros mestres compartilhados. Toda autorização nesses objetos será tratada diretamente entre o responsável e Felipe, em caráter excepcional, e executada manualmente pelo responsável.

### 0.1 Premissa crítica: projeto único do Supabase de Felipe

- O projeto ativo e único desta implementação é o Supabase de Felipe: `kwxdctyrxfkpgmkigrao`.
- O projeto `yalowuzaeppcthxdvjgv`, anteriormente considerado para o Painel de Solicitações, está fora do escopo e não deve ser acessado, configurado ou migrado por agentes.
- As tabelas locais e os cadastros mestres ficam no mesmo PostgreSQL, mas os agentes continuam proibidos de alterar entidades, materiais, usuários, perfis e o domínio de O.S. FKs físicas para mestres só poderão ser avaliadas após confirmar tipos/PKs e autorização; a migration inicial mantém referências externas `TEXT` para respeitar o guardrail.
- A aplicação pode consultar os cadastros autorizados no mesmo projeto, respeitando RLS e somente leitura para os mestres. Nunca usar `service_role` no navegador e nunca alterar os cadastros compartilhados como parte deste projeto.
- A autenticação passa a ser do mesmo projeto Supabase, mas a fonte de atribuição das ilhas N1/N2/N3 ainda precisa ser descoberta. N1/N2/N3 correspondem ao perfil-base `tecnico`, APROV a `gmap`; MASTER permanece independente; `diretoria`/`empresa` não recebem acesso por equivalência. **Não deduzir N1/N2/N3 apenas de `tecnico`** e não conceder todas as ilhas por padrão.
- Enquanto o contrato de autorização não estiver definido, deixar as novas tabelas com **RLS habilitada, sem políticas de acesso para clientes**. Não abrir leitura/escrita universal para compensar a ausência de RBAC.

## 1. Diagnóstico quantitativo (arquivo legado, não produção)

| Métrica | Evidência |
|---|---:|
| Solicitações | 1.233 |
| Itens de solicitação | 1.674 |
| Entidades legadas referenciadas | 487 |
| Materiais legados referenciados | 82 |
| Solicitações em `Nova` | 540 |
| Solicitações em `Despachada` | 501 |
| Solicitações em `Finalizada` | 192 |
| Origens `Redmine` | 1.123 |
| Origens `SEI` | 101 |
| Origens `GMAP` | 9 |
| Itens cujo `FKAprovacaoRef` não consta na aba Solicitações | 5 |
| Solicitações sem item na própria amostra | 0 |
| Pares `(FKAprovacaoRef, FKMaterial)` repetidos | 56 |
| Itens com `QtdLiberada > QtdSolicitada` | 3 |
| Itens com liberação acima do solicitado, porém rotulados `✅ TOTAL` | 2 |
| Itens com `QtdLiberada` não informada | 698 |
| Itens com `ProvaVisual` não vazia/não sentinela | 778 (inclusive valores `[Record]` sem imagem recuperável no Excel) |

**Cuidados:** o arquivo é um recorte legado, não garante completude ou correspondência com registros correntes. Os números `ID`, `FKEntidadeSolicitante`, `FKMaterial` e `FK...Por` são **IDs legados** e **não devem ser escritos como IDs canônicos** nos cadastros existentes no Supabase de Felipe. Há sentinelas textuais `"26"` em várias colunas: tratá-las como **ausência de informação**, não como usuário `26`, valor literal de campo, ou status.

## 2. Diagrama do domínio — exatamente duas tabelas locais

```mermaid
erDiagram
    ENTIDADES_EXTERNAS ||--o{ PS_SOLICITACOES : "entidade_ref (referência lógica)"
    USUARIOS_EXTERNOS ||--o{ PS_SOLICITACOES : "referências de atores (lógicas)"
    PS_SOLICITACOES ||--|{ PS_ITENS_SOLICITACAO : "solicitacao_id (FK REAL)"
    MATERIAIS_EXTERNOS ||--o{ PS_ITENS_SOLICITACAO : "material_ref (referência lógica)"
    PS_SOLICITACOES {
      uuid id PK
      bigint legado_id UK
      text entidade_ref
      jsonb localizadores
      text status
      jsonb historico
      jsonb legado_metadados
    }
    PS_ITENS_SOLICITACAO {
      uuid id PK
      uuid solicitacao_id FK
      bigint legado_id UK
      text material_ref
      numeric quantidade_solicitada
      numeric quantidade_liberada
      jsonb provas_visuais
      jsonb historico
    }
```

**Entidades externas não são tabelas a criar.** Entre as duas tabelas locais, a FK física `ps_itens_solicitacao.solicitacao_id → ps_solicitacoes.id` é obrigatória. Outras referências são lógicas; integridade por serviço de integração e validação na escrita. A relação é **Solicitação 1:N Item** e há **múltiplas solicitações por entidade**.

## 3. Dicionário de dados — `public.ps_solicitacoes`

| Coluna proposta | Tipo / restrição | Fonte legada / interpretação |
|---|---|---|
| `id` | UUID, PK, default `gen_random_uuid()` | Novo identificador local, nunca reutilizar legado como PK |
| `legado_id` | BIGINT UNIQUE NULL | `ID`; mantém rastreabilidade e idempotência de importação |
| `codigo` | TEXT UNIQUE NULL | Identificador de apresentação do novo sistema (gerado por serviço, opcional no legado) |
| `entidade_ref` | TEXT NOT NULL | **ID canônico de Felipe**, resolvido por mapeamento de `FKEntidadeSolicitante`, nunca o número legado automaticamente |
| `entidade_nome_snapshot` | TEXT NULL | `FKEntidadeSolicitante: NomeEntidadeMaisMunicipio` como histórico; não é cadastro mestre |
| `status` | TEXT NOT NULL, `TRIAGEM`, `NOVA`, `ANALISADA`, `DESPACHADA`, `FINALIZADA` | `Status` normalizado |
| `localizadores` | JSONB NOT NULL DEFAULT `[]`, sempre array | `Origem` + `IDLocalizador`, decompostos em tags de objetos |
| `observacao_n1` | TEXT NULL | `ObservacaoN1` |
| `observacao_aprov` | TEXT NULL | `ObservacaoAprov` |
| `observacao_n2` | TEXT NULL | `ObservacaoN2` |
| `observacao_n3` | TEXT NULL | `ObservacaoN3` |
| `criado_por_ref` | TEXT NULL | Usuário canônico externo, quando resolvido a partir de `FKCriadaPor` |
| `aprovado_por_ref` | TEXT NULL | Usuário canônico externo, quando resolvido a partir de `FKAprovadaPor` |
| `responsavel_por_ref` | TEXT NULL | Usuário canônico externo, quando resolvido a partir de `FKResponsavelPor` |
| `delegado_para_ref` | TEXT NULL | Usuário canônico externo, quando resolvido a partir de `FKDelegado` |
| `executado_por_ref` | TEXT NULL | Usuário canônico externo, quando resolvido a partir de `FKExecutadaPor` |
| `finalizado_por_ref` | TEXT NULL | Usuário canônico externo, quando resolvido a partir de `FKFinalizadaPor` |
| `ultima_atualizacao_por_ref` | TEXT NULL | ID externo canônico **se conhecido**; não inferir a partir do nome |
| `ultima_atualizacao_por_nome` | TEXT NULL | `UltimoUsuarioAtt`, snapshot textual, não FK |
| `criado_em` | TIMESTAMPTZ DEFAULT now() | `DataHoraInsercao`, converter serial Excel e fuso com critério documentado |
| `aprovado_em` | TIMESTAMPTZ NULL | `DataHoraAprovacao` |
| `executado_em` | TIMESTAMPTZ NULL | `DataHoraExecucao` (despacho) |
| `finalizado_em` | TIMESTAMPTZ NULL | `DataHoraFinalizacao` |
| `atualizado_em` | TIMESTAMPTZ DEFAULT now() | `DataHoraLastAtt`; escrita nativa deve atualizar via transação |
| `finalizacao_modo` | TEXT NULL, `MANUAL` ou `AUTOMATICA_REJEICAO_TOTAL` | Campo novo; no legado, se não comprovável, manter NULL, sem inferência |
| `versao` | INTEGER NOT NULL DEFAULT 1; `>=1` | Controle de concorrência otimista (novo) |
| `historico` | JSONB NOT NULL DEFAULT `[]` | Eventos do processo na própria linha, pois não se pode criar tabela de eventos |
| `legado_metadados` | JSONB NOT NULL DEFAULT `{}` | IDs legados de atores, `Origem`, `IDLocalizador` original e avisos de qualidade de migração |

**Importante:** nomes `criado_por_ref`, `aprovado_por_ref` etc. representam **identificadores resolvidos**. Enquanto o mapeamento do usuário legado para Felipe não estiver comprovado, deixar esses campos nulos e conservar o ID bruto em `legado_metadados`; não atribuir o ator incorreto.

## 4. Dicionário de dados — `public.ps_itens_solicitacao`

| Coluna proposta | Tipo / restrição | Fonte legada / interpretação |
|---|---|---|
| `id` | UUID, PK, default `gen_random_uuid()` | Novo identificador local |
| `legado_id` | BIGINT UNIQUE NULL | `ID`, para migração idempotente |
| `solicitacao_id` | UUID NOT NULL REFERENCES `ps_solicitacoes(id)` ON DELETE RESTRICT | `FKAprovacaoRef` **após** resolver o `legado_id` do pai |
| `material_ref` | TEXT NOT NULL | ID canônico do material no Supabase de Felipe, após resolução de `FKMaterial` legado |
| `material_descricao_snapshot` | TEXT NULL | `FKMaterial: DescricaoMaterial`, histórico de exibição |
| `prioridade` | TEXT NULL; `CRITICA`, `ALTA`, `MEDIA`, `BAIXA` | `Prioridade`; `"26"` ⇒ NULL |
| `ambiente` | TEXT NULL | `ParaQualAmbiente`; normalizar espaços, acentos e rótulos conhecidos sem perder original |
| `motivo_solicitacao` | TEXT NULL | `MotivoSolicitacao` (manter vocabulário do domínio) |
| `observacao_material` | TEXT NULL | `ObservDesteMaterial` |
| `quantidade_solicitada` | NUMERIC(14,3) NOT NULL, `>0` | `QtdSolicitada`; originalmente inteiros, nova modelagem admite unidade decimal onde válida |
| `quantidade_liberada` | NUMERIC(14,3) NULL, `>=0` quando preenchida | `QtdLiberada`; NULL = não analisado, 0 = rejeitado |
| `provas_visuais` | JSONB NOT NULL DEFAULT `[]` | `ProvaVisual`; referências a arquivos efetivamente recuperados, nunca objeto `[Record]` fictício |
| `decidido_por_ref` | TEXT NULL | Usuário canônico da decisão do item (novo; não é possível reconstruir do arquivo apenas) |
| `decidido_em` | TIMESTAMPTZ NULL | Momento da decisão item a item (novo) |
| `justificativa_liberacao` | TEXT NULL | Necessária se liberado acima do solicitado (decisão funcional v1.1) |
| `criado_em` | TIMESTAMPTZ NOT NULL DEFAULT now() | Novo; não existe na aba do item |
| `atualizado_em` | TIMESTAMPTZ NOT NULL DEFAULT now() | Novo |
| `versao` | INTEGER NOT NULL DEFAULT 1; `>=1` | Concorrência em alterações (novo) |
| `historico` | JSONB NOT NULL DEFAULT `[]` | Decisões, retificações e demais eventos do item |
| `legado_metadados` | JSONB NOT NULL DEFAULT `{}` | `FKMaterial`, `FKAprovacaoRef`, `TipoLiberacao`, `ProvaVisual` bruta e avisos de migração |

### 4.1 `tipo_liberacao` NÃO é coluna

Derivar sempre de `quantidade_solicitada` e `quantidade_liberada`:

| Regra | Valor semântico | Texto de UI legado |
|---|---|---|
| `quantidade_liberada IS NULL` | `PENDENTE` | Pendente de análise |
| `quantidade_liberada = 0` | `REJEITADA` | ⛔ REJEITADA |
| `0 < quantidade_liberada < quantidade_solicitada` | `PARCIAL` | ➗ PARCIAL |
| `quantidade_liberada = quantidade_solicitada` | `TOTAL` | ✅ TOTAL |
| `quantidade_liberada > quantidade_solicitada` | `ACIMA_SOLICITADO` | ⚠️ ALÉM DO TOTAL |

O Excel contém **duas inconsistências** em que `QtdLiberada > QtdSolicitada`, mas o rótulo é `✅ TOTAL`. O motor de domínio tem precedência sobre o rótulo herdado.

### 4.2 Duplicidade de material em uma solicitação

Há **56 pares** `(solicitação legada, material legado)` com repetição. Não impor `UNIQUE(solicitacao_id, material_ref)` automaticamente: podem existir mesmo material com prioridades, motivos, ambientes ou justificativas diferentes. Cada ocorrência deve ter seu `id` individual e manter seu vínculo.

## 5. Localizadores multi-origem — contrato `JSONB`

Substituir o legado `Origem` + `IDLocalizador` único por **`localizadores JSONB` como array de objetos**. Cada tag contém `origem` e `valor`, e opcionalmente `processo` e `documento` para SEI. Uma mesma solicitação pode conter N tags e origens diferentes.

### 5.1 Formatos canônicos

```json
[
  { "origem": "REDMINE", "valor": "84219" },
  { "origem": "REDMINE", "valor": "97400" }
]
```

Exibição: `Redmine: #84219` · `Redmine: #97400`.

```json
[
  {
    "origem": "SEI",
    "valor": "00011.042149/2026-84 - 0024404515",
    "processo": "00011.042149/2026-84",
    "documento": "0024404515"
  },
  {
    "origem": "SEI",
    "valor": "00011.042149/2026-84 - 0024404490",
    "processo": "00011.042149/2026-84",
    "documento": "0024404490"
  }
]
```

Exibição: `SEI: 00011.042149/2026-84 - 0024404515` · `SEI: 00011.042149/2026-84 - 0024404490`.

### 5.2 Regras de normalização e pesquisa

1. `origem` em `REDMINE`, `SEI`, `GMAP`, `DELIBERACAO` e `OUTRA` (as três primeiras aparecem no legado; demais são previstos funcionalmente).
2. `valor` sempre TEXT não vazio; preservar zeros à esquerda, barras, pontos e hífens. **Nunca converter localizadores em números**.
3. Para Redmine, persistir apenas os dígitos canônicos (`84219`) e adicionar `#` somente na apresentação. Aceitar pesquisa com `84219` ou `#84219`.
4. SEI composto mantém um **único tag por processo/documento**, sem dividir no hífen do número do processo. Indexar por `origem+valor` e por `origem+processo` se fornecido.
5. Pode haver um processo SEI com múltiplos documentos, portanto **o mesmo `processo` pode aparecer em várias tags**.
6. Uma mesma solicitação não admite repetição exata de `(origem, valor)`; **entre solicitações, repetição é válida**. Há localizadores repetidos em registros diferentes do legado; não criar constraint UNIQUE global.
7. O índice GIN JSONB permite busca exata por containment `@>`; pesquisa parcial/livre precisa de abordagem adicional **sem criar tabela nova**, como filtragem autorizada ou índice funcional específico após medição de volume.
8. Split automático **somente quando inequívoco** (Redmine: vírgula, ponto-e-vírgula e `/` entre números simples). Se houver misturas de origem, texto livre, conteúdo com `/` SEI ou ambiguidade, preservar bruto e sinalizar para revisão manual. **Nunca perder o texto original**; manter `legado_metadados.id_localizador_original`.
9. Exemplos reais de ambiguidades: `101253, 115563`; `101386/101398`; `#103197 E 00011.040617/2026-86` (origens misturadas); `GMAP` sem ID; campo com texto descritivo sem identificador claro. Esses casos não devem resultar em tags fictícias.
10. Para busca por processo SEI, usar `@> '[{"origem":"SEI","processo":"00011.042149/2026-84"}]'::jsonb`; para Redmine: `@> '[{"origem":"REDMINE","valor":"84219"}]'::jsonb`.

### 5.3 Contrato do componente visual

- Multi-valor de tags, em que cada tag tem **origem + identificador**.
- Sugestões automáticas e validação com mensagens específicas (`Número Redmine inválido`, `SEI sem número de processo`, etc.); permitir salva/edição do conjunto enquanto a solicitação estiver editável.
- Autocomplete por origem e busca por número exato. Não confundir o `Origem` do localizador com a origem institucional da própria solicitação.
- Uma solicitação pode começar com `[]` apenas durante rascunho/triagem, se a regra operacional permitir; para submissão `NOVA`, validar o requisito definido pelo setor. **O arquivo não prova que o localizador seja obrigatório em todas as situações.**

## 6. Anexos e auditoria sem tabelas extras

### 6.1 Fotos por item (`provas_visuais`)

Exemplo após upload real no Storage autorizado:

```json
[
  {
    "bucket": "ps-provas",
    "path": "solicitacoes/<uuid-da-solicitacao>/itens/<uuid-do-item>/foto-01.jpg",
    "nome": "foto-01.jpg",
    "mime": "image/jpeg"
  }
]
```

- O registro refere-se ao arquivo; **a imagem/binário não vai no JSONB**. Usar bucket **privado** no projeto autorizado. Políticas de Storage e autorização devem ser especificadas antes do primeiro upload.
- `ProvaVisual = "[Record]"` é **representação do conector/Excel**, não prova de arquivo recuperável. `ProvaVisual` em JSON contém metadados legados de attachment; dependerá do repositório legado para resgatar os bytes. **Não converter `[Record]` em URL inventada.**
- Enquanto não existir arquivo validado, `provas_visuais=[]`, preservando o original e um sinalizador em `legado_metadados`.

### 6.2 Histórico de eventos (duas colunas JSONB)

```json
[
  {
    "evento_id": "uuid",
    "quando": "2026-11-22T13:00:00Z",
    "ator_ref": "<id-canonico-verificado>",
    "papel": "APROV",
    "acao": "APROVACAO_ITEM",
    "estado_anterior": "NOVA",
    "estado_novo": "ANALISADA",
    "alteracoes": {"quantidade_liberada": {"de": null, "para": 5}},
    "observacao": "Exemplo de evento"
  }
]
```

- `ps_solicitacoes.historico`: eventos de criação, triagem, transições, despacho e finalização, além de alterações relevantes.
- `ps_itens_solicitacao.historico`: decisões por material, quantidade anterior/nova e justificativas.
- **Regra crítica:** não permitir que um cliente substitua/edite o array de histórico diretamente. Append controlado em serviço transacional, com `SELECT ... FOR UPDATE`, versão otimista e ator verificado pelo backend. Guardar timestamps de servidor.
- **Limitação assumida:** JSONB na própria linha é menos robusto para auditoria imutável, grande volume, retenção e concorrência que uma tabela `ps_eventos`. Contudo, a restrição explícita de **apenas duas tabelas** prevalece. Antes de uso operacional, exigir teste de imutabilidade e resistência à alteração indevida. Se esses requisitos não puderem ser cumpridos com segurança, registrar impedimento; não adicionar tabela silenciosamente.
- Não registrar credenciais, tokens, dados sensíveis desnecessários ou o conteúdo binário de anexos no histórico.

## 7. Regras de domínio e integridade

1. **Status:** `TRIAGEM → NOVA → ANALISADA → DESPACHADA → FINALIZADA`. Origem APROV cria `TRIAGEM`, N1 completa; N1/N2 cria `NOVA`; APROV decide itens; N2 despacha; N3 finaliza. A aprovação de todos os itens com 0 encerra automaticamente como `FINALIZADA`, sem `DESPACHADA`.
2. **Relação:** uma solicitação tem ao menos um item ao passar para `NOVA`. A FK local garante associação de cada item a uma solicitação, mas o mínimo de um exige validação transacional, não CHECK isolado.
3. **Quantidades:** `quantidade_solicitada > 0`; `quantidade_liberada NULL` significa pendente; `=0` rejeitada; superior a 0 aprovação. Acima do solicitado **é permitido** e exige justificativa de acordo com v1.1, sem importar regras de medição de contratos do Painel O.S.
4. **Aprovação:** somente concluir se TODOS os itens tiverem decisão explícita. Não alterar itens depois da aprovação por rota comum. `ANALISADA` só quando pelo menos um item tem quantidade liberada positiva.
5. **Despacho:** N2 e apenas se houver item liberado. O MVP documentado comporta despacho único integral dos itens aprovados; despacho fracionado/estoque pertence a escopo futuro ainda sem regra. Não inventar baixa de estoque ou vínculo com contratos.
6. **Finalização:** N3 após `DESPACHADA`; automática na rejeição total. `finalizacao_modo` permite distinguir ambas sem outra tabela.
7. **Auditoria:** atribuir ator verificado, horário, mudanças e motivos de cada transição em `historico`. Preservar `observacao_n1`, `observacao_aprov`, `observacao_n2`, `observacao_n3` como colunas separadas conforme legado.
8. **Sem delete em cascata** de itens do processo auditado. Correção excepcional, reabertura, cancelamento e envio parcial dependem de regras adicionais; não inventá-las.
9. **Unidade de medida:** o legado só tem números e descrições; não há unidade em `Lista de Materiais Solicitações`. Verificar unidade no catálogo externo e arredondamento antes de permitir frações, sem recriar catálogo.
10. **Entidades:** continuar distinguindo `escola`/`outra` conforme o Painel O.S.; preservar `tipologia` e demais detalhes no mestre externo, sem replicar cadastro.
11. **Permissões:** perfil-base `tecnico` ↔ possíveis ilhas N1/N2/N3; `gmap` ↔ APROV; MASTER separado; não tocar `diretoria`/`empresa`. A atribuição individual a uma ilha ainda precisa de fonte autorizativa confiável. Não concluir controle de acesso apenas ocultando interface.
12. **Idempotência:** para importações, `legado_id` único; para operações nativas, `codigo` único quando presente; empregar chave de operação transacional na API e controle por `versao` para evitar duplicação acidental.

## 8. Dicionário completo de mapeamento da planilha

### 8.1 Aba `Solicitações` (22/22 campos)

| Coluna Excel | Destino/ação | Política |
|---|---|---|
| `ID` | `ps_solicitacoes.legado_id` | Inteiro do legado; não PK |
| `Status` | `status` | Normalizar letras maiúsculas de estado |
| `FKEntidadeSolicitante` | `legado_metadados.fk_entidade` + resolver `entidade_ref` | Não cast para ID de Felipe |
| `FKEntidadeSolicitante: NomeEntidadeMaisMunicipio` | `entidade_nome_snapshot` | Exibição histórica; apoio à reconciliação |
| `Origem` | cada `localizadores[].origem`, `legado_metadados.origem_original` | Não coluna singleton |
| `IDLocalizador` | cada `localizadores[].valor`, `legado_metadados.id_localizador_original` | Tags multi-valor |
| `ObservacaoN1` | `observacao_n1` | Limpar marcador de quebra `_x000D_`, preservar texto |
| `ObservacaoAprov` | `observacao_aprov` | `"26"` ⇒ NULL |
| `ObservacaoN2` | `observacao_n2` | `"26"` ⇒ NULL |
| `ObservacaoN3` | `observacao_n3` | `"26"` ⇒ NULL |
| `FKCriadaPor` | `legado_metadados.fk_criada_por` + `criado_por_ref` se resolvido | Não FK automática |
| `FKAprovadaPor` | `legado_metadados.fk_aprovada_por` + `aprovado_por_ref` se resolvido | `"26"` ⇒ NULL |
| `FKResponsavelPor` | `legado_metadados.fk_responsavel_por` + `responsavel_por_ref` se resolvido | `"26"` ⇒ NULL |
| `FKDelegado` | `legado_metadados.fk_delegado` + `delegado_para_ref` se resolvido | `"26"` ⇒ NULL |
| `FKExecutadaPor` | `legado_metadados.fk_executada_por` + `executado_por_ref` se resolvido | `"26"` ⇒ NULL |
| `FKFinalizadaPor` | `legado_metadados.fk_finalizada_por` + `finalizado_por_ref` se resolvido | `"26"` ⇒ NULL |
| `DataHoraInsercao` | `criado_em` | Serial Excel + fuso explicitado |
| `DataHoraAprovacao` | `aprovado_em` | Serial Excel ou NULL |
| `DataHoraExecucao` | `executado_em` | Serial Excel ou NULL |
| `DataHoraFinalizacao` | `finalizado_em` | Serial Excel ou NULL |
| `UltimoUsuarioAtt` | `ultima_atualizacao_por_nome` | Nome é snapshot, não FK |
| `DataHoraLastAtt` | `atualizado_em` | Serial Excel + fuso explicitado |

### 8.2 Aba `Lista de Materiais Solicitações` (12/12 campos)

| Coluna Excel | Destino/ação | Política |
|---|---|---|
| `ID` | `ps_itens_solicitacao.legado_id` | Inteiro legado; não PK |
| `FKAprovacaoRef` | resolver `ps_solicitacoes.id` por `legado_id`; preservar bruto em `legado_metadados` | 5 itens órfãos devem ir para quarentena de migração |
| `Prioridade` | `prioridade` | CRITICA/ALTA/MEDIA/BAIXA; `"26"` ⇒ NULL |
| `ProvaVisual` | `provas_visuais` após recuperar bytes; bruto em `legado_metadados` | `[Record]` não vira arquivo |
| `ParaQualAmbiente` | `ambiente` | Tratar `"26"`, trim, harmonizar display |
| `ObservDesteMaterial` | `observacao_material` | Preservar texto |
| `MotivoSolicitacao` | `motivo_solicitacao` | Vocabulário existente |
| `FKMaterial` | `legado_metadados.fk_material` + resolver `material_ref` | Não cast para ID de Felipe |
| `FKMaterial: DescricaoMaterial` | `material_descricao_snapshot` | Nome histórico; não cadastro |
| `QtdSolicitada` | `quantidade_solicitada` | `>0` |
| `QtdLiberada` | `quantidade_liberada` | NULL diferente de 0 |
| `TipoLiberacao` | `legado_metadados.tipo_liberacao_original`; tipo em tela é derivado | Corrigir classificação usando quantidades |

## 9. Plano de migração controlada (sem tabelas de staging)

1. Importar os dois arquivos em memória ou em um workspace **fora do banco produtivo**; gerar relatório CSV/JSON de mapeamento e pendências. Não criar staging dentro do Supabase do solicitante.
2. Descobrir e registrar o identificador do projeto de Felipe, esquema atual de **entidades**, **materiais**, **usuários/perfis**, tipos de PK, regras de leitura e como validar atividade. O repo público confirma `public.entidades(id TEXT)` na migração, mas confirmar estado real.
3. Construir mapas confiáveis de `FKEntidadeSolicitante` → ID canônico de entidade; `FKMaterial` → ID canônico de material; e atores legados → usuários canônicos quando possível. Usar INEP e outros dados verificáveis como apoio, nunca apenas uma correspondência fuzzy por nome. A base tem 487 IDs de entidade e 82 IDs de materiais distintos.
4. Listar **ambiguidade e ausência** de mapeamento. Não criar registros genéricos/falsos nos mestres para forçar importação; não inserir pedido cujo `entidade_ref`/`material_ref` não tenha sido resolvido. Manter pendências em relatório externo.
5. Tratar 5 itens cujo pai está ausente na aba de Solicitações sem descartar ou associar a solicitação arbitrária. Gerar relatório de quarentena, tentar localizar pai no sistema de origem, ou aguardar decisão administrativa.
6. Normalizar localizadores com parser conservador. Preservar campos brutos e anotar tags ambíguas (inclusive origem misturada). Não unir solicitações distintas só porque compartilham processo SEI/Redmine.
7. Normalizar sentinela textual `"26"` somente em colunas nas quais se trata de placeholder. Não tratar automaticamente qualquer ID numérico legítimo 26 como ausente — a base mostra valores inteiros reais nos campos; o problema é a string sentinel `"26"`.
8. Data/hora: Excel expõe números seriais (aproximadamente 25/05/2026 a 09/11/2026 em `DataHoraInsercao`). Converter usando epoch Excel 1899-12-30, interpretar fuso institucional `America/Fortaleza` somente após validação, persistir `TIMESTAMPTZ` UTC. Não inferir datas para campos ausentes.
9. Importar solicitações primeiro, itens depois, com **transações por solicitação** quando viável; idempotência por `legado_id` e vínculo por UUID do pai.
10. Registrar relatório com contagens antes/depois, IDs importados, órfãos, mapeamentos não resolvidos, localizadores ambíguos, fotos pendentes e inconsistências. Nenhum campo do Painel O.S. ou tabelas mestres deve ser alterado.
11. Se a migração não for solicitada neste slice, **não importar os dados**: apenas produzir código, scripts de verificação e esquema. A planilha foi fornecida como **modelo**.

## 10. Segurança e integração (bloqueadores antes de produção)

- O Supabase de Felipe guarda os dados novos e os mestres existentes. O serviço responsável pela leitura dos mestres deve validar autenticação e autorização, ter permissão de **somente leitura**, cache sob TTL adequado se necessário e tratar indisponibilidade. NUNCA expor credenciais secretas no frontend.
- O frontend segue HTML, CSS, JS e a mesma identidade visual do Painel O.S. Não introduzir React/Node backend obrigatório sem demanda. Edge Functions podem fornecer um gateway server-side sem mudar o design do frontend.
- **RLS padrão fechado** nas duas tabelas. É proposital que o SQL de criação **não permita acesso direto ao navegador**: primeiro definir um modelo de identidade e RBAC no projeto único, incluindo fonte confiável das ilhas N1/N2/N3; depois adicionar políticas específicas ou mediar as operações por gateway com validação de token, usuário e papel.
- Se usar gateway privilegiado: verificar JWT por chave/JWKS de origem, `issuer`, `audience` e expiração; consultar perfil ativo em Felipe; conferir a ilha e escopo do solicitante na fonte autorizativa; validar payload e referências canônicas antes de escrever; operar em transações e registrar ator verificado em histórico. Não aceitar `ator_ref` apenas porque veio no JSON do cliente.
- Sem tabela de papéis, **não é possível considerar concluído o RBAC apenas por existir `public.perfis.perfil`**, pois `tecnico` não distingue N1/N2/N3. Se não existir fonte de autorização das ilhas, interromper o slice de permissões e documentar impedimento; não inventar concessões.
- Campo JSONB não substitui integridade de arquivos: Storage deve ter bucket privado e regras de autorização. A criação de bucket é administração de Storage, **não criação de uma terceira tabela de negócio**, mas requer aprovação e segurança próprias.
- `historico` e alterações de estado devem ser escritos apenas por operação server-side transacional. Testar concorrência simultânea, edição após aprovação, repetição de chamadas e tentativa de alteração de histórico.

## 11. Critérios de aceite da modelagem

- [ ] SQL contém `CREATE TABLE` **somente para `public.ps_solicitacoes` e `public.ps_itens_solicitacao`**.
- [ ] Não modifica nem cria `entidades`, `materiais`, `usuarios`, `perfis`, tabelas de O.S., contratos, ou auxiliares `ps_*`.
- [ ] Há FK SQL **somente** do item à solicitação (além de possíveis restrições locais).
- [ ] IDs canônicos externos são TEXT e não são confundidos com IDs inteiros da planilha.
- [ ] `localizadores` suporta N tags com origens distintas, busca por Redmine e por processo SEI, sem perder o literal original no legado.
- [ ] `quantidade_liberada = NULL` é distinta de `=0`; regra de liberação é **derivada** e permite quantidade acima da solicitada.
- [ ] Todas as 22 e 12 colunas legadas estão mapeadas, explicitamente preservadas ou derivadas.
- [ ] `FKAprovacaoRef` encontra seu pai por `legado_id`; cinco itens órfãos são reportados e não importados silenciosamente.
- [ ] Não há UNIQUE artificial em `(solicitacao_id, material_ref)`; múltiplos itens do mesmo material são possíveis.
- [ ] Fotos `[Record]` não viram URL fictícia; não armazenar binários em JSONB.
- [ ] `observacao_n1`, `observacao_aprov`, `observacao_n2`, `observacao_n3` são preservadas.
- [ ] Histórico é controlado transacionalmente e tentativas de alteração direta são rejeitadas.
- [ ] RLS habilitada e acesso direto negado até concluir integração Auth/RBAC.
- [ ] Nenhum teste exige conexão real ou escrita no projeto de Felipe sem autorização apropriada.
- [ ] Criar arquivos de migração e documentação versionados; não fazer deploy automaticamente.

## 12. PROMPT PARA O CODEX (copiar e colar)

> Leia `SPEC_MODELO_DADOS_SOLICITACOES_GMAP_v1.2.md` e use `Base Modelo Solicitações GMAP.xlsx` como referência de campos do legado, sem presumir que suas FKs correspondam aos IDs reais do Supabase. **Implemente somente duas novas tabelas no Supabase de Felipe: `public.ps_solicitacoes` e `public.ps_itens_solicitacao`.** Entidades, materiais e usuários continuam no mesmo projeto e não devem ser modificados por agentes. Construa uma migração PostgreSQL com PK UUID, `legado_id` único, FK local de item para solicitação, identificadores externos TEXT, `localizadores` JSONB com lista de tags `{origem,valor,processo?,documento?}`, `provas_visuais` JSONB, observações por fase, datas/atores, controle de versão e `historico` JSONB. Derive `tipo_liberacao` das quantidades, **sem coluna persistida**, e nunca trate `NULL` como rejeição. Não crie tabelas extras de usuários, papéis, referências, eventos, anexos, contratos ou migração. Habilite RLS fechada e **não publique políticas liberais**. Primeiro faça diagnóstico de existência/tipos reais das tabelas mestras e confirme os contratos de Auth/RBAC no projeto único, com relatório de lacunas para as ilhas N1/N2/N3; não invente concessões. Preserve os fluxos e equivalências da v1.1: `tecnico → N1/N2/N3`, `gmap → APROV`, MASTER independente, `empresa` e `diretoria` intocados. Não modifique nem aplique migrações no domínio de O.S. nem nos cadastros compartilhados de Felipe. Gere testes de esquema, quantidades, tags, isolamento e mapeamento de legado. **Não importe o Excel para produção nem execute migração sem revisão explícita.**

---

### Referências técnicas
- Repositório: https://github.com/gmap-seduc-pi/painel-os-climatizacao
- Migração de entidades/perfis: https://raw.githubusercontent.com/gmap-seduc-pi/painel-os-climatizacao/main/supabase/migrations/003_emissao_de_os.sql
- Arquitetura Auth: https://supabase.com/docs/guides/auth/architecture
- Usuários gerenciados e FKs: https://supabase.com/docs/guides/auth/managing-user-data

**Nota de escopo:** esta SPEC **substitui somente a seção de modelagem/persistência** da especificação v1.1, em cumprimento à exigência atual de duas tabelas no projeto Supabase do proprietário. Não altera outras regras do domínio nem a identidade visual do Painel O.S.
