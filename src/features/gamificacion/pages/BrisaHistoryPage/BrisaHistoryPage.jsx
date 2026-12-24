import { consultarHistorialBrisa } from '../../api/narrativeHistory/consultarHistorialBrisa.js';
import { HistoryPageLayout, NarrativeHistoryView } from '../../components/NarrativeHistoryView/index.js';
import { useNarrativeHistory } from '../../hooks/useNarrativeHistory.js';

const fetchPage = ({ params, signal }) => consultarHistorialBrisa({ params, signal });

// RF-119: cambios administrativos sobre Brisa (textos y recursos).
export function BrisaHistoryPage() {
  const history = useNarrativeHistory(fetchPage);

  return (
    <HistoryPageLayout
      title="Historial de Brisa"
      description="Cambios que el equipo administrativo ha hecho en los textos y recursos de Brisa. Solo lectura."
    >
      <NarrativeHistoryView history={history} />
    </HistoryPageLayout>
  );
}
