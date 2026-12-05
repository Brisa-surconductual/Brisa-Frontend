import { Button } from '@/shared/components/ui/Button/index.js';

export function HistoryPagination({ pagina, cargando, onIr }) {
  if (!pagina || (!pagina.hayAnterior && !pagina.haySiguiente)) return null;

  return (
    <nav
      aria-label="Paginación"
      className="flex justify-between gap-[var(--space-3)]"
    >
      <Button
        variant="secondary"
        size="large"
        disabled={cargando || !pagina.hayAnterior}
        onClick={() => onIr(pagina.actual - 1)}
      >
        Anterior
      </Button>
      <Button
        variant="secondary"
        size="large"
        disabled={cargando || !pagina.haySiguiente}
        onClick={() => onIr(pagina.actual + 1)}
      >
        Siguiente
      </Button>
    </nav>
  );
}
