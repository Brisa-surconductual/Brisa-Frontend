import { ConfirmationDialog } from '@/shared/components/ui/ConfirmationDialog/index.js';

import { useAccessMode } from '../../hooks/useAccessMode.js';
import { confirmationFor } from '../../services/accessMode.js';

import { AccessModeView } from './AccessModeView.jsx';

/*
 * Tarjeta de Ajustes para COORDINADOR_PSI. Quién la ve lo decide el router;
 * quién puede cambiar la modalidad, el backend.
 */
export function AccessModeCard({ permissionsPath }) {
  const { target, requestChange, cancelChange, confirmChange, retry, ...view } =
    useAccessMode();

  return (
    <>
      <AccessModeView
        {...view}
        permissionsPath={permissionsPath}
        onToggle={requestChange}
        onRetry={retry}
      />
      <ConfirmationDialog
        open={target !== null}
        {...(target ? confirmationFor(target) : { title: '', description: '' })}
        onConfirm={confirmChange}
        onCancel={cancelChange}
      />
    </>
  );
}
