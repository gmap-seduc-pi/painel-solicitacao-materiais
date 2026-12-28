import { STATUS_SOLICITACAO } from './domain.mjs';
import { createCatalogGateway } from './catalog-gateway.mjs';
import { createCatalogGatewayTransport } from './catalog-gateway-client.mjs';
import { createPerfisAdmin, PAPEIS_LOCAIS } from './perfis-admin.mjs';
import {
  AMBIENTES_SOLICITACAO,
  MOTIVOS_SOLICITACAO,
  PRIORIDADES_SOLICITACAO,
  validarSolicitacaoCompleta,
  validarSolicitacaoEdicao,
} from './solicitacao-form.mjs';
import { createSolicitacoesReader } from './solicitacoes-reader.mjs';
import { createSolicitacoesClient, isSolicitacoesConfigured } from './supabase-client.mjs';
import { createSolicitacoesCreation } from './solicitacoes-creation.mjs';
import { createSolicitacoesBulkCreation } from './solicitacoes-bulk-creation.mjs';
import { createSolicitacoesEdition } from './solicitacoes-edit.mjs';
import { createSolicitacoesWriter } from './solicitacoes-writer.mjs';
import { createSolicitacoesApproval } from './solicitacoes-approval.mjs';
import { createSolicitacoesDispatch } from './solicitacoes-dispatch.mjs';
import { createSolicitacoesFinalization } from './solicitacoes-finalization.mjs';
import { createSolicitacoesTriage } from './solicitacoes-triage.mjs';
import { createSolicitacoesDelegation } from './solicitacoes-delegation.mjs';
import { canEditSolicitacao, getSolicitacaoAction } from './solicitacoes-flow.mjs';
import { createSolicitacoesStorage } from './solicitacoes-storage.mjs';
import { escapeReportText, openPrintReport } from './bi-reports.mjs';

const config = window.PAINEL_CONFIG ?? {};
const solicitacoesConfiguradas = isSolicitacoesConfigured(config);
const catalogGatewayConfigurado = Boolean(config.catalogGatewayUrl);
const authScreen = document.querySelector('[data-auth-screen]');
const appShell = document.querySelector('[data-app-shell]');
const loginForm = document.querySelector('[data-login-form]');
const logoutButton = document.querySelector('[data-logout]');
const authFeedback = document.querySelector('[data-auth-feedback]');
const sessionUser = document.querySelector('[data-session-user]');
const catalogStatus = document.querySelector('[data-catalog-status]');
const profileName = document.querySelector('[data-profile-name]');
const profileRole = document.querySelector('[data-profile-role]');
const entitySample = document.querySelector('[data-entity-sample]');
const entitySampleLabel = document.querySelector('[data-entity-sample-label]');
const materialSample = document.querySelector('[data-material-sample]');
const materialSampleLabel = document.querySelector('[data-material-sample-label]');
const adminPanel = document.querySelector('[data-admin-panel]');
const masterOnlySections = [...document.querySelectorAll('[data-master-only]')];
const adminStatus = document.querySelector('[data-admin-status]');
const adminFeedback = document.querySelector('[data-admin-feedback]');
const profileAdminRows = document.querySelector('[data-profile-admin-rows]');
const solicitationsPanel = document.querySelector('[data-solicitations-panel]');
const solicitationsStatus = document.querySelector('[data-solicitations-status]');
const solicitationsFeedback = document.querySelector('[data-solicitations-feedback]');
const solicitationsRows = document.querySelector('[data-solicitacoes-rows]');
const solicitationsFiltersForm = document.querySelector('[data-solicitations-filters]');
const solicitationFilterCode = document.querySelector('[data-solicitations-filter-code]');
const solicitationFilterNameInep = document.querySelector('[data-solicitations-filter-name-inep]');
const solicitationFilterMaterial = document.querySelector('[data-solicitations-filter-material]');
const solicitationFilterLocalizador = document.querySelector('[data-solicitations-filter-localizador]');
const solicitationFilterStatus = document.querySelector('[data-solicitations-filter-status]');
const solicitationFilterDelegatedTo = document.querySelector('[data-solicitations-filter-delegated-to]');
const solicitationFilterClear = document.querySelector('[data-solicitations-filter-clear]');
const solicitationsPrevious = document.querySelector('[data-solicitations-previous]');
const solicitationsNext = document.querySelector('[data-solicitations-next]');
const solicitationsPageLabel = document.querySelector('[data-solicitations-page]');
const solicitationStatusCounters = new Map(
  [...document.querySelectorAll('[data-status-counter]')].map((card) => [
    card.dataset.statusCounter,
    card.querySelector('[data-status-counter-value]'),
  ]),
);
const solicitationDetail = document.querySelector('[data-solicitation-detail]');
const solicitationDetailOverview = document.querySelector('[data-detail-overview]');
const solicitationDetailFeedback = document.querySelector('[data-detail-feedback]');
const solicitationDetailFields = document.querySelector('[data-solicitation-detail-fields]');
const solicitationDetailItems = document.querySelector('[data-solicitation-detail-items]');
const solicitationTimeline = document.querySelector('[data-solicitation-timeline]');
const openTimelineDetailButton = document.querySelector('[data-open-timeline-detail]');
const timelineDetail = document.querySelector('[data-timeline-detail]');
const closeTimelineDetailButton = document.querySelector('[data-close-timeline-detail]');
const timelineDetailList = document.querySelector('[data-timeline-detail-list]');
const solicitationProofGallery = document.querySelector('[data-proof-gallery]');
const solicitationProofGallerySkeleton = document.querySelector('[data-proof-gallery-skeleton]');
const solicitationProofGalleryViewer = document.querySelector('[data-proof-gallery-viewer]');
const solicitationProofGalleryCount = document.querySelector('[data-proof-gallery-count]');
const solicitationProofGalleryImage = document.querySelector('[data-proof-gallery-image]');
const solicitationProofGalleryUnavailable = document.querySelector('[data-proof-gallery-unavailable]');
const solicitationProofGalleryCaption = document.querySelector('[data-proof-gallery-caption]');
const solicitationProofGalleryThumbnails = document.querySelector('[data-proof-gallery-thumbnails]');
const solicitationProofGalleryPrevious = document.querySelector('[data-proof-gallery-previous]');
const solicitationProofGalleryNext = document.querySelector('[data-proof-gallery-next]');
const openProofZoomButton = document.querySelector('[data-open-proof-zoom]');
const proofZoom = document.querySelector('[data-proof-zoom]');
const closeProofZoomButton = document.querySelector('[data-close-proof-zoom]');
const proofZoomImage = document.querySelector('[data-proof-zoom-image]');
const proofZoomUnavailable = document.querySelector('[data-proof-zoom-unavailable]');
const proofZoomLocalizer = document.querySelector('[data-proof-zoom-localizer]');
const proofZoomMaterial = document.querySelector('[data-proof-zoom-material]');
const proofZoomObservation = document.querySelector('[data-proof-zoom-observation]');
const solicitationDetailActions = document.querySelector('[data-solicitation-detail-actions]');
const solicitationDetailTriageAction = document.querySelector('[data-detail-action="complete-triage"]');
const solicitationDetailEditAction = document.querySelector('[data-detail-edit]');
const solicitationDetailObservation = document.querySelector('[data-detail-observation]');
const closeSolicitationDetail = document.querySelector('[data-close-solicitation-detail]');
const exportSolicitationPdfButton = document.querySelector('[data-export-solicitation-pdf]');
const pageHeadingActions = document.querySelector('[data-page-heading-actions]');
const pageActionsSkeleton = document.querySelector('[data-page-actions-skeleton]');
const biSection = document.querySelector('[data-bi-section]');
const reportsTrigger = document.querySelector('[data-reports-trigger]');
const closeBiButton = document.querySelector('[data-close-bi]');
const confirmationDialog = document.querySelector('[data-confirmation-dialog]');
const confirmationMessage = document.querySelector('[data-confirmation-message]');
const confirmationAccept = document.querySelector('[data-confirmation-accept]');
const confirmationCancel = document.querySelector('[data-confirmation-cancel]');
const biFiltersForm = document.querySelector('[data-bi-filters]');
const biDateStart = document.querySelector('[data-bi-date-start]');
const biDateEnd = document.querySelector('[data-bi-date-end]');
const biStatus = document.querySelector('[data-bi-status]');
const biTipologia = document.querySelector('[data-bi-tipologia]');
const biMunicipio = document.querySelector('[data-bi-municipio]');
const biGre = document.querySelector('[data-bi-gre]');
const biReset = document.querySelector('[data-bi-reset]');
const biExportPdf = document.querySelector('[data-bi-export-pdf]');
const biFeedback = document.querySelector('[data-bi-feedback]');
const biKpis = document.querySelector('[data-bi-kpis]');
const biStatusChart = document.querySelector('[data-bi-status-chart]');
const biRequestedChart = document.querySelector('[data-bi-requested-chart]');
const biReleasedChart = document.querySelector('[data-bi-released-chart]');
const biEntitiesChart = document.querySelector('[data-bi-entities-chart]');
const biAging = document.querySelector('[data-bi-aging]');
const biTiming = document.querySelector('[data-bi-timing]');
const newSolicitationPanel = document.querySelector('[data-new-solicitation-panel]');
const newSolicitationForm = document.querySelector('[data-new-solicitation-form]');
const newSolicitationLoading = document.querySelector('[data-new-solicitation-loading]');
const newSolicitationFeedback = document.querySelector('[data-new-solicitation-feedback]');
const newSolicitationTrigger = document.querySelector('[data-new-solicitation-trigger]');
const cancelNewSolicitationButton = document.querySelector('[data-cancel-new-solicitation]');
const newSolicitationSubmit = document.querySelector('[data-new-solicitation-submit]');
const newSolicitationTitle = document.querySelector('[data-new-solicitation-title]');
const newActionTrigger = document.querySelector('[data-new-action-trigger]');
const newActionMenu = document.querySelector('[data-new-action-menu]');
const newActionChoices = [...document.querySelectorAll('[data-new-action]')];
const newTriageTrigger = document.querySelector('[data-new-triage-trigger]');
const newTriagePanel = document.querySelector('[data-new-triage-panel]');
const newTriageForm = document.querySelector('[data-new-triage-form]');
const cancelNewTriageButton = document.querySelector('[data-cancel-new-triage]');
const newTriageSubmit = document.querySelector('[data-new-triage-submit]');
const newTriageFeedback = document.querySelector('[data-new-triage-feedback]');
const triageEntitySearch = document.querySelector('[data-triage-entity-search]');
const triageEntityRef = document.querySelector('[data-triage-entity-ref]');
const triageItems = document.querySelector('[data-triage-items]');
const triageItemTemplate = document.querySelector('[data-triage-item-template]');
const addTriageItemButton = document.querySelector('[data-add-triage-item]');
const bulkTriagePanel = document.querySelector('[data-bulk-triage-panel]');
const bulkTriageForm = document.querySelector('[data-bulk-triage-form]');
const bulkTriageEntities = document.querySelector('[data-bulk-triage-entities]');
const bulkTriageMaterials = document.querySelector('[data-bulk-triage-materials]');
const bulkTriageEntitySearch = document.querySelector('[data-bulk-triage-entity-search]');
const bulkTriageMaterialSearch = document.querySelector('[data-bulk-triage-material-search]');
const bulkTriageSubmit = document.querySelector('[data-bulk-triage-submit]');
const cancelBulkTriageButton = document.querySelector('[data-cancel-bulk-triage]');
const bulkTriageFeedback = document.querySelector('[data-bulk-triage-feedback]');
const bulkSolicitationPanel = document.querySelector('[data-bulk-solicitation-panel]');
const bulkSolicitationForm = document.querySelector('[data-bulk-solicitation-form]');
const bulkSolicitationEntities = document.querySelector('[data-bulk-solicitation-entities]');
const bulkSolicitationMaterials = document.querySelector('[data-bulk-solicitation-materials]');
const bulkSolicitationEntitySearch = document.querySelector('[data-bulk-solicitation-entity-search]');
const bulkSolicitationMaterialSearch = document.querySelector('[data-bulk-solicitation-material-search]');
const bulkSolicitationOrigin = document.querySelector('[data-bulk-solicitation-origin]');
const bulkSolicitationObservation = document.querySelector('[data-bulk-solicitation-observation]');
const bulkSolicitationMatrix = document.querySelector('[data-bulk-solicitation-matrix]');
const bulkSolicitationSubmit = document.querySelector('[data-bulk-solicitation-submit]');
const cancelBulkSolicitationButton = document.querySelector('[data-cancel-bulk-solicitation]');
const bulkSolicitationFeedback = document.querySelector('[data-bulk-solicitation-feedback]');
const bulkApprovalPanel = document.querySelector('[data-bulk-approval-panel]');
const bulkApprovalForm = document.querySelector('[data-bulk-approval-form]');
const bulkApprovalSolicitations = document.querySelector('[data-bulk-approval-solicitations]');
const bulkApprovalItems = document.querySelector('[data-bulk-approval-items]');
const bulkApprovalObservation = document.querySelector('[data-bulk-approval-observation]');
const bulkApprovalSubmit = document.querySelector('[data-bulk-approval-submit]');
const cancelBulkApprovalButton = document.querySelector('[data-cancel-bulk-approval]');
const bulkApprovalFeedback = document.querySelector('[data-bulk-approval-feedback]');
const bulkDelegationPanel = document.querySelector('[data-bulk-delegation-panel]');
const bulkDelegationForm = document.querySelector('[data-bulk-delegation-form]');
const bulkDelegationSolicitations = document.querySelector('[data-bulk-delegation-solicitations]');
const bulkDelegationTarget = document.querySelector('[data-bulk-delegation-target]');
const bulkDelegationSubmit = document.querySelector('[data-bulk-delegation-submit]');
const cancelBulkDelegationButton = document.querySelector('[data-cancel-bulk-delegation]');
const bulkDelegationFeedback = document.querySelector('[data-bulk-delegation-feedback]');
const triageCompletionPanel = document.querySelector('[data-triage-completion-panel]');
const triageCompletionForm = document.querySelector('[data-triage-completion-form]');
const triageCompletionEntity = document.querySelector('[data-triage-completion-entity]');
const triageCompletionOrigin = document.querySelector('[data-triage-completion-origin]');
const triageCompletionItems = document.querySelector('[data-triage-completion-items]');
const triageCompletionObservation = document.querySelector('[data-triage-completion-observation]');
const triageCompletionFeedback = document.querySelector('[data-triage-completion-feedback]');
const cancelTriageCompletionButton = document.querySelector('[data-cancel-triage-completion]');
const triageCompletionSubmit = document.querySelector('[data-triage-completion-submit]');
const entitySearch = document.querySelector('[data-entity-search]');
const entityRef = document.querySelector('[data-entity-ref]');
const entityOptions = document.querySelector('[data-entity-options]');
const materialOptions = document.querySelector('[data-material-options]');
const solicitationItems = document.querySelector('[data-solicitation-items]');
const solicitationItemTemplate = document.querySelector('[data-solicitation-item-template]');
const addSolicitationItemButton = document.querySelector('[data-add-solicitation-item]');

let solicitacoesClient = null;
let solicitacoesReader = null;
let catalogGateway = null;
let solicitacoesCreation = null;
let solicitacoesBulkCreation = null;
let solicitacoesEdition = null;
let solicitacoesWriter = null;
let perfisAdmin = null;
let solicitacoesApproval = null;
let solicitacoesDispatch = null;
let solicitacoesFinalization = null;
let solicitacoesTriage = null;
let solicitacoesDelegation = null;
let solicitacoesStorage = null;
let currentSessionUserId = null;
let currentProfile = null;
let currentSolicitationDetail = null;
let editingSolicitation = null;
let editingExistingProofs = new Map();
let currentTriageCompletion = null;
let currentProofGallery = [];
let currentProofGalleryIndex = 0;
const solicitationsPageSize = 10;
let solicitationsPage = 0;
let solicitationsTotal = 0;
let solicitationsFilters = { codigo: '', nomeInep: '', material: '', localizador: '', status: '', delegadoPara: '' };
let delegationTargets = [];
let biSummary = null;
let biVisible = false;
const catalogSelections = {
  entities: new Map(),
  materials: new Map(),
};
const catalogRows = {
  entities: [],
  materials: [],
};
const bulkCatalogRows = {
  entities: [],
  materials: [],
};
const bulkTriageSelections = {
  entities: new Set(),
  materials: new Set(),
};
const bulkSolicitationSelections = {
  entities: new Set(),
  materials: new Set(),
};
const bulkSolicitationDrafts = new Map();
const bulkApprovalDetails = new Map();
let nextSolicitationItemNumber = 0;
let nextTriageItemNumber = 0;

function setMasterOnlySectionsVisible(visible) {
  for (const section of masterOnlySections) section.hidden = !visible;
}

function setPageActionsLoading(loading) {
  pageHeadingActions.setAttribute('aria-busy', String(loading));
  pageActionsSkeleton.hidden = !loading;
  if (loading) newActionMenu.hidden = true;
}

function setBiVisible(visible) {
  biVisible = Boolean(visible);
  if (!biVisible) {
    reportsTrigger.hidden = true;
    reportsTrigger.disabled = true;
    reportsTrigger.setAttribute('aria-expanded', 'false');
    closeModal(biSection);
    return;
  }
  reportsTrigger.hidden = false;
  reportsTrigger.disabled = false;
}

function renderBiEntityFilters() {
  const options = {
    tipologia: new Set(),
    municipio: new Set(),
    gre_rotulo: new Set(),
  };
  for (const entity of bulkCatalogRows.entities) {
    for (const key of Object.keys(options)) {
      const value = String(entity[key] || '').trim();
      if (value) options[key].add(value);
    }
  }
  const targets = { tipologia: biTipologia, municipio: biMunicipio, gre_rotulo: biGre };
  for (const [key, target] of Object.entries(targets)) {
    target.replaceChildren();
    for (const value of [...options[key]].sort((a, b) => a.localeCompare(b, 'pt-BR'))) {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = value;
      target.append(option);
    }
  }
}

function formatBiNumber(value, digits = 0) {
  const number = Number(value || 0);
  return number.toLocaleString('pt-BR', { maximumFractionDigits: digits, minimumFractionDigits: digits });
}

function renderBiKpis(kpis = {}) {
  const values = [
    ['Solicitações', kpis.solicitacoes, 0],
    ['Itens', kpis.itens, 0],
    ['Qtd. solicitada', kpis.quantidade_solicitada, 2],
    ['Qtd. liberada', kpis.quantidade_liberada, 2],
    ['Finalizadas', kpis.finalizadas, 0],
    ['Sem liberação', kpis.sem_liberacao, 0],
  ];
  biKpis.replaceChildren();
  for (const [label, value, digits] of values) {
    const card = document.createElement('div');
    card.className = 'bi-kpi';
    const name = document.createElement('span');
    name.textContent = label;
    const total = document.createElement('strong');
    total.textContent = formatBiNumber(value, digits);
    card.append(name, total);
    biKpis.append(card);
  }
}

function renderBiBars(target, rows, labelResolver, valueFormatter = (value) => formatBiNumber(value, 2)) {
  target.replaceChildren();
  if (!rows.length) {
    const empty = document.createElement('p');
    empty.className = 'muted';
    empty.textContent = 'Sem dados para os filtros selecionados.';
    target.append(empty);
    return;
  }
  const max = Math.max(...rows.map((row) => Number(row.quantidade || row.total || 0)), 1);
  for (const row of rows) {
    const value = Number(row.quantidade ?? row.total ?? 0);
    const line = document.createElement('div');
    line.className = 'bi-bar-row';
    const label = document.createElement('span');
    label.className = 'bi-bar-label';
    label.title = labelResolver(row);
    label.textContent = labelResolver(row);
    const track = document.createElement('span');
    track.className = 'bi-bar-track';
    const fill = document.createElement('span');
    fill.className = 'bi-bar-fill';
    fill.style.width = `${Math.max((value / max) * 100, value > 0 ? 2 : 0)}%`;
    track.append(fill);
    const total = document.createElement('span');
    total.className = 'bi-bar-value';
    total.textContent = valueFormatter(value);
    line.append(label, track, total);
    target.append(line);
  }
}

function renderBiStatus(rows) {
  const colors = ['#8c1d40', '#bd5b74', '#d89b3c', '#5e7894', '#4d8b78'];
  biStatusChart.replaceChildren();
  const total = rows.reduce((sum, row) => sum + Number(row.total || 0), 0);
  if (!total) {
    const empty = document.createElement('p');
    empty.className = 'muted';
    empty.textContent = 'Sem dados para os filtros selecionados.';
    biStatusChart.append(empty);
    return;
  }
  let cursor = 0;
  const stops = [];
  const legend = document.createElement('div');
  legend.className = 'bi-legend';
  rows.forEach((row, index) => {
    const share = (Number(row.total || 0) / total) * 100;
    stops.push(`${colors[index % colors.length]} ${cursor}% ${cursor + share}%`);
    cursor += share;
    const line = document.createElement('div');
    line.className = 'bi-legend-row';
    const label = document.createElement('span');
    const mark = document.createElement('i');
    mark.className = 'bi-legend-mark';
    mark.style.background = colors[index % colors.length];
    label.append(mark, document.createTextNode(row.status));
    const value = document.createElement('strong');
    value.textContent = `${row.total} (${share.toFixed(1)}%)`;
    line.append(label, value);
    legend.append(line);
  });
  const donut = document.createElement('div');
  donut.className = 'bi-donut';
  donut.style.background = `conic-gradient(${stops.join(', ')})`;
  biStatusChart.append(donut, legend);
}

function renderBiTable(target, headers, rows) {
  target.replaceChildren();
  if (!rows.length) {
    const empty = document.createElement('p');
    empty.className = 'muted';
    empty.textContent = 'Sem dados para os filtros selecionados.';
    target.append(empty);
    return;
  }
  const table = document.createElement('table');
  const head = document.createElement('thead');
  const headRow = document.createElement('tr');
  headers.forEach((header) => { const cell = document.createElement('th'); cell.textContent = header; headRow.append(cell); });
  head.append(headRow);
  const body = document.createElement('tbody');
  rows.forEach((values) => { const row = document.createElement('tr'); values.forEach((value) => { const cell = document.createElement('td'); cell.textContent = value; row.append(cell); }); body.append(row); });
  table.append(head, body);
  target.append(table);
}

function renderBiSummary(summary = {}) {
  biSummary = summary;
  const entities = new Map(bulkCatalogRows.entities.map((row) => [String(row.id), formatEntityNameInep(row) || String(row.id)]));
  const materials = new Map(bulkCatalogRows.materials.map((row) => [String(row.codigo), `${row.codigo} — ${row.descricao || 'Material'}`]));
  renderBiKpis(summary.kpis || {});
  renderBiStatus(summary.status || []);
  renderBiBars(biRequestedChart, summary.materiais_solicitados || [], (row) => materials.get(String(row.material_ref)) || row.material_ref);
  renderBiBars(biReleasedChart, summary.materiais_liberados || [], (row) => materials.get(String(row.material_ref)) || row.material_ref);
  renderBiBars(biEntitiesChart, summary.entidades || [], (row) => entities.get(String(row.entidade_ref)) || row.entidade_ref, (value) => formatBiNumber(value, 0));
  renderBiTable(biAging, ['Status', 'Dias médios'], (summary.idade_por_status || []).map((row) => [row.status, formatBiNumber(row.dias, 2)]));
  const tempos = summary.tempos || {};
  renderBiTable(biTiming, ['Indicador', 'Dias médios'], [
    ['Até finalização', formatBiNumber(tempos.ate_finalizacao_dias, 2)],
    ['Até análise', formatBiNumber(tempos.ate_analise_dias, 2)],
    ['Análise até despacho', formatBiNumber(tempos.analise_ate_despacho_dias, 2)],
    ['Despacho até finalização', formatBiNumber(tempos.despacho_ate_finalizacao_dias, 2)],
    ['Idade do backlog', formatBiNumber(tempos.idade_backlog_dias, 2)],
  ]);
}

function getBiEntityRefs() {
  const selected = {
    tipologia: [...biTipologia.selectedOptions].map((option) => option.value),
    municipio: [...biMunicipio.selectedOptions].map((option) => option.value),
    gre_rotulo: [...biGre.selectedOptions].map((option) => option.value),
  };
  return bulkCatalogRows.entities
    .filter((row) => Object.entries(selected).every(([key, values]) => !values.length || values.includes(String(row[key] || ''))))
    .map((row) => row.id)
    .filter(Boolean);
}

function biHasEntityFilters() {
  return [biTipologia, biMunicipio, biGre]
    .some((select) => select.selectedOptions.length > 0);
}

async function loadBiSummary() {
  if (!biVisible || !solicitacoesReader) return;
  biFeedback.dataset.state = 'info';
  biFeedback.textContent = 'Carregando indicadores…';
  const statuses = [...biStatus.selectedOptions].map((option) => option.value);
  const entityRefs = getBiEntityRefs();
  const filteredEntityRefs = entityRefs.length
    ? entityRefs
    : biHasEntityFilters()
      ? ['__BI_NO_MATCH__']
      : null;
  try {
    const result = await solicitacoesReader.getBiSummary({
      dataInicio: biDateStart.value || null,
      dataFim: biDateEnd.value || null,
      statuses: statuses.length ? statuses : null,
      entidadeRefs: filteredEntityRefs,
    });
    if (result?.error) throw result.error;
    renderBiSummary(result?.data || {});
    biFeedback.textContent = 'Indicadores atualizados.';
  } catch (error) {
    biFeedback.dataset.state = 'error';
    biFeedback.textContent = error.message || 'Não foi possível carregar os indicadores.';
  }
}

function biReportTableBody(summary) {
  const kpis = summary?.kpis || {};
  const status = summary?.status || [];
  const rows = (summary?.materiais_solicitados || []).map((row) => `<tr><td>${escapeReportText(row.material_ref)}</td><td>${escapeReportText(formatBiNumber(row.quantidade, 2))}</td></tr>`).join('');
  const released = (summary?.materiais_liberados || []).map((row) => `<tr><td>${escapeReportText(row.material_ref)}</td><td>${escapeReportText(formatBiNumber(row.quantidade, 2))}</td></tr>`).join('');
  const statusRows = status.map((row) => `<tr><td>${escapeReportText(row.status)}</td><td>${escapeReportText(row.total)}</td></tr>`).join('');
  return `<section class="kpis"><div class="kpi">Solicitações<strong>${escapeReportText(kpis.solicitacoes)}</strong></div><div class="kpi">Itens<strong>${escapeReportText(kpis.itens)}</strong></div><div class="kpi">Qtd. solicitada<strong>${escapeReportText(formatBiNumber(kpis.quantidade_solicitada, 2))}</strong></div><div class="kpi">Qtd. liberada<strong>${escapeReportText(formatBiNumber(kpis.quantidade_liberada, 2))}</strong></div></section><h2>Status</h2><table><thead><tr><th>Status</th><th>Total</th></tr></thead><tbody>${statusRows}</tbody></table><h2>Materiais solicitados</h2><table><thead><tr><th>Material</th><th>Quantidade</th></tr></thead><tbody>${rows}</tbody></table><h2>Materiais liberados</h2><table><thead><tr><th>Material</th><th>Quantidade</th></tr></thead><tbody>${released}</tbody></table>`;
}

function biReportBars(rows, labelResolver, valueFormatter) {
  if (!rows.length) return '<p class="muted">Sem dados para os filtros selecionados.</p>';
  const max = Math.max(...rows.map((row) => Number(row.quantidade ?? row.total ?? 0)), 1);
  return `<div class="report-bars">${rows.map((row) => {
    const value = Number(row.quantidade ?? row.total ?? 0);
    const width = value > 0 ? Math.max((value / max) * 100, 2) : 0;
    const label = labelResolver(row);
    return `<div class="report-bar-row"><span class="report-bar-label" title="${escapeReportText(label)}">${escapeReportText(label)}</span><span class="report-bar-track"><span class="report-bar-fill" style="width:${width.toFixed(2)}%"></span></span><strong class="report-bar-value">${escapeReportText(valueFormatter(value))}</strong></div>`;
  }).join('')}</div>`;
}

function biReportStatusChart(rows) {
  if (!rows.length) return '<p class="muted">Sem dados para os filtros selecionados.</p>';
  const colors = ['#8c1d40', '#bd5b74', '#d89b3c', '#5e7894', '#4d8b78'];
  const total = rows.reduce((sum, row) => sum + Number(row.total || 0), 0);
  if (!total) return '<p class="muted">Sem dados para os filtros selecionados.</p>';
  let cursor = 0;
  const stops = [];
  const legend = rows.map((row, index) => {
    const share = (Number(row.total || 0) / total) * 100;
    const color = colors[index % colors.length];
    stops.push(`${color} ${cursor.toFixed(2)}% ${(cursor + share).toFixed(2)}%`);
    cursor += share;
    return `<div class="report-legend-row"><span class="report-legend-label"><i class="report-legend-mark" style="background:${color}"></i>${escapeReportText(row.status)}</span><strong>${escapeReportText(row.total)} (${share.toFixed(1)}%)</strong></div>`;
  }).join('');
  return `<div class="report-status"><div class="report-donut" style="background:conic-gradient(${stops.join(',')})"></div><div class="report-legend">${legend}</div></div>`;
}

function biReportBodyWithCharts(summary) {
  const kpis = summary?.kpis || {};
  const status = summary?.status || [];
  const requested = summary?.materiais_solicitados || [];
  const released = summary?.materiais_liberados || [];
  const entities = summary?.entidades || [];
  const materials = new Map(bulkCatalogRows.materials.map((row) => [String(row.codigo), `${row.codigo} — ${row.descricao || 'Material'}`]));
  const entityNames = new Map(bulkCatalogRows.entities.map((row) => [String(row.id), formatEntityNameInep(row) || String(row.id)]));
  const materialLabel = (row) => materials.get(String(row.material_ref)) || String(row.material_ref || 'Material');
  const entityLabel = (row) => entityNames.get(String(row.entidade_ref)) || String(row.entidade_ref || 'Entidade');
  const timing = summary?.tempos || {};
  const ageRows = (summary?.idade_por_status || []).map((row) => `<tr><td>${escapeReportText(row.status)}</td><td>${escapeReportText(formatBiNumber(row.dias, 2))}</td></tr>`).join('');
  const timingRows = [
    ['Até finalização', timing.ate_finalizacao_dias],
    ['Até análise', timing.ate_analise_dias],
    ['Análise até despacho', timing.analise_ate_despacho_dias],
    ['Despacho até finalização', timing.despacho_ate_finalizacao_dias],
    ['Idade do backlog', timing.idade_backlog_dias],
  ].map(([label, value]) => `<tr><td>${escapeReportText(label)}</td><td>${escapeReportText(formatBiNumber(value, 2))}</td></tr>`).join('');
  return `<section class="kpis"><div class="kpi">Solicitações<strong>${escapeReportText(kpis.solicitacoes)}</strong></div><div class="kpi">Itens<strong>${escapeReportText(kpis.itens)}</strong></div><div class="kpi">Qtd. solicitada<strong>${escapeReportText(formatBiNumber(kpis.quantidade_solicitada, 2))}</strong></div><div class="kpi">Qtd. liberada<strong>${escapeReportText(formatBiNumber(kpis.quantidade_liberada, 2))}</strong></div></section><div class="report-grid"><section class="report-panel"><h2>Distribuição por status</h2>${biReportStatusChart(status)}</section><section class="report-panel"><h2>Top 10 materiais solicitados</h2>${biReportBars(requested, materialLabel, (value) => formatBiNumber(value, 2))}</section><section class="report-panel"><h2>Top 10 materiais liberados</h2>${biReportBars(released, materialLabel, (value) => formatBiNumber(value, 2))}</section><section class="report-panel"><h2>Top 10 entidades solicitantes</h2>${biReportBars(entities, entityLabel, (value) => formatBiNumber(value, 0))}</section><section class="report-panel"><h2>Idade média por status</h2><table><thead><tr><th>Status</th><th>Dias médios</th></tr></thead><tbody>${ageRows || '<tr><td colspan="2">Sem dados</td></tr>'}</tbody></table></section><section class="report-panel"><h2>Tempos médios do fluxo</h2><table><thead><tr><th>Indicador</th><th>Dias médios</th></tr></thead><tbody>${timingRows}</tbody></table></section></div>`;
}

function exportBiReport() {
  if (!biSummary) return;
  const subtitle = `Filtro de Período: ${biDateStart.value || 'início aberto'} a ${biDateEnd.value || 'fim aberto'}`;
  const tags = [
    ...[...biStatus.selectedOptions].map((option) => `Filtro Status: ${option.textContent}`),
    ...[...biTipologia.selectedOptions].map((option) => `Filtro Tipologia: ${option.textContent}`),
    ...[...biMunicipio.selectedOptions].map((option) => `Filtro Município: ${option.textContent}`),
    ...[...biGre.selectedOptions].map((option) => `Filtro GRE: ${option.textContent}`),
  ];
  if (!openPrintReport({ title: 'Relatório BI de solicitações', subtitle, tags, body: biReportBodyWithCharts(biSummary) })) {
    biFeedback.dataset.state = 'error';
    biFeedback.textContent = 'Permita pop-ups para gerar o relatório PDF.';
  }
}

function exportSolicitationReport() {
  const detail = currentSolicitationDetail;
  if (!detail?.solicitacao) return;
  const solicitation = detail.solicitacao;
  const itemRows = (detail.itens || []).map((item) => `<tr><td>${escapeReportText(item.materialDisplay || item.material_ref)}</td><td>${escapeReportText(item.quantidade_solicitada)}</td><td>${escapeReportText(item.quantidade_liberada ?? '—')}</td><td>${escapeReportText(item.prioridade || '—')}</td><td>${escapeReportText(item.ambiente || '—')}</td></tr>`).join('');
  const timeline = (detail.timeline || []).map((entry) => `<tr><td>${escapeReportText(entry.status || '—')}</td><td>${escapeReportText(entry.em || '—')}</td><td>${escapeReportText(entry.usuario_nome || '—')}</td><td>${escapeReportText(entry.observacao || '—')}</td></tr>`).join('');
  const proofs = (detail.itens || []).flatMap((item) => (item.provas_visuais || []).filter((proof) => proof.signedUrl).map((proof) => `<figure class="proof"><img src="${escapeReportText(proof.signedUrl)}" alt="Prova visual"><small>${escapeReportText(item.materialDisplay || item.material_ref)} · ${escapeReportText(item.observacao_material || '')}</small></figure>`)).join('');
  const body = `<h2>Solicitação</h2><table><tbody><tr><th>Código</th><td>${escapeReportText(solicitation.id)}</td></tr><tr><th>Entidade</th><td>${escapeReportText(detail.entityDisplay)}</td></tr><tr><th>Status</th><td>${escapeReportText(solicitation.status)}</td></tr><tr><th>Origem</th><td>${escapeReportText(solicitation.localizador_origem || '—')}</td></tr></tbody></table><h2>Itens</h2><table><thead><tr><th>Material</th><th>Solicitada</th><th>Liberada</th><th>Prioridade</th><th>Ambiente</th></tr></thead><tbody>${itemRows}</tbody></table><h2>Timeline</h2><table><thead><tr><th>Status</th><th>Quando</th><th>Usuário</th><th>Observação</th></tr></thead><tbody>${timeline}</tbody></table>${proofs ? `<h2>Provas visuais</h2><div>${proofs}</div>` : ''}`;
  openPrintReport({ title: `Relatório da solicitação ${solicitation.id}`, subtitle: detail.entityDisplay || '', body });
}

function setNewActionMenu(profile, catalogsReady) {
  const approved = profile?.situacao === 'aprovado';
  const canCreateTriage = approved && profile.perfil === 'APROV' && catalogsReady && solicitacoesTriage;
  const canCreateSolicitation = approved && ['N1', 'N2'].includes(profile.perfil) && catalogsReady && solicitacoesCreation;
  const canCreateBulkSolicitation = approved && ['N1', 'N2'].includes(profile.perfil)
    && catalogsReady && solicitacoesBulkCreation;
  const canCreateBulkApproval = approved && profile.perfil === 'APROV' && solicitacoesApproval;
  const canCreateBulkDelegation = approved && profile.perfil === 'N2' && solicitacoesDelegation;
  const canUseMenu = Boolean(canCreateTriage || canCreateSolicitation || canCreateBulkSolicitation || canCreateBulkApproval || canCreateBulkDelegation);

  newActionTrigger.hidden = !canUseMenu;
  newActionTrigger.disabled = !canUseMenu;
  newActionTrigger.setAttribute('aria-expanded', 'false');
  newActionMenu.hidden = true;
  for (const choice of newActionChoices) {
    const action = choice.dataset.newAction;
    const enabled = action === 'new-triage'
      ? Boolean(canCreateTriage)
      : action === 'bulk-triage'
        ? Boolean(canCreateTriage)
        : action === 'new-solicitation'
          ? Boolean(canCreateSolicitation)
          : action === 'bulk-solicitation'
            ? Boolean(canCreateBulkSolicitation)
          : action === 'bulk-approval'
            ? Boolean(canCreateBulkApproval)
            : action === 'bulk-delegation'
              ? Boolean(canCreateBulkDelegation)
              : false;
    choice.hidden = !enabled;
  }
}

function sessionUserId(session) {
  return session?.user?.id || null;
}

setMasterOnlySectionsVisible(false);

document.querySelector('[data-ano]').textContent = new Date().getFullYear();
document.querySelector('[data-integracao-status]').textContent = solicitacoesConfiguradas
  ? (catalogGatewayConfigurado
    ? 'Login local e gateway de Entidades e Materiais configurados'
    : 'Login local configurado; gateway de cadastros pendente')
  : 'Login local do Painel de Solicitações pendente';

document.querySelector('[data-status-count]').textContent = `${STATUS_SOLICITACAO.length} estados previstos`;
for (const status of STATUS_SOLICITACAO) {
  const option = document.createElement('option');
  option.value = status;
  option.textContent = status;
  solicitationFilterStatus.append(option);
  const biOption = option.cloneNode(true);
  biStatus.append(biOption);
}

function setAuthFeedback(message, isError = false) {
  authFeedback.textContent = message;
  authFeedback.dataset.state = isError ? 'error' : 'info';
}

function setAuthFormEnabled(enabled) {
  for (const field of loginForm.querySelectorAll('input, button')) field.disabled = !enabled;
}

function setAdminFeedback(message, isError = false) {
  adminFeedback.textContent = message;
  adminFeedback.dataset.state = isError ? 'error' : 'info';
}

function createRoleSelect(profile) {
  const select = document.createElement('select');
  select.dataset.role = profile.user_id;
  const placeholder = document.createElement('option');
  placeholder.value = '';
  placeholder.textContent = 'Selecionar papel';
  placeholder.selected = !profile.perfil;
  select.append(placeholder);
  for (const role of PAPEIS_LOCAIS) {
    const option = document.createElement('option');
    option.value = role;
    option.textContent = role;
    option.selected = role === profile.perfil;
    select.append(option);
  }
  return select;
}

function createAdminButton(label, action, userId, disabled = false) {
  const button = document.createElement('button');
  const danger = ['reject', 'block'].includes(action);
  const confirmation = ['approve', 'unblock'].includes(action);
  button.className = `button ${danger ? 'button-danger' : confirmation ? 'button-confirmation' : 'button-secondary'}`;
  button.type = 'button';
  button.textContent = label;
  button.dataset.profileAction = action;
  button.dataset.userId = userId;
  button.disabled = disabled;
  return button;
}

function renderProfileRows(profiles) {
  profileAdminRows.replaceChildren();
  for (const profile of profiles) {
    const row = document.createElement('tr');
    const email = document.createElement('td');
    email.textContent = profile.email || profile.user_id;
    const name = document.createElement('td');
    name.textContent = profile.nome || '—';
    const role = document.createElement('td');
    role.append(createRoleSelect(profile));
    const status = document.createElement('td');
    status.textContent = profile.situacao;
    const actions = document.createElement('td');
    actions.className = 'admin-actions';
    const self = profile.user_id === currentSessionUserId;
    actions.append(createAdminButton('Aprovar', 'approve', profile.user_id, self));
    actions.append(createAdminButton('Recusar', 'reject', profile.user_id, self));
    actions.append(createAdminButton(
      profile.situacao === 'bloqueado' ? 'Desbloquear' : 'Bloquear',
      profile.situacao === 'bloqueado' ? 'unblock' : 'block',
      profile.user_id,
      self,
    ));
    row.append(email, name, role, status, actions);
    profileAdminRows.append(row);
  }
}

async function loadAdminProfiles() {
  const { data: profiles, error } = await solicitacoesReader.listProfiles();
  if (error) throw error;
  renderProfileRows(profiles || []);
  adminStatus.textContent = `${profiles?.length || 0} perfil(is)`;
  setAdminFeedback(profiles?.length ? 'Perfis carregados.' : 'Nenhum perfil local cadastrado.');
}

function setSolicitationsFeedback(message, isError = false) {
  solicitationsFeedback.textContent = message;
  solicitationsFeedback.dataset.state = isError ? 'error' : 'info';
}

function renderSolicitationCounters(counts = {}) {
  for (const [status, value] of solicitationStatusCounters) value.textContent = String(counts[status] || 0);
}

function renderDelegationTargetOptions() {
  if (!solicitationFilterDelegatedTo) return;
  solicitationFilterDelegatedTo.replaceChildren();
  const empty = document.createElement('option');
  empty.value = '';
  empty.textContent = 'Todos os delegados';
  solicitationFilterDelegatedTo.append(empty);
  for (const profile of delegationTargets) {
    const option = document.createElement('option');
    option.value = profile.user_id;
    option.textContent = profile.nome || profile.email || profile.user_id;
    solicitationFilterDelegatedTo.append(option);
  }
  solicitationFilterDelegatedTo.value = solicitationsFilters.delegadoPara || '';
  if (bulkDelegationTarget) {
    bulkDelegationTarget.replaceChildren();
    const targetPlaceholder = document.createElement('option');
    targetPlaceholder.value = '';
    targetPlaceholder.textContent = 'Selecione um usuário N2';
    bulkDelegationTarget.append(targetPlaceholder);
    for (const profile of delegationTargets) {
      if (profile.user_id === currentSessionUserId) continue;
      const option = document.createElement('option');
      option.value = profile.user_id;
      option.textContent = profile.nome || profile.email || profile.user_id;
      bulkDelegationTarget.append(option);
    }
  }
}

async function loadDelegationTargets() {
  if (!solicitacoesDelegation) return;
  const result = await solicitacoesDelegation.listTargets();
  if (result?.error) throw result.error;
  delegationTargets = Array.isArray(result?.data) ? result.data : [];
  renderDelegationTargetOptions();
}

function createSkeleton(className = '') {
  const element = document.createElement('span');
  element.className = `skeleton ${className}`.trim();
  element.setAttribute('aria-hidden', 'true');
  return element;
}

function renderSolicitationSkeletonRows(count = 5) {
  solicitationsRows.replaceChildren();
  for (let index = 0; index < count; index += 1) {
    const row = document.createElement('tr');
    for (let column = 0; column < 7; column += 1) {
      const cell = document.createElement('td');
      cell.append(createSkeleton(column === 1 || column === 4 ? 'skeleton-long' : 'skeleton-short'));
      row.append(cell);
    }
    solicitationsRows.append(row);
  }
}

function setSolicitationsLoading(loading) {
  solicitationsPanel.setAttribute('aria-busy', String(loading));
  solicitationsFiltersForm.querySelectorAll('input, select, button').forEach((field) => {
    field.disabled = loading;
  });
  solicitationsPrevious.disabled = loading || solicitationsPage === 0;
  solicitationsNext.disabled = loading || solicitationsPage + 1 >= Math.max(1, Math.ceil(solicitationsTotal / solicitationsPageSize));
  if (loading) {
    solicitationsStatus.textContent = 'Carregando…';
    renderSolicitationSkeletonRows();
  }
}

function renderMySolicitations(solicitations) {
  solicitationsRows.replaceChildren();
  renderSolicitationCounters(solicitations);
  if (!solicitations.length) {
    const row = document.createElement('tr');
    const cell = document.createElement('td');
    cell.colSpan = 7;
    cell.textContent = 'Nenhuma solicitação encontrada para os filtros informados.';
    row.append(cell);
    solicitationsRows.append(row);
    return;
  }

  for (const solicitation of solicitations) {
    const row = document.createElement('tr');
    for (const value of [
      solicitation.id,
      solicitation.entityDisplay || 'Cadastro não resolvido',
      solicitation.status,
      solicitation.localizador_origem || '—',
      formatSolicitationLocalizers(solicitation.localizadores),
      solicitation.criado_em ? new Date(solicitation.criado_em).toLocaleDateString('pt-BR') : '—',
    ]) {
      const cell = document.createElement('td');
      cell.textContent = value ?? '—';
      row.append(cell);
    }
    const actions = document.createElement('td');
    const detailButton = document.createElement('button');
    detailButton.className = 'button button-secondary';
    detailButton.type = 'button';
    detailButton.textContent = 'Abrir';
    detailButton.dataset.solicitationDetailId = solicitation.id;
    actions.append(detailButton);
    row.append(actions);
    solicitationsRows.append(row);
  }
}

function formatEntityNameInep(entity) {
  if (!entity) return null;
  return String(entity.nome_inep || '').trim() || null;
}

function formatSolicitationLocalizers(localizers) {
  const values = Array.isArray(localizers)
    ? localizers.map((value) => String(value ?? '').trim()).filter(Boolean)
    : [];
  return values.length ? values.join(', ') : '—';
}

async function decorateSolicitationRows(solicitations) {
  const entityIds = [...new Set(solicitations.map((solicitation) => solicitation.entidade_ref).filter(Boolean))];
  if (!entityIds.length || !catalogGateway) return solicitations.map((solicitation) => ({
    ...solicitation,
    entityDisplay: 'Cadastro não resolvido',
  }));
  try {
    const entities = await catalogGateway.listEntities({ ids: entityIds });
    const entitiesById = new Map((entities || []).map((entity) => [String(entity.id), entity]));
    return solicitations.map((solicitation) => ({
      ...solicitation,
      entityDisplay: formatEntityNameInep(entitiesById.get(String(solicitation.entidade_ref))) || 'Cadastro não resolvido',
    }));
  } catch {
    return solicitations.map((solicitation) => ({
      ...solicitation,
      entityDisplay: 'Cadastro não resolvido',
    }));
  }
}

function renderSolicitationsPagination() {
  const totalPages = Math.max(1, Math.ceil(solicitationsTotal / solicitationsPageSize));
  solicitationsPageLabel.textContent = `Página ${solicitationsPage + 1} de ${totalPages}`;
  solicitationsPrevious.disabled = solicitationsPage === 0;
  solicitationsNext.disabled = solicitationsPage + 1 >= totalPages;
}

async function resolveEntityRefsForFilter(nomeInep) {
  if (!nomeInep) return null;
  if (!catalogGateway) throw new Error('O gateway de Entidades é necessário para filtrar por Nome/INEP.');
  const entities = await catalogGateway.listEntities({ search: nomeInep, limit: 100 });
  return (entities || []).map((entity) => entity?.id).filter(Boolean);
}

async function resolveMaterialRefsForFilter(material) {
  if (!material) return null;
  if (!catalogGateway) throw new Error('O gateway de Materiais é necessário para filtrar por Material.');
  const materials = await catalogGateway.listMaterials({ search: material, limit: 100 });
  return (materials || []).map((item) => item?.codigo).filter(Boolean);
}

async function loadSolicitations({ page = solicitationsPage, filters = solicitationsFilters } = {}) {
  setSolicitationsLoading(true);
  try {
    const [entidadeRefs, materialRefs] = await Promise.all([
      resolveEntityRefsForFilter(filters.nomeInep),
      resolveMaterialRefsForFilter(filters.material),
    ]);
    const { data, error } = await solicitacoesReader.searchSolicitations({
      limit: solicitationsPageSize,
      offset: page * solicitationsPageSize,
      codigo: filters.codigo,
      entidadeRefs,
      status: filters.status,
      materialRefs,
      localizador: filters.localizador,
      delegadoPara: filters.delegadoPara,
    });
    if (error) throw error;

    const result = data || {};
    const rows = await decorateSolicitationRows(Array.isArray(result.registros) ? result.registros : []);
    solicitationsPage = page;
    solicitationsTotal = Number(result.total || 0);
    renderMySolicitations(rows);
    renderSolicitationCounters(result.contadores || {});
    renderSolicitationsPagination();
    solicitationsStatus.textContent = `${solicitationsTotal} registro(s)`;
    setSolicitationsFeedback(solicitationsTotal ? 'Solicitações carregadas.' : 'Nenhuma solicitação encontrada.');
  } finally {
    setSolicitationsLoading(false);
  }
}

function showSolicitationsLoadError(error) {
  solicitationsStatus.textContent = 'Falha no carregamento';
  solicitationsRows.replaceChildren();
  renderSolicitationCounters();
  solicitationsTotal = 0;
  renderSolicitationsPagination();
  setSolicitationsFeedback(
    error.message || 'Não foi possível carregar as solicitações.',
    true,
  );
}

function addDetailField(label, value) {
  const field = document.createElement('div');
  field.className = 'detail-field';
  const term = document.createElement('dt');
  term.textContent = label;
  const description = document.createElement('dd');
  description.textContent = value ?? '—';
  field.append(term, description);
  solicitationDetailFields.append(field);
}

function renderSolicitationDetailSkeleton() {
  currentProofGallery = [];
  currentProofGalleryIndex = 0;
  solicitationDetailEditAction.hidden = true;
  solicitationDetailOverview.classList.add('has-proof-gallery');
  solicitationProofGallery.hidden = false;
  solicitationProofGallerySkeleton.hidden = false;
  solicitationProofGallerySkeleton.setAttribute('aria-hidden', 'false');
  solicitationProofGalleryViewer.hidden = true;
  solicitationProofGalleryThumbnails.hidden = true;
  solicitationProofGalleryThumbnails.replaceChildren();
  solicitationProofGalleryImage.removeAttribute('src');
  solicitationProofGalleryImage.hidden = true;
  solicitationProofGalleryUnavailable.hidden = true;
  solicitationProofGalleryCaption.textContent = '';
  solicitationProofGalleryCount.textContent = '';
  openProofZoomButton.hidden = true;

  solicitationDetailFields.replaceChildren();
  for (let index = 0; index < 5; index += 1) {
    const field = document.createElement('div');
    field.className = 'detail-field';
    field.append(createSkeleton('skeleton-label'), createSkeleton('skeleton-value'));
    solicitationDetailFields.append(field);
  }

  solicitationTimeline.replaceChildren();
  for (let index = 0; index < 4; index += 1) {
    const entry = document.createElement('li');
    entry.className = 'timeline-skeleton';
    entry.append(createSkeleton('timeline-marker'), createSkeleton('skeleton-timeline-content'));
    solicitationTimeline.append(entry);
  }

  solicitationDetailItems.replaceChildren();
  for (let rowIndex = 0; rowIndex < 3; rowIndex += 1) {
    const row = document.createElement('tr');
    for (let column = 0; column < 7; column += 1) {
      const cell = document.createElement('td');
      cell.append(createSkeleton(column === 0 ? 'skeleton-long' : 'skeleton-short'));
      row.append(cell);
    }
    solicitationDetailItems.append(row);
  }
}

function openModal(modal) {
  modal.hidden = false;
  if (typeof modal.showModal === 'function' && !modal.open) {
    modal.showModal();
  } else {
    modal.setAttribute('open', '');
  }
}

function closeModal(modal) {
  const wasOpen = modal.open;
  modal.hidden = true;
  if (typeof modal.close === 'function' && wasOpen) modal.close();
  else modal.removeAttribute('open');
}

let confirmationResolver = null;

function resolveConfirmation(confirmed) {
  const resolver = confirmationResolver;
  confirmationResolver = null;
  closeModal(confirmationDialog);
  resolver?.(confirmed);
}

function requestConfirmation({ message, confirmLabel = 'Confirmar' } = {}) {
  if (confirmationResolver) resolveConfirmation(false);
  confirmationMessage.textContent = message || 'Tem certeza que deseja realizar esta ação?';
  confirmationAccept.textContent = confirmLabel;
  openModal(confirmationDialog);
  return new Promise((resolve) => {
    confirmationResolver = resolve;
  });
}

function setNewSolicitationLoading(loading) {
  newSolicitationPanel.setAttribute('aria-busy', String(loading));
  newSolicitationLoading.hidden = !loading;
  newSolicitationLoading.setAttribute('aria-hidden', String(!loading));
  newSolicitationForm.hidden = loading;
}

function renderSolicitationTimeline(solicitation) {
  const createdStatus = solicitation.status === 'TRIAGEM' ? 'TRIAGEM' : 'NOVA';
  const statusLabels = {
    TRIAGEM: 'Triagem',
    NOVA: 'Nova',
    ANALISADA: 'Analisada',
    DESPACHADA: 'Despachada',
    FINALIZADA: 'Finalizada',
  };
  const steps = [
    {
      status: createdStatus,
      label: statusLabels[createdStatus],
      action: 'Solicitação criada',
      timestamp: solicitation.criado_em,
    },
    {
      status: 'ANALISADA',
      label: statusLabels.ANALISADA,
      action: 'Aprovação registrada',
      timestamp: solicitation.aprovado_em,
    },
    {
      status: 'DESPACHADA',
      label: statusLabels.DESPACHADA,
      action: 'Despacho registrado',
      timestamp: solicitation.executado_em,
    },
    {
      status: 'FINALIZADA',
      label: statusLabels.FINALIZADA,
      action: 'Finalização registrada',
      timestamp: solicitation.finalizado_em,
    },
  ];
  const statusOrder = steps.map((step) => step.status);
  const currentIndex = statusOrder.indexOf(solicitation.status);
  solicitationTimeline.replaceChildren();

  for (const step of steps) {
    const stepIndex = statusOrder.indexOf(step.status);
    const entry = document.createElement('li');
    entry.className = stepIndex < currentIndex ? 'is-complete' : stepIndex === currentIndex ? 'is-current' : 'is-pending';
    const marker = document.createElement('span');
    marker.className = 'timeline-marker';
    marker.setAttribute('aria-hidden', 'true');
    const content = document.createElement('div');
    content.className = 'timeline-content';
    const title = document.createElement('strong');
    title.textContent = step.label;
    const description = document.createElement('span');
    description.textContent = step.timestamp
      ? `${step.action} · ${new Date(step.timestamp).toLocaleString('pt-BR')}`
      : step.status === solicitation.status ? `${step.action} · status atual` : 'Aguardando avanço';
    content.append(title, description);
    entry.append(marker, content);
    solicitationTimeline.append(entry);
  }
}

function buildFallbackTimelineDetails(solicitation) {
  const createdStatus = solicitation.status === 'TRIAGEM' ? 'TRIAGEM' : 'NOVA';
  const entries = [{
    status: createdStatus,
    action: createdStatus === 'TRIAGEM' ? 'Triagem criada' : 'Solicitação criada',
    timestamp: solicitation.criado_em,
    user: solicitation.criado_por,
    observation: createdStatus === 'TRIAGEM' ? null : solicitation.observacao_n1,
  }];
  const statusOrder = ['TRIAGEM', 'NOVA', 'ANALISADA', 'DESPACHADA', 'FINALIZADA'];
  const currentIndex = statusOrder.indexOf(solicitation.status);
  if (createdStatus === 'TRIAGEM' && currentIndex >= statusOrder.indexOf('NOVA')) {
    entries.push({
      status: 'NOVA',
      action: 'Triagem executada',
      timestamp: solicitation.atualizado_em,
      user: solicitation.responsavel_por,
      observation: solicitation.observacao_n1,
    });
  }
  if (currentIndex >= statusOrder.indexOf('ANALISADA')) {
    entries.push({
      status: 'ANALISADA',
      action: 'Liberação registrada',
      timestamp: solicitation.aprovado_em,
      user: solicitation.aprovado_por,
      observation: solicitation.observacao_aprov,
    });
  }
  if (currentIndex >= statusOrder.indexOf('DESPACHADA')) {
    entries.push({
      status: 'DESPACHADA',
      action: 'Despacho registrado',
      timestamp: solicitation.executado_em,
      user: solicitation.executado_por,
      observation: solicitation.observacao_n2,
    });
  }
  if (currentIndex >= statusOrder.indexOf('FINALIZADA')) {
    entries.push({
      status: 'FINALIZADA',
      action: 'Finalização registrada',
      timestamp: solicitation.finalizado_em,
      user: solicitation.finalizada_por,
      observation: solicitation.observacao_n3,
    });
  }
  return entries;
}

function renderSolicitationTimelineDetails(detail) {
  const solicitation = detail?.solicitacao || {};
  const statusLabels = {
    TRIAGEM: 'Triagem',
    NOVA: 'Nova',
    ANALISADA: 'Analisada',
    DESPACHADA: 'Despachada',
    FINALIZADA: 'Finalizada',
  };
  const actualEntries = Array.isArray(detail?.timeline) && detail.timeline.length
    ? detail.timeline
    : buildFallbackTimelineDetails(solicitation);
  const entries = actualEntries.filter((entry) => entry?.status);
  timelineDetailList.replaceChildren();
  for (const entry of entries) {
    const article = document.createElement('article');
    article.className = 'timeline-detail-entry';
    const title = document.createElement('h3');
    title.textContent = statusLabels[entry.status] || entry.status || 'Etapa';
    const details = document.createElement('dl');
    const user = entry.usuario || entry.usuario_nome || entry.user || entry.usuario_email || entry.usuario_id;
    const fields = [
      ['Ação', entry.action || '—'],
      ['Usuário', user || 'Não informado'],
      ['Quando', entry.ocorrido_em || entry.timestamp
        ? new Date(entry.ocorrido_em || entry.timestamp).toLocaleString('pt-BR')
        : 'Aguardando avanço'],
    ];
    for (const [label, value] of fields) {
      const wrapper = document.createElement('div');
      const term = document.createElement('dt');
      term.textContent = label;
      const description = document.createElement('dd');
      description.textContent = value;
      wrapper.append(term, description);
      details.append(wrapper);
    }
    const observation = document.createElement('div');
    observation.className = 'timeline-detail-observation';
    const observationLabel = document.createElement('strong');
    observationLabel.textContent = 'Observação';
    const observationText = document.createElement('p');
    observationText.textContent = entry.observacao || entry.observation || 'Nenhuma observação registrada.';
    observation.append(observationLabel, observationText);
    article.append(title, details, observation);
    timelineDetailList.append(article);
  }
}

function proofCaption(proof) {
  return `Localizador ${proof.localizador || 'Sem localizador'} * Material ${proof.material || 'Material não resolvido'}`;
}

function renderProofZoom(proof) {
  if (!proof) return;

  proofZoomLocalizer.textContent = proof.localizador || 'Sem localizador';
  proofZoomMaterial.textContent = proof.material || 'Material não resolvido';
  proofZoomObservation.textContent = proof.observacaoMaterial || 'Nenhuma observação registrada.';
  proofZoomImage.alt = proofCaption(proof);

  if (proof.signedUrl) {
    proofZoomImage.src = proof.signedUrl;
    proofZoomImage.hidden = false;
    proofZoomUnavailable.hidden = true;
  } else {
    proofZoomImage.removeAttribute('src');
    proofZoomImage.alt = '';
    proofZoomImage.hidden = true;
    proofZoomUnavailable.hidden = false;
  }
}

function renderProofGalleryFrame() {
  const proof = currentProofGallery[currentProofGalleryIndex];
  if (!proof) return;

  const caption = proofCaption(proof);
  solicitationProofGalleryCaption.textContent = caption;
  solicitationProofGalleryCount.textContent = `${currentProofGalleryIndex + 1} de ${currentProofGallery.length}`;
  solicitationProofGalleryPrevious.disabled = currentProofGallery.length < 2;
  solicitationProofGalleryNext.disabled = currentProofGallery.length < 2;
  openProofZoomButton.hidden = !proof.signedUrl;

  if (proof.signedUrl) {
    solicitationProofGalleryImage.src = proof.signedUrl;
    solicitationProofGalleryImage.alt = caption;
    solicitationProofGalleryImage.hidden = false;
    solicitationProofGalleryUnavailable.hidden = true;
  } else {
    solicitationProofGalleryImage.removeAttribute('src');
    solicitationProofGalleryImage.alt = '';
    solicitationProofGalleryImage.hidden = true;
    solicitationProofGalleryUnavailable.hidden = false;
  }

  for (const [index, thumbnail] of Array.from(solicitationProofGalleryThumbnails.children).entries()) {
    thumbnail.classList.toggle('is-active', index === currentProofGalleryIndex);
    thumbnail.setAttribute('aria-current', index === currentProofGalleryIndex ? 'true' : 'false');
  }
}

function renderProofGallery(items) {
  currentProofGallery = items.flatMap((item) => (
    Array.isArray(item.provasVisuais)
      ? item.provasVisuais.map((proof) => ({
        ...proof,
        localizador: item.localizador_valor,
        material: item.materialDisplay,
        observacaoMaterial: item.observacao_material,
      }))
      : []
  ));
  currentProofGalleryIndex = 0;
  const hasProofGallery = currentProofGallery.length > 0;
  solicitationDetailOverview.classList.toggle('has-proof-gallery', hasProofGallery);
  solicitationProofGallery.hidden = !hasProofGallery;
  solicitationProofGallerySkeleton.hidden = true;
  solicitationProofGallerySkeleton.setAttribute('aria-hidden', 'true');
  solicitationProofGalleryViewer.hidden = !hasProofGallery;
  solicitationProofGalleryThumbnails.hidden = !hasProofGallery;
  solicitationProofGalleryThumbnails.replaceChildren();
  if (!currentProofGallery.length) {
    solicitationProofGalleryCaption.textContent = '';
    solicitationProofGalleryCount.textContent = '';
    solicitationProofGalleryImage.removeAttribute('src');
    solicitationProofGalleryImage.hidden = true;
    solicitationProofGalleryUnavailable.hidden = true;
    openProofZoomButton.hidden = true;
    return;
  }

  currentProofGallery.forEach((proof, index) => {
    const button = document.createElement('button');
    button.className = 'proof-gallery-thumbnail';
    button.type = 'button';
    button.dataset.proofGalleryIndex = String(index);
    button.setAttribute('aria-label', `Exibir ${proofCaption(proof)}`);
    const image = document.createElement('img');
    image.alt = '';
    if (proof.signedUrl) {
      image.src = proof.signedUrl;
    } else {
      image.className = 'is-unavailable';
      image.alt = 'Imagem indisponível';
    }
    button.append(image);
    solicitationProofGalleryThumbnails.append(button);
  });
  renderProofGalleryFrame();
}

async function decorateVisualProofs(proofs) {
  const normalizedProofs = Array.isArray(proofs) ? proofs : [];
  return Promise.all(normalizedProofs.map(async (proof) => {
    const normalized = proof && typeof proof === 'object' ? { ...proof } : {};
    if (solicitacoesStorage && normalized.path) {
      try {
        normalized.signedUrl = await solicitacoesStorage.createSignedUrl(normalized.path, 300);
      } catch {
        normalized.signedUrl = null;
      }
    }
    return normalized;
  }));
}

async function decorateSolicitationDetail(detail) {
  const solicitation = detail?.solicitacao || {};
  let entity = null;
  if (catalogGateway && solicitation.entidade_ref) {
    try {
      entity = await catalogGateway.getEntity(solicitation.entidade_ref);
    } catch {
      entity = null;
    }
  }
  const items = Array.isArray(detail?.itens) ? detail.itens : [];
  const decoratedItems = await Promise.all(items.map(async (item) => {
    let material = null;
    if (catalogGateway && item.material_ref) {
      try {
        material = await catalogGateway.getMaterial(item.material_ref);
      } catch {
        material = null;
      }
    }
    return {
      ...item,
      materialDisplay: material?.descricao || item.material_descricao_snapshot || 'Cadastro não resolvido',
      provasVisuais: await decorateVisualProofs(item.provas_visuais),
    };
  }));
  return {
    ...detail,
    entityDisplay: formatEntityNameInep(entity) || 'Cadastro não resolvido',
    itens: decoratedItems,
  };
}

function renderSolicitationDetail(detail) {
  currentSolicitationDetail = detail;
  const solicitation = detail?.solicitacao || {};
  const items = Array.isArray(detail?.itens) ? detail.itens : [];
  solicitationDetailFields.replaceChildren();
  addDetailField('Código', solicitation.id);
  addDetailField('Nome / INEP da entidade', detail.entityDisplay || 'Cadastro não resolvido');
  addDetailField('Status', solicitation.status);
  addDetailField('Origem do localizador', solicitation.localizador_origem);
  addDetailField('Criada em', solicitation.criado_em
    ? new Date(solicitation.criado_em).toLocaleString('pt-BR')
    : '—');
  renderSolicitationTimeline(solicitation);
  renderSolicitationTimelineDetails(detail);
  renderProofGallery(items);

  solicitationDetailItems.replaceChildren();
  const action = getSolicitacaoAction(currentProfile, solicitation);
  for (const item of items) {
    const row = document.createElement('tr');
    for (const value of [
      item.materialDisplay,
      item.prioridade,
      item.motivo_solicitacao,
      item.ambiente,
      item.localizador_valor,
      item.quantidade_solicitada,
    ]) {
      const cell = document.createElement('td');
      cell.textContent = value ?? '—';
      row.append(cell);
    }
    const releasedCell = document.createElement('td');
    if (action === 'approve') {
      const input = document.createElement('input');
      input.type = 'number';
      input.min = '0';
      input.step = '0.001';
      input.placeholder = 'Quantidade';
      input.dataset.approvalQuantity = item.id;
      input.setAttribute('aria-label', 'Quantidade liberada para ' + (item.materialDisplay || 'o item'));
      releasedCell.append(input);

      const justification = document.createElement('input');
      justification.type = 'text';
      justification.placeholder = 'Justificativa se exceder';
      justification.dataset.approvalJustification = item.id;
      justification.setAttribute('aria-label', 'Justificativa para ' + item.material_ref);
      releasedCell.append(justification);
    } else {
      releasedCell.textContent = item.quantidade_liberada ?? '—';
    }
    row.append(releasedCell);
    solicitationDetailItems.append(row);
  }
  if (!items.length) {
    const row = document.createElement('tr');
    const cell = document.createElement('td');
    cell.colSpan = 7;
    cell.textContent = 'Nenhum item encontrado.';
    row.append(cell);
    solicitationDetailItems.append(row);
  }

  solicitationDetailTriageAction.hidden = action !== 'complete-triage';
  solicitationDetailTriageAction.disabled = false;
  solicitationDetailEditAction.hidden = !canEditSolicitacao(currentProfile, solicitation) || !solicitacoesEdition;
  solicitationDetailEditAction.disabled = false;
  solicitationDetailActions.hidden = !action || action === 'complete-triage';
  solicitationDetailObservation.value = '';
  for (const button of solicitationDetailActions.querySelectorAll('[data-detail-action]')) {
    button.hidden = button.dataset.detailAction !== action;
    button.disabled = false;
  }
}

function resetTriageCompletion() {
  closeModal(triageCompletionPanel);
  currentTriageCompletion = null;
  triageCompletionEntity.textContent = '';
  triageCompletionOrigin.value = '';
  triageCompletionItems.replaceChildren();
  triageCompletionObservation.value = '';
  triageCompletionFeedback.textContent = '';
  triageCompletionFeedback.dataset.state = 'info';
  triageCompletionSubmit.disabled = false;
}

function renderTriageCompletion(detail) {
  currentTriageCompletion = detail;
  const solicitation = detail?.solicitacao || {};
  const items = Array.isArray(detail?.itens) ? detail.itens : [];
  triageCompletionEntity.textContent = `Entidade: ${detail.entityDisplay || 'Cadastro não resolvido'}`;
  triageCompletionOrigin.value = solicitation.localizador_origem || '';
  triageCompletionItems.replaceChildren();

  for (const [index, item] of items.entries()) {
    const fieldset = document.createElement('fieldset');
    fieldset.className = 'solicitation-item triage-completion-item';
    fieldset.dataset.triageCompletionItem = item.id;
    const legend = document.createElement('legend');
    legend.textContent = `Item ${index + 1} · ${item.materialDisplay || item.material_ref}`;
    fieldset.append(legend);

    const fields = document.createElement('div');
    fields.className = 'item-fields';
    const material = document.createElement('input');
    material.type = 'hidden';
    material.dataset.triageCompletionMaterialRef = item.material_ref;
    fields.append(material);

    const quantityLabel = document.createElement('label');
    quantityLabel.textContent = 'Quantidade solicitada';
    const quantity = document.createElement('input');
    quantity.type = 'number';
    quantity.min = '0.001';
    quantity.step = '0.001';
    quantity.required = true;
    quantity.value = item.quantidade_solicitada ?? '';
    quantity.dataset.triageCompletionField = 'quantidade_solicitada';
    quantityLabel.append(quantity);
    fields.append(quantityLabel);

    const priorityLabel = document.createElement('label');
    priorityLabel.textContent = 'Prioridade';
    const priority = document.createElement('select');
    priority.dataset.triageCompletionField = 'prioridade';
    populateItemSelect(priority, PRIORIDADES_SOLICITACAO, 'Sem prioridade');
    priority.value = item.prioridade || '';
    priorityLabel.append(priority);
    fields.append(priorityLabel);

    const reasonLabel = document.createElement('label');
    reasonLabel.textContent = 'Motivo da solicitação';
    const reason = document.createElement('select');
    reason.required = true;
    reason.dataset.triageCompletionField = 'motivo_solicitacao';
    populateItemSelect(reason, MOTIVOS_SOLICITACAO, 'Selecione');
    reason.value = item.motivo_solicitacao || '';
    reasonLabel.append(reason);
    fields.append(reasonLabel);

    const environmentLabel = document.createElement('label');
    environmentLabel.textContent = 'Ambiente';
    const environment = document.createElement('select');
    environment.required = true;
    environment.dataset.triageCompletionField = 'ambiente';
    populateItemSelect(environment, AMBIENTES_SOLICITACAO, 'Selecione');
    environment.value = item.ambiente || '';
    environmentLabel.append(environment);
    fields.append(environmentLabel);

    const locatorLabel = document.createElement('label');
    locatorLabel.textContent = 'Valor do localizador';
    const locator = document.createElement('input');
    locator.dataset.triageCompletionField = 'localizador_valor';
    locator.value = item.localizador_valor || '';
    locatorLabel.append(locator);
    fields.append(locatorLabel);

    const proofLabel = document.createElement('label');
    proofLabel.textContent = 'Prova visual (opcional)';
    const proof = document.createElement('input');
    proof.type = 'file';
    proof.accept = 'image/*';
    proof.multiple = true;
    proof.dataset.triageCompletionProof = '';
    proofLabel.append(proof);
    fields.append(proofLabel);

    const noteLabel = document.createElement('label');
    noteLabel.className = 'form-wide';
    noteLabel.textContent = 'Observação do material (opcional)';
    const note = document.createElement('textarea');
    note.rows = 3;
    note.dataset.triageCompletionField = 'observacao_material';
    note.value = item.observacao_material || '';
    noteLabel.append(note);
    fields.append(noteLabel);
    fieldset.append(fields);
    triageCompletionItems.append(fieldset);
  }
}

function openTriageCompletion(detail) {
  renderTriageCompletion(detail);
  openModal(triageCompletionPanel);
  triageCompletionFeedback.textContent = '';
  triageCompletionSubmit.disabled = false;
}

async function openSolicitationDetail(solicitationId) {
  openModal(solicitationDetail);
  solicitationDetail.setAttribute('aria-busy', 'true');
  closeSolicitationDetail.disabled = true;
  renderSolicitationDetailSkeleton();
  solicitationDetailFeedback.dataset.state = 'info';
  solicitationDetailFeedback.textContent = '';
  try {
    const { data, error } = await solicitacoesReader.getSolicitationDetail(solicitationId);
    if (error) throw error;
    renderSolicitationDetail(await decorateSolicitationDetail(data));
    solicitationDetail.setAttribute('aria-busy', 'false');
    closeSolicitationDetail.disabled = false;
    solicitationDetailFeedback.textContent = '';
    solicitationDetail.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch (error) {
    solicitationDetail.setAttribute('aria-busy', 'false');
    closeSolicitationDetail.disabled = false;
    solicitationDetailFields.replaceChildren();
    solicitationTimeline.replaceChildren();
    solicitationDetailItems.replaceChildren();
    solicitationDetailOverview.classList.remove('has-proof-gallery');
    solicitationProofGallery.hidden = true;
    solicitationProofGallerySkeleton.hidden = true;
    solicitationProofGallerySkeleton.setAttribute('aria-hidden', 'true');
    solicitationDetailFeedback.dataset.state = 'error';
    solicitationDetailFeedback.textContent = error.message || 'Não foi possível carregar o detalhe.';
  }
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

function resetAdmin() {
  adminPanel.hidden = true;
  adminStatus.textContent = 'Somente MASTER';
  setAdminFeedback('');
  profileAdminRows.replaceChildren();
}

function resetSolicitations() {
  solicitationsPanel.hidden = true;
  solicitationsStatus.textContent = 'Todas as solicitações';
  setSolicitationsFeedback('');
  solicitationsRows.replaceChildren();
  renderSolicitationCounters();
  solicitationsPage = 0;
  solicitationsTotal = 0;
  solicitationsFilters = { codigo: '', nomeInep: '', material: '', localizador: '', status: '', delegadoPara: '' };
  solicitationsFiltersForm.reset();
  renderSolicitationsPagination();
}

function resetSolicitationDetail() {
  closeModal(solicitationDetail);
  closeModal(timelineDetail);
  solicitationDetail.setAttribute('aria-busy', 'false');
  closeSolicitationDetail.disabled = false;
  currentProofGallery = [];
  currentProofGalleryIndex = 0;
  solicitationDetailOverview.classList.remove('has-proof-gallery');
  solicitationProofGallery.hidden = true;
  solicitationProofGallerySkeleton.hidden = true;
  solicitationProofGallerySkeleton.setAttribute('aria-hidden', 'true');
  solicitationProofGalleryViewer.hidden = true;
  solicitationProofGalleryThumbnails.hidden = true;
  solicitationProofGalleryThumbnails.replaceChildren();
  solicitationProofGalleryImage.removeAttribute('src');
  solicitationProofGalleryImage.hidden = true;
  solicitationProofGalleryUnavailable.hidden = true;
  solicitationProofGalleryCaption.textContent = '';
  solicitationProofGalleryCount.textContent = '';
  openProofZoomButton.hidden = true;
  closeModal(proofZoom);
  proofZoomImage.removeAttribute('src');
  proofZoomImage.hidden = true;
  proofZoomUnavailable.hidden = true;
  proofZoomLocalizer.textContent = '—';
  proofZoomMaterial.textContent = '—';
  proofZoomObservation.textContent = '—';
  solicitationDetailFeedback.textContent = '';
  solicitationDetailFields.replaceChildren();
  solicitationTimeline.replaceChildren();
  timelineDetailList.replaceChildren();
  solicitationDetailItems.replaceChildren();
  solicitationDetailActions.hidden = true;
  solicitationDetailTriageAction.hidden = true;
  solicitationDetailTriageAction.disabled = false;
  solicitationDetailEditAction.hidden = true;
  solicitationDetailEditAction.disabled = false;
  solicitationDetailObservation.value = '';
  currentSolicitationDetail = null;
}

function populateItemSelect(select, values, placeholder) {
  select.replaceChildren();
  const emptyOption = document.createElement('option');
  emptyOption.value = '';
  emptyOption.textContent = placeholder;
  select.append(emptyOption);
  for (const value of values) {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = value;
    select.append(option);
  }
}

function updateSolicitationItemControls() {
  const items = [...solicitationItems.querySelectorAll('[data-solicitation-item]')];
  for (const [index, item] of items.entries()) {
    item.querySelector('[data-item-title]').textContent = `Item ${index + 1}`;
    const removeButton = item.querySelector('[data-remove-solicitation-item]');
    removeButton.hidden = items.length === 1;
    removeButton.disabled = items.length === 1;
  }
}

function addSolicitationItem() {
  const item = solicitationItemTemplate.content.firstElementChild.cloneNode(true);
  item.dataset.itemNumber = String(++nextSolicitationItemNumber);
  populateItemSelect(item.querySelector('[data-item-field="prioridade"]'), PRIORIDADES_SOLICITACAO, 'Sem prioridade');
  populateItemSelect(item.querySelector('[data-item-field="motivo_solicitacao"]'), MOTIVOS_SOLICITACAO, 'Selecione');
  populateItemSelect(item.querySelector('[data-item-field="ambiente"]'), AMBIENTES_SOLICITACAO, 'Selecione');
  connectCatalogAutocomplete({
    kind: 'materials',
    input: item.querySelector('[data-item-material-search]'),
    hidden: item.querySelector('[data-item-material-ref]'),
  });
  solicitationItems.append(item);
  updateSolicitationItemControls();
  return item;
}

function setSolicitationFormMode(editing) {
  newSolicitationTitle.textContent = editing ? 'Editar solicitação' : 'Nova solicitação';
  newSolicitationSubmit.textContent = editing ? 'Salvar alterações' : 'Abrir solicitação';
}

function setSolicitationFormRequired(status) {
  const complete = status === 'NOVA';
  for (const item of solicitationItems.querySelectorAll('[data-solicitation-item]')) {
    item.querySelector('[data-item-field="quantidade_solicitada"]').required = complete;
    item.querySelector('[data-item-field="motivo_solicitacao"]').required = complete;
    item.querySelector('[data-item-field="ambiente"]').required = complete;
  }
}

function resetNewSolicitationFields() {
  newSolicitationForm.reset();
  entityRef.value = '';
  solicitationItems.replaceChildren();
  nextSolicitationItemNumber = 0;
  addSolicitationItem();
  setSolicitationFormRequired('NOVA');
}

function resetNewSolicitation() {
  closeModal(newSolicitationPanel);
  editingSolicitation = null;
  editingExistingProofs = new Map();
  setSolicitationFormMode(false);
  setNewSolicitationLoading(false);
  newSolicitationTrigger.hidden = true;
  newSolicitationTrigger.disabled = true;
  newSolicitationTrigger.title = 'Disponível após o login, aprovação e carregamento dos catálogos';
  resetNewSolicitationFields();
  newSolicitationFeedback.textContent = '';
  newSolicitationFeedback.dataset.state = 'info';
  entityRef.value = '';
}

function closeNewSolicitationForm() {
  closeModal(newSolicitationPanel);
  editingSolicitation = null;
  editingExistingProofs = new Map();
  setSolicitationFormMode(false);
  newSolicitationTrigger.disabled = false;
  newSolicitationTrigger.title = 'Ir para o formulário de nova solicitação';
  setNewSolicitationLoading(false);
  resetNewSolicitationFields();
  newSolicitationFeedback.textContent = '';
  newSolicitationFeedback.dataset.state = 'info';
}

function storedProofs(proofs) {
  return (Array.isArray(proofs) ? proofs : []).map((proof) => {
    if (!proof || typeof proof !== 'object') return proof;
    const { signedUrl, ...stored } = proof;
    return stored;
  });
}

async function openEditSolicitation(detail) {
  const solicitation = detail?.solicitacao;
  if (!solicitacoesEdition || !canEditSolicitacao(currentProfile, solicitation)) return;

  editingSolicitation = {
    id: solicitation.id,
    status: solicitation.status,
    atualizadoEm: solicitation.atualizado_em,
  };
  editingExistingProofs = new Map();
  setSolicitationFormMode(true);
  resetNewSolicitationFields();
  setSolicitationFormRequired(solicitation.status);
  entitySearch.value = detail.entityDisplay || '';
  entityRef.value = solicitation.entidade_ref || '';
  newSolicitationForm.querySelector('[name="localizador_origem"]').value = solicitation.localizador_origem || '';
  newSolicitationForm.querySelector('[name="observacao_n1"]').value = solicitation.observacao_n1 || '';

  for (const sourceItem of (Array.isArray(detail.itens) ? detail.itens : [])) {
    const item = solicitationItems.querySelector('[data-solicitation-item]')
      && solicitationItems.children.length === 1
      && !solicitationItems.querySelector('[data-solicitation-item]').dataset.itemId
      && !solicitationItems.querySelector('[data-solicitation-item] [data-item-material-ref]').value
      ? solicitationItems.querySelector('[data-solicitation-item]')
      : addSolicitationItem();
    item.dataset.itemId = String(sourceItem.id);
    item.querySelector('[data-item-material-search]').value = `${sourceItem.material_ref} — ${sourceItem.materialDisplay || 'Material'}`;
    item.querySelector('[data-item-material-ref]').value = sourceItem.material_ref || '';
    item.querySelector('[data-item-field="quantidade_solicitada"]').value = sourceItem.quantidade_solicitada ?? '';
    item.querySelector('[data-item-field="prioridade"]').value = sourceItem.prioridade || '';
    item.querySelector('[data-item-field="motivo_solicitacao"]').value = sourceItem.motivo_solicitacao || '';
    item.querySelector('[data-item-field="ambiente"]').value = sourceItem.ambiente || '';
    item.querySelector('[data-item-field="localizador_valor"]').value = sourceItem.localizador_valor || '';
    item.querySelector('[data-item-field="observacao_material"]').value = sourceItem.observacao_material || '';
    editingExistingProofs.set(String(sourceItem.id), storedProofs(sourceItem.provas_visuais));
  }
  setSolicitationFormRequired(solicitation.status);
  updateSolicitationItemControls();
  openModal(newSolicitationPanel);
  newSolicitationTrigger.disabled = true;
  newSolicitationFeedback.textContent = '';
  newSolicitationFeedback.dataset.state = 'info';
  entitySearch.focus();
}

function updateTriageItemControls() {
  const items = [...triageItems.querySelectorAll('[data-triage-item]')];
  for (const [index, item] of items.entries()) {
    item.querySelector('[data-triage-item-title]').textContent = `Material ${index + 1}`;
    const removeButton = item.querySelector('[data-remove-triage-item]');
    removeButton.hidden = items.length === 1;
    removeButton.disabled = items.length === 1;
  }
}

function addTriageItem() {
  const item = triageItemTemplate.content.firstElementChild.cloneNode(true);
  item.dataset.itemNumber = String(++nextTriageItemNumber);
  connectCatalogAutocomplete({
    kind: 'materials',
    input: item.querySelector('[data-triage-material-search]'),
    hidden: item.querySelector('[data-triage-material-ref]'),
    feedback: newTriageFeedback,
  });
  triageItems.append(item);
  updateTriageItemControls();
  return item;
}

function resetNewTriageFields() {
  newTriageForm.reset();
  triageEntityRef.value = '';
  triageItems.replaceChildren();
  nextTriageItemNumber = 0;
  addTriageItem();
}

function resetNewTriage() {
  closeModal(newTriagePanel);
  newTriageTrigger.hidden = true;
  newTriageTrigger.disabled = true;
  resetNewTriageFields();
  newTriageFeedback.textContent = '';
  newTriageFeedback.dataset.state = 'info';
}

function closeNewTriageForm() {
  closeModal(newTriagePanel);
  newTriageTrigger.disabled = false;
  resetNewTriageFields();
  newTriageFeedback.textContent = '';
  newTriageFeedback.dataset.state = 'info';
}

function resetBulkTriage() {
  closeModal(bulkTriagePanel);
  bulkTriageForm.reset();
  bulkTriageSelections.entities.clear();
  bulkTriageSelections.materials.clear();
  bulkTriageFeedback.textContent = '';
  bulkTriageFeedback.dataset.state = 'info';
  bulkTriageSubmit.disabled = false;
}

function openBulkTriage() {
  if (!solicitacoesTriage) return;
  renderBulkTriageCatalogOptions();
  openModal(bulkTriagePanel);
  bulkTriageFeedback.textContent = '';
  bulkTriageFeedback.dataset.state = 'info';
  bulkTriageSubmit.disabled = false;
}

function resetBulkSolicitation() {
  closeModal(bulkSolicitationPanel);
  bulkSolicitationForm.reset();
  bulkSolicitationSelections.entities.clear();
  bulkSolicitationSelections.materials.clear();
  bulkSolicitationDrafts.clear();
  bulkSolicitationMatrix.replaceChildren();
  bulkSolicitationFeedback.textContent = '';
  bulkSolicitationFeedback.dataset.state = 'info';
  bulkSolicitationSubmit.disabled = false;
}

function openBulkSolicitation() {
  if (!solicitacoesBulkCreation) return;
  renderBulkSolicitationCatalogOptions();
  openModal(bulkSolicitationPanel);
  bulkSolicitationFeedback.textContent = '';
  bulkSolicitationFeedback.dataset.state = 'info';
  bulkSolicitationSubmit.disabled = false;
}

function resetBulkApproval() {
  closeModal(bulkApprovalPanel);
  bulkApprovalForm.reset();
  bulkApprovalDetails.clear();
  bulkApprovalSolicitations.replaceChildren();
  bulkApprovalItems.replaceChildren();
  bulkApprovalFeedback.textContent = '';
  bulkApprovalFeedback.dataset.state = 'info';
  bulkApprovalSubmit.disabled = false;
}

function renderBulkApprovalItems() {
  bulkApprovalItems.replaceChildren();
  if (!bulkApprovalDetails.size) {
    const empty = document.createElement('p');
    empty.className = 'muted';
    empty.textContent = 'Selecione ao menos uma solicitação para listar os itens.';
    bulkApprovalItems.append(empty);
    return;
  }
  for (const detail of bulkApprovalDetails.values()) {
    const solicitation = detail.solicitacao || {};
    const group = document.createElement('section');
    group.className = 'bulk-approval-group';
    group.dataset.bulkApprovalSolicitation = solicitation.id;
    const heading = document.createElement('h4');
    heading.textContent = `Solicitação ${solicitation.id} · ${detail.entityDisplay || 'Cadastro não resolvido'}`;
    group.append(heading);
    for (const item of detail.itens || []) {
      const row = document.createElement('div');
      row.className = 'bulk-approval-item';
      row.dataset.bulkApprovalItem = item.id;
      const fields = document.createElement('div');
      fields.className = 'bulk-approval-item-fields';
      const description = document.createElement('span');
      description.textContent = `${item.materialDisplay || item.material_ref} · solicitado: ${item.quantidade_solicitada}`;
      fields.append(description);
      const quantity = document.createElement('input');
      quantity.type = 'number';
      quantity.min = '0';
      quantity.step = '0.001';
      quantity.required = true;
      quantity.placeholder = 'Quantidade liberada';
      quantity.dataset.bulkApprovalQuantity = item.id;
      fields.append(quantity);
      const justification = document.createElement('input');
      justification.type = 'text';
      justification.placeholder = 'Justificativa se exceder';
      justification.dataset.bulkApprovalJustification = item.id;
      fields.append(justification);
      row.append(fields);
      group.append(row);
    }
    bulkApprovalItems.append(group);
  }
}

function renderBulkApprovalCandidates(rows) {
  bulkApprovalSolicitations.replaceChildren();
  if (!rows.length) {
    const empty = document.createElement('p');
    empty.className = 'muted';
    empty.textContent = 'Nenhuma solicitação NOVA disponível para liberação.';
    bulkApprovalSolicitations.append(empty);
    return;
  }
  for (const solicitation of rows) {
    const label = document.createElement('label');
    label.className = 'bulk-approval-choice';
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.value = solicitation.id;
    checkbox.dataset.bulkApprovalSelection = solicitation.id;
    const text = document.createElement('span');
    text.className = 'bulk-approval-choice-main';
    const title = document.createElement('strong');
    title.textContent = `Solicitação ${solicitation.id}`;
    const meta = document.createElement('small');
    meta.textContent = solicitation.entityDisplay || 'Cadastro não resolvido';
    text.append(title, meta);
    const details = document.createElement('span');
    details.className = 'bulk-approval-choice-meta';
    const status = document.createElement('span');
    status.className = 'bulk-approval-choice-status';
    status.textContent = solicitation.status || 'NOVA';
    const localizers = document.createElement('small');
    localizers.textContent = `Localizadores: ${formatSolicitationLocalizers(solicitation.localizadores)}`;
    details.append(status, localizers);
    label.append(checkbox, text, details);
    bulkApprovalSolicitations.append(label);
  }
}

async function loadBulkApprovalDetails() {
  const ids = [...bulkApprovalSolicitations.querySelectorAll('[data-bulk-approval-selection]:checked')]
    .map((input) => input.value);
  for (const key of bulkApprovalDetails.keys()) {
    if (!ids.includes(String(key))) bulkApprovalDetails.delete(key);
  }
  const missing = ids.filter((id) => !bulkApprovalDetails.has(id));
  if (missing.length) {
    const details = await Promise.all(missing.map(async (id) => {
      const result = await solicitacoesReader.getSolicitationDetail(id);
      if (result?.error) throw result.error;
      return decorateSolicitationDetail(result.data);
    }));
    for (const detail of details) bulkApprovalDetails.set(String(detail.solicitacao.id), detail);
  }
  renderBulkApprovalItems();
}

async function openBulkApproval() {
  if (!solicitacoesApproval || !solicitacoesReader) return;
  resetBulkApproval();
  openModal(bulkApprovalPanel);
  bulkApprovalFeedback.dataset.state = 'info';
  bulkApprovalFeedback.textContent = 'Carregando solicitações NOVAS…';
  try {
    const rawRows = [];
    const pageSize = 100;
    for (let offset = 0; offset < 100000; offset += pageSize) {
      const result = await solicitacoesReader.searchSolicitations({ status: 'NOVA', limit: pageSize, offset });
      if (result?.error) throw result.error;
      const page = Array.isArray(result?.data?.registros) ? result.data.registros : [];
      rawRows.push(...page);
      if (page.length < pageSize) break;
    }
    const rows = await decorateSolicitationRows(rawRows);
    renderBulkApprovalCandidates(rows);
    bulkApprovalFeedback.textContent = `${rows.length} solicitação(ões) disponível(is).`;
  } catch (error) {
    bulkApprovalFeedback.dataset.state = 'error';
    bulkApprovalFeedback.textContent = error.message || 'Não foi possível carregar as solicitações NOVAS.';
  }
}

function resetBulkDelegation() {
  closeModal(bulkDelegationPanel);
  bulkDelegationForm.reset();
  bulkDelegationSolicitations.replaceChildren();
  bulkDelegationFeedback.textContent = '';
  bulkDelegationFeedback.dataset.state = 'info';
  bulkDelegationSubmit.disabled = false;
}

function renderBulkDelegationCandidates(rows) {
  bulkDelegationSolicitations.replaceChildren();
  if (!rows.length) {
    const empty = document.createElement('p');
    empty.className = 'muted';
    empty.textContent = 'Nenhuma solicitação ANALISADA disponível para delegação.';
    bulkDelegationSolicitations.append(empty);
    return;
  }
  for (const solicitation of rows) {
    const label = document.createElement('label');
    label.className = 'bulk-approval-choice';
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.value = solicitation.id;
    checkbox.dataset.bulkDelegationSelection = solicitation.id;
    const text = document.createElement('span');
    text.className = 'bulk-approval-choice-main';
    const title = document.createElement('strong');
    title.textContent = `Solicitação ${solicitation.id}`;
    const meta = document.createElement('small');
    meta.textContent = solicitation.entityDisplay || 'Cadastro não resolvido';
    text.append(title, meta);
    const details = document.createElement('span');
    details.className = 'bulk-approval-choice-meta';
    const status = document.createElement('span');
    status.className = 'bulk-approval-choice-status';
    status.textContent = solicitation.status || 'ANALISADA';
    const localizers = document.createElement('small');
    localizers.textContent = `Localizadores: ${formatSolicitationLocalizers(solicitation.localizadores)}`;
    details.append(status, localizers);
    label.append(checkbox, text, details);
    bulkDelegationSolicitations.append(label);
  }
}

async function openBulkDelegation() {
  if (!solicitacoesDelegation || !solicitacoesReader) return;
  resetBulkDelegation();
  renderDelegationTargetOptions();
  openModal(bulkDelegationPanel);
  bulkDelegationFeedback.dataset.state = 'info';
  bulkDelegationFeedback.textContent = 'Carregando solicitações ANALISADAS…';
  try {
    const rawRows = [];
    const pageSize = 100;
    for (let offset = 0; offset < 100000; offset += pageSize) {
      const result = await solicitacoesReader.searchSolicitations({ status: 'ANALISADA', limit: pageSize, offset });
      if (result?.error) throw result.error;
      const page = Array.isArray(result?.data?.registros) ? result.data.registros : [];
      rawRows.push(...page);
      if (page.length < pageSize) break;
    }
    const rows = await decorateSolicitationRows(rawRows);
    renderBulkDelegationCandidates(rows);
    bulkDelegationFeedback.textContent = `${rows.length} solicitação(ões) disponível(is).`;
  } catch (error) {
    bulkDelegationFeedback.dataset.state = 'error';
    bulkDelegationFeedback.textContent = error.message || 'Não foi possível carregar as solicitações ANALISADAS.';
  }
}

async function openNewTriageForm() {
  if (newTriageTrigger.disabled) return;
  openModal(newTriagePanel);
  newTriageTrigger.disabled = true;
  await new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => window.setTimeout(resolve, 180)));
  });
  if (!newTriagePanel.open) return;
  newTriageTrigger.disabled = false;
  triageEntitySearch.focus();
}

function getCatalogOption(kind, row) {
  if (kind === 'entities') {
    const label = String(row.nome_inep || '').trim();
    return { key: label, value: String(row.id) };
  }
  const code = String(row.codigo);
  return { key: `${code} — ${row.descricao || 'Material'}`, value: code };
}

function renderCatalogOptions(kind, rows, { updateBulk = false } = {}) {
  const map = catalogSelections[kind];
  const target = kind === 'entities' ? entityOptions : materialOptions;
  catalogRows[kind] = Array.isArray(rows) ? rows : [];
  if (updateBulk) bulkCatalogRows[kind] = [...catalogRows[kind]];
  map.clear();
  target.replaceChildren();
  for (const row of rows || []) {
    const option = getCatalogOption(kind, row);
    map.set(option.key, option.value);
    const element = document.createElement('option');
    element.value = option.key;
    target.append(element);
  }
  renderBulkTriageCatalogOptions();
  renderBulkSolicitationCatalogOptions();
}

function renderBulkTriageCatalogOptions() {
  if (!bulkTriageEntities || !bulkTriageMaterials) return;
  renderBulkTriageCatalogSelect('entities', bulkTriageEntities, bulkTriageEntitySearch?.value || '');
  renderBulkTriageCatalogSelect('materials', bulkTriageMaterials, bulkTriageMaterialSearch?.value || '');
}

function rememberBulkTriageSelections(kind, select) {
  const selected = bulkTriageSelections[kind];
  for (const option of select.options) selected.delete(option.value);
  for (const option of select.selectedOptions) bulkTriageSelections[kind].add(option.value);
}

function renderBulkTriageCatalogSelect(kind, select, search) {
  rememberBulkTriageSelections(kind, select);
  const normalizedSearch = String(search || '').trim().toLocaleLowerCase();
  const selected = bulkTriageSelections[kind];
  select.replaceChildren();
  for (const row of bulkCatalogRows[kind]) {
    const option = getCatalogOption(kind, row);
    const searchable = `${option.key} ${option.value}`.toLocaleLowerCase();
    if (normalizedSearch && !searchable.includes(normalizedSearch) && !selected.has(option.value)) continue;
    const element = document.createElement('option');
    element.value = option.value;
    element.textContent = option.key;
    element.selected = selected.has(option.value);
    select.append(element);
  }
}

function rememberBulkSolicitationSelections(kind, select) {
  const selected = bulkSolicitationSelections[kind];
  for (const option of select.options) selected.delete(option.value);
  for (const option of select.selectedOptions) selected.add(option.value);
}

function renderBulkSolicitationCatalogOptions() {
  renderBulkSolicitationCatalogSelect(
    'entities',
    bulkSolicitationEntities,
    bulkSolicitationEntitySearch?.value || '',
  );
  renderBulkSolicitationCatalogSelect(
    'materials',
    bulkSolicitationMaterials,
    bulkSolicitationMaterialSearch?.value || '',
  );
  renderBulkSolicitationMatrix();
}

function renderBulkSolicitationCatalogSelect(kind, select, search) {
  if (!select) return;
  rememberBulkSolicitationSelections(kind, select);
  const normalizedSearch = String(search || '').trim().toLocaleLowerCase();
  const selected = bulkSolicitationSelections[kind];
  select.replaceChildren();
  for (const row of bulkCatalogRows[kind]) {
    const option = getCatalogOption(kind, row);
    const searchable = `${option.key} ${option.value}`.toLocaleLowerCase();
    if (normalizedSearch && !searchable.includes(normalizedSearch) && !selected.has(option.value)) continue;
    const element = document.createElement('option');
    element.value = option.value;
    element.textContent = option.key;
    element.selected = selected.has(option.value);
    select.append(element);
  }
}

function bulkSolicitationDraftKey(entityRef, materialRef) {
  return `${entityRef}::${materialRef}`;
}

function getBulkSolicitationDraft(entityRef, materialRef) {
  const key = bulkSolicitationDraftKey(entityRef, materialRef);
  if (!bulkSolicitationDrafts.has(key)) {
    bulkSolicitationDrafts.set(key, {
      entityRef,
      materialRef,
      itemId: globalThis.crypto?.randomUUID?.() || '',
      quantidade_solicitada: '',
      prioridade: '',
      motivo_solicitacao: '',
      ambiente: '',
      localizador_valor: '',
      observacao_material: '',
      files: [],
    });
  }
  return bulkSolicitationDrafts.get(key);
}

function createBulkField(labelText, control) {
  const label = document.createElement('label');
  label.append(document.createTextNode(labelText));
  label.append(control);
  return label;
}

function createBulkSelect(name, values, placeholder) {
  const select = document.createElement('select');
  select.dataset.bulkField = name;
  populateItemSelect(select, values, placeholder);
  return select;
}

function renderBulkSolicitationMatrix() {
  if (!bulkSolicitationMatrix) return;
  const entityRefs = [...bulkSolicitationSelections.entities];
  const materialRefs = [...bulkSolicitationSelections.materials];
  bulkSolicitationMatrix.replaceChildren();
  if (!entityRefs.length || !materialRefs.length) {
    const empty = document.createElement('p');
    empty.className = 'muted';
    empty.textContent = 'Selecione ao menos uma entidade e um material para montar os itens.';
    bulkSolicitationMatrix.append(empty);
    return;
  }

  const entityLabels = new Map(bulkCatalogRows.entities.map((row) => {
    const option = getCatalogOption('entities', row);
    return [option.value, option.key];
  }));
  const materialLabels = new Map(bulkCatalogRows.materials.map((row) => {
    const option = getCatalogOption('materials', row);
    return [option.value, option.key];
  }));

  for (const entityRef of entityRefs) {
    const group = document.createElement('fieldset');
    group.className = 'bulk-solicitation-entity';
    const legend = document.createElement('legend');
    legend.textContent = entityLabels.get(entityRef) || entityRef;
    group.append(legend);
    const items = document.createElement('div');
    items.className = 'bulk-solicitation-items';

    for (const materialRef of materialRefs) {
      const draft = getBulkSolicitationDraft(entityRef, materialRef);
      const item = document.createElement('article');
      item.className = 'bulk-solicitation-item';
      item.dataset.bulkEntityRef = entityRef;
      item.dataset.bulkMaterialRef = materialRef;
      const heading = document.createElement('strong');
      heading.textContent = materialLabels.get(materialRef) || materialRef;
      item.append(heading);
      const fields = document.createElement('div');
      fields.className = 'bulk-solicitation-item-fields';

      const quantity = document.createElement('input');
      quantity.type = 'number';
      quantity.min = '0.001';
      quantity.step = '0.001';
      quantity.required = true;
      quantity.value = draft.quantidade_solicitada;
      quantity.dataset.bulkField = 'quantidade_solicitada';
      fields.append(createBulkField('Quantidade solicitada', quantity));

      fields.append(createBulkField('Prioridade', createBulkSelect('prioridade', PRIORIDADES_SOLICITACAO, 'Sem prioridade')));
      fields.append(createBulkField('Motivo da solicitação', createBulkSelect('motivo_solicitacao', MOTIVOS_SOLICITACAO, 'Selecione')));
      fields.append(createBulkField('Ambiente', createBulkSelect('ambiente', AMBIENTES_SOLICITACAO, 'Selecione')));

      const localizador = document.createElement('input');
      localizador.placeholder = 'Valor do localizador';
      localizador.value = draft.localizador_valor;
      localizador.dataset.bulkField = 'localizador_valor';
      fields.append(createBulkField('Valor do localizador', localizador));

      const proof = document.createElement('input');
      proof.type = 'file';
      proof.accept = 'image/*';
      proof.multiple = true;
      proof.dataset.bulkField = 'provas_visuais';
      if (draft.files.length) proof.title = `${draft.files.length} arquivo(s) selecionado(s)`;
      fields.append(createBulkField('Prova visual', proof));

      const observation = document.createElement('textarea');
      observation.rows = 2;
      observation.value = draft.observacao_material;
      observation.dataset.bulkField = 'observacao_material';
      fields.append(createBulkField('Observação do material', observation));

      for (const [field, value] of Object.entries(draft)) {
        const control = fields.querySelector(`[data-bulk-field="${field}"]`);
        if (control && field !== 'provas_visuais') control.value = value;
      }
      item.append(fields);
      items.append(item);
    }
    group.append(items);
    bulkSolicitationMatrix.append(group);
  }
}

async function loadCatalogOptions(kind, search = '') {
  if (!catalogGateway) return;
  const rows = kind === 'entities'
    ? await catalogGateway.listEntities({ search, limit: 100 })
    : await catalogGateway.listMaterials({ search, limit: 100 });
  renderCatalogOptions(kind, rows);
}

async function loadAllCatalogOptions(kind) {
  if (!catalogGateway) return;
  const pageSize = 100;
  const rows = [];
  const loadedKeys = new Set();
  for (let offset = 0; offset < 100000; offset += pageSize) {
    const page = kind === 'entities'
      ? await catalogGateway.listEntities({ limit: pageSize, offset })
      : await catalogGateway.listMaterials({ limit: pageSize, offset });
    const uniquePage = (Array.isArray(page) ? page : []).filter((row) => {
      const key = getCatalogOption(kind, row).value;
      if (loadedKeys.has(key)) return false;
      loadedKeys.add(key);
      return true;
    });
    rows.push(...uniquePage);
    if (!Array.isArray(page) || page.length < pageSize) break;
    // Evita loop infinito se o gateway implantado ainda não suportar offset.
    if (uniquePage.length === 0) break;
  }
  renderCatalogOptions(kind, rows, { updateBulk: true });
}

function connectCatalogAutocomplete({ kind, input, hidden, feedback = newSolicitationFeedback }) {
  let timer = null;
  input.addEventListener('input', () => {
    const selectedValue = catalogSelections[kind].get(input.value.trim()) || '';
    hidden.value = selectedValue;
    if (selectedValue || input.value.trim().length < 2) return;
    clearTimeout(timer);
    timer = setTimeout(() => {
      void loadCatalogOptions(kind, input.value.trim()).catch((error) => {
        feedback.dataset.state = 'error';
        feedback.textContent = error.message || 'Não foi possível carregar o catálogo.';
      });
    }, 250);
  });
  input.addEventListener('change', () => {
    hidden.value = catalogSelections[kind].get(input.value.trim()) || '';
  });
}

connectCatalogAutocomplete({ kind: 'entities', input: entitySearch, hidden: entityRef });
connectCatalogAutocomplete({ kind: 'entities', input: triageEntitySearch, hidden: triageEntityRef, feedback: newTriageFeedback });
addSolicitationItem();
addTriageItem();

solicitationItems.addEventListener('click', (event) => {
  const removeButton = event.target.closest('[data-remove-solicitation-item]');
  if (!removeButton || removeButton.disabled) return;
  removeButton.closest('[data-solicitation-item]').remove();
  updateSolicitationItemControls();
});

addSolicitationItemButton.addEventListener('click', () => {
  addSolicitationItem();
});

triageItems.addEventListener('click', (event) => {
  const removeButton = event.target.closest('[data-remove-triage-item]');
  if (!removeButton || removeButton.disabled) return;
  removeButton.closest('[data-triage-item]').remove();
  updateTriageItemControls();
});

addTriageItemButton.addEventListener('click', () => {
  addTriageItem();
});

async function loadLocalProfile(session) {
  const { data: profile, error: profileError } = await solicitacoesReader.getProfile(session.user.id);
  if (profileError) throw profileError;

  currentProfile = profile;
  setMasterOnlySectionsVisible(profile?.perfil === 'MASTER' && profile.situacao === 'aprovado');
  setBiVisible(profile?.situacao === 'aprovado' && ['APROV', 'MASTER'].includes(profile.perfil));
  profileName.textContent = profile?.nome || profile?.email || 'Usuário autenticado';
  profileRole.textContent = profile?.perfil ? `${profile.perfil} · ${profile.situacao}` : 'perfil não encontrado';
  if (catalogGateway) {
    entitySample.textContent = 'ativo';
    entitySampleLabel.textContent = 'resolução canônica habilitada';
    materialSample.textContent = 'ativo';
    materialSampleLabel.textContent = 'resolução canônica habilitada';
    catalogStatus.textContent = 'Gateway conectado; Entidades e Materiais serão validados antes da gravação';
  } else {
    entitySample.textContent = '—';
    entitySampleLabel.textContent = 'gateway pendente';
    materialSample.textContent = '—';
    materialSampleLabel.textContent = 'gateway pendente';
    catalogStatus.textContent = 'Login local validado; Entidades e Materiais aguardam gateway somente leitura';
  }
  if (profile?.situacao === 'aprovado') {
    try {
      await loadDelegationTargets();
    } catch {
      delegationTargets = [];
      renderDelegationTargetOptions();
    }
    solicitationsPanel.hidden = false;
    setSolicitationsFeedback('Carregando solicitações…');
    try {
      await loadSolicitations({ page: 0 });
    } catch (error) {
      showSolicitationsLoadError(error);
    }
  } else {
    resetSolicitations();
  }
  let catalogsReady = Boolean(catalogGateway);
  if (catalogsReady) {
    try {
      await Promise.all([
        loadAllCatalogOptions('entities'),
        loadAllCatalogOptions('materials'),
      ]);
      if (biVisible) {
        renderBiEntityFilters();
        await loadBiSummary();
      }
    } catch (error) {
      catalogsReady = false;
      catalogStatus.textContent = error.message || 'Falha ao carregar o gateway de catálogos';
    }
  }
  const canCreate = profile?.situacao === 'aprovado'
    && ['N1', 'N2'].includes(profile.perfil)
    && solicitacoesCreation
    && catalogsReady;
  const canCreateTriage = profile?.situacao === 'aprovado'
    && profile.perfil === 'APROV'
    && solicitacoesTriage
    && catalogsReady;
  setNewActionMenu(profile, catalogsReady);
  if (canCreate) {
    closeModal(newSolicitationPanel);
    newSolicitationTrigger.hidden = false;
    newSolicitationTrigger.disabled = false;
    newSolicitationTrigger.title = 'Ir para o formulário de nova solicitação';
  } else {
    resetNewSolicitation();
  }
  if (canCreateTriage) {
    closeModal(newTriagePanel);
    newTriageTrigger.hidden = false;
    newTriageTrigger.disabled = false;
    newTriageTrigger.title = 'Ir para o formulário de nova triagem';
  } else {
    resetNewTriage();
  }
  if (profile?.perfil === 'MASTER' && profile.situacao === 'aprovado') {
    adminPanel.hidden = false;
    setAdminFeedback('Carregando perfis locais…');
    await loadAdminProfiles();
  } else {
    resetAdmin();
    if (profile?.situacao !== 'aprovado') {
      setAuthFeedback('Conta autenticada, mas ainda não aprovada neste painel.');
    }
  }
  setPageActionsLoading(false);
}

async function openNewSolicitationForm() {
  if (newSolicitationTrigger.disabled) return;
  editingSolicitation = null;
  editingExistingProofs = new Map();
  setSolicitationFormMode(false);
  resetNewSolicitationFields();
  openModal(newSolicitationPanel);
  newSolicitationTrigger.disabled = true;
  setNewSolicitationLoading(true);
  await new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => window.setTimeout(resolve, 180)));
  });
  if (!newSolicitationPanel.open) return;
  setNewSolicitationLoading(false);
  newSolicitationTrigger.disabled = false;
  entitySearch.focus();
}

newSolicitationTrigger.addEventListener('click', () => {
  void openNewSolicitationForm();
});

function closeNewActionMenu() {
  newActionMenu.hidden = true;
  newActionTrigger.setAttribute('aria-expanded', 'false');
}

newActionTrigger.addEventListener('click', () => {
  const expanded = newActionTrigger.getAttribute('aria-expanded') === 'true';
  newActionTrigger.setAttribute('aria-expanded', String(!expanded));
  newActionMenu.hidden = expanded;
});

for (const choice of newActionChoices) {
  choice.addEventListener('click', () => {
    closeNewActionMenu();
    if (choice.dataset.newAction === 'new-triage') void openNewTriageForm();
    if (choice.dataset.newAction === 'bulk-triage') openBulkTriage();
    if (choice.dataset.newAction === 'new-solicitation') void openNewSolicitationForm();
    if (choice.dataset.newAction === 'bulk-solicitation') openBulkSolicitation();
    if (choice.dataset.newAction === 'bulk-approval') void openBulkApproval();
    if (choice.dataset.newAction === 'bulk-delegation') void openBulkDelegation();
  });
}

document.addEventListener('click', (event) => {
  if (!event.target.closest('[data-new-action-trigger], [data-new-action-menu]')) closeNewActionMenu();
});

cancelNewSolicitationButton.addEventListener('click', async () => {
  if (!await requestConfirmation({
    message: 'Tem certeza que deseja cancelar? Os dados não salvos serão perdidos.',
    confirmLabel: 'Descartar e fechar',
  })) return;
  const wasEditing = Boolean(editingSolicitation);
  closeNewSolicitationForm();
  if (wasEditing) solicitationDetailEditAction.focus();
  else newSolicitationTrigger.focus();
});

newTriageTrigger.addEventListener('click', () => {
  void openNewTriageForm();
});

cancelNewTriageButton.addEventListener('click', async () => {
  if (!await requestConfirmation({
    message: 'Tem certeza que deseja cancelar a nova triagem? Os dados não salvos serão perdidos.',
    confirmLabel: 'Descartar e fechar',
  })) return;
  closeNewTriageForm();
  newTriageTrigger.focus();
});

cancelBulkTriageButton.addEventListener('click', async () => {
  if (!await requestConfirmation({
    message: 'Tem certeza que deseja cancelar as triagens em lote? Os dados não salvos serão perdidos.',
    confirmLabel: 'Descartar e fechar',
  })) return;
  resetBulkTriage();
  newActionTrigger.focus();
});

cancelBulkSolicitationButton.addEventListener('click', async () => {
  if (!await requestConfirmation({
    message: 'Tem certeza que deseja cancelar as solicitações em lote? Os dados não salvos serão perdidos.',
    confirmLabel: 'Descartar e fechar',
  })) return;
  resetBulkSolicitation();
  newActionTrigger.focus();
});

cancelBulkApprovalButton.addEventListener('click', async () => {
  if (!await requestConfirmation({
    message: 'Tem certeza que deseja cancelar as liberações em lote? Os dados não salvos serão perdidos.',
    confirmLabel: 'Descartar e fechar',
  })) return;
  resetBulkApproval();
  newActionTrigger.focus();
});

cancelBulkDelegationButton.addEventListener('click', async () => {
  if (!await requestConfirmation({
    message: 'Tem certeza que deseja cancelar as delegações em lote? Os dados não salvos serão perdidos.',
    confirmLabel: 'Descartar e fechar',
  })) return;
  resetBulkDelegation();
  newActionTrigger.focus();
});

bulkTriagePanel.addEventListener('close', () => {
  if (!bulkTriagePanel.hidden) resetBulkTriage();
});

bulkSolicitationPanel.addEventListener('close', () => {
  if (!bulkSolicitationPanel.hidden) resetBulkSolicitation();
});

bulkApprovalPanel.addEventListener('close', () => {
  if (!bulkApprovalPanel.hidden) resetBulkApproval();
});

bulkDelegationPanel.addEventListener('close', () => {
  if (!bulkDelegationPanel.hidden) resetBulkDelegation();
});

bulkTriageEntitySearch.addEventListener('input', () => {
  renderBulkTriageCatalogOptions();
});

bulkTriageMaterialSearch.addEventListener('input', () => {
  renderBulkTriageCatalogOptions();
});

bulkTriageEntities.addEventListener('change', () => {
  rememberBulkTriageSelections('entities', bulkTriageEntities);
});

bulkTriageMaterials.addEventListener('change', () => {
  rememberBulkTriageSelections('materials', bulkTriageMaterials);
});

bulkSolicitationEntitySearch.addEventListener('input', () => {
  renderBulkSolicitationCatalogOptions();
});

bulkSolicitationMaterialSearch.addEventListener('input', () => {
  renderBulkSolicitationCatalogOptions();
});

bulkSolicitationEntities.addEventListener('change', () => {
  renderBulkSolicitationCatalogOptions();
});

bulkSolicitationMaterials.addEventListener('change', () => {
  renderBulkSolicitationCatalogOptions();
});

function updateBulkSolicitationDraft(event) {
  const item = event.target.closest('[data-bulk-entity-ref][data-bulk-material-ref]');
  const field = event.target.closest('[data-bulk-field]');
  if (!item || !field) return;
  const draft = getBulkSolicitationDraft(item.dataset.bulkEntityRef, item.dataset.bulkMaterialRef);
  if (field.dataset.bulkField === 'provas_visuais') draft.files = [...(field.files || [])];
  else draft[field.dataset.bulkField] = field.value;
}

bulkSolicitationMatrix.addEventListener('input', updateBulkSolicitationDraft);
bulkSolicitationMatrix.addEventListener('change', updateBulkSolicitationDraft);

bulkApprovalSolicitations.addEventListener('change', async (event) => {
  if (!event.target.matches('[data-bulk-approval-selection]')) return;
  bulkApprovalFeedback.dataset.state = 'info';
  bulkApprovalFeedback.textContent = 'Carregando itens selecionados…';
  try {
    await loadBulkApprovalDetails();
    bulkApprovalFeedback.textContent = `${bulkApprovalDetails.size} solicitação(ões) selecionada(s).`;
  } catch (error) {
    bulkApprovalFeedback.dataset.state = 'error';
    bulkApprovalFeedback.textContent = error.message || 'Não foi possível carregar os itens selecionados.';
  }
});

async function renderSession(session) {
  if (!session) {
    currentSessionUserId = null;
    currentProfile = null;
    authScreen.hidden = false;
    appShell.hidden = true;
    sessionUser.textContent = '';
    logoutButton.hidden = true;
    setAuthFormEnabled(solicitacoesConfiguradas);
    setAuthFeedback(solicitacoesConfiguradas
      ? 'Entre com uma conta aprovada no Painel de Solicitações.'
      : 'Configure a chave pública do Supabase próprio para autenticar.');
    resetCatalog();
    resetAdmin();
    resetSolicitations();
    resetSolicitationDetail();
    resetNewSolicitation();
    resetNewTriage();
    resetBulkTriage();
    resetBulkSolicitation();
    resetBulkApproval();
    resetBulkDelegation();
    setBiVisible(false);
    biSummary = null;
    resetTriageCompletion();
    setNewActionMenu(null, false);
    setMasterOnlySectionsVisible(false);
    setPageActionsLoading(false);
    return;
  }

  currentSessionUserId = session.user.id;
  authScreen.hidden = true;
  appShell.hidden = false;
  setPageActionsLoading(true);
  sessionUser.textContent = session.user.email ?? session.user.id;
  logoutButton.hidden = false;
  logoutButton.disabled = false;
  setAuthFeedback(`Sessão local autenticada: ${session.user.email ?? session.user.id}`);
  catalogStatus.textContent = 'Carregando perfil local…';

  try {
    await loadLocalProfile(session);
  } catch (error) {
    setPageActionsLoading(false);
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
    solicitacoesStorage = createSolicitacoesStorage(solicitacoesClient);
    solicitacoesTriage = createSolicitacoesTriage(solicitacoesClient);
    if (catalogGatewayConfigurado) {
      catalogGateway = createCatalogGateway(createCatalogGatewayTransport({
        url: config.catalogGatewayUrl,
        client: solicitacoesClient,
      }));
      solicitacoesWriter = createSolicitacoesWriter(solicitacoesClient);
      solicitacoesCreation = createSolicitacoesCreation({
        gateway: catalogGateway,
        writer: solicitacoesWriter,
      });
      solicitacoesBulkCreation = createSolicitacoesBulkCreation({
        gateway: catalogGateway,
        writer: solicitacoesWriter,
      });
      solicitacoesEdition = createSolicitacoesEdition({
        gateway: catalogGateway,
        writer: solicitacoesWriter,
      });
    }
    perfisAdmin = createPerfisAdmin(solicitacoesClient);
    solicitacoesApproval = createSolicitacoesApproval(solicitacoesClient);
    solicitacoesDispatch = createSolicitacoesDispatch(solicitacoesClient);
    solicitacoesFinalization = createSolicitacoesFinalization(solicitacoesClient);
    solicitacoesDelegation = createSolicitacoesDelegation(solicitacoesClient);
    const { data, error } = await solicitacoesClient.auth.getSession();
    if (error) throw error;
    await renderSession(data.session);
    solicitacoesClient.auth.onAuthStateChange((event, session) => {
      const nextUserId = sessionUserId(session);
      if (event === 'TOKEN_REFRESHED' || nextUserId === currentSessionUserId) return;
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
  const formData = new FormData(loginForm);
  setAuthFormEnabled(false);
  setAuthFeedback('Autenticando…');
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

profileAdminRows.addEventListener('click', async (event) => {
  const button = event.target.closest('[data-profile-action]');
  if (!button || !perfisAdmin) return;

  const row = button.closest('tr');
  const userId = button.dataset.userId;
  const perfil = row.querySelector('[data-role]')?.value;
  const profileActionLabels = {
    approve: 'aprovar este usuário',
    reject: 'recusar este usuário',
    block: 'bloquear este usuário',
    unblock: 'desbloquear este usuário',
  };
  if (!await requestConfirmation({
    message: `Tem certeza que deseja ${profileActionLabels[button.dataset.profileAction] || 'alterar este perfil'}?`,
    confirmLabel: button.textContent.trim(),
  })) return;
  button.disabled = true;
  setAdminFeedback('Salvando decisão…');

  try {
    if (button.dataset.profileAction === 'approve') {
      await perfisAdmin.aprovar({ userId, perfil });
    } else if (button.dataset.profileAction === 'reject') {
      await perfisAdmin.recusar({ userId });
    } else if (button.dataset.profileAction === 'block') {
      await perfisAdmin.bloquear({ userId });
    } else if (button.dataset.profileAction === 'unblock') {
      await perfisAdmin.desbloquear(userId);
    }
    await loadAdminProfiles();
  } catch (error) {
    button.disabled = false;
    setAdminFeedback(error.message || 'Não foi possível salvar a decisão.', true);
  }
});

solicitationsRows.addEventListener('click', (event) => {
  const button = event.target.closest('[data-solicitation-detail-id]');
  if (!button) return;
  void openSolicitationDetail(button.dataset.solicitationDetailId);
});

function moveProofGallery(step) {
  if (currentProofGallery.length < 2) return;
  currentProofGalleryIndex = (currentProofGalleryIndex + step + currentProofGallery.length)
    % currentProofGallery.length;
  renderProofGalleryFrame();
}

solicitationProofGalleryPrevious.addEventListener('click', () => moveProofGallery(-1));
solicitationProofGalleryNext.addEventListener('click', () => moveProofGallery(1));
solicitationProofGalleryThumbnails.addEventListener('click', (event) => {
  const button = event.target.closest('[data-proof-gallery-index]');
  if (!button) return;
  currentProofGalleryIndex = Number(button.dataset.proofGalleryIndex);
  renderProofGalleryFrame();
});

openProofZoomButton.addEventListener('click', () => {
  const proof = currentProofGallery[currentProofGalleryIndex];
  if (!proof?.signedUrl) return;
  renderProofZoom(proof);
  openModal(proofZoom);
});

closeProofZoomButton.addEventListener('click', () => {
  closeModal(proofZoom);
});

biFiltersForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  await loadBiSummary();
});

biReset.addEventListener('click', async () => {
  biFiltersForm.reset();
  await loadBiSummary();
});

reportsTrigger.addEventListener('click', () => {
  if (!biVisible) return;
  openModal(biSection);
  reportsTrigger.setAttribute('aria-expanded', 'true');
  if (!biSummary) void loadBiSummary();
});

closeBiButton.addEventListener('click', () => {
  closeModal(biSection);
});

biSection.addEventListener('close', () => {
  reportsTrigger.setAttribute('aria-expanded', 'false');
  if (!reportsTrigger.hidden) reportsTrigger.focus();
});

confirmationAccept.addEventListener('click', () => resolveConfirmation(true));
confirmationCancel.addEventListener('click', () => resolveConfirmation(false));
confirmationDialog.addEventListener('close', () => {
  if (confirmationResolver) resolveConfirmation(false);
});

biExportPdf.addEventListener('click', exportBiReport);
exportSolicitationPdfButton.addEventListener('click', exportSolicitationReport);

solicitationsFiltersForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  solicitationsFilters = {
    codigo: solicitationFilterCode.value.trim(),
    nomeInep: solicitationFilterNameInep.value.trim(),
    material: solicitationFilterMaterial.value.trim(),
    localizador: solicitationFilterLocalizador.value.trim(),
    status: solicitationFilterStatus.value,
    delegadoPara: solicitationFilterDelegatedTo.value,
  };
  solicitationsPage = 0;
  setSolicitationsFeedback('Aplicando filtros…');
  try {
    await loadSolicitations({ page: 0 });
  } catch (error) {
    showSolicitationsLoadError(error);
  }
});

solicitationFilterClear.addEventListener('click', async () => {
  solicitationsFiltersForm.reset();
  solicitationsFilters = { codigo: '', nomeInep: '', material: '', localizador: '', status: '', delegadoPara: '' };
  solicitationsPage = 0;
  setSolicitationsFeedback('Limpando filtros…');
  try {
    await loadSolicitations({ page: 0 });
  } catch (error) {
    showSolicitationsLoadError(error);
  }
});

solicitationsPrevious.addEventListener('click', async () => {
  if (solicitationsPage === 0) return;
  try {
    await loadSolicitations({ page: solicitationsPage - 1 });
  } catch (error) {
    showSolicitationsLoadError(error);
  }
});

solicitationsNext.addEventListener('click', async () => {
  const totalPages = Math.max(1, Math.ceil(solicitationsTotal / solicitationsPageSize));
  if (solicitationsPage + 1 >= totalPages) return;
  try {
    await loadSolicitations({ page: solicitationsPage + 1 });
  } catch (error) {
    showSolicitationsLoadError(error);
  }
});

async function executeSolicitationAction(action) {
  const solicitation = currentSolicitationDetail?.solicitacao;
  const items = Array.isArray(currentSolicitationDetail?.itens)
    ? currentSolicitationDetail.itens
    : [];
  if (!solicitation?.id) return;
  const actionLabels = {
    approve: 'realizar a liberação',
    dispatch: 'despachar',
    finalize: 'finalizar',
  };
  if (!await requestConfirmation({
    message: `Tem certeza que deseja ${actionLabels[action] || 'executar esta ação'} a solicitação ${solicitation.id}?`,
    confirmLabel: action === 'approve' ? 'Realizar liberação' : action === 'dispatch' ? 'Despachar' : 'Finalizar',
  })) return;

  const buttons = solicitationDetailActions.querySelectorAll('[data-detail-action]');
  for (const button of buttons) button.disabled = true;
  solicitationDetailFeedback.dataset.state = 'info';
  solicitationDetailFeedback.textContent = 'Salvando transição…';

  try {
    if (action === 'approve') {
      const decisions = items.map((item) => {
        const quantityInput = [...solicitationDetailItems.querySelectorAll('[data-approval-quantity]')]
          .find((input) => input.dataset.approvalQuantity === item.id);
        const justificationInput = [...solicitationDetailItems.querySelectorAll('[data-approval-justification]')]
          .find((input) => input.dataset.approvalJustification === item.id);
        const rawQuantity = quantityInput?.value?.trim();
        const quantity = Number(rawQuantity);
        if (!rawQuantity || !Number.isFinite(quantity) || quantity < 0) {
          throw new Error('Informe uma quantidade liberada válida para todos os itens.');
        }
        const justification = justificationInput?.value?.trim() || null;
        if (quantity > Number(item.quantidade_solicitada) && !justification) {
          throw new Error('Itens acima da quantidade solicitada exigem justificativa.');
        }
        return {
          item_id: item.id,
          quantidade_liberada: quantity,
          justificativa_liberacao: justification,
        };
      });
      const result = await solicitacoesApproval.approve({
        solicitationId: solicitation.id,
        decisions,
        observation: solicitationDetailObservation.value.trim() || null,
      });
      if (result.error) throw result.error;
    } else if (action === 'dispatch') {
      const result = await solicitacoesDispatch.dispatch({
        solicitationId: solicitation.id,
        observation: solicitationDetailObservation.value.trim() || null,
      });
      if (result.error) throw result.error;
    } else if (action === 'finalize') {
      const result = await solicitacoesFinalization.finalize({
        solicitationId: solicitation.id,
        observation: solicitationDetailObservation.value.trim() || null,
      });
      if (result.error) throw result.error;
    }

    await loadSolicitations();
    await openSolicitationDetail(solicitation.id);
  } catch (error) {
    for (const button of buttons) button.disabled = false;
    solicitationDetailFeedback.dataset.state = 'error';
    solicitationDetailFeedback.textContent = error.message || 'Não foi possível concluir a transição.';
  }
}

solicitationDetailActions.addEventListener('click', (event) => {
  const button = event.target.closest('[data-detail-action]');
  if (!button || button.hidden) return;
  if (button.dataset.detailAction === 'complete-triage') {
    openTriageCompletion(currentSolicitationDetail);
    return;
  }
  void executeSolicitationAction(button.dataset.detailAction);
});

solicitationDetailTriageAction.addEventListener('click', () => {
  if (solicitationDetailTriageAction.hidden) return;
  openTriageCompletion(currentSolicitationDetail);
});

solicitationDetailEditAction.addEventListener('click', () => {
  void openEditSolicitation(currentSolicitationDetail);
});

closeSolicitationDetail.addEventListener('click', () => {
  resetSolicitationDetail();
});

openTimelineDetailButton.addEventListener('click', () => {
  if (!currentSolicitationDetail) return;
  renderSolicitationTimelineDetails(currentSolicitationDetail);
  openModal(timelineDetail);
});

closeTimelineDetailButton.addEventListener('click', () => {
  closeModal(timelineDetail);
});

cancelTriageCompletionButton.addEventListener('click', async () => {
  if (!await requestConfirmation({
    message: 'Tem certeza que deseja cancelar a execução da triagem? Os dados não salvos serão perdidos.',
    confirmLabel: 'Descartar e fechar',
  })) return;
  resetTriageCompletion();
});

solicitationDetail.addEventListener('close', () => {
  if (!solicitationDetail.hidden) resetSolicitationDetail();
});

newSolicitationPanel.addEventListener('close', () => {
  if (!newSolicitationPanel.hidden) closeNewSolicitationForm();
});

newTriagePanel.addEventListener('close', () => {
  if (!newTriagePanel.hidden) closeNewTriageForm();
});

triageCompletionPanel.addEventListener('close', () => {
  if (!triageCompletionPanel.hidden) resetTriageCompletion();
});

triageCompletionForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const detail = currentTriageCompletion;
  const solicitation = detail?.solicitacao;
  if (!detail || !solicitation?.id || !solicitacoesTriage) return;
  if (!await requestConfirmation({
    message: `Tem certeza que deseja enviar a solicitação ${solicitation.id} para análise?`,
    confirmLabel: 'Enviar para análise',
  })) return;

  triageCompletionSubmit.disabled = true;
  triageCompletionFeedback.dataset.state = 'info';
  triageCompletionFeedback.textContent = 'Validando triagem…';
  let uploadedPaths = [];
  let persisted = false;
  let proofsAttached = false;
  try {
    const itemDrafts = [...triageCompletionItems.querySelectorAll('[data-triage-completion-item]')].map((item) => ({
      item,
      itemId: item.dataset.triageCompletionItem,
      files: [...(item.querySelector('[data-triage-completion-proof]')?.files || [])],
    }));
    const itens = itemDrafts.map(({ item, itemId }) => ({
      itemId,
      materialRef: item.querySelector('[data-triage-completion-material-ref]').dataset.triageCompletionMaterialRef,
      quantidadeSolicitada: item.querySelector('[data-triage-completion-field="quantidade_solicitada"]').value,
      prioridade: item.querySelector('[data-triage-completion-field="prioridade"]').value,
      motivoSolicitacao: item.querySelector('[data-triage-completion-field="motivo_solicitacao"]').value,
      ambiente: item.querySelector('[data-triage-completion-field="ambiente"]').value,
      localizadorValor: item.querySelector('[data-triage-completion-field="localizador_valor"]').value,
      observacaoMaterial: item.querySelector('[data-triage-completion-field="observacao_material"]').value,
      provasVisuais: [],
    }));
    const input = {
      solicitacaoId: solicitation.id,
      entidadeRef: solicitation.entidade_ref,
      localizadorOrigem: triageCompletionOrigin.value,
      itens,
    };
    const payload = validarSolicitacaoCompleta(input);
    if (catalogGateway) {
      const materials = await Promise.all(payload.itens.map((item) => catalogGateway.getMaterial(item.material_ref)));
      if (materials.some((material) => !material)) {
        throw new Error('Um ou mais Materiais não foram encontrados no cadastro canônico.');
      }
    }
    if (itemDrafts.some(({ files }) => files.length)) {
      if (!solicitacoesStorage) throw new Error('O Storage de provas visuais ainda não está configurado.');
      const uploaded = await solicitacoesStorage.uploadProofs({
        userId: currentSessionUserId,
        solicitationId: solicitation.id,
        items: itemDrafts.map(({ itemId, files }) => ({ itemId, files })),
      });
      uploadedPaths = uploaded.paths;
      for (const item of payload.itens) item.provas_visuais = uploaded.proofsByItem[item.item_id] || [];
    }
    const result = await solicitacoesTriage.complete({
      solicitationId: solicitation.id,
      payload,
      observation: triageCompletionObservation.value.trim() || null,
    });
    if (result?.error) throw result.error;
    persisted = true;
    await loadSolicitations({ page: 0 });
    resetTriageCompletion();
    resetSolicitationDetail();
    await openSolicitationDetail(solicitation.id);
  } catch (error) {
    if (!persisted && uploadedPaths.length && solicitacoesStorage) {
      try {
        await solicitacoesStorage.remove(uploadedPaths);
      } catch {
        // Preserve the original error; an orphan cleanup can be retried by an administrator.
      }
    }
    triageCompletionFeedback.dataset.state = 'error';
    triageCompletionFeedback.textContent = error.message || 'Não foi possível executar a triagem.';
  } finally {
    triageCompletionSubmit.disabled = false;
  }
});

bulkDelegationForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!solicitacoesDelegation) return;
  const solicitationIds = [...bulkDelegationSolicitations.querySelectorAll('[data-bulk-delegation-selection]:checked')]
    .map((input) => input.value);
  if (!solicitationIds.length) {
    bulkDelegationFeedback.dataset.state = 'error';
    bulkDelegationFeedback.textContent = 'Selecione ao menos uma solicitação.';
    return;
  }
  if (!bulkDelegationTarget.value) {
    bulkDelegationFeedback.dataset.state = 'error';
    bulkDelegationFeedback.textContent = 'Selecione o usuário N2 de destino.';
    return;
  }
  if (!await requestConfirmation({
    message: `Tem certeza que deseja delegar ${solicitationIds.length} solicitação(ões) para o usuário selecionado?`,
    confirmLabel: 'Delegar solicitações',
  })) return;
  bulkDelegationSubmit.disabled = true;
  bulkDelegationFeedback.dataset.state = 'info';
  bulkDelegationFeedback.textContent = 'Gravando delegações…';
  try {
    const result = await solicitacoesDelegation.delegate({
      solicitationIds,
      delegatedTo: bulkDelegationTarget.value,
    });
    if (result?.error) throw result.error;
    await loadSolicitations({ page: 0 });
    resetBulkDelegation();
    newActionTrigger.focus();
  } catch (error) {
    bulkDelegationSubmit.disabled = false;
    bulkDelegationFeedback.dataset.state = 'error';
    bulkDelegationFeedback.textContent = error.message || 'Não foi possível gravar as delegações.';
  }
});

bulkApprovalForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!solicitacoesApproval) return;
  if (!bulkApprovalDetails.size) {
    bulkApprovalFeedback.dataset.state = 'error';
    bulkApprovalFeedback.textContent = 'Selecione ao menos uma solicitação.';
    return;
  }
  if (!await requestConfirmation({
    message: `Tem certeza que deseja realizar a liberação de ${bulkApprovalDetails.size} solicitação(ões)?`,
    confirmLabel: 'Realizar liberações',
  })) return;
  bulkApprovalSubmit.disabled = true;
  bulkApprovalFeedback.dataset.state = 'info';
  bulkApprovalFeedback.textContent = 'Validando liberações…';
  try {
    const requests = [...bulkApprovalDetails.values()].map((detail) => ({
      solicitationId: detail.solicitacao.id,
      decisions: (detail.itens || []).map((item) => {
        const quantity = bulkApprovalItems.querySelector(`[data-bulk-approval-quantity="${item.id}"]`);
        const justification = bulkApprovalItems.querySelector(`[data-bulk-approval-justification="${item.id}"]`);
        const rawQuantity = quantity?.value?.trim();
        const numericQuantity = Number(rawQuantity);
        if (!rawQuantity || !Number.isFinite(numericQuantity) || numericQuantity < 0) {
          throw new Error(`Informe uma quantidade liberada válida para o item ${item.materialDisplay || item.material_ref}.`);
        }
        const text = justification?.value?.trim() || null;
        if (numericQuantity > Number(item.quantidade_solicitada) && !text) {
          throw new Error(`O item ${item.materialDisplay || item.material_ref} exige justificativa por exceder a quantidade solicitada.`);
        }
        return {
          item_id: item.id,
          quantidade_liberada: numericQuantity,
          justificativa_liberacao: text,
        };
      }),
    }));
    const result = await solicitacoesApproval.approveBulk({
      requests,
      observation: bulkApprovalObservation.value.trim() || null,
    });
    if (result?.error) throw result.error;
    await loadSolicitations({ page: 0 });
    resetBulkApproval();
    newActionTrigger.focus();
  } catch (error) {
    bulkApprovalSubmit.disabled = false;
    bulkApprovalFeedback.dataset.state = 'error';
    bulkApprovalFeedback.textContent = error.message || 'Não foi possível realizar as liberações em lote.';
  }
});

bulkSolicitationForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!solicitacoesBulkCreation) return;
  const entityRefs = [...bulkSolicitationSelections.entities];
  const materialRefs = [...bulkSolicitationSelections.materials];
  if (!entityRefs.length || !materialRefs.length) {
    bulkSolicitationFeedback.dataset.state = 'error';
    bulkSolicitationFeedback.textContent = 'Selecione ao menos uma Entidade e um Material.';
    return;
  }

  const entidades = entityRefs.map((entityRef) => ({
    entidadeRef: entityRef,
    itens: materialRefs.map((materialRef) => {
      const draft = getBulkSolicitationDraft(entityRef, materialRef);
      return {
        itemId: draft.itemId,
        materialRef,
        quantidadeSolicitada: draft.quantidade_solicitada,
        prioridade: draft.prioridade,
        motivoSolicitacao: draft.motivo_solicitacao,
        ambiente: draft.ambiente,
        localizadorValor: draft.localizador_valor,
        observacaoMaterial: draft.observacao_material,
        provasVisuais: [],
      };
    }),
  }));
  const filesByEntity = new Map(entityRefs.map((entityRef) => [
    entityRef,
    materialRefs.map((materialRef) => {
      const draft = getBulkSolicitationDraft(entityRef, materialRef);
      return { itemId: draft.itemId, materialRef, files: draft.files };
    }).filter(({ files }) => files.length),
  ]));
  if ([...filesByEntity.values()].some((items) => items.length) && !solicitacoesStorage) {
    bulkSolicitationFeedback.dataset.state = 'error';
    bulkSolicitationFeedback.textContent = 'O Storage de provas visuais ainda não está configurado.';
    return;
  }

  if (!await requestConfirmation({
    message: `Tem certeza que deseja abrir ${entityRefs.length} solicitação(ões) em lote?`,
    confirmLabel: 'Abrir solicitações',
  })) return;
  bulkSolicitationSubmit.disabled = true;
  bulkSolicitationFeedback.dataset.state = 'info';
  bulkSolicitationFeedback.textContent = 'Validando e abrindo solicitações…';
  const uploadedPaths = [];
  try {
    const result = await solicitacoesBulkCreation.create({
      localizadorOrigem: bulkSolicitationOrigin.value,
      observacaoN1: bulkSolicitationObservation.value,
      entidades,
    });
    if (result?.error) throw result.error;
    const created = result?.data?.solicitacoes || [];
    for (const [index, entityRef] of entityRefs.entries()) {
      const createdSolicitation = created[index];
      const solicitationId = createdSolicitation?.solicitacao?.id;
      const files = filesByEntity.get(entityRef) || [];
      if (!solicitationId || !files.length) continue;
      const uploadItems = files.map((fileItem) => {
        const persistedItem = createdSolicitation.itens?.find(
          (item) => item.material_ref === fileItem.materialRef,
        );
        return { itemId: persistedItem?.id || fileItem.itemId, files: fileItem.files };
      });
      if (uploadItems.some(({ itemId }) => !itemId)) {
        throw new Error('Não foi possível resolver os itens criados para anexar as provas visuais.');
      }
      const uploaded = await solicitacoesStorage.uploadProofs({
        userId: currentSessionUserId,
        solicitationId,
        items: uploadItems,
      });
      uploadedPaths.push(...uploaded.paths);
      const attachResult = await solicitacoesWriter.attachProofs({
        solicitationId,
        items: Object.entries(uploaded.proofsByItem).map(([itemId, proofs]) => ({
          item_id: itemId,
          provas_visuais: proofs,
        })),
      });
      if (attachResult?.error) throw attachResult.error;
    }
    bulkSolicitationFeedback.textContent = `${entityRefs.length} solicitação(ões) aberta(s) com sucesso.`;
    await loadSolicitations({ page: 0 });
    resetBulkSolicitation();
    newActionTrigger.focus();
  } catch (error) {
    if (uploadedPaths.length && solicitacoesStorage) {
      try {
        await solicitacoesStorage.remove(uploadedPaths);
      } catch {
        // Preserve the original error; cleanup can be retried manually.
      }
    }
    bulkSolicitationSubmit.disabled = false;
    bulkSolicitationFeedback.dataset.state = 'error';
    bulkSolicitationFeedback.textContent = error.message || 'Não foi possível abrir as solicitações em lote.';
  }
});

bulkTriageForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!solicitacoesTriage) return;
  const entityRefs = [...bulkTriageEntities.selectedOptions].map((option) => option.value);
  const materialRefs = [...bulkTriageMaterials.selectedOptions].map((option) => option.value);
  if (!entityRefs.length || !materialRefs.length) {
    bulkTriageFeedback.dataset.state = 'error';
    bulkTriageFeedback.textContent = 'Selecione ao menos uma Entidade e um Material.';
    return;
  }
  if (!await requestConfirmation({
    message: `Tem certeza que deseja abrir ${entityRefs.length} triagem(ns) em lote?`,
    confirmLabel: 'Abrir triagens',
  })) return;
  bulkTriageSubmit.disabled = true;
  bulkTriageFeedback.dataset.state = 'info';
  bulkTriageFeedback.textContent = 'Abrindo triagens…';
  try {
    const result = await solicitacoesTriage.createBulk({ entityRefs, materialRefs });
    if (result?.error) throw result.error;
    const total = result?.data?.total || entityRefs.length;
    bulkTriageFeedback.textContent = `${total} triagem(ns) aberta(s) com sucesso.`;
    await loadSolicitations({ page: 0 });
    resetBulkTriage();
    newActionTrigger.focus();
  } catch (error) {
    bulkTriageSubmit.disabled = false;
    bulkTriageFeedback.dataset.state = 'error';
    bulkTriageFeedback.textContent = error.message || 'Não foi possível abrir as triagens em lote.';
  }
});

newTriageForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!solicitacoesTriage || !catalogGateway) {
    newTriageFeedback.dataset.state = 'error';
    newTriageFeedback.textContent = 'O gateway de catálogos ainda não está disponível.';
    return;
  }
  newTriageSubmit.disabled = true;
  newTriageFeedback.dataset.state = 'info';
  newTriageFeedback.textContent = 'Validando triagem…';
  try {
    const entidadeRef = triageEntityRef.value.trim();
    if (!entidadeRef) throw new Error('Selecione uma Entidade válida do cadastro canônico.');
    const itemRefs = [...triageItems.querySelectorAll('[data-triage-item]')].map((item) => (
      item.querySelector('[data-triage-material-ref]').value.trim()
    ));
    if (!itemRefs.length || itemRefs.some((value) => !value)) {
      throw new Error('Selecione um Material válido para cada item da triagem.');
    }
    if (!await requestConfirmation({
      message: `Tem certeza que deseja abrir uma nova triagem para a entidade selecionada com ${itemRefs.length} material(is)?`,
      confirmLabel: 'Abrir triagem',
    })) return;
    if (!await catalogGateway.getEntity(entidadeRef)) {
      throw new Error('A Entidade não foi encontrada no cadastro canônico.');
    }
    const materials = await Promise.all(itemRefs.map((value) => catalogGateway.getMaterial(value)));
    if (materials.some((material) => !material)) {
      throw new Error('Um ou mais Materiais não foram encontrados no cadastro canônico.');
    }
    const result = await solicitacoesTriage.create({
      entidade_ref: entidadeRef,
      itens: itemRefs.map((material_ref) => ({ material_ref })),
    });
    if (result?.error) throw result.error;
    await loadSolicitations({ page: 0 });
    closeNewTriageForm();
    newTriageTrigger.focus();
  } catch (error) {
    newTriageFeedback.dataset.state = 'error';
    newTriageFeedback.textContent = error.message || 'Não foi possível criar a triagem.';
  } finally {
    newTriageSubmit.disabled = false;
  }
});

newSolicitationForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const isEditing = Boolean(editingSolicitation);
  if ((!isEditing && !solicitacoesCreation) || (isEditing && !solicitacoesEdition)) {
    newSolicitationFeedback.dataset.state = 'error';
    newSolicitationFeedback.textContent = 'O gateway de catálogos ainda não está disponível.';
    return;
  }
  const submitButton = newSolicitationSubmit;
  submitButton.disabled = true;
  const formData = new FormData(newSolicitationForm);
  const localizadorOrigem = String(formData.get('localizador_origem') || '').trim();
  const solicitationBeingEdited = editingSolicitation;
  let uploadedPaths = [];
  let persisted = false;
  let proofsAttached = false;
  try {
    if (!await requestConfirmation({
      message: isEditing
        ? `Tem certeza que deseja confirmar a edição da solicitação ${solicitationBeingEdited.id}?`
        : 'Tem certeza que deseja abrir esta nova solicitação?',
      confirmLabel: isEditing ? 'Confirmar edição' : 'Abrir solicitação',
    })) return;
    setNewSolicitationLoading(true);
    if (typeof globalThis.crypto?.randomUUID !== 'function') {
      throw new Error('O navegador não oferece UUID seguro para o upload.');
    }
    const itemDrafts = [...solicitationItems.querySelectorAll('[data-solicitation-item]')].map((item) => ({
      item,
      itemId: isEditing && item.dataset.itemId ? item.dataset.itemId : globalThis.crypto.randomUUID(),
      files: [...(item.querySelector('[data-item-visual-proof]')?.files || [])],
    }));
    const itens = itemDrafts.map(({ item, itemId }) => ({
      itemId,
      materialRef: item.querySelector('[data-item-material-ref]').value,
      quantidadeSolicitada: item.querySelector('[data-item-field="quantidade_solicitada"]').value,
      prioridade: item.querySelector('[data-item-field="prioridade"]').value,
      motivoSolicitacao: item.querySelector('[data-item-field="motivo_solicitacao"]').value,
      ambiente: item.querySelector('[data-item-field="ambiente"]').value,
      localizadorValor: item.querySelector('[data-item-field="localizador_valor"]').value,
      observacaoMaterial: item.querySelector('[data-item-field="observacao_material"]').value,
      provasVisuais: isEditing ? (editingExistingProofs.get(itemId) || []) : [],
    }));
    const input = {
      status: solicitationBeingEdited?.status || 'NOVA',
      solicitacaoId: solicitationBeingEdited?.id,
      entidadeRef: formData.get('entidade_ref'),
      localizadorOrigem,
      observacaoN1: formData.get('observacao_n1'),
      itens,
    };
    if (isEditing) {
      const fresh = await solicitacoesReader.getSolicitationDetail(solicitationBeingEdited.id);
      if (fresh?.error) throw fresh.error;
      const freshStatus = fresh?.data?.solicitacao?.status;
      if (freshStatus !== solicitationBeingEdited.status) {
        throw new Error('A solicitação foi aprovada ou avançou de status por outro usuário. Recarregue o detalhe antes de editar.');
      }
      if (itemDrafts.some(({ files }) => files.length)) {
        if (!solicitacoesStorage) throw new Error('O Storage de provas visuais ainda não está configurado.');
        const uploaded = await solicitacoesStorage.uploadProofs({
          userId: currentSessionUserId,
          solicitationId: solicitationBeingEdited.id,
          items: itemDrafts.map(({ itemId, files }) => ({ itemId, files })),
        });
        uploadedPaths = uploaded.paths;
        for (const item of itens) {
          item.provasVisuais = [
            ...item.provasVisuais,
            ...(uploaded.proofsByItem[item.itemId] || []),
          ];
        }
      }
      const payload = validarSolicitacaoEdicao(input);
      const result = await solicitacoesEdition.update({
        solicitationId: solicitationBeingEdited.id,
        payload: input,
        expectedStatus: solicitationBeingEdited.status,
      });
      if (result?.error) throw result.error;
      persisted = true;
      newSolicitationFeedback.dataset.state = 'info';
      newSolicitationFeedback.textContent = `Solicitação ${solicitationBeingEdited.id} atualizada com sucesso.`;
      await loadSolicitations();
      closeNewSolicitationForm();
      resetSolicitationDetail();
      await openSolicitationDetail(solicitationBeingEdited.id);
      return;
    }

    const payload = validarSolicitacaoCompleta(input);
    const result = await solicitacoesCreation.create(input);
    if (result?.error) throw result.error;
    const resultSolicitationId = result?.data?.solicitacao?.id;
    if (!/^[1-9]\d*$/.test(String(resultSolicitationId ?? '').trim())) {
      throw new Error('O banco ainda não está usando o ID incremental. Aplique a migration 20261210130000_ps_id_incremental_legado.sql e tente novamente.');
    }
    persisted = true;
    if (itemDrafts.some(({ files }) => files.length)) {
      if (!solicitacoesStorage || !solicitacoesWriter) {
        throw new Error('O Storage de provas visuais ainda não está configurado.');
      }
      const uploaded = await solicitacoesStorage.uploadProofs({
        userId: currentSessionUserId,
        solicitationId: resultSolicitationId,
        items: itemDrafts.map(({ itemId, files }) => ({ itemId, files })),
      });
      uploadedPaths = uploaded.paths;
      const attachResult = await solicitacoesWriter.attachProofs({
        solicitationId: resultSolicitationId,
        items: Object.entries(uploaded.proofsByItem).map(([itemId, proofs]) => ({
          item_id: itemId,
          provas_visuais: proofs,
        })),
      });
      if (attachResult?.error) throw attachResult.error;
      proofsAttached = true;
    }
    newSolicitationFeedback.dataset.state = 'info';
    newSolicitationFeedback.textContent = resultSolicitationId
      ? `Solicitação ${resultSolicitationId} criada com sucesso.`
      : `Solicitação criada com sucesso (${payload.itens.length} item(ns)).`;
    await loadSolicitations({ page: 0 });
    closeNewSolicitationForm();
    newSolicitationTrigger.focus();
  } catch (error) {
    if (uploadedPaths.length && !proofsAttached && solicitacoesStorage) {
      try {
        await solicitacoesStorage.remove(uploadedPaths);
      } catch {
        // Preserve the original error; an orphan cleanup can be retried by an administrator.
      }
    }
    setNewSolicitationLoading(false);
    newSolicitationFeedback.dataset.state = 'error';
    newSolicitationFeedback.textContent = error.message || 'Não foi possível criar a solicitação.';
  } finally {
    submitButton.disabled = false;
  }
});

void bootAuth();
