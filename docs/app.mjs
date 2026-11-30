import { STATUS_SOLICITACAO } from './domain.mjs';
import { createSolicitacoesReader } from './solicitacoes-reader.mjs';
import { createSolicitacoesClient, isSolicitacoesConfigured } from './supabase-client.mjs';

const config = window.PAINEL_CONFIG ?? {};
const solicitacoesConfiguradas = isSolicitacoesConfigured(config);
const cadastrosConfigurados = Boolean(config.cadastrosGmapSupabaseUrl && config.cadastrosGmapSupabaseAnonKey);
const authPanel = document.querySelector('[data-auth-panel]');
const loginForm = document.querySelector('[data-login-form]');
const logoutButton = document.querySelector('[data-logout]');
const authFeedback = document.querySelector('[data-auth-feedback]');
const catalogStatus = document.querySelector('[data-catalog-status]');
const profileName = document.querySelector('[data-profile-name]');
const profileRole = document.querySelector('[data-profile-role]');
const entitySample = document.querySelector('[data-entity-sample]');
const entitySampleLabel = document.querySelector('[data-entity-sample-label]');
const materialSample = document.querySelector('[data-material-sample]');
const materialSampleLabel = document.querySelector('[data-material-sample-label]');

let solicitacoesClient = null;
let solicitacoesReader = null;

document.querySelector('[data-ano]').textContent = new Date().getFullYear();
document.querySelector('[data-integracao-status]').textContent = solicitacoesConfiguradas
  ? (cadastrosConfigurados
    ? 'Login local configurado; gateway de Entidades e Materiais pendente'
    : 'Login local configurado; integração de cadastros pendente')
  : 'Login local do Painel de Solicitações pendente';

document.querySelector('[data-status-count]').textContent = `${STATUS_SOLICITACAO.length} estados previstos`;

function setAuthFeedback(message, isError = false) {
  authFeedback.textContent = message;
  authFeedback.dataset.state = isError ? 'error' : 'info';
}

function setAuthFormEnabled(enabled) {
  for (const field of loginForm.querySelectorAll('input, button')) field.disabled = !enabled;
}

function resetCatalog() {
  profileName.textContent = '—';
  profileRole.textContent = 'perfil não carregado';
  entitySample.textContent = '—';
  entitySampleLabel.textContent = 'amostra não carregada';
  materialSample.textContent = '—';
  materialSampleLabel.textContent = 'amostra não carregada';
  catalogStatus.textContent = 'Aguardando integração somente leitura';
}

async function loadLocalProfile(session) {
  const { data: profile, error: profileError } = await solicitacoesReader.getProfile(session.user.id);
  if (profileError) throw profileError;

  profileName.textContent = profile?.nome || profile?.email || 'Usuário autenticado';
  profileRole.textContent = profile?.perfil ? `${profile.perfil} · ${profile.situacao}` : 'perfil não encontrado';
  entitySample.textContent = '—';
  entitySampleLabel.textContent = 'gateway pendente';
  materialSample.textContent = '—';
  materialSampleLabel.textContent = 'gateway pendente';
  catalogStatus.textContent = 'Login local validado; Entidades e Materiais aguardam gateway somente leitura';
}

async function renderSession(session) {
  if (!session) {
    loginForm.hidden = false;
    logoutButton.hidden = true;
    setAuthFormEnabled(solicitacoesConfiguradas);
    setAuthFeedback(solicitacoesConfiguradas
      ? 'Entre com uma conta aprovada no Painel de Solicitações.'
      : 'Configure a chave pública do Supabase próprio para autenticar.');
    resetCatalog();
    return;
  }

  loginForm.hidden = true;
  logoutButton.hidden = false;
  logoutButton.disabled = false;
  setAuthFeedback(`Sessão local autenticada: ${session.user.email ?? session.user.id}`);
  catalogStatus.textContent = 'Carregando perfil local…';

  try {
    await loadLocalProfile(session);
  } catch (error) {
    catalogStatus.textContent = 'Falha na leitura do perfil local';
    setAuthFeedback(error.message || 'Não foi possível carregar o perfil local.', true);
  }
}

async function bootAuth() {
  if (!solicitacoesConfiguradas) {
    await renderSession(null);
    return;
  }

  try {
    solicitacoesClient = createSolicitacoesClient(config);
    solicitacoesReader = createSolicitacoesReader(solicitacoesClient);
    const { data, error } = await solicitacoesClient.auth.getSession();
    if (error) throw error;
    await renderSession(data.session);
    solicitacoesClient.auth.onAuthStateChange((_event, session) => {
      void renderSession(session);
    });
  } catch (error) {
    setAuthFormEnabled(false);
    setAuthFeedback(error.message || 'Não foi possível inicializar a autenticação.', true);
  }
}

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!solicitacoesClient) return;
  setAuthFormEnabled(false);
  setAuthFeedback('Autenticando…');
  const formData = new FormData(loginForm);
  const { error } = await solicitacoesClient.auth.signInWithPassword({
    email: String(formData.get('email') || '').trim(),
    password: String(formData.get('password') || ''),
  });
  if (error) {
    setAuthFormEnabled(true);
    setAuthFeedback(error.message || 'Falha ao autenticar.', true);
  }
});

logoutButton.addEventListener('click', async () => {
  if (!solicitacoesClient) return;
  logoutButton.disabled = true;
  const { error } = await solicitacoesClient.auth.signOut();
  if (error) {
    logoutButton.disabled = false;
    setAuthFeedback(error.message || 'Falha ao encerrar a sessão.', true);
  }
});

void bootAuth();
