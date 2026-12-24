import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AdminLayout } from '@/app/layouts/AdminLayout/index.js';
import { ProtectedLayout } from '@/app/layouts/ProtectedLayout/index.js';
import { StudentLayout } from '@/app/layouts/StudentLayout/index.js';
import { NotificationNavigationListener } from '@/app/pwa/NotificationNavigationListener.jsx';
import { RegistrationLayout } from '@/app/layouts/RegistrationLayout/index.js';
import {
  ChatConversationPage,
  ChatEntryPage,
  ChatOfflineDemoPage,
  ChatOfflinePage,
  GroupTreeDetailPage,
  GroupTreesPage,
  SosFlowsPage,
  TaxonomyVariablesPage,
  ProgramModalityScreen,
  PersonalizedTreesScreen,
  SosInterventionPage,
} from '@/features/chat/index.js';
import {
  DiaryHistoryPage,
  NewDiaryEntryPage,
} from '@/features/diario/index.js';
import {
  AchievementsPage,
  ConsumptionFrequencyPage,
  IndicatorHistoryPage,
  ProgressSummaryPage,
} from '@/features/seguimiento/index.js';
import {
  BaselinePage,
  ConsentPage,
  CreateAccountPage,
  LoginPage,
  PsychologyHomePage,
  RecoverRequestPage,
  RecoverResetPage,
  ReconsentPage,
  RegistrationCompletedPage,
  ReviewPage,
  SplashPage,
  StudentHomePage,
  USER_ROLE,
} from '@/features/users/index.js';

import {
  AssignedScheduleSummary,
  CurrentContentAccessCard,
  AdministrativePauseHistoryPage,
  AssociateContentPage,
  ContentFormPage,
  ContentManagementPage,
  ContentResourcesPage,
  CreateAdministrativePausePage,
  CreateSchedulePage,
  CreateTemporalUnitPage,
  ParticipantProgressPage,
  ScheduleManagementPage,
  TemporalUnitDetailPage,
  UnitHistoryPage,
  CurrentContentPage,
  TemporalInformationPage,
  SchedulePanelPage,
} from '@/features/cronograma/index.js';

import {
  BrisaHistoryPage,
  NarrativeHistoryPage,
  ParticipantNarrativeLink,
} from '@/features/gamificacion/index.js';
import {
  AuditLogPage,
  CohortDetailPage,
  CohortFormPage,
  CohortListPage,
  ParticipantTrackingPage,
  ParticipantTrackingProfilePage,
  CohortAggregatePage,
  CohortNarrativePage,
  CohortNotificationsPage,
  CohortDashboard,
  CohortEvolutionPage,
  ParticipantSessionsPage,
  SessionTraceabilityPage,
  PendingAlertsPage,
  ParticipantDiaryPage,
  IndividualPermissionsPage,
  ThresholdSettingsPage,
} from '@/features/administracion/index.js';
import {
  NotificationContentPage,
  NotificationPreferencePage,
} from '@/features/notifications/index.js';

import { TeamSettings } from './TeamSettings.jsx';
import { LandingRoute } from './LandingRoute.jsx';
import { RequireAuth } from './RequireAuth.jsx';
import { RoleHomeRedirect } from './RoleHomeRedirect.jsx';


// Roles del área administrativa: el backend acepta a ambos en sus rutas /admin (FE-336b).
const ADMIN_AREA_ROLES = Object.freeze([
  USER_ROLE.ADMINISTRATIVO,
  USER_ROLE.COORDINADOR_PSI,
]);

export function AppRouter() {
  return (
    <BrowserRouter>
      {/* El toque de una notificación se atiende en cualquier pantalla, login incluido. */}
      <NotificationNavigationListener />

      <Routes>
        {/* Landing pública (con sesión activa ofrece «Ir a mi espacio»). */}
        <Route
          path="/"
          element={<LandingRoute />}
        />

        {/* Pantalla de bienvenida de la PWA, antes en «/». */}
        <Route
          path="/splash"
          element={<SplashPage />}
        />

        <Route
          path="/login"
          element={<LoginPage />}
        />

        <Route
          path="/recuperar"
          element={<RecoverRequestPage />}
        />

        <Route
          path="/recuperar/nueva"
          element={<RecoverResetPage />}
        />

        <Route
          path="/registro"
          element={<RegistrationLayout />}
        >
          <Route
            index
            element={
              <Navigate
                to="cuenta"
                replace
              />
            }
          />

          <Route
            path="cuenta"
            element={<CreateAccountPage />}
          />

          <Route
            path="consentimiento"
            element={<ConsentPage />}
          />

          <Route
            path="linea-base"
            element={<BaselinePage />}
          />

          <Route
            path="revision"
            element={<ReviewPage />}
          />

          <Route
            path="reconsentimiento"
            element={<ReconsentPage />}
          />

          <Route
            path="completado"
            element={<RegistrationCompletedPage />}
          />
        </Route>

        <Route
          path="/app"
          element={<RequireAuth />}
        >
          <Route element={<ProtectedLayout />}>
            <Route
              index
              element={<RoleHomeRedirect />}
            />

            <Route
              element={
                <RequireAuth
                  allowedRoles={[
                    USER_ROLE.ESTUDIANTE,
                  ]}
                />
              }
            >
              <Route element={<StudentLayout />}>
                <Route
                  path="estudiante"
                  element={
                    <StudentHomePage
                      scheduleSummary={<AssignedScheduleSummary />}
                      currentContent={<CurrentContentAccessCard variant="compact" />}
                    />
                  }
                />

                <Route
                  path="estudiante/cronograma/contenido-vigente"
                  element={<CurrentContentPage />}
                />

                <Route
                  path="estudiante/chat"
                  element={<ChatEntryPage />}
                />

                <Route
                  path="estudiante/chat/sesion/:idSesion"
                  element={<ChatConversationPage />}
                />

                {/* RF-34: conversación con el paquete guardado en el dispositivo. */}
                <Route
                  path="estudiante/chat/sin-conexion/:idSesion"
                  element={<ChatOfflinePage />}
                />

                {/* Demostración sin conexión: solo opera en desarrollo. */}
                <Route
                  path="estudiante/chat/demo-sin-conexion"
                  element={<ChatOfflineDemoPage />}
                />

                {/* RF-43: intervención SOS «Tengo ganas de vapear». */}
                <Route
                  path="estudiante/sos"
                  element={<SosInterventionPage />}
                />

                {/* RF-96: interruptor de notificaciones de la cuenta del estudiante. */}
                <Route
                  path="estudiante/notificaciones"
                  element={<NotificationPreferencePage />}
                />

                {/* RF-47: historial del diario; destino de la tarjeta «Diario» del inicio.
                    Sin guarda de consentimiento: el titular siempre lee lo suyo (RF-52). */}
                <Route
                  path="estudiante/diario"
                  element={<DiaryHistoryPage />}
                />

                {/* RF-40: nueva entrada del diario. Se entra desde el historial. */}
                <Route
                  path="estudiante/diario/nueva"
                  element={<NewDiaryEntryPage />}
                />

                {/* RF-73 y RF-81: «Mi progreso», entrada del módulo; destino de la
                    tarjeta «Progreso» del inicio y de la navegación. */}
                <Route
                  path="estudiante/progreso"
                  element={<ProgressSummaryPage />}
                />

                {/* RF-57 y RF-58: frecuencia y tendencia de consumo; se entra desde «Mi progreso». */}
                <Route
                  path="estudiante/progreso/frecuencia"
                  element={<ConsumptionFrequencyPage />}
                />

                {/* RF-72: «Mis logros»; se entra desde «Mi progreso». */}
                <Route
                  path="estudiante/progreso/logros"
                  element={<AchievementsPage />}
                />

                {/* RF-71 y RF-76: histórico de indicadores por unidad; se entra desde
                    «Mi progreso». Distinto de «Histórico de consumo» (sección de la frecuencia). */}
                <Route
                  path="estudiante/progreso/historico"
                  element={<IndicatorHistoryPage />}
                />
              </Route>
            </Route>

            <Route
              element={
                <RequireAuth
                  allowedRoles={ADMIN_AREA_ROLES}
                />
              }
            >
              <Route element={<AdminLayout />}>
              <Route
                path="administrativo"
                element={
                  <PsychologyHomePage
                    cohortDashboard={<CohortDashboard />}
                    settingsExtra={<TeamSettings />}
                  />
                }
              />

              <Route
                element={
                  <RequireAuth allowedRoles={[USER_ROLE.COORDINADOR_PSI]} />
                }
              >
                <Route
                  path="administrativo/permisos-individuales"
                  element={<IndividualPermissionsPage />}
                />
              </Route>

              <Route
                path="administrativo/cronograma"
                element={<ScheduleManagementPage />}
              />

              <Route
                path="administrativo/cronograma/crear"
                element={<CreateSchedulePage />}
              />


              <Route
                path="administrativo/cronograma/nueva"
                element={<CreateTemporalUnitPage />}
              />

              <Route
                path="administrativo/cronograma/pausas"
                element={<AdministrativePauseHistoryPage />}
              />

              <Route
                path="administrativo/cronograma/pausas/nueva"
                element={
                  <CreateAdministrativePausePage />
                }
              />

              <Route
                path="administrativo/cronograma/progreso"
                element={<ParticipantProgressPage />}
              />

              <Route
                path="administrativo/cronograma/progreso/:participantId/informacion-temporal"
                element={<TemporalInformationPage />}
              />

              <Route
                path="administrativo/cronograma/contenidos"
                element={<ContentManagementPage />}
              />

              <Route
                path="administrativo/cronograma/contenidos/nuevo"
                element={<ContentFormPage />}
              />

              <Route
                path="administrativo/cronograma/contenidos/:contentId/editar"
                element={
                  <ContentFormPage mode="edit" />
                }
              />

              <Route
                path="administrativo/cronograma/contenidos/:contentId/recursos"
                element={<ContentResourcesPage />}
              />

              <Route
                path="administrativo/cronograma/:scheduleId/unidades/:unitId/contenido"
                element={<AssociateContentPage />}
              />

              <Route
                path="administrativo/cronograma/:scheduleId/unidades/:unitId/historia"
                element={<UnitHistoryPage />}
              />

              <Route
                path="administrativo/cronograma/:scheduleId/unidades/:unitId"
                element={<TemporalUnitDetailPage />}
              />

              <Route
                path="administrativo/cronograma/:idSchedule/panel"
                element={<SchedulePanelPage />}
              />

              <Route
                path="administrativo/cronograma/:idSchedule/crear-unidad"
                element={<CreateTemporalUnitPage />}
              />

              <Route
                path="administrativo/cohortes"
                element={<CohortListPage />}
              />

              <Route
                path="administrativo/cohortes/nueva"
                element={<CohortFormPage />}
              />

              <Route
                path="administrativo/cohortes/:idCohorte"
                element={<CohortDetailPage />}
              />

              <Route
                path="administrativo/cohortes/:idCohorte/seguimiento"
                element={<ParticipantTrackingPage />}
              />

              <Route
                path="administrativo/cohortes/:idCohorte/seguimiento/:codigoParticipante"
                element={
                  <ParticipantTrackingProfilePage
                    renderNarrativeLink={(props) => <ParticipantNarrativeLink {...props} />}
                  />
                }
              />

              <Route
                path="administrativo/cohortes/:idCohorte/vista-agregada"
                element={<CohortAggregatePage />}
              />

              <Route
                path="administrativo/cohortes/:idCohorte/vista-narrativa"
                element={<CohortNarrativePage />}
              />

              <Route
                path="administrativo/cohortes/:idCohorte/vista-notificaciones"
                element={<CohortNotificationsPage />}
              />

              <Route
                path="administrativo/cohortes/:idCohorte/evolucion"
                element={<CohortEvolutionPage />}
              />

              {/* RF-146 / RF-147: alertas pendientes de la cohorte y su atención. */}
              <Route
                path="administrativo/cohortes/:idCohorte/alertas/pendientes"
                element={<PendingAlertsPage />}
              />

              <Route
                path="administrativo/cohortes/:idCohorte/editar"
                element={<CohortFormPage mode="edit" />}
              />

              <Route
                path="administrativo/notificaciones"
                element={<NotificationContentPage />}
              />

              <Route
                path="administrativo/auditoria"
                element={<AuditLogPage />}
              />

              {/* RF-79 y RF-136: parámetros globales de seguimiento (PATCH con control optimista). */}
              <Route
                path="administrativo/configuracion/umbrales"
                element={<ThresholdSettingsPage />}
              />

              <Route
                path="administrativo/chat/modalidad"
                element={<ProgramModalityScreen />}
              />

              <Route
                path="administrativo/chat/grupal"
                element={<GroupTreesPage />}
              />

              <Route
                path="administrativo/chat/grupal/:flowId"
                element={<GroupTreeDetailPage />}
              />

              {/* RF-43: flujo del botón SOS; el árbol usa el mismo editor. */}
              <Route
                path="administrativo/chat/sos"
                element={<SosFlowsPage />}
              />

              <Route
                path="administrativo/chat/sos/:flowId"
                element={<GroupTreeDetailPage />}
              />

              <Route
                path="administrativo/chat/arboles"
                element={<PersonalizedTreesScreen />}
              />

              <Route
                path="administrativo/chat/variables"
                element={<TaxonomyVariablesPage />}
              />

              {/* RF-38: trazabilidad de sesiones por seudónimo A7 (solo lectura). */}
              <Route
                path="administrativo/chat/participantes/:codigoParticipante/sesiones"
                element={<ParticipantSessionsPage />}
              />

              <Route
                path="administrativo/chat/participantes/:codigoParticipante/sesiones/:idSesion/trazabilidad"
                element={<SessionTraceabilityPage />}
              />

              {/* RF-48 y RF-52: diario del participante por seudónimo A7 (solo lectura, auditado en el backend). */}
              <Route
                path="administrativo/participantes/:codigoParticipante/diario"
                element={<ParticipantDiaryPage />}
              />

              {/* M06, RF-119: historial de cambios (solo lectura). */}
              <Route
                path="administrativo/participantes/:codigoParticipante/historial-narrativo"
                element={<NarrativeHistoryPage />}
              />
              <Route
                path="administrativo/narrativa/brisa"
                element={<BrisaHistoryPage />}
              />
              </Route>
            </Route>
          </Route>
        </Route>

        <Route
          path="*"
          element={
            <Navigate
              to="/registro/cuenta"
              replace
            />
          }
        />
      </Routes>
    </BrowserRouter>
  );
}
