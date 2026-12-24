import { Pagination } from '@/shared/components/ui/Pagination/index.js';

/*
 * Paginación del seguimiento (RF-142). La bandeja de alertas (RF-146) la
 * reutiliza con su propio nombre y unidad.
 */
export function TrackingPagination({
  label = 'Paginación del seguimiento',
  unit = ['participante', 'participantes'],
  ...props
}) {
  return <Pagination {...props} label={label} unit={unit} />;
}
