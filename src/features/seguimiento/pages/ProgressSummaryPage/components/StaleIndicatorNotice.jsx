import { CalculationNotices } from '../../../components/CalculationNotices/index.js';

/*
 * RF-73: avisos de los indicadores disponibles con `DESACTUALIZADO`,
 * `CALCULANDO` o `ERROR_CALCULO`, uno por estado y preparados por el
 * servicio. Reutiliza la lista de avisos de RF-57 y RF-58.
 */
export function StaleIndicatorNotice({ notices }) {
  if (notices.length === 0) return null;

  return <CalculationNotices label="Avisos sobre tus datos" notices={notices} />;
}
