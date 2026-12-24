import { useParams } from 'react-router-dom';
import { ShieldX } from 'lucide-react';

import { Notice } from '@/shared/components/ui/Notice/index.js';
import { normalizeParticipantCode } from '@/shared/utils/participantCode.js';

import { consultarHistorialParticipante } from '../../api/narrativeHistory/consultarHistorialParticipante.js';
import { HistoryPageLayout, NarrativeHistoryView } from '../../components/NarrativeHistoryView/index.js';
import { useNarrativeHistory } from '../../hooks/useNarrativeHistory.js';

const fetchPage = ({ code, ...options }) => consultarHistorialParticipante(code, options);

function ParticipantHistory({ code }) {
  const history = useNarrativeHistory(fetchPage, code);

  return <NarrativeHistoryView history={history} withType />;
}

// RF-119: cambios de la historia de un participante, en solo lectura.
export function NarrativeHistoryPage() {
  const { codigoParticipante } = useParams();
  const code = normalizeParticipantCode(codigoParticipante);

  return (
    <HistoryPageLayout
      title="Historial narrativo"
      description={
        code
          ? `Cambios de la historia del participante ${code}. Solo lectura; cada consulta queda auditada.`
          : 'Cambios de la historia de un participante.'
      }
    >
      {code ? (
        <ParticipantHistory key={code} code={code} />
      ) : (
        <Notice tone="warning" icon={ShieldX} title="Código de participante no válido" role="alert">
          Abre el historial desde la ficha del participante.
        </Notice>
      )}
    </HistoryPageLayout>
  );
}
