import { STATUS_SOLICITACAO } from './domain.mjs';

const config = window.PAINEL_CONFIG ?? {};
const integracaoConfigurada = Boolean(config.supabaseUrl && config.supabaseAnonKey);

document.querySelector('[data-ano]').textContent = new Date().getFullYear();
document.querySelector('[data-integracao-status]').textContent = integracaoConfigurada
  ? 'Configuração local detectada'
  : 'Integração pendente de contrato';

document.querySelector('[data-status-count]').textContent = `${STATUS_SOLICITACAO.length} estados previstos`;
