import { STATUS_SOLICITACAO } from './domain.mjs';

const config = window.PAINEL_CONFIG ?? {};
const cadastrosConfigurados = Boolean(
  config.cadastrosGmapSupabaseUrl && config.cadastrosGmapSupabaseAnonKey,
);
const solicitacoesConfiguradas = Boolean(
  config.solicitacoesSupabaseUrl && config.solicitacoesSupabaseAnonKey,
);

document.querySelector('[data-ano]').textContent = new Date().getFullYear();
document.querySelector('[data-integracao-status]').textContent = cadastrosConfigurados && solicitacoesConfiguradas
  ? 'Cadastros canônicos e persistência configurados'
  : cadastrosConfigurados
    ? 'Cadastros canônicos configurados; persistência de Solicitações pendente'
    : 'Integração com cadastros-gmap pendente';

document.querySelector('[data-status-count]').textContent = `${STATUS_SOLICITACAO.length} estados previstos`;
