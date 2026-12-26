import {
  INTERVAL_HOURS,
  MAX_PER_DAY,
  SEGMENT_LABELS,
  SETTING,
  SETTINGS_ERROR,
} from '../types/notificationSettings.js';

const between = (value, min, max) =>
  Number.isInteger(value) && value >= min && value <= max;

function checkDailyLimit(value) {
  if (!between(value.dias_habiles, 1, MAX_PER_DAY.dias_habiles)) {
    return `Entre semana admite entre 1 y ${MAX_PER_DAY.dias_habiles} al día.`;
  }
  if (!between(value.fines_semana, 1, MAX_PER_DAY.fines_semana)) {
    return `En fin de semana admite entre 1 y ${MAX_PER_DAY.fines_semana} al día.`;
  }
  return '';
}

const checkInterval = ({ horas }) =>
  between(horas, INTERVAL_HOURS.min, INTERVAL_HOURS.max)
    ? ''
    : `El intervalo debe ser de entre ${INTERVAL_HOURS.min} y ${INTERVAL_HOURS.max} horas enteras.`;

function checkWindows(windows) {
  const invalid = windows.find(
    (w) => !w.hora_inicio || !w.hora_fin || w.hora_inicio >= w.hora_fin,
  );
  if (invalid) {
    return `En ${SEGMENT_LABELS[invalid.segmento]}, la hora de inicio debe ser anterior a la de fin.`;
  }
  const overlapped = windows.some((a, i) =>
    windows
      .slice(i + 1)
      .some((b) => a.hora_inicio <= b.hora_fin && b.hora_inicio <= a.hora_fin),
  );
  if (overlapped) return 'Las franjas no se pueden cruzar entre sí.';
  if (!windows.some((w) => w.habilitada_dias_habiles)) {
    return 'Deja al menos una franja encendida entre semana.';
  }
  if (!windows.some((w) => w.habilitada_fines_semana)) {
    return 'Deja al menos una franja encendida para el fin de semana.';
  }
  return '';
}

const CHECKS = {
  [SETTING.DAILY_LIMIT]: checkDailyLimit,
  [SETTING.MIN_INTERVAL]: checkInterval,
  [SETTING.WINDOWS]: checkWindows,
};

// Solo ayuda a escribir: la decisión la toma siempre el backend.
export const validateSetting = (type, value) => CHECKS[type](value);

const joinList = (items) =>
  items.length < 2
    ? items.join('')
    : `${items.slice(0, -1).join(', ')} y ${items.at(-1)}`;

export function describeSettings(settings) {
  const limit = settings[SETTING.DAILY_LIMIT];
  const { horas } = settings[SETTING.MIN_INTERVAL];
  const sentence = (title, max, enabled) => {
    const hours = settings[SETTING.WINDOWS]
      .filter((window) => window[enabled])
      .map((window) => `${window.hora_inicio}–${window.hora_fin}`);

    return `${title}: hasta ${max} al día, con ${horas} horas entre una y otra, en ${joinList(hours)}.`;
  };

  return {
    weekdays: sentence(
      'Entre semana',
      limit.dias_habiles,
      'habilitada_dias_habiles',
    ),
    weekends: sentence(
      'Fin de semana',
      limit.fines_semana,
      'habilitada_fines_semana',
    ),
  };
}

// El orden de las claves cambia entre respuestas: no debe contar como cambio.
const sortKeys = (value) => {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value === null || typeof value !== 'object') return value;

  return Object.fromEntries(
    Object.keys(value)
      .sort()
      .map((key) => [key, sortKeys(value[key])]),
  );
};

// Identifica el valor vigente de un bloque; si no cambia, se conserva lo escrito.
export const settingKey = (type, value) =>
  `${type}-${JSON.stringify(sortKeys(value))}`;

export const settingsAfterFailedLoad = ({ settings }, loadError) => ({
  settings,
  isLoading: false,
  loadError,
});

// Otra persona guardó el ajuste después de que se consultó.
export const isChangedByOther = ({ status, codigo }) =>
  status === SETTINGS_ERROR.CHANGED_BY_OTHER.status &&
  codigo === SETTINGS_ERROR.CHANGED_BY_OTHER.codigo;

export const savedNotice = (changed) =>
  changed ? 'Cambios guardados.' : 'No había cambios que guardar.';

const STEPS = { ArrowRight: 1, ArrowLeft: -1 };

// Pestaña a la que lleva la tecla; `null` si la tecla no navega.
export function nextTab(ids, current, key) {
  if (key === 'Home') return ids[0];
  if (key === 'End') return ids.at(-1);
  if (!STEPS[key]) return null;

  return ids[(ids.indexOf(current) + STEPS[key] + ids.length) % ids.length];
}
