import { FilePen } from 'lucide-react';
import { Link } from 'react-router-dom';

import { ChatAdminNotice } from '../ChatAdminNotice/index.js';

export const MENSAJE_BORRADOR_EXISTENTE =
  'Ya hay un borrador: ábrelo o archívalo.';

/*
 * Aviso de la regla «un borrador por unidad temporal». Sin `idFlujo` (el
 * backend lo detectó al guardar y no sabe cuál es) se muestra sin enlace.
 */
export function BorradorExistenteNotice({
  idFlujo = null,
  nombre = '',
  base = '/app/administrativo/chat/grupal',
}) {
  return (
    <ChatAdminNotice tone="warning" icon={FilePen} role="status">
      <span>{MENSAJE_BORRADOR_EXISTENTE}</span>{' '}
      {idFlujo && (
        <Link
          to={`${base}/${idFlujo}`}
          className="font-bold underline underline-offset-2"
        >
          Abrir el borrador{nombre ? ` «${nombre}»` : ''}
        </Link>
      )}
    </ChatAdminNotice>
  );
}
