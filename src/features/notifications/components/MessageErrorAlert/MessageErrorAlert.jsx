// Error de una acción sobre mensajes: texto del backend y, si los hay,
// los términos restringidos que lo causaron (RF-85).
export function MessageErrorAlert({ error }) {
  if (!error) return null;

  const terms = Array.isArray(error.terminos_detectados)
    ? error.terminos_detectados
    : [];

  return (
    <div
      role="alert"
      className="rounded-[var(--radius-md)] border border-[var(--danger-border)] bg-[var(--danger-bg)] p-[var(--space-3)] text-[length:var(--font-size-sm)] text-[var(--danger-text)]"
    >
      <p className="m-0">
        {error.mensaje ||
          'No fue posible completar la acción. Inténtalo de nuevo.'}
      </p>
      {terms.length > 0 && (
        <p className="mt-[var(--space-1)] mb-0 font-bold">
          Términos detectados: {terms.join(', ')}
        </p>
      )}
    </div>
  );
}
