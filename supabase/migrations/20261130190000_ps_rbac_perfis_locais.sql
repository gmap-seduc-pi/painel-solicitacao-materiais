-- Painel de Solicitações GMAP — decisão e RBAC de perfis locais
-- Escopo: somente o Supabase próprio yalowuzaeppcthxdvjgv.
-- Não alterar o Shared Kernel cadastros-gmap nem o Painel O.S.

BEGIN;

CREATE OR REPLACE FUNCTION public.ps_tem_papel(p_papel text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.ps_perfis
    WHERE user_id = auth.uid()
      AND situacao = 'aprovado'
      AND perfil = p_papel
  )
$$;

CREATE OR REPLACE FUNCTION public.ps_aprovar_perfil(
  p_user_id uuid,
  p_perfil text,
  p_nome text DEFAULT NULL
)
RETURNS public.ps_perfis
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_perfil public.ps_perfis;
BEGIN
  IF auth.uid() IS NULL OR NOT public.ps_eh_master() THEN
    RAISE EXCEPTION 'Apenas MASTER pode aprovar perfis'
      USING ERRCODE = '42501';
  END IF;

  IF p_user_id IS NULL OR p_user_id = auth.uid() THEN
    RAISE EXCEPTION 'MASTER não pode alterar o próprio perfil por esta operação'
      USING ERRCODE = '22023';
  END IF;

  IF p_perfil IS NULL OR p_perfil NOT IN ('N1', 'N2', 'N3', 'APROV', 'MASTER') THEN
    RAISE EXCEPTION 'Papel local inválido'
      USING ERRCODE = '22023';
  END IF;

  UPDATE public.ps_perfis
     SET perfil = p_perfil,
         situacao = 'aprovado',
         nome = COALESCE(NULLIF(trim(p_nome), ''), nome),
         decidido_por = auth.uid(),
         decidido_em = now(),
         atualizado_em = now()
   WHERE user_id = p_user_id
  RETURNING * INTO v_perfil;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Perfil local não encontrado'
      USING ERRCODE = 'P0002';
  END IF;

  INSERT INTO public.ps_perfis_log (feito_por, usuario, acao, detalhe)
  VALUES (
    auth.uid(),
    p_user_id,
    'aprovado',
    format('Papel local concedido: %s', p_perfil)
  );

  RETURN v_perfil;
END;
$$;

CREATE OR REPLACE FUNCTION public.ps_recusar_perfil(
  p_user_id uuid,
  p_motivo text DEFAULT NULL
)
RETURNS public.ps_perfis
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_perfil public.ps_perfis;
BEGIN
  IF auth.uid() IS NULL OR NOT public.ps_eh_master() THEN
    RAISE EXCEPTION 'Apenas MASTER pode recusar perfis'
      USING ERRCODE = '42501';
  END IF;

  IF p_user_id IS NULL OR p_user_id = auth.uid() THEN
    RAISE EXCEPTION 'MASTER não pode alterar o próprio perfil por esta operação'
      USING ERRCODE = '22023';
  END IF;

  UPDATE public.ps_perfis
     SET perfil = NULL,
         situacao = 'recusado',
         decidido_por = auth.uid(),
         decidido_em = now(),
         atualizado_em = now()
   WHERE user_id = p_user_id
  RETURNING * INTO v_perfil;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Perfil local não encontrado'
      USING ERRCODE = 'P0002';
  END IF;

  INSERT INTO public.ps_perfis_log (feito_por, usuario, acao, detalhe)
  VALUES (auth.uid(), p_user_id, 'recusado', NULLIF(trim(p_motivo), ''));

  RETURN v_perfil;
END;
$$;

CREATE OR REPLACE FUNCTION public.ps_bloquear_perfil(
  p_user_id uuid,
  p_motivo text DEFAULT NULL
)
RETURNS public.ps_perfis
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_perfil public.ps_perfis;
BEGIN
  IF auth.uid() IS NULL OR NOT public.ps_eh_master() THEN
    RAISE EXCEPTION 'Apenas MASTER pode bloquear perfis'
      USING ERRCODE = '42501';
  END IF;

  IF p_user_id IS NULL OR p_user_id = auth.uid() THEN
    RAISE EXCEPTION 'MASTER não pode alterar o próprio perfil por esta operação'
      USING ERRCODE = '22023';
  END IF;

  UPDATE public.ps_perfis
     SET situacao = 'bloqueado',
         decidido_por = auth.uid(),
         decidido_em = now(),
         atualizado_em = now()
   WHERE user_id = p_user_id
  RETURNING * INTO v_perfil;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Perfil local não encontrado'
      USING ERRCODE = 'P0002';
  END IF;

  INSERT INTO public.ps_perfis_log (feito_por, usuario, acao, detalhe)
  VALUES (auth.uid(), p_user_id, 'bloqueado', NULLIF(trim(p_motivo), ''));

  RETURN v_perfil;
END;
$$;

CREATE OR REPLACE FUNCTION public.ps_desbloquear_perfil(p_user_id uuid)
RETURNS public.ps_perfis
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_perfil public.ps_perfis;
BEGIN
  IF auth.uid() IS NULL OR NOT public.ps_eh_master() THEN
    RAISE EXCEPTION 'Apenas MASTER pode desbloquear perfis'
      USING ERRCODE = '42501';
  END IF;

  IF p_user_id IS NULL OR p_user_id = auth.uid() THEN
    RAISE EXCEPTION 'MASTER não pode alterar o próprio perfil por esta operação'
      USING ERRCODE = '22023';
  END IF;

  UPDATE public.ps_perfis
     SET situacao = 'aprovado',
         decidido_por = auth.uid(),
         decidido_em = now(),
         atualizado_em = now()
   WHERE user_id = p_user_id
     AND perfil IS NOT NULL
  RETURNING * INTO v_perfil;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Perfil bloqueado com papel definido não encontrado'
      USING ERRCODE = 'P0002';
  END IF;

  INSERT INTO public.ps_perfis_log (feito_por, usuario, acao, detalhe)
  VALUES (auth.uid(), p_user_id, 'desbloqueado', 'Acesso local reativado');

  RETURN v_perfil;
END;
$$;

REVOKE ALL ON FUNCTION public.ps_tem_papel(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.ps_aprovar_perfil(uuid, text, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.ps_recusar_perfil(uuid, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.ps_bloquear_perfil(uuid, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.ps_desbloquear_perfil(uuid) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.ps_tem_papel(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.ps_aprovar_perfil(uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.ps_recusar_perfil(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.ps_bloquear_perfil(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.ps_desbloquear_perfil(uuid) TO authenticated;

COMMIT;
