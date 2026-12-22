import { useEffect, useState } from 'react';

import { getUnitTemporalByShulde } from '../../../api/unidadTemporal/getUnitTemporalByShulde.jsx';

const LOADING = Object.freeze({ loading: true, unit: null, error: '' });

export function useUnitHistorySelection(scheduleId, unitId) {
  const key = `${scheduleId}/${unitId}`;
  const [selection, setSelection] = useState(LOADING);

  useEffect(() => {
    let cancelled = false;

    async function loadSelection() {
      try {
        const { data } = await getUnitTemporalByShulde(scheduleId);
        const unit = data.find((item) => item.idUnidadTemporal === unitId);
        if (!cancelled) setSelection({ key, loading: false, unit: unit ?? null, error: '' });
      } catch {
        if (!cancelled) setSelection({ key, loading: false, unit: null, error: 'No fue posible consultar la unidad. Regresa y vuelve a intentarlo.' });
      }
    }

    void loadSelection();
    return () => { cancelled = true; };
  }, [key, scheduleId, unitId]);

  return selection.key === key ? selection : LOADING;
}
