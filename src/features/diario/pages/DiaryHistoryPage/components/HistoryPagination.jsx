import { ChevronLeft, ChevronRight } from 'lucide-react';

import { Button } from '@/shared/components/ui/Button/index.js';

import { GLASS } from '../../../utils/glass.js';

export function HistoryPagination({ pagina, cargando, onIr }) {
  if (!pagina || (!pagina.hayAnterior && !pagina.haySiguiente)) return null;

  return (
    <nav
      aria-label="Paginación"
      className={`flex items-center justify-between gap-[var(--space-2)] rounded-[var(--radius-2xl)] p-[var(--space-2)] ${GLASS.panel}`}
    >
      <Button
        variant="ghost"
        className="min-h-[44px]"
        disabled={cargando || !pagina.hayAnterior}
        onClick={() => onIr(pagina.actual - 1)}
      >
        <ChevronLeft size={18} strokeWidth={1.8} aria-hidden="true" />
        Anterior
      </Button>

      <span
        aria-hidden="true"
        className="text-[length:var(--font-size-sm)] font-semibold text-[var(--text-secondary)]"
      >
        {pagina.actual} / {pagina.totalPaginas}
      </span>

      <Button
        variant="ghost"
        className="min-h-[44px]"
        disabled={cargando || !pagina.haySiguiente}
        onClick={() => onIr(pagina.actual + 1)}
      >
        Siguiente
        <ChevronRight size={18} strokeWidth={1.8} aria-hidden="true" />
      </Button>
    </nav>
  );
}
