import {
  ArrowRightLeft,
  BellRing,
  BookOpen,
  ChartColumn,
  CirclePause,
  Download,
  FileDown,
  FileLock2,
  FilePen,
  FilePlus2,
  KeyRound,
  ListChecks,
  LockKeyhole,
  LogIn,
  MessageSquareText,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  UserPlus,
  UserSearch,
  Users,
} from 'lucide-react';

import { AUDIT_ACTION } from '../../types/auditAction.js';

/*
 * Etiqueta e ícono de cada acción de la bitácora (RF-123). Una acción que
 * no esté aquí se muestra como «Acción no clasificada» con su valor.
 */
const action = (label, Icon) => Object.freeze({ label, Icon });

export const ACTION_PRESENTATION = Object.freeze({
  [AUDIT_ACTION.MODULE_ACCESS]: action('Acceso al módulo', LogIn),
  [AUDIT_ACTION.PARTICIPANT_QUERY]: action('Consulta de participante', UserSearch),
  [AUDIT_ACTION.AGGREGATE_QUERY]: action('Consulta de vista agregada', ChartColumn),
  [AUDIT_ACTION.DATA_EXPORT]: action('Exportación de datos', FileDown),
  [AUDIT_ACTION.REPORT_DOWNLOAD]: action('Descarga de reporte', Download),
  [AUDIT_ACTION.THRESHOLD_CONFIGURATION]: action('Configuración de umbrales', SlidersHorizontal),
  [AUDIT_ACTION.NOTIFICATION_CONFIGURATION]: action('Configuración de notificaciones', Settings2),
  [AUDIT_ACTION.NOTIFICATION_MESSAGES]: action('Gestión de mensajes de notificación', MessageSquareText),
  [AUDIT_ACTION.NARRATIVE_CONTENT]: action('Gestión de contenido narrativo', BookOpen),
  [AUDIT_ACTION.NARRATIVE_MAPPING_VALIDATION]: action('Validación del mapeo narrativo', ListChecks),
  [AUDIT_ACTION.COHORT_MANAGEMENT]: action('Gestión de cohorte', Users),
  [AUDIT_ACTION.COHORT_PARTICIPANT_MANAGEMENT]: action('Gestión de participantes de la cohorte', UserPlus),
  [AUDIT_ACTION.PAUSE_MANAGEMENT]: action('Gestión de pausa', CirclePause),
  [AUDIT_ACTION.TRANSITION_AUTHORIZATION]: action('Autorización de transición de modalidad', ArrowRightLeft),
  [AUDIT_ACTION.INDIVIDUAL_PERMISSION]: action('Gestión de permiso individual', KeyRound),
  [AUDIT_ACTION.ALERT_MANAGEMENT]: action('Gestión de alerta', BellRing),
  [AUDIT_ACTION.UNAUTHORIZED_ACCESS_ATTEMPT]: action('Intento de acceso no autorizado', ShieldAlert),
  [AUDIT_ACTION.BLOCKED_WRITE_ATTEMPT]: action('Intento de escritura bloqueado', LockKeyhole),
  [AUDIT_ACTION.RESTRICTED_EXTRACTION_ATTEMPT]: action('Intento de extracción restringida', FileLock2),
  [AUDIT_ACTION.CREATE]: action('Registro', FilePlus2),
  [AUDIT_ACTION.UPDATE]: action('Modificación', FilePen),
  [AUDIT_ACTION.DELETE]: action('Eliminación', Trash2),
  [AUDIT_ACTION.DIARY_QUERY]: action('Consulta de diario', BookOpen),
  [AUDIT_ACTION.ACCESS_MODE_CHANGE]: action(
    'Cambio de modalidad de acceso',
    ShieldCheck,
  ),
});
