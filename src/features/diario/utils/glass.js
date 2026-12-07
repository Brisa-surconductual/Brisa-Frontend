// Vidrio del diario sobre los tokens `--glass-*`. Las features no se importan
// entre sí, así que no se usa el de `chat`; unificarlos en `shared/` va aparte.
// Cadenas completas: Tailwind las detecta al compilar.
export const GLASS = Object.freeze({
  fondo: '[background:var(--chat-backdrop)]',
  // Pocas piezas fijas (filtros, vacío, paginación): con desenfoque.
  panel:
    'border border-[var(--glass-border)] bg-[var(--glass-bg-strong)] shadow-[var(--glass-shadow)] backdrop-blur-[var(--glass-blur)] backdrop-saturate-150',
  // Hasta 20 tarjetas por página: sin desenfoque, costoso en móviles. El
  // fondo es un degradado suave, así que se ve igual.
  tarjeta:
    'border border-[var(--glass-border)] bg-[var(--glass-bg-strong)] shadow-[var(--glass-shadow)]',
});
