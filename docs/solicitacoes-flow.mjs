export function getSolicitacaoAction(profile, solicitation) {
  if (!profile || profile.situacao !== 'aprovado' || !solicitation) return null;

  if (profile.perfil === 'N1' && solicitation.status === 'TRIAGEM') return 'complete-triage';
  if (profile.perfil === 'APROV' && solicitation.status === 'NOVA') return 'approve';
  if (profile.perfil === 'N2' && solicitation.status === 'ANALISADA') return 'dispatch';
  if (profile.perfil === 'N3' && solicitation.status === 'DESPACHADA') return 'finalize';

  return null;
}

export function canEditSolicitacao(profile, solicitation) {
  return Boolean(
    profile
    && profile.situacao === 'aprovado'
    && solicitation
    && ['TRIAGEM', 'NOVA'].includes(solicitation.status),
  );
}
