-- Painel de Solicitações GMAP — detalhe individual de solicitação
-- Escopo: somente o Supabase próprio yalowuzaeppcthxdvjgv.

BEGIN;

CREATE OR REPLACE FUNCTION public.ps_detalhe_minhas_solicitacoes(p_solicitacao_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_solicitacao public.ps_solicitacoes;
  v_itens jsonb;
BEGIN
  SELECT s.*
    INTO v_solicitacao
    FROM public.ps_solicitacoes AS s
   WHERE s.id = p_solicitacao_id
     AND public.ps_eh_usuario()
     AND auth.uid() IN (
       s.criado_por,
       s.aprovado_por,
       s.responsavel_por,
       s.delegado_para,
       s.executado_por,
       s.finalizada_por
     );

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Solicitação não encontrada ou não autorizada'
      USING ERRCODE = '42501';
  END IF;

  SELECT COALESCE(jsonb_agg(to_jsonb(i) ORDER BY i.id), '[]'::jsonb)
    INTO v_itens
    FROM public.ps_itens_solicitacao AS i
   WHERE i.solicitacao_id = v_solicitacao.id;

  RETURN jsonb_build_object(
    'solicitacao', to_jsonb(v_solicitacao),
    'itens', v_itens
  );
END;
$$;

REVOKE ALL ON FUNCTION public.ps_detalhe_minhas_solicitacoes(uuid)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ps_detalhe_minhas_solicitacoes(uuid)
  TO authenticated;

COMMIT;
