// Tipos y reglas del dominio administrativo (M08)

export { COHORT_STATUS } from './types/cohortStatus.js';

export { validateCohortForm } from './services/cohortValidation.js';

// Páginas

export { IndividualPermissionsPage } from './pages/IndividualPermissionsPage/index.js';

export { AccessModeCard } from './components/AccessModeCard/index.js';

export { CohortListPage } from './pages/CohortListPage/index.js';

export { CohortFormPage } from './pages/CohortFormPage/index.js';

export { CohortDetailPage } from './pages/CohortDetailPage/index.js';

export { AuditLogPage } from './pages/AuditLogPage/index.js';

export { ParticipantTrackingPage } from './pages/ParticipantTrackingPage/index.js';

export { ParticipantTrackingProfilePage } from './pages/ParticipantTrackingProfilePage/index.js';

export { CohortAggregatePage } from './pages/CohortAggregatePage/index.js';

export { CohortNarrativePage } from './pages/CohortNarrativePage/index.js';

export { CohortNotificationsPage } from './pages/CohortNotificationsPage/index.js';

export { CohortEvolutionPage } from './pages/CohortEvolutionPage/index.js';

// Trazabilidad administrativa de sesiones del chat (RF-38, M03 → M08).

export { ParticipantSessionsPage } from './pages/ParticipantSessionsPage/index.js';

export { SessionTraceabilityPage } from './pages/SessionTraceabilityPage/index.js';

// Consulta administrativa seudonimizada y auditada del diario (RF-48, RF-52).
export { ParticipantDiaryPage } from './pages/ParticipantDiaryPage/index.js';

// Parámetros globales de seguimiento (RF-79, RF-136).
export { ThresholdSettingsPage } from './pages/ThresholdSettingsPage/index.js';

// Bandeja de alertas pendientes y su atención (RF-146, RF-147).
export { PendingAlertsPage } from './pages/PendingAlertsPage/index.js';

// Panel principal de la cohorte activa (RF-140), montado en la pantalla
// de aterrizaje administrativa por app/router.

export { CohortDashboard } from './components/CohortDashboard/index.js';
