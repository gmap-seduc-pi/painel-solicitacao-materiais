import { STATUS_SOLICITACAO } from './domain.mjs';
import { createCadastrosGmapReader } from './cadastros-gmap.mjs';
import { createCadastrosGmapClient, isCadastrosGmapConfigured } from './supabase-client.mjs';

const config = window.PAINEL_CONFIG ?? {};
const cadastrosConfigurados = isCadastrosGmapConfigured(config);
const solicitacoesConfiguradas = Boolean(
  config.solicitacoesSupabaseUrl && config.solicitacoesSupabaseAnonKey,
);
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

let cadastrosClient = null;
let cadastrosReader = null;

document.querySelector('[data-ano]').textContent = new Date().getFullYear();
document.querySelector('[data-integracao-status]').textContent = cadastrosConfigurados && solicitacoesConfiguradas
  ? 'Cadastros canônicos e persistência configurados'
  : cadastrosConfigurados
    ? 'Cadastros canônicos configurados; persistência de Solicitações pendente'
    : 'Integração com cadastros-gmap pendente';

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
  catalogStatus.textContent = 'Aguardando autenticação';
}

async function loadCatalogProfile(session) {
  const { data: profile, error: profileError } = await cadastrosReader.getProfile(session.user.id);
  if (profileError) throw profileError;

  profileName.textContent = profile?.nome || profile?.email || 'Usuário autenticado';
  profileRole.textContent = profile?.perfil ? `${profile.perfil} · ${profile.situacao}` : 'perfil não encontrado';

  const [entitiesResult, materialsResult] = await Promise.all([
    cadastrosReader.listEntities({ limit: 5 }),
    cadastrosReader.listMaterials({ limit: 5 }),
  ]);
  if (entitiesResult.error) throw entitiesResult.error;
  if (materialsResult.error) throw materialsResult.error;

  entitySample.textContent = String(entitiesResult.data?.length ?? 0);
  entitySampleLabel.textContent = 'registros carregados';
  materialSample.textContent = String(materialsResult.data?.length ?? 0);
  materialSampleLabel.textContent = 'registros carregados';
  catalogStatus.textContent = 'Leitura autorizada pelo Shared Kernel';
}

async function renderSession(session) {
  if (!session) {
    loginForm.hidden = false;
    logoutButton.hidden = true;
    setAuthFormEnabled(cadastrosConfigurados);
    setAuthFeedback(cadastrosConfigurados
      ? 'Entre com uma conta aprovada no cadastros-gmap.'
      : 'Configure a chave pública do Shared Kernel para autenticar.');
    resetCatalog();
    return;
  }

  loginForm.hidden = true;
  logoutButton.hidden = false;
  logoutButton.disabled = false;
  setAuthFeedback(`Sessão autenticada: ${session.user.email ?? session.user.id}`);
  catalogStatus.textContent = 'Carregando cadastros canônicos…';

  try {
    await loadCatalogProfile(session);
  } catch (error) {
    catalogStatus.textContent = 'Falha na leitura dos cadastros';
    setAuthFeedback(error.message || 'Não foi possível carregar o perfil e os cadastros.', true);
  }
}

async function bootAuth() {
  if (!cadastrosConfigurados) {
    await renderSession(null);
    return;
  }

  try {
    cadastrosClient = createCadastrosGmapClient(config);
    cadastrosReader = createCadastrosGmapReader(cadastrosClient);
    const { data, error } = await cadastrosClient.auth.getSession();
    if (error) throw error;
    await renderSession(data.session);
    cadastrosClient.auth.onAuthStateChange((_event, session) => {
      void renderSession(session);
    });
  } catch (error) {
    setAuthFormEnabled(false);
    setAuthFeedback(error.message || 'Não foi possível inicializar a autenticação.', true);
  }
}

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!cadastrosClient) return;
  setAuthFormEnabled(false);
  setAuthFeedback('Autenticando…');
  const formData = new FormData(loginForm);
  const { error } = await cadastrosClient.auth.signInWithPassword({
    email: String(formData.get('email') || '').trim(),
    password: String(formData.get('password') || ''),
  });
  if (error) {
    setAuthFormEnabled(true);
    setAuthFeedback(error.message || 'Falha ao autenticar.', true);
  }
});

logoutButton.addEventListener('click', async () => {
  if (!cadastrosClient) return;
  logoutButton.disabled = true;
  const { error } = await cadastrosClient.auth.signOut();
  if (error) {
    logoutButton.disabled = false;
    setAuthFeedback(error.message || 'Falha ao encerrar a sessão.', true);
  }
});

void bootAuth();
