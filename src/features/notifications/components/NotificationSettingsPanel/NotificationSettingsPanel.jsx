import { ApiErrorMessage } from '@/shared/components/ui/ApiErrorMessage/index.js';
import { Checkbox } from '@/shared/components/ui/Checkbox/index.js';
import { TextField } from '@/shared/components/ui/TextField/index.js';

import {
  describeSettings,
  settingKey,
} from '../../services/notificationSettings.js';
import {
  INTERVAL_HOURS,
  MAX_PER_DAY,
  SEGMENT_LABELS,
  SETTING,
} from '../../types/notificationSettings.js';

import { SettingCard } from './SettingCard.jsx';

const MUTED = 'm-0 text-[var(--text-secondary)]';

// Un campo vacío se guarda como '' para que la validación lo señale.
const toNumber = (text) => (text === '' ? '' : Number(text));

function NumberField({ id, label, value, min, max, onChange }) {
  return (
    <TextField
      id={id}
      label={label}
      type="number"
      inputMode="numeric"
      min={min}
      max={max}
      step={1}
      value={value}
      hint={`De ${min} a ${max}.`}
      onChange={(event) => onChange(toNumber(event.target.value))}
    />
  );
}

export function NotificationSettingsPanel({
  settings,
  isLoading = false,
  loadError = null,
  savingTypes = [],
  errors,
  notice = null,
  onSave,
  onRetry,
}) {
  if (isLoading) {
    return (
      <p role="status" className={MUTED}>
        Cargando configuración...
      </p>
    );
  }

  if (!settings) {
    return <ApiErrorMessage error={loadError} onRetry={onRetry} />;
  }

  const summary = describeSettings(settings);
  const keyOf = (type) => settingKey(type, settings[type]);
  const card = (type) => ({
    type,
    value: settings[type],
    saving: savingTypes.includes(type),
    error: errors[type] ?? null,
    notice: notice?.type === type ? notice.text : '',
    onSave,
  });

  return (
    <>
      {loadError && <ApiErrorMessage error={loadError} onRetry={onRetry} />}

      <div className="rounded-[var(--radius-lg)] border border-[var(--surface-border)] bg-[var(--surface-card)] p-[var(--space-4)]">
        <p className={MUTED}>{summary.weekdays}</p>
        <p className={MUTED}>{summary.weekends}</p>
        <p className="mt-[var(--space-2)] mb-0 text-[11px] text-[var(--text-muted)]">
          Hora de Colombia. Aplica igual para todos los estudiantes.
        </p>
      </div>

      {/* Siempre presente: así el lector de pantalla anuncia cada aviso. */}
      <p role="status" className="sr-only">
        {notice?.text}
      </p>

      <SettingCard
        key={keyOf(SETTING.WINDOWS)}
        {...card(SETTING.WINDOWS)}
        title="Franjas horarias"
        description="Fuera de las franjas encendidas no se envía ninguna notificación. El fin de semana usa las mismas horas."
      >
        {(draft, setDraft) =>
          draft.map((window, index) => {
            const label = SEGMENT_LABELS[window.segmento];
            const change = (changes) =>
              setDraft(
                draft.map((current, i) =>
                  i === index ? { ...current, ...changes } : current,
                ),
              );
            const hour = (field, name) => (
              <TextField
                id={`${field}-${window.segmento}`}
                label={`${name} (${label.toLowerCase()})`}
                type="time"
                value={window[field]}
                onChange={(event) => change({ [field]: event.target.value })}
              />
            );
            const toggle = (field, name) => (
              <Checkbox
                id={`${field}-${window.segmento}`}
                checked={window[field]}
                onChange={() => change({ [field]: !window[field] })}
              >
                {name}
              </Checkbox>
            );

            return (
              <fieldset
                key={window.segmento}
                className="m-0 grid grid-cols-2 gap-[var(--space-2)] rounded-[var(--radius-md)] border border-[var(--surface-border)] p-[var(--space-3)]"
              >
                <legend className="font-bold text-[var(--text-primary)]">
                  {label}
                </legend>
                {hour('hora_inicio', 'Desde')}
                {hour('hora_fin', 'Hasta')}
                {toggle('habilitada_dias_habiles', 'Entre semana')}
                {toggle('habilitada_fines_semana', 'Fin de semana')}
              </fieldset>
            );
          })
        }
      </SettingCard>

      <SettingCard
        key={keyOf(SETTING.DAILY_LIMIT)}
        {...card(SETTING.DAILY_LIMIT)}
        title="Máximo al día"
        description="Cuántas notificaciones puede recibir un estudiante en un día."
      >
        {(draft, setDraft) => (
          <div className="grid grid-cols-2 gap-[var(--space-3)]">
            {[
              ['dias_habiles', 'Entre semana'],
              ['fines_semana', 'Fin de semana'],
            ].map(([field, name]) => (
              <NumberField
                key={field}
                id={`limite-${field}`}
                label={name}
                min={1}
                max={MAX_PER_DAY[field]}
                value={draft[field]}
                onChange={(value) => setDraft({ ...draft, [field]: value })}
              />
            ))}
          </div>
        )}
      </SettingCard>

      <SettingCard
        key={keyOf(SETTING.MIN_INTERVAL)}
        {...card(SETTING.MIN_INTERVAL)}
        title="Tiempo entre notificaciones"
        description="Horas mínimas que deben pasar entre una notificación y la siguiente."
      >
        {(draft, setDraft) => (
          <NumberField
            id="intervalo-horas"
            label="Horas"
            min={INTERVAL_HOURS.min}
            max={INTERVAL_HOURS.max}
            value={draft.horas}
            onChange={(horas) => setDraft({ horas })}
          />
        )}
      </SettingCard>
    </>
  );
}
