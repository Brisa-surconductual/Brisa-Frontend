import { SelectField } from '@/shared/components/ui/SelectField/index.js';

/*
 * Selector de unidad: la opción vacía es la unidad actual (consulta sin
 * filtro) y el resto son las unidades anteriores que entregó el backend.
 * No es un catálogo completo del cronograma.
 */
export function UnitSelector({ options, selectedUnitId, disabled, onSelect }) {
  const [current, ...previous] = options;

  return (
    <SelectField
      id="unidad-consumo"
      label="Unidad del programa"
      placeholder={current.label}
      options={previous.map((option) => ({ value: option.id, label: option.label }))}
      value={selectedUnitId ?? ''}
      disabled={disabled}
      hint="Solo aparecen las unidades anteriores que ya tienen promedio calculado."
      onChange={(event) => onSelect(event.target.value)}
    />
  );
}
