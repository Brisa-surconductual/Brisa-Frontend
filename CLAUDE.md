# Brisa Frontend

PWA mobile-first de apoyo psicoeducativo para la cesación del consumo de
vapeo en estudiantes universitarios. Universidad Surcolombiana · Trabajo de
grado. Este repositorio es SOLO el frontend.

---

## Stack (no cambiar sin acuerdo del equipo)

- React 19.2 + Vite 8 + JavaScript (ES2024). **NO TypeScript.**
- **React Compiler activado** (`babel-plugin-react-compiler` en `vite.config.js`).
  NO agregar `useMemo` / `useCallback` manuales salvo caso justificado; el
  compilador ya memoriza.
- Ruteo: `react-router-dom` v7.
- Estilos: **Tailwind CSS 4** vía `@tailwindcss/vite`. Los valores de diseño
  **siempre** vienen de `src/styles/tokens.css`, con valores arbitrarios:
  `bg-[var(--surface-card)]`, `p-[var(--space-4)]`, `rounded-[var(--radius-lg)]`.
  **Prohibido hardcodear colores. NO librerías de UI externas** (MUI, Chakra, etc.).
- Iconos: **`lucide-react`** únicamente. `strokeWidth` ~1.5–1.8, `size` 20 en UI.
  **Nunca emoji** en la interfaz.
- Fuentes: Manrope (texto) e IBM Plex Mono (mono), ya importadas en `main.jsx`.

---

## Arquitectura — NO NEGOCIABLE

Feature-Based + Screaming Architecture. La estructura refleja el dominio, no
la tecnología.

```
src/
├── app/            → router, layouts, providers globales, config
├── features/       → un dominio de negocio por carpeta
│   └── <feature>/
│       ├── api/          → llamadas al backend (sin datos simulados)
│       ├── components/   → componentes SOLO de esta feature
│       ├── context/      → estado local de la feature (Context + reducer)
│       ├── hooks/        → hooks de la feature
│       ├── pages/        → vistas. Cada page: Page.jsx + hooks/ + components/ + utils/
│       ├── services/     → validaciones, transformaciones, reglas de negocio puras
│       ├── types/        → constantes y catálogos (Object.freeze)
│       ├── utils/        → helpers de la feature
│       └── index.js      → barril de exportación
├── shared/         → reutilizable por 2+ features (ui/, brand/, utils/)
└── styles/         → tokens.css, globals.css
```

Reglas duras:

- **Las features NO se importan entre sí.** Si dos features necesitan algo, va a `shared/`.
  Si una pantalla necesita una pieza de otra feature, `app/router` se la pasa como prop.
- Un componente solo sube a `shared/` cuando lo usan **2 o más** features.
- **Toda** comunicación con el backend vive en `features/<feature>/api/`. Ningún
  `fetch` fuera de ahí.
- Los errores de API se lanzan **normalizados** con `toApiError`
  (`shared/utils/apiError.js`): `{ status, codigo, mensaje, campo, reintentable }`.
  Nunca objetos planos ni el error crudo de axios (SDD, C-ERR-6 y C-ERR-7).

---

## Convenciones de código (imitar `features/users`, ya establecidas)

- **Página delgada:** el `*.jsx` de una página solo compone y pinta. Todo el
  estado y la lógica van en `hooks/use<Page>.js`. Copiar el patrón de
  `CreateAccountPage.jsx` + `useCreateAccountPage.js`.
- Validación → `services/`. Estado del formulario y helpers de foco → `utils/`.
- Componentes, páginas y hooks en inglés (`CreateAccountPage`,
  `useBaselineForm`). Las carpetas de features y los nombres de `api/` pueden ir
  en español (SDD, C-ORG-5). Textos visibles al usuario en **español**.
- Cada carpeta de componente/página tiene su `index.js` que reexporta. No se
  crean barriles en `app/` ni en `api/` (SDD, C-ORG-9).
- Imports agrupados y separados por línea en blanco: librerías → shared →
  feature → relativos → estilos. Respetar el ancho angosto de línea del repo.
- `Object.freeze` para constantes y catálogos.
- Comentarios explicativos en español cuando aclaran una regla de negocio.

---

## Design system (fuente de verdad: `docs/prototipos/Design_System_prototipo_v1.1.html`)

- Usar SIEMPRE variables de `tokens.css`. **Nunca** hardcodear colores ni
  espaciados. Espaciado: `--space-1`..`--space-10`. Radios:
  `--radius-sm/md/lg/xl/2xl/full`. Superficies: `--surface-*`. Texto:
  `--text-*`. Sombras: `--shadow-sm/md/lg`.
- `--brand-*` es identidad. `--accent-*` está RESERVADO para gamificación (M06):
  no usarlo en M01.
- Estados semánticos: `--success / --warning / --danger / --info` (cada uno con
  `-bg`, `-text`, `-border`). El color solo nunca comunica estado: acompañar
  siempre con texto/ícono.
- Contraste mínimo WCAG AA **4.5:1**. Todo input con error muestra mensaje de
  texto, no solo borde rojo.
- Mobile-first, una columna. Marco de referencia 360px.

---

## Reglas de dominio (M01 — Gestión de usuario)

Fuente: `Especificacion Requerimientos.xlsx` (carpeta `Proyecto de grado/Requerimientos`,
fuera del repo).

- **Texto de consentimiento informado: VERBATIM.** No parafrasear jamás. Ya
  vive en `features/users/components/ConsentDocument`.
- Consentimiento = **dos checkboxes independientes** (tratamiento de datos +
  registro de consumo). El botón continúa deshabilitado hasta marcar ambos (RF-05).
- Política de contraseña (RF-01): mínimo 8 caracteres, 1 mayúscula, 1 número,
  1 carácter especial. Reusar `PasswordStrength` y las validaciones existentes.
- `estado_registro` ∈ `PENDIENTE_CONSENTIMIENTO | PENDIENTE_REVISION | REGISTRO_COMPLETO`
  (constantes en `features/users/types/registrationStatus.js`).
- Autenticación (RF-02) solo por correo + contraseña.
- **Nunca** loguear (`console.log`) credenciales ni datos de consumo.
- La sesión se cierra por inactividad (comportamiento del prototipo; parametrizar
  los tiempos, no hardcodear en varios sitios).

---

## Reglas de dominio (M03 — Chat)

Fuente de verdad de datos, endpoints y errores: el JSON real que expone el
backend (el front se acopla a él). No se inventan campos. Si falta algo, se
informa y se corrige la causa (RF, contrato o código; SDD, sección 7): no se improvisa. Reglas de proceso
(extensiones `.js`/`.jsx`, sin barriles en `app/` ni `api/`, seguir los RF):
`docs/SDD_contrato_especificacion.md`.

- Toda comunicación con el backend vive en `features/chat/api/` y usa
  `apiClient` de `shared/utils/apiClient.jsx`. **No hay datos simulados
  dentro de `api/`.**
- Los errores se manejan por `codigo` (campo `codigo` de la respuesta de error), nunca comparando el
  texto del mensaje. El mensaje del backend (`mensaje` o `message`) se muestra
  al usuario **tal cual**.
- El frontend **nunca** envía `id_usuario` y **nunca** muestra el perfil
  clínico (`tipo_dependencia`, `tipo_craving`).
- **Nunca** `console.log` de respuestas del estudiante: son datos de salud.
- El texto de los nodos se muestra sin modificar (RF-26).
- Tipos de entrada: solo los 6 de RF-27 más `TEXTO_LIBRE`. El formulario se
  construye como **registro de componentes por `tipo_entrada`**: agregar un
  tipo es agregar un componente, no editar un `switch`.
- Sin emojis en la interfaz: los íconos de opciones son nombres de lucide
  (lo que envía el backend).

---

## Referencias dentro del repo

- Prototipo navegable M01: `docs/prototipos/M01_prototipo_v1.3.1.html` (lógica ya escrita:
  `isValidEmail`, `pwStrength`, `doLogin`, `doRecover`, timeout de inactividad).
- Design system: `docs/prototipos/Design_System_prototipo_v1.1.html`.
- Requerimientos: `Especificacion Requerimientos.xlsx`, fuera del repo (carpeta
  `Proyecto de grado/Requerimientos`).
- Prototipo M03 (solo referencia visual; si difiere del backend, gana el
  JSON real del backend): `docs/prototipos/M03_prototipo_v1.1.html`.
- Contrato SDD, con la matriz de RF (sección 6):
  `docs/SDD_contrato_especificacion.md`. Solo se edita con autorización de
  Samuel Perdomo; toda inconsistencia se informa y se corrige (sección 0.1).
  No se crean otros `.md` sin pedido explícito.

Al portar una pantalla del prototipo, tomar la LÓGICA de validación tal cual y
traducirla a la arquitectura del repo (page delgada + hook + services + utils).
NO copiar el CSS inline del prototipo: usar Tailwind + tokens.

---

## Comandos

```
npm run dev      # desarrollo
npm run build    # producción
npm run test     # pruebas (vitest)
npm run lint     # eslint (hay errores preexistentes; lo que debe
                 # pasar sin errores antes de cada PR es el lint de la carpeta
                 # de la feature tocada: npx eslint src/features/<feature>)
npm run preview  # previsualizar build
```

## Git

- Ramas cortas desde `develop`: `feat/145-splash-login`, `feat/147-interfaz-interna`.
- El PR va siempre a `develop`. `test` sirve para evaluar lo integrado y `master`
  es producción: un merge ahí despliega.
- Los PR no ejecutan CI (salvo Sonar): antes de abrirlos, correr lint de la feature,
  pruebas y build en local.
- Conventional Commits, referenciando la tarea: `feat(auth): agregar pantalla de login (#145)`.
- PRs pequeños (< ~300 líneas). `git pull --rebase origin develop` a diario.
- No tocar `shared/` dentro de una rama de feature sin un PR aparte y pequeño.
