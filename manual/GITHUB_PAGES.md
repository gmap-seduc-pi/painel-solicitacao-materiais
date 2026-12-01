# Teste pelo GitHub Pages

O projeto pode ser publicado como site estático pelo GitHub Pages. O workflow `.github/workflows/pages.yml` publica somente `docs/` e gera `docs/config.js` durante o deploy.

## Configuração necessária no GitHub

1. Em **Settings → Pages**, selecione **GitHub Actions** como fonte.
2. Em **Settings → Secrets and variables → Actions**, crie o secret:
   - `SUPABASE_SOLICITACOES_ANON_KEY`: chave pública `anon` do projeto `yalowuzaeppcthxdvjgv`.
3. Opcionalmente, crie a variável:
   - `SUPABASE_SOLICITACOES_URL`: URL do Supabase próprio; o workflow já usa `https://yalowuzaeppcthxdvjgv.supabase.co` como padrão.
4. Não configure `service_role`, chave do `cadastros-gmap` ou credenciais do Painel O.S.

Depois de um push na `main`, o workflow publica o conteúdo e o GitHub exibirá a URL em **Actions** ou **Settings → Pages**.

## O que pode ser testado

Com a chave `anon` local configurada e um usuário aprovado em `ps_perfis`, é possível testar login, perfis, fila, detalhe e as RPCs protegidas do domínio de Solicitações.

O formulário de nova solicitação permanece sem gravação enquanto o gateway server-side de Entidades e Materiais não for fornecido. O GitHub Pages não deve acessar diretamente o Supabase `lqcociwpsuzgfebhkyzf`.

Para testar localmente sem publicar, copie `docs/config.example.js` para `docs/config.js`, preencha apenas a chave `anon` do Supabase de Solicitações e abra `docs/index.html` por um servidor HTTP local.
