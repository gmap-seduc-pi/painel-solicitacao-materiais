-- Slice 0: diagnóstico somente leitura do Shared Kernel cadastros-gmap.
-- Projeto esperado: lqcociwpsuzgfebhkyzf.
-- Executar no SQL Editor do projeto correto.
-- Não é migration e não deve ser aplicada automaticamente.

-- 1. Contexto do banco
SELECT
  current_database() AS database_name,
  current_schema() AS schema_name,
  current_user AS database_user,
  current_setting('server_version') AS postgres_version,
  now() AS inspected_at;

-- 2. Objetos do schema public
SELECT
  table_schema,
  table_name,
  table_type
FROM information_schema.tables
WHERE table_schema = 'public'
ORDER BY table_name;

-- 3. Colunas: entidades, materiais, perfis e views canônicas
SELECT
  table_schema,
  table_name,
  ordinal_position,
  column_name,
  data_type,
  udt_schema,
  udt_name,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND (
    table_name IN ('entidades', 'materiais', 'perfis', 'v_entidades', 'v_materiais')
    OR table_name ILIKE '%mater%'
    OR table_name ILIKE '%material%'
  )
ORDER BY table_name, ordinal_position;

-- 4. Chaves e checks dos cadastros canônicos
SELECT
  tc.table_schema,
  tc.table_name,
  tc.constraint_name,
  tc.constraint_type,
  kcu.column_name,
  ccu.table_schema AS foreign_table_schema,
  ccu.table_name AS foreign_table_name,
  ccu.column_name AS foreign_column_name,
  cc.check_clause
FROM information_schema.table_constraints AS tc
LEFT JOIN information_schema.key_column_usage AS kcu
  ON kcu.constraint_schema = tc.constraint_schema
 AND kcu.constraint_name = tc.constraint_name
 AND kcu.table_schema = tc.table_schema
 AND kcu.table_name = tc.table_name
LEFT JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_schema = tc.constraint_schema
 AND ccu.constraint_name = tc.constraint_name
LEFT JOIN information_schema.check_constraints AS cc
  ON cc.constraint_schema = tc.constraint_schema
 AND cc.constraint_name = tc.constraint_name
WHERE tc.table_schema = 'public'
  AND (
    tc.table_name IN ('entidades', 'materiais', 'perfis')
    OR tc.table_name ILIKE '%mater%'
    OR tc.table_name ILIKE '%material%'
  )
ORDER BY tc.table_name, tc.constraint_name, kcu.ordinal_position;

-- 5. Índices dos objetos candidatos
SELECT
  schemaname,
  tablename,
  indexname,
  indexdef
FROM pg_indexes
WHERE schemaname = 'public'
  AND (
    tablename IN ('entidades', 'materiais', 'perfis')
    OR tablename ILIKE '%mater%'
    OR tablename ILIKE '%material%'
  )
ORDER BY tablename, indexname;

-- 6. RLS habilitado e forçado
SELECT
  n.nspname AS schema_name,
  c.relname AS table_name,
  c.relrowsecurity AS row_level_security_enabled,
  c.relforcerowsecurity AS row_level_security_forced
FROM pg_class AS c
JOIN pg_namespace AS n ON n.oid = c.relnamespace
WHERE n.nspname IN ('public', 'storage')
  AND c.relkind IN ('r', 'p', 'v', 'm')
ORDER BY n.nspname, c.relname;

-- 7. Policies visíveis
SELECT
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE schemaname IN ('public', 'storage')
ORDER BY schemaname, tablename, policyname;

-- 8. Funções relacionadas a autorização, usuários, entidades e materiais
SELECT
  n.nspname AS schema_name,
  p.proname AS function_name,
  pg_get_function_identity_arguments(p.oid) AS arguments,
  pg_get_function_result(p.oid) AS return_type,
  p.prosecdef AS security_definer,
  l.lanname AS language
FROM pg_proc AS p
JOIN pg_namespace AS n ON n.oid = p.pronamespace
JOIN pg_language AS l ON l.oid = p.prolang
WHERE n.nspname IN ('public', 'auth')
  AND (
    p.proname IN ('novo_usuario', 'eh_usuario', 'eh_admin', 'pode_editar')
    OR p.proname ILIKE '%entidad%'
    OR p.proname ILIKE '%mater%'
    OR p.proname ILIKE '%perfil%'
    OR p.proname ILIKE '%usuario%'
  )
ORDER BY n.nspname, p.proname, arguments;

-- 9. Triggers relacionados a usuários, entidades e perfis
SELECT
  event_object_schema AS table_schema,
  event_object_table AS table_name,
  trigger_name,
  event_manipulation,
  action_timing,
  action_statement
FROM information_schema.triggers
WHERE event_object_schema IN ('public', 'auth')
  AND (
    event_object_table IN ('entidades', 'perfis', 'users')
    OR trigger_name ILIKE '%usuario%'
    OR trigger_name ILIKE '%user%'
    OR trigger_name ILIKE '%perfil%'
  )
ORDER BY event_object_schema, event_object_table, trigger_name;

-- 10. Storage: buckets e policies, se o schema estiver disponível
SELECT id, name, public, file_size_limit, allowed_mime_types
FROM storage.buckets
ORDER BY id;

SELECT
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE schemaname = 'storage'
ORDER BY tablename, policyname;
