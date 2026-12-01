-- Painel de Solicitações GMAP — despacho por N2
-- Escopo: somente o Supabase próprio yalowuzaeppcthxdvjgv.

BEGIN;

CREATE OR REPLACE FUNCTION public.ps_despachar_solicitacao(
  p_solicitacao_id uuid,
  p_observacao text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_perfil public.ps_perfis;
  v_solicitacao public.ps_solicitacoes;
  v_antes jsonb;
  v_depois jsonb;
  v_itens jsonb;
BEGIN
  SELECT *
    INTO v_perfil
    FROM public.ps_perfis
   WHERE user_id = auth.uid()
     AND situacao = 'aprovado';

  IF NOT FOUND OR v_perfil.perfil <> 'N2' THEN
    RAISE EXCEPTION 'Apenas N2 pode despachar solicitações'
      USING ERRCODE = '42501';
  END IF;

  SELECT s.*
    INTO v_solicitacao
    FROM public.ps_solicitacoes AS s
   WHERE s.id = p_solicitacao_id
   FOR UPDATE;

  IF NOT FOUND OR v_solicitacao.status <> 'ANALISADA' THEN
    RAISE EXCEPTION 'Solicitação não está disponível para despacho'
      USING ERRCODE = '42501';
  END IF;

  IF NOT EXISTS (
    SELECT 1
      FROM public.ps_itens_solicitacao AS i
     WHERE i.solicitacao_id = p_solicitacao_id
       AND i.quantidade_liberada > 0
  ) THEN
    RAISE EXCEPTION 'Não há item liberado para despacho'
      USING ERRCODE = '22023';
  END IF;

  v_antes := to_jsonb(v_solicitacao);

  UPDATE public.ps_solicitacoes
     SET status = 'DESPACHADA',
         executado_por = auth.uid(),
         executado_em = now(),
         observacao_n2 = COALESCE(NULLIF(trim(p_observacao), ''), observacao_n2),
         atualizado_em = now()
   WHERE id = p_solicitacao_id
  RETURNING * INTO v_solicitacao;

  SELECT COALESCE(jsonb_agg(to_jsonb(i) ORDER BY i.id), '[]'::jsonb)
    INTO v_itens
    FROM public.ps_itens_solicitacao AS i
   WHERE i.solicitacao_id = p_solicitacao_id;

  v_depois := jsonb_build_object(
    'solicitacao', to_jsonb(v_solicitacao),
    'itens', v_itens
  );

  INSERT INTO public.ps_auditoria (
    tabela, registro, operacao, campos, antes, depois, usuario_id, usuario_nome, origem
  ) VALUES (
    'ps_solicitacoes', p_solicitacao_id::text, 'alteracao',
    ARRAY['status', 'executado_por', 'executado_em', 'observacao_n2'],
    v_antes, v_depois, auth.uid(), COALESCE(v_perfil.nome, v_perfil.email), 'interface'
  );

  RETURN v_depois;
END;
$$;

REVOKE ALL ON FUNCTION public.ps_despachar_solicitacao(uuid, text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ps_despachar_solicitacao(uuid, text)
  TO authenticated;

COMMIT;
