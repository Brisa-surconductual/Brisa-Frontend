import { useId, useRef } from 'react';
import { AlertTriangle, CheckCircle2, Download, ShieldAlert } from 'lucide-react';

import { Button } from '@/shared/components/ui/Button/index.js';

import { useParticipantExport } from '../../hooks/useParticipantExport.js';
import {
  PARTICIPANT_EXPORT_BLOCK as BLOCK,
  PARTICIPANT_EXPORT_STATUS as S,
} from '../../types/participantExport.js';
import { CohortNotice } from '../CohortNotice/index.js';
import { ParticipantExportDialog } from '../ParticipantExportDialog/index.js';

const NO_FILE = 'No se descargó ningún archivo.';
const NO_MESSAGE = 'La exportación no pudo completarse.';

// Textos propios solo donde el backend no puede informar (C-ERR-4); en los
// demás casos se muestra su mensaje tal cual.
const OWN_MESSAGE = Object.freeze({
  [S.CONNECTION]: 'No hubo respuesta del servidor. Comprueba tu conexión e inténtalo de nuevo.',
  [S.INVALID_RESPONSE]: 'El archivo recibido no tiene el formato esperado.',
  [S.DOWNLOAD_FAILED]: 'El archivo se generó, pero el navegador no pudo iniciar la descarga. Inténtalo de nuevo.',
});

// Estados que dependen de permisos o datos, no de un fallo.
const WARNING = Object.freeze([S.FORBIDDEN, S.NO_INDICATORS, S.SESSION_REQUIRED, S.UNAVAILABLE]);

const BLOCK_HINT = Object.freeze({
  [BLOCK.DEMO]: 'No disponible en la demostración.',
  [BLOCK.IDENTITY_PENDING]: 'Disponible cuando la ficha muestre el código verificado del participante.',
});

function ExportResult({ status, file, message }) {
  if (status === S.STARTED && file) {
    return (
      <CohortNotice tone="success" icon={CheckCircle2} title="Descarga iniciada" role="status">
        Se entregó al navegador el archivo {file.fileName}. Comprueba que se
        haya guardado en tu dispositivo.
      </CohortNotice>
    );
  }

  if (status === S.IDLE || status === S.EXPORTING || status === S.STARTED) return null;

  return (
    <CohortNotice
      tone={WARNING.includes(status) ? 'warning' : 'danger'}
      icon={status === S.FORBIDDEN ? ShieldAlert : AlertTriangle}
      title="No se exportó el archivo"
      role="alert"
    >
      <span className="block">{message || (OWN_MESSAGE[status] ?? NO_MESSAGE)}</span>
      {status !== S.DOWNLOAD_FAILED && <span className="block">{NO_FILE}</span>}
    </CohortNotice>
  );
}

/*
 * Acción «Exportar CSV» de la ficha de seguimiento (RF-145). Solo inicia
 * una consulta tras la confirmación del modal; la ficha sigue siendo de
 * consulta. Sin un seudónimo real verificado, o en la demostración, la
 * acción queda deshabilitada con un aviso breve.
 */
export function ParticipantExportButton({ participantCode, authentic = false }) {
  const exportState = useParticipantExport({ participantCode, authentic });
  const { code, blockedBy, canExport, dialogOpen, status, file, message, isExporting } = exportState;
  const triggerRef = useRef(null);
  const hintId = useId();
  const hint = BLOCK_HINT[blockedBy];

  return (
    <div className="flex flex-col gap-[var(--space-3)]">
      <div className="flex flex-col gap-[var(--space-2)] sm:flex-row sm:items-center sm:gap-[var(--space-3)]">
        <Button
          ref={triggerRef}
          variant="secondary"
          onClick={exportState.openDialog}
          disabled={!canExport || isExporting}
          aria-haspopup="dialog"
          aria-describedby={hint ? hintId : undefined}
          className="min-h-[44px] w-fit"
        >
          <Download size={16} strokeWidth={2} aria-hidden="true" />
          Exportar CSV
          <span className="sr-only"> del historial de seguimiento</span>
        </Button>

        {hint && (
          <p id={hintId} className="m-0 text-[length:var(--font-size-xs)] leading-[var(--line-height-normal)] text-[var(--text-muted)]">
            {hint}
          </p>
        )}
      </div>

      <div aria-live="polite">
        <ExportResult status={status} file={file} message={message} />
      </div>

      {canExport && (
        <ParticipantExportDialog
          open={dialogOpen}
          participantCode={code}
          exporting={isExporting}
          onCancel={exportState.cancelDialog}
          onConfirm={exportState.confirmExport}
          returnFocusRef={triggerRef}
        />
      )}
    </div>
  );
}
