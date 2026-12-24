# Contrato de Desarrollo Guiado por Especificación (SDD) · Brisa Frontend

**Versión:** v0.33 · APROBADO por Samuel Perdomo (2026-12-18)
**Fecha:** 2026-12-18
**Alcance:** repositorio `Brisa-Frontend` (solo frontend)
**Fuente de verdad de requerimientos:** `Especificacion Requerimientos.xlsx` (carpeta `Proyecto de grado/Requerimientos`, fuera del repo; el repo no guarda una copia)

---

## 0. Propósito

Este documento es el contrato entre el equipo y el repositorio sobre **cómo se escribe código en Brisa**. Aplica la metodología **Spec-Driven Development (SDD)**: una especificación clara, estructurada y formal **precede** al código, y el código es una consecuencia verificable de ella.

La palabra clave del contrato es **trazabilidad**: todo fragmento de código relevante debe poder rastrearse hasta un requerimiento (RF), y todo RF del alcance del frontend debe poder rastrearse hasta código y pruebas.

Las palabras **DEBE**, **NO DEBE**, **DEBERÍA** y **PUEDE** se usan en el sentido de RFC 2119.

### 0.1 Autoridad y consistencia de este documento

Es la misma regla de la sección 1.1 del SDD del backend (`Brisa-Backend/docs/SDD.md`).

- **C-GOB-1.** **Solo se edita con autorización de Samuel Perdomo.** Ninguna persona ni agente de IA modifica este documento sin su autorización previa y explícita para ese cambio. Aplica a todas las secciones, incluidas la matriz (sección 6) y el historial: las actualizaciones que pide el flujo de trabajo se siguen haciendo, pero con esa autorización.
- **C-GOB-2.** **Toda inconsistencia se informa y se corrige.** No se ignora, ni se elige en silencio una de las versiones. Aplica a:
  1. **Inconsistencias con el SDD:** el código, un PR, un contrato o la práctica diaria no cumplen lo que dice este documento.
  2. **Contradicciones dentro del SDD:** dos secciones de este documento dicen cosas distintas.
  3. **Contradicciones entre el SDD del frontend y el del backend.**
- **C-GOB-3.** **Cómo se procede:**
  1. Se informa a Samuel Perdomo, citando el archivo y la sección de cada parte, en qué se contradicen y la corrección propuesta.
  2. Samuel Perdomo decide qué versión prevalece. Hasta entonces no se avanza en lo que dependa de ese punto.
  3. Se corrige donde corresponda: el código o el documento. Si la contradicción es entre los dos SDD, se dejan alineados ambos. Las desviaciones ya registradas en las secciones 3.1 y 3.2 se corrigen en un PR aparte, como indican sus tablas.

---

## 1. Qué es SDD y cómo se aplica aquí

SDD invierte el orden habitual «código primero, documentación después»:

| Etapa SDD | Qué significa | En Brisa |
|---|---|---|
| 1. Especificar | Se describe el comportamiento esperado de forma precisa y verificable, sin ambigüedad. | Los **RF** del Excel (y sus versiones). |
| 2. Contratar | Se traduce la especificación a un acuerdo técnico concreto entre las partes. | El **JSON que expone el backend** (contrato de API vigente) y lo que se acuerda en el chat, la tarea o el PR. **No** requiere un `.md` nuevo (sección 1.2). |
| 3. Verificar primero | Se definen criterios de aceptación y pruebas antes o junto con el código. | Pruebas `vitest` derivadas de los criterios de aceptación del RF. |
| 4. Implementar | Se escribe el código que satisface el contrato. | Arquitectura feature-based de `CLAUDE.md`. |
| 5. Validar y trazar | Se comprueba que el código cumple la especificación y se registra la relación. | Matriz de trazabilidad de este documento (sección 6) y PR con referencia a RF. |
| 6. Evolucionar | Si la especificación cambia, **primero** cambia la especificación y luego el código. | Procedimiento de cambio (sección 8). |

Principio rector: **si el código y la especificación difieren, el defecto está en el código, salvo que se haya aprobado un cambio de especificación.**

### 1.1 Por qué es obligatorio seguir los RF

Los requerimientos funcionales (RF) del Excel son el **acuerdo con quienes usan y validan Brisa** (estudiantes, equipo de psicología, jurados del trabajo de grado). Seguirlos al pie de la letra no es burocracia:

- **Seguridad clínica.** Brisa acompaña un proceso de salud. Un mensaje, un orden de pasos o una regla distinta a la especificada (consentimiento, perfil clínico, alertas de craving) puede afectar a una persona real.
- **Privacidad y ética.** Los RF definen qué dato se pide, cuál se oculta y qué se consiente. Improvisar un campo es improvisar un tratamiento de datos de salud.
- **Validez académica.** El trabajo de grado se evalúa contra los RF; lo que no está en ellos no cuenta como cumplimiento, y lo que se aparta de ellos cuenta como incumplimiento.
- **Trazabilidad y coordinación.** Con 4 personas y varios módulos, el RF es el único punto de acuerdo compartido: evita que frontend, backend y psicología construyan versiones distintas del mismo comportamiento.
- **Menos retrabajo.** Un cambio pedido por escrito en el RF se hace una vez; uno descubierto tarde en la demo se hace dos.

Reglas (**C-RF**):

- **C-RF-1.** Todo cambio de comportamiento visible DEBE originarse en un RF o en un cambio de RF; nunca en una preferencia personal.
- **C-RF-2.** Si el RF es ambiguo, incompleto o contradictorio, NO se interpreta por cuenta propia: se informa y se corrige el RF (sección 7).
- **C-RF-3.** Si el RF y el backend difieren, se avisa al responsable del RF y del backend; hasta resolverlo, el frontend sigue el JSON real del backend y lo anota en el PR.
- **C-RF-5.** **No se generan ni se inventan RF nuevos.** Los RF ya existen y son los del Excel `Especificacion Requerimientos.xlsx` (carpeta `Proyecto de grado/Requerimientos`); son los únicos que se siguen. Nadie en el equipo de frontend redacta, renumera ni «completa» RF. Si algo no está cubierto por un RF, se informa (sección 7) y lo resuelve quien mantiene el Excel.
- **C-RF-6.** Lo que se acuerde para la interfaz (en el chat, en el PR o en una ficha pedida expresamente) traduce un RF existente; nunca lo sustituye ni añade comportamiento que el RF no pida.
- **C-RF-4.** Un PR DEBE nombrar los RF que implementa; un PR sin RF asociado solo es válido para deuda técnica o infraestructura y lo dice expresamente.

### 1.2 Contrato primero, archivo casi nunca

Se sigue la misma filosofía del SDD del backend (`Brisa-Backend/docs/SDD.md`, secciones 1, 5 y 7): especificar antes de codificar **no** significa generar un `.md` por cada RF o HU.

- **C-DOC-2.** El contrato de una tarea vive en el **RF del Excel**, en el **JSON real del backend**, en lo que el usuario describe o pega en el chat (o en la tarea de Taiga) y en la **descripción del PR**. No se escribe de nuevo en un archivo aparte.
- **C-DOC-3.** **No se crean fichas por RF (`docs/specs/<modulo>/RF-XX.md`), ni `ACLARACIONES.md`, ni `TRAZABILIDAD.md`, ni ADR nuevos, ni otros `.md` de especificación o decisión técnica**, salvo que el usuario lo pida explícitamente para un caso puntual. En ese caso se usa la plantilla de la sección 4.
- **C-DOC-4.** Lo que sí debe quedar escrito de forma duradera vive en **este documento**: el estado de cada RF en la matriz (sección 6) y una nota breve por RF cuando la integración tiene reglas o diferencias que no están en el Excel ni en el código. Si una diferencia afecta al RF, se propone el ajuste sobre el Excel, que es la fuente de verdad.
- **C-DOC-5.** Los documentos que ya existen en el historial del repositorio (fichas de M03, ADR, informes de M08) se conservan como referencia histórica, sin tocarlos ni consolidarlos. Las menciones a ADR-0002, ADR-0004, etc. en este contrato remiten a esa historia y siguen vigentes como reglas.

---

## 2. Jerarquía de fuentes de verdad

Cuando dos documentos se contradicen, gana el de menor número:

1. **Especificación de Requerimientos (Excel vigente)**: qué debe hacer el sistema (RF, reglas, mensajes, códigos).
2. **Contrato de API = el JSON real que expone el backend** (rutas, cuerpos, nombres de campos, enums y errores, tal como responde hoy). El frontend se acopla a ese JSON; no se mantienen documentos paralelos de contrato que puedan desactualizarse. Si el backend cambia, el frontend se adapta y el cambio se anota en el PR (y en la nota del RF de la sección 6 si cambia una regla de integración).
3. **Design System** (`docs/prototipos/Design_System_prototipo_v1.1.html` y `src/styles/tokens.css`): cómo se ve.
4. **Decisiones técnicas**: las registradas en este documento y los ADR históricos (C-DOC-5). No se crean ADR nuevos salvo pedido explícito.
5. **`CLAUDE.md`**: convenciones de código y arquitectura.
6. **Prototipos HTML**: solo referencia visual y de lógica de validación. **Nunca** definen datos ni reglas por sí solos.

Regla: el código **NO DEBE** inventar campos, estados, endpoints, textos normativos ni códigos de error que no existan en 1 o en el JSON real del backend (2). Si falta información, se informa y se corrige la causa (sección 7); no se improvisa.

---

## 3. Arquitectura y SDD

La arquitectura basada en componentes y organizada por dominio (Feature-Based + Screaming Architecture, ver `CLAUDE.md`) es el vehículo de la trazabilidad: **una feature corresponde a un módulo de la especificación**.

| Módulo (Excel) | Feature en `src/features/` | Estado en el repo |
|---|---|---|
| M01 · Gestión de Usuario (RF-01 a RF-08, RF-163) | `users` | Presente (RF-163 por auditar) |
| M02 · Diario (RF-40 a RF-42, RF-44 a RF-52, RF-103, RF-155 a RF-157) | `diario` | Presente (parcial, ver sección 6) |
| M03 · Chat (RF-24 a RF-39, con sus variantes B y C, y RF-43) | `chat` | Presente (parcial, ver sección 6). RF-34, RF-34B y RF-35 se dejan para el final, fuera del MVP |
| M04 · Cronograma (RF-09 a RF-23, RF-22B, RF-152 a RF-154) | `cronograma` | Presente |
| M05 · Seguimiento (RF-53 a RF-83; RF-83 fusionado en RF-56) | `seguimiento` | Presente (parcial, ver sección 6; RF-57, RF-58, RF-59, RF-71, RF-73, RF-76 y RF-81 implementados; RF-77 integrado en `administracion`) |
| M06 · Gamificación y Storytelling (RF-104 a RF-121, RF-167 a RF-169) | `gamificacion`; la consulta de RF-119 la usa el personal de M08 | Presente (parcial: solo RF-119, ver sección 6) |
| M07 · Notificaciones (RF-84 a RF-102, RF-158 a RF-162, RF-164, RF-165, RF-170 a RF-172) | `notifications` | Presente (parcial, ver sección 6) |
| M08 · Administrativo (RF-122 a RF-145, RF-147 a RF-151, RF-166) | `administracion`; algunas pantallas viven en la feature dueña del dato (`cronograma`, `chat`, `notifications`) | Presente (parcial, ver sección 6) |
| Sin módulo: página pública de presentación | `landing` | Presente; no corresponde a un RF |

Los rangos salen de `Especificacion Requerimientos.xlsx`, revisado el 2026-12-18.

Cláusulas:

- **C-ARQ-1.** Cada pantalla DEBE respetar la estructura `Page.jsx` + `hooks/` + `components/` + `utils/` y ser «página delgada».
- **C-ARQ-2.** Las features NO DEBEN importarse entre sí; lo compartido va a `shared/` (cuando lo usen 2 o más features).
- **C-ARQ-3.** Toda comunicación con el backend DEBE vivir en `features/<feature>/api/` y usar `apiClient` y las constantes de `shared/utils/` (ver C-API). Los errores DEBEN lanzarse normalizados con `toApiError` (forma única de C-ERR-7), nunca como objetos planos ni como el error crudo de axios.
- **C-ARQ-4.** Las reglas de negocio puras (validaciones, transformaciones, cálculos) DEBEN vivir en `services/` para poder probarse sin interfaz.
- **C-ARQ-5.** Los catálogos y constantes derivados de la especificación (estados, enums, tipos de entrada) DEBEN vivir en `types/` con `Object.freeze` y nombrarse igual que en la especificación o el contrato.
- **C-ARQ-6.** Cuando un RF involucra dos módulos (p. ej. RF-127 administrativo autoriza algo de RF-25B chat), la pantalla vive en la feature dueña del dato y el RF se referencia desde ambos módulos en la matriz, sin importación cruzada.

### 3.1 Estructura y organización de carpetas del repositorio

#### Raíz del repositorio

```
Brisa-Frontend/
├── CLAUDE.md              → instrucciones y convenciones del proyecto
├── README.md
├── docs/                  → especificación y decisiones (ver más abajo)
├── public/                → íconos y recursos estáticos de la PWA
├── src/                   → todo el código de la aplicación
├── index.html
├── vite.config.js         → Vite + Tailwind + React Compiler
├── vitest.config.js       → pruebas
├── eslint.config.js
└── jsconfig.json
```

#### `docs/` · la especificación vive junto al código

```
docs/
├── SDD_contrato_especificacion.md   → este contrato: proceso, arquitectura, matriz (sección 6)
├── DEPLOYMENT.md                    → despliegue
└── prototipos/                      → prototipos HTML y Design System (referencia visual)
```

Regla **C-DOC-1**: `docs/` no crece por cada RF (C-DOC-3). Un documento nuevo solo se agrega cuando el usuario lo pide explícitamente; tiene una sola responsabilidad y queda enlazado desde este contrato.

#### `src/` · nivel superior

```
src/
├── main.jsx · App.jsx     → arranque de la aplicación
├── app/                   → composición global de la aplicación
├── features/              → un dominio de negocio por carpeta
├── shared/                → reutilizable por 2 o más features
└── styles/                → tokens.css (design tokens) y globals.css
```

| Carpeta | Contiene | NO contiene |
|---|---|---|
| `app/` | `router/` (rutas, `RequireAuth`, redirección por rol), `layouts/` (`AdminLayout`, `StudentLayout`, `ProtectedLayout`, `RegistrationLayout`), `providers/` (sesión, `AuthProvider`), `config/` (parámetros globales como los de sesión) | Lógica de un dominio concreto |
| `features/` | Un dominio por carpeta (`users`, `chat`, `cronograma`, …) | Código de más de una feature |
| `shared/` | `components/` (`ui`, `brand`, `navigation`), `hooks/`, `utils/` (`apiClient`, `dateUtils`, …), `data/` | Lógica de negocio de una sola feature |
| `styles/` | `tokens.css` (única fuente de valores de diseño) y `globals.css` | Estilos de un componente concreto |

#### Anatomía de una feature

```
features/<feature>/
├── api/          → llamadas al backend (único lugar con acceso a la red)
├── components/   → componentes usados solo por esta feature
├── context/      → estado local de la feature (Context + reducer)
├── hooks/        → hooks reutilizables dentro de la feature
├── pages/        → una carpeta por pantalla
├── services/     → reglas de negocio puras y validaciones
├── types/        → constantes y catálogos (Object.freeze)
├── utils/        → helpers de la feature
└── index.js      → barril: la ÚNICA superficie pública de la feature
```

Solo se crean las subcarpetas que la feature necesita; no se dejan carpetas vacías por simetría.

#### Anatomía de una página

```
pages/LoginPage/
├── LoginPage.jsx        → solo compone y pinta (página delgada)
├── LoginPage.test.jsx   → prueba de comportamiento
├── index.js             → reexporta la página (barril permitido: ver C-ORG-2)
├── hooks/useLoginPage.js → todo el estado y la lógica
├── components/          → piezas visuales que solo usa esta página
└── utils/               → estado del formulario, helpers de foco
```

Los componentes siguen el mismo patrón: `Componente/Componente.jsx` + `index.js` (+ `Componente.test.jsx`).

#### `shared/utils/`: la base de la capa `api/`

`shared/utils/` contiene los archivos que toda llamada al backend reutiliza. Las carpetas `api/` de cada feature se construyen **sobre ellos**: no crean su propio cliente HTTP ni escriben URLs completas.

| Archivo | Qué aporta | Cómo lo usa `features/<x>/api/` |
|---|---|---|
| `shared/utils/apiClient.jsx` | Instancia única de `axios`: `baseURL`, `withCredentials: true` (cookie de sesión) y cabecera `X-CSRF-Token` tomada de `localStorage` en cada petición | `import { apiClient } from '@/shared/utils/apiClient.jsx'` y luego `apiClient.get/post/patch/delete(...)` |
| `shared/utils/constans.jsx` | `BASE_URL` y la ruta base de cada módulo: `USUARIOS`, `CRONOGRAMA`, `CHAT` | `import { CHAT } from '@/shared/utils/constans.jsx'` y ``apiClient.post(`${CHAT}/sesiones/iniciar`, {})`` |
| `shared/utils/dateUtils.js` | Fechas en la zona horaria de la aplicación (`America/Bogota`) | Para convertir o formatear fechas que llegan del backend |
| `shared/utils/apiError.js` | `toApiError`: convierte cualquier error de la red o del backend a la forma única `{ status, codigo, mensaje, campo, reintentable, requestId? }` (C-ERR-7); es idempotente | `catch (error) { throw toApiError(error); }` (o lo hace el interceptor de `apiClient` cuando exista, C-ERR-6) |

Reglas (**C-API**):

- **C-API-1.** Toda función de `api/` DEBE usar `apiClient` y la constante de su módulo de `constans.jsx`; NO DEBE usar `fetch`, crear otra instancia de `axios` ni escribir `http://localhost…` a mano.
- **C-API-2.** Un módulo nuevo agrega su constante a `constans.jsx` (``export const CHAT = `${BASE_URL}/chat`;``). Es el único cambio permitido en `shared/` dentro de una rama de feature, y debe ser de una línea; cualquier otro cambio en `shared/` va en PR aparte (C-ORG-3).
- **C-API-3.** El cuerpo de un `POST`/`PATCH` sin datos se envía como `{}`, **nunca `null`**: con `Content-Type: application/json` axios serializa `null` como el texto `"null"` y el backend responde `400 Bad Request` (`Unexpected token 'n', "null" is not valid JSON`).
- **C-API-4.** `api/` devuelve el JSON del backend y, ante un error, lanza el error normalizado por `toApiError` (`status`, `codigo`, `mensaje`, `campo`, `reintentable` y `requestId` cuando existe). La traducción a modelos de interfaz y las decisiones por `status` + `codigo` van en `services/`. El tratamiento de los errores sigue C-ERR-1 a C-ERR-13 (sección 10).
- **C-API-5.** Cada endpoint vive en su propio archivo (`api/<tema>/<accion>.js`) y se importa por su ruta, sin barril (C-ORG-9). Es la base para integrar cada módulo; el módulo de chat (M03) se integra con este patrón, empezando por RF-24 (`features/chat/api/sesion/iniciarSesionConversacional.js`).

#### Relación entre carpetas y capas de la especificación

| Capa | Carpeta | Pregunta que responde | Se prueba con |
|---|---|---|---|
| Contrato con backend | `features/*/api/` | ¿Qué se envía y se recibe? | Pruebas de la capa `api` (errores tipados por `codigo`) |
| Regla de negocio | `services/`, `types/` | ¿Qué dice el RF que es válido? | Pruebas unitarias puras |
| Estado y orquestación | `hooks/`, `context/`, `utils/` | ¿Cómo reacciona la pantalla? | Pruebas de hook o de reducer |
| Presentación | `pages/`, `components/` | ¿Cómo se ve y qué muestra? | Pruebas de página (ADR-0002) |
| Identidad visual | `styles/tokens.css` | ¿Con qué valores de diseño? | Revisión contra el Design System |

#### Reglas de organización (cláusulas **C-ORG**)

- **C-ORG-1.** Las pruebas viven junto al archivo que prueban (`*.test.js` / `*.test.jsx`), no en una carpeta `__tests__` aparte.
- **C-ORG-2.** Los barriles (`index.js` que solo reexporta) se permiten únicamente donde aportan organización: la carpeta de cada componente o página y la raíz de cada feature (`features/<x>/index.js`, la superficie pública que usa el router). Entre features no hay importaciones.
- **C-ORG-9.** **No se crean archivos barril en `app/` ni en `api/`.** Un archivo que solo existe para reexportar una función de otro archivo que ya puede importarse directamente es ruido: se importa el archivo real (por ejemplo `../../../api/sesion/iniciarSesionConversacional.js`). Cada función de `api/` vive en su propio archivo y se importa por su ruta.
- **C-EXT-1.** **Extensión según el contenido.** `.jsx` SOLO si el archivo contiene JSX (componentes, páginas, layouts y providers que devuelven JSX). `.js` para todo lo demás: hooks, servicios, `api/`, `utils/`, `types/`, reducers, contextos sin JSX, configuración, constantes y pruebas sin JSX. Un `.js` con JSX o un `.jsx` sin JSX es un defecto que se corrige al detectarlo.
- **C-EXT-2.** Los archivos de prueba siguen la misma regla: `*.test.jsx` solo si renderizan JSX; si no, `*.test.js`.
- **C-ORG-3.** Un componente sube de `features/<x>/components/` a `shared/components/` solo cuando una segunda feature lo necesita. La subida se hace en un PR aparte y pequeño, no dentro de una rama de feature.
- **C-ORG-4.** Un archivo pertenece al nivel más bajo posible: componente de página → página → feature → `shared`.
- **C-ORG-5.** Los nombres de las carpetas de features y los de `api/` (carpetas, archivos y funciones) PUEDEN ir en **español o inglés**; dentro de un mismo módulo se mantiene un solo idioma. Componentes, páginas y hooks van en **inglés**. PascalCase para componentes y páginas, `use…` para hooks, camelCase para utilidades y servicios. Los textos visibles al usuario van en español.
- **C-ORG-6.** Nada de datos simulados dentro de `api/`. Los datos de demostración o de prueba van en `data/` o `test-utils/` de la feature y NO DEBEN usarse en producción.
- **C-ORG-7.** Una feature nueva nace con su módulo de la especificación: se crea la carpeta, su `index.js` y su fila en la matriz de la sección 6 en el mismo PR.
- **C-ORG-8.** Las rutas se declaran únicamente en `app/router/` y cada pantalla se asocia a su RF en la matriz.

#### Desviaciones detectadas hoy (deuda a corregir de forma gradual)

Estas diferencias entre la norma y el estado actual del repo se registran, sin corregirlas aquí, para no mezclar refactor con tareas de feature:

| Observación | Norma | Acción sugerida |
|---|---|---|
| `features/users/api/` es plano y con nombres con errores ortográficos (`obtenerConsetimiento`, `resgistratio`, `validacionConsetimeinto`) | C-ORG-5 (el español se permite; las erratas no) | Corregir las erratas en un PR aparte |
| `shared/utils/constans.jsx` (nombre con errata) | C-ORG-5 | Renombrar en un PR aparte dentro de `shared/` |
| `features/cronograma/` tiene `data/` y `test-utils/` sin norma escrita | C-ORG-6 | Documentar su uso en este contrato |
| Código anterior a C-EXT-1: unos 48 archivos `.jsx` sin JSX en `users/`, `cronograma/` y `shared/` (`api/*.jsx`, `apiClient.jsx`, `constans.jsx`, `useLogoutHandler.jsx` y algunas pruebas) | C-EXT-1, C-EXT-2 | Migrar por feature en PR aparte, a cargo de quien tenga el módulo. `features/chat/` ya cumple |
| Barriles en `app/` (`layouts/*/index.js`, `providers/index.js`) | C-ORG-9 | Eliminarlos en un PR aparte de `app/`. `features/chat/api/` ya cumple |
| `users` contiene piezas de instalación PWA | ADR-0001 (propuesta) | Esperar decisión del equipo. ADR-0006 las conecta al aviso nativo de instalación sin moverlas |
| Unos 28 archivos leen `error.response` directamente en lugar de usar el error normalizado (15 en `cronograma`, 8 en `users`, 2 en `administracion`, 1 en `diario`, 2 en `app`) | C-ERR-6, C-ERR-7 | Migrar por módulo con la HU de manejo de errores del frontend |
| `apiClient` no tiene interceptor de respuesta y el 401 de sesión expirada se maneja por separado en varias pantallas | C-ERR-6, C-ERR-10 | Activar el interceptor y el manejador único de sesión expirada **después** de migrar los archivos anteriores |
| Traductores de `status` + `codigo` repetidos en `administracion`. `participantExportApi.js` ya conserva el `mensaje` (v0.31), pero todavía lanza un objeto plano `{ status, codigo, mensaje, code }` | C-ERR-7, C-ERR-9 | Unificar en `services/` con constantes congeladas y lanzar el error normalizado |
| Cinco vistas de `chat` comparan `codigo` directamente (`SosInterventionPage`, `TaxonomyVariablesPage`, `CreateVariableForm`, `TaxonomyVariableCard`, `SyncStatus`) | C-ERR-9 | Mover la decisión a `services/` |
| `cronograma/api/InfoTemporal/getTemporalLocations.jsx` imprime la respuesta del backend con `console.error` | C-ERR-11, C-PRI-1 | Eliminar el registro |

### 3.2 Stack tecnológico, producto y equipo

#### El producto

Brisa es una **PWA (Progressive Web App) mobile-first** de apoyo **psicoeducativo y psicoconductual** para la **cesación del consumo de vapeo** (cigarrillo electrónico) en estudiantes universitarios (Universidad Surcolombiana, trabajo de grado). Ofrece, entre otros, terapia conversacional por chat (M03), diario (M02), cronograma de contenidos (M04), seguimiento (M05), gamificación (M06) y notificaciones (M07), además de un módulo administrativo para el equipo de psicología (M08).

Consecuencias para la especificación:

- Es una **aplicación web instalable**, no una app nativa de tienda. Se distribuye por URL y se instala desde el navegador.
- Maneja **datos de salud y de consumo**: la privacidad y el consentimiento informado son requisitos de primer orden (cláusulas C-PRI y C-SEG, sección 10).
- La operación sin conexión del chat y su sincronización diferida (RF-34, RF-34B y RF-35) **siguen vigentes**, pero se dejan para el final: **no hacen parte del MVP**.

#### Stack vigente

| Capa | Tecnología | Notas |
|---|---|---|
| Lenguaje | JavaScript (ES2024) | **Sin TypeScript** |
| UI | **React 19** | Aplicación web (DOM), componentes funcionales con hooks |
| Compilador | **React Compiler** (`babel-plugin-react-compiler`) | Memoriza automáticamente: no agregar `useMemo`/`useCallback` manuales sin justificación |
| Build y servidor de desarrollo | **Vite** | `npm run dev` / `npm run build` / `npm run preview` |
| Ruteo | `react-router-dom` v7 | Rutas solo en `app/router/` |
| Estilos | **Tailwind CSS 4** vía `@tailwindcss/vite` | Valores de diseño siempre desde `src/styles/tokens.css` |
| Iconos | `lucide-react` | Nunca emoji en la interfaz |
| Tipografías | Manrope (texto) e IBM Plex Mono (mono) vía `@fontsource` | Importadas en `main.jsx` |
| HTTP | `axios`, encapsulado en `shared/utils/apiClient.jsx` | Ningún acceso a red fuera de `features/*/api/` |
| Pruebas | **Vitest** | Sin jsdom ni Testing Library (ADR-0002) |
| Calidad | ESLint, Prettier, Husky + lint-staged | Verificación antes de cada commit |
| Hosting | **Cloudflare Pages** | Ver «Despliegue» |
| CI/CD | **GitHub Actions** | Ver «Despliegue» |

> **Aclaración sobre React Native.** El equipo mencionó React Native, pero el repositorio **no lo usa**: es React 19 para web con Vite, y `CLAUDE.md` fija el stack («no cambiar sin acuerdo del equipo»). Una PWA corre en el navegador y no necesita React Native; adoptarlo supondría otro proyecto (Expo/Metro, componentes nativos, sin Tailwind web ni service worker). Este contrato documenta el stack **real**. Si el equipo quiere migrar a React Native, eso es un cambio de arquitectura que exige un acuerdo del equipo, registrado en este contrato, antes de tocar el código.

Reglas del stack (cláusulas **C-STK**):

- **C-STK-1.** El stack NO DEBE cambiarse sin acuerdo del equipo, registrado en el historial de este documento.
- **C-STK-2.** NO DEBEN añadirse librerías de UI externas (MUI, Chakra, etc.) ni de iconos distintas de `lucide-react`.
- **C-STK-3.** Una dependencia nueva DEBE justificarse en el PR (qué problema resuelve, por qué no basta lo existente, peso aproximado en el bundle) y fijarse con versión concreta.
- **C-STK-4.** El gestor de paquetes DEBE ser uno solo. Hoy hay `package-lock.json` y `pnpm-lock.yaml` a la vez: el equipo debe elegir uno y eliminar el otro (ver desviaciones).
- **C-STK-5.** Las variables de entorno del cliente usan el prefijo `VITE_`. **No se guardan secretos en el frontend**: todo lo que llega al bundle es público.

#### Requisitos de PWA (cláusulas **C-PWA**)

El repositorio tiene íconos y componentes de instalación (`InstallAppButton`, `InstallSheet`, `useInstallPrompt`). Desde ADR-0006 (2026-11-21) también tiene manifiesto web y service worker generados con `vite-plugin-pwa`. Se establecen como requisitos de la especificación:

- **C-PWA-1.** La app DEBE ser instalable: `manifest.webmanifest` (nombre, `display: standalone`, colores desde los tokens, íconos 192/512 y maskable) enlazado desde `index.html`.
- **C-PWA-2.** DEBE existir un service worker con estrategia de caché explícita para el *app shell*. Los datos de salud NO DEBEN quedar en caché sin protección ni sin una regla documentada. La caché de datos del chat corresponde a RF-34 y RF-34B, fuera del MVP.
- **C-PWA-3.** La operación offline y la sincronización diferida (RF-34, RF-34B, RF-35) están pospuestas: se abordan al final, después del MVP. Cuando se retomen, se diseñan por RF y se acuerdan (RF, chat o PR) antes de implementarse.
- **C-PWA-4.** Las actualizaciones del service worker DEBEN avisar al usuario y no recargar en medio de una sesión de chat o de un registro.
- **C-PWA-5.** Se DEBERÍA medir con Lighthouse (PWA, rendimiento y accesibilidad) en cada corte de sprint.

#### Flujo de ramas y despliegue

Se manejan 3 ramas principales:

| Rama | Rol |
|---|---|
| `develop` | Integración de funcionalidades en desarrollo. |
| `test` | Rama de evaluación/QA de lo integrado en `develop`, antes de promover a `master`. |
| `master` | Producción. Al hacer merge aquí se despliega automáticamente: el backend en Render y el frontend en Cloudflare Pages. |

Flujo estándar de un desarrollador:

1. Crea su propia rama `feat/...` desde `develop`.
2. Envía el PR apuntando a `develop`.
3. Tras la revisión, el PR se mergea a `develop`.
4. Cuando se vaya a probar, `develop` se lleva a `test` y se evalúa ahí. Lo que haya que corregir vuelve a entrar por un PR a `develop`.
5. Lo ya evaluado pasa de `develop` a `master` (dispara el despliegue en Cloudflare Pages).

```
feat/... ──► PR ──► develop ──────────► master ──► despliegue (Cloudflare Pages)
 (desde develop)   (integra)          (producción)
                       │                   ▲
                       └──► test ──────────┘
                        (se evalúa antes de promover)
```

Cláusulas **C-GIT**:

- **C-GIT-1.** Toda funcionalidad nace en una rama `feat/...` creada desde `develop`. NO se trabaja directamente sobre `develop`, `test` ni `master`.
- **C-GIT-2.** El PR de una funcionalidad o corrección apunta siempre a `develop`, no a `test` ni a `master`.
- **C-GIT-3.** Una funcionalidad solo avanza de `develop` a `master` después de evaluarse en `test` y cuando está lista para producción.
- **C-GIT-4.** `master` es la única rama que despliega a producción. Un merge a `master` dispara el despliegue; por eso solo recibe lo que ya se integró en `develop` y se evaluó en `test`.
- **C-GIT-5.** El nombre de la rama sigue `feat/...` y los commits siguen Conventional Commits con la tarea (ver `CLAUDE.md`). Los PR son pequeños (< ~300 líneas) y llevan los RF que implementan (C-RF-4).

#### Despliegue: Cloudflare Pages + GitHub Actions

Hay dos workflows en `.github/workflows/`. **Ninguno corre en los PR** (C-CICD-1):

| Workflow | Cuándo corre | Qué hace |
|---|---|---|
| `frontend.yml` | Push a `master` y a `feat/despliegue-cloudflare`, o a mano | Node 22, `npm ci`, lint parcial (constantes compartidas y `functions/api/`), pruebas, prueba del proxy y build. Solo en `master`, y si `CLOUDFLARE_DEPLOY_ENABLED` vale `true`, publica en Cloudflare Pages |
| `release.yml` | Push de una etiqueta `v*.*.*` | Node 22, `npm ci`, pruebas, lint completo, build y *release* de GitHub con `dist/` comprimido |

```
PR a develop ─► revisión de una persona + Sonar (seguridad y sintaxis)

master ─► GitHub Actions: install · lint parcial · test · build ─► Producción (Cloudflare Pages)
```

| Aspecto | Decisión / requisito |
|---|---|
| Directorio de salida | `dist/` (resultado de `vite build`) |
| Comando de build | `npm run build` (o el del gestor elegido en C-STK-4) |
| Versión de Node | 22, fijada en los dos workflows y en `.nvmrc` |
| Secretos de despliegue | El token de Cloudflare, solo en *GitHub Secrets* (`CLOUDFLARE_API_TOKEN`); el ID de cuenta y el nombre del proyecto, en variables de GitHub. Nunca en el repo |
| Variables de la app | `VITE_*` configuradas por entorno (preview/producción) en Cloudflare Pages |
| Rutas de la SPA | Regla de fallback a `index.html` (archivo `_redirects` o equivalente en `public/`) para que `react-router` funcione al recargar |
| Cabeceras de seguridad | `_headers` en `public/` (CSP, `X-Content-Type-Options`, `Referrer-Policy`) y revisión de HTTPS, obligatorio para PWA |
| Dominio y backend | La API vive en otro origen: CORS y cookies de sesión (`withCredentials`, `X-CSRF-Token`) deben validarse con backend para cada entorno |

Cláusulas **C-CICD**:

- **C-CICD-1.** **Los PR no ejecutan CI**, salvo la revisión de código de seguridad o de sintaxis que hace Sonar. Antes de abrir el PR, quien lo envía DEBE correr en su equipo el lint de la feature tocada, las pruebas y el build (sección 9). GitHub Actions valida lo mismo al llegar a `master`, antes de desplegar; si falla, no se despliega.
- **C-CICD-2.** La verificación visual a 360 px se hace en local durante la revisión: no se generan *preview deployments* por PR.
- **C-CICD-3.** El despliegue a producción solo ocurre desde `master`, tras un merge aprobado (ver el flujo de ramas). No se despliega desde máquinas locales.
- **C-CICD-4.** El workflow NO DEBE imprimir secretos ni variables sensibles en los registros.
- **C-CICD-5.** Todo cambio en los workflows se refleja en esta sección (C-DOC-4).

#### Equipo de ingeniería (4 personas)

Con un equipo de 4 el proceso debe ser **ligero pero trazable**; el contrato se adapta así:

| Práctica | Acuerdo |
|---|---|
| Tamaño de PR | Pequeños (< ~300 líneas), para que la revisión sea rápida |
| Revisión | Al menos **una** aprobación de otra persona del equipo; nadie fusiona su propio PR sin revisión |
| Reparto | Una persona dueña por feature/módulo en curso, para evitar conflictos en `shared/` y en el router |
| Cambios en `shared/` | PR aparte y pequeño, avisado al resto (C-ORG-3) |
| Ramas `develop`, `test` y `master` | Protegidas: sin *push* directo; los cambios entran por PR con una aprobación, sin CI obligatorio (C-GIT, C-CICD-1) |
| Contrato con backend | El JSON real que expone el backend; el frontend se adapta a él y avisa de cualquier diferencia con el RF (C-RF-3) |
| Sincronización | `git pull --rebase` diario y revisión semanal del Excel de requerimientos (C-CAM-2) |
| Documentación | Las decisiones técnicas se registran en este contrato o en el PR; no se crean `.md` nuevos sin pedido explícito (C-DOC-3) |

Los nombres y responsabilidades concretas se describen en la sección 11.

#### Desviaciones detectadas hoy (stack y entorno)

| Observación | Norma | Acción sugerida |
|---|---|---|
| ~~No hay manifiesto web ni service worker~~ | C-PWA-1, C-PWA-2 | **Resuelto en ADR-0006** (FE-PWA-01, 2026-11-21): manifest, service worker que solo precachea el app shell y aviso de actualización. RF-34, RF-34B y RF-35 no están eliminados: quedan para el final, fuera del MVP (decisión de Samuel Perdomo, 2026-12-18, que prevalece sobre ADR-0005) |
| Conviven `package-lock.json` y `pnpm-lock.yaml` | C-STK-4 | Elegir gestor y borrar el otro lockfile |
| `lint-staged` apunta a `src/features/auth`, `student` y `psychology`, que no existen; las features reales son `administracion`, `chat`, `cronograma`, `diario`, `landing`, `notifications` y `users` | Calidad antes de commit | Actualizar `lint-staged` a las carpetas reales o a `src/**` |
| No hay `public/_redirects`; `_headers` solo tiene la caché de la PWA (ADR-0006) | Despliegue en Pages | Añadir la CSP y las demás cabeceras de seguridad en un PR aparte |

---

## 4. Estructura de una especificación — solo si el usuario la pide

**Por defecto no se crea ninguna ficha** (C-DOC-3). El contrato de un RF para la interfaz vive en el RF, en el JSON real del backend, en lo que se acuerda en el chat o la tarea y en el PR. Esta plantilla se usa únicamente cuando el usuario pide explícitamente una ficha para un caso puntual; no se propone de forma proactiva ni es un «paso 0» antes de implementar. Si se pide, la ficha NO reemplaza al RF: lo concreta para la interfaz. Se guarda en `docs/specs/<modulo>/RF-XX.md` y sigue esta plantilla:

```markdown
# RF-XX · <título exacto del Excel>

- **Versión del RF que se implementa:** X.Y.Z   (la del Excel al momento de escribir la ficha)
- **Módulo / feature:** Mxx · <feature>
- **Rol(es) que lo usan:** ESTUDIANTE | PSICOLOGO | ADMIN
- **Ruta(s):** /app/...
- **Contrato de API:** método, ruta y ejemplo del JSON real que responde (éxito y errores) | «No aplica (solo UI)» | «Pendiente»
- **Dependencias:** RF-YY, RF-ZZ

## Comportamiento esperado
Lista numerada de reglas verificables, copiadas o derivadas literalmente del RF.

## Criterios de aceptación
Formato Dado / Cuando / Entonces. Cada criterio recibe un ID: CA-XX-1, CA-XX-2…

## Estados de interfaz
carga · vacío · éxito · error (por `codigo`) · sin conexión (si aplica)

## Textos normativos
Mensajes que el RF fija y que deben mostrarse VERBATIM.

## Fuera de alcance
Qué parte del RF corresponde al backend o a otro módulo.

## Trazabilidad
Archivos de código y pruebas que lo implementan (se actualiza en el PR).
```

Reglas de calidad de lo que se acuerde para la interfaz, esté en una ficha pedida, en el chat o en el PR (**C-SPEC**):

- **C-SPEC-1.** Cada criterio de aceptación DEBE ser verificable (observable por una prueba o por una revisión manual con pasos).
- **C-SPEC-2.** Los textos que el RF declara fijos (mensajes de error, consentimiento informado) DEBEN copiarse VERBATIM y NO DEBEN parafrasearse.
- **C-SPEC-3.** El acuerdo (o el PR) DEBE indicar qué parte del RF **no** cubre el frontend para evitar implementaciones inventadas (ejemplo previo: RF-25B y RF-25C se entregaron solo como interfaz, sin peticiones HTTP).
- **C-SPEC-4.** Una ficha (si se pidió) NO DEBE contener decisiones de implementación (nombres de hooks, librerías). Eso pertenece al código o al PR.

---

## 5. Ciclo de trabajo por tarea (flujo obligatorio)

```
RF (Excel) ─► Acuerdo (chat/tarea) ─► Contrato API ─► Pruebas ─► Código ─► PR trazable
     ▲                                                                  │
     └────────────── cambio de especificación (sección 8) ◄─────────────┘
```

1. **Leer el RF vigente** y anotar su versión.
2. **Confirmar el acuerdo** con lo que el usuario describe o pega (criterios de aceptación, estados, textos). No se escribe una ficha salvo pedido explícito (sección 4). Si hay ambigüedad, se consulta antes de codificar y se corrige su causa (sección 7).
3. **Acoplarse al JSON real del backend.** Se prueba el endpoint (por ejemplo con el backend local) y el PR anota el JSON de éxito y de error tal como llega. El frontend se adapta a ese JSON y NO inventa campos. Si el endpoint aún no existe, el frontend trabaja contra la interfaz (props) y NO pone datos simulados dentro de `api/`.
4. **Escribir las pruebas** a partir de los criterios de aceptación: primero las de `services/` y `utils/` (puras), luego las de comportamiento de la pantalla (según ADR-0002, sin jsdom ni Testing Library).
5. **Implementar** siguiendo la arquitectura (sección 3) y el Design System.
6. **Abrir PR** pequeño (< ~300 líneas) que referencie RF y versión (sección 9).
7. **Actualizar la fila del RF en la matriz** (sección 6 de este documento) en el mismo PR y, si hace falta, su nota breve.

Nombre de rama y commits: ver `CLAUDE.md` (Conventional Commits con la tarea). El mensaje DEBERÍA incluir el RF: `feat(chat): consultar árboles personalizados (RF-25C, #NNN)`.

---

## 6. Matriz de trazabilidad RF ↔ código

La matriz es un artefacto vivo y se mantiene **en esta sección**; no hay un `TRAZABILIDAD.md` aparte (C-DOC-3). Estado inicial, derivado de las rutas de `AppRouter.jsx` y de las fichas históricas. **Los estados marcados «Por auditar» deben confirmarse con el equipo; no se asumen cumplidos.**

Leyenda de estado: **Cubierto** (UI + contrato + pruebas) · **Parcial** (falta algo, ver nota) · **Pendiente** (en alcance, sin código) · **Fuera de alcance FE** (lo resuelve el backend) · **Por auditar**.

| RF | Título (Excel) | Feature / ubicación | Estado inicial |
|---|---|---|---|
| RF-01 | Registro de usuarios | `users` · `CreateAccountPage` (`/registro/cuenta`) | Por auditar |
| RF-02 | Autenticación de usuarios | `users` · `LoginPage` (`/login`) | Por auditar |
| RF-03, RF-04 | Gestión de roles y permisos | `app/` (layouts y guardas de rutas) | Por auditar |
| RF-05 | Consentimiento informado y captura de línea base | `users` · `ConsentPage`, `BaselinePage`, `ReconsentPage` | Por auditar |
| RF-06 | Revisión y confirmación de datos de registro | `users` · `ReviewPage`, `RegistrationCompletedPage` | Por auditar |
| RF-07 | Recuperación de contraseña | `users` · `RecoverRequestPage`, `RecoverResetPage` | Solicitud segura RF-07 v1.1 (HU #608/#609): integrada con backend PR #156; aviso genérico tras HTTP 202 y límite HTTP 429 con mensaje del backend. Validada en la PWA compilada contra PostgreSQL local desechable para cuenta activa, inexistente, bloqueada e inactiva y ambos límites. Pendiente verificar `TRUST_PROXY` en la cadena de proxies del entorno desplegado; captcha y restablecimiento seguro corresponden a otras HU. |
| RF-08 | Cierre de sesión (incluye inactividad) | `app/providers` + `users` | Por auditar |
| RF-163 | Selección de tema de la interfaz | `users` | Por auditar |
| RF-09 a RF-20 | Estructura temporal, contenido, disponibilidad, reprogramación, unidades | `cronograma` · páginas `/app/administrativo/cronograma/*` | Por auditar. Cambio 2026-12-05: unidades continuas (ver nota «Unidades continuas»): el panel avisa de los días sin unidad y no deja activar, y crear unidad propone el día siguiente al último fin; probado con HTTP simulado |
| RF-21 | Consulta del contenido vigente por usuario | `cronograma` · `CurrentContentPage` | Por auditar |
| RF-17 | Inicialización del cronograma por usuario | Backend (sin pantalla propia). Cambio 2026-12-05: el cronograma lo fija la cohorte; se retiró `AssignSchedulePage` (`/cronograma/assignar`) | Cubierto en backend y verificado contra el backend real (ver nota «Cronograma por cohorte»). El Excel aún describe solo el cronograma base y debe ajustarse |
| RF-22, RF-23 | Ubicación temporal, información temporal | `cronograma` · `TemporalInformationPage`, `ParticipantProgressPage` | Por auditar. Cambio 2026-12-05: verificado contra el backend real que la ubicación y el cronograma mostrados son los de la cohorte desde `fecha_inicio_programa`. Cambio 2026-12-10: cada participante se muestra con su cohorte o «Sin cohorte asignada» (`ParticipantCohortLabel`); probado con HTTP simulado, pendiente la integración del backend (`feat/cohorte-del-participante`) y la prueba manual |
| RF-22B | Gestión de pausas administrativas del cronograma del usuario | `cronograma` · `CreateAdministrativePausePage` (cronograma asignado y registro), `AdministrativePauseHistoryPage` | Registro: implementado con pruebas automatizadas (HTTP simulado); verificación manual contra el backend pendiente (ver nota). Historial y anulación: por auditar. Cambio 2026-12-10: cada participante se muestra con su cohorte o «Sin cohorte asignada» (`ParticipantCohortLabel`); probado con HTTP simulado, pendiente la integración del backend (`feat/cohorte-del-participante`) y la prueba manual (también en el selector de participantes) |
| RF-152 a RF-154 | Contenido psicoeducativo y recursos | `cronograma` · `ContentFormPage`, `ContentResourcesPage` | Por auditar |
| RF-24, RF-24B | Inicialización de sesión conversacional y determinación de modalidad | `chat` · `ChatEntryPage` (`/app/estudiante/chat`), `api/sesion/iniciarSesionConversacional.js` | Parcial: integrado con `POST /chat/sesiones/iniciar` y probado con HTTP simulado; prueba manual contra el backend pendiente. RF-24B lo resuelve el backend; en el MVP solo se usa el flujo grupal |
| RF-25 | Gestión del árbol conversacional | `chat` · `GroupTreesPage`, `GroupTreeDetailPage` (`/app/administrativo/chat/grupal[/:flowId]`), `api/arbol/` | Parcial: integrado y probado con HTTP simulado; prueba manual contra el backend pendiente |
| RF-25B | Habilitar modalidad personalizada | `chat` · `ProgramModalityPage` (`/app/administrativo/chat/modalidad`), `api/modalidad/` | Parcial: integrado con `/chat/admin/modalidad` y probado con HTTP simulado; prueba manual contra el backend pendiente |
| RF-25C | Gestión de árboles personalizados por perfil clínico | `chat` · `PersonalizedTreesPage` (`/app/administrativo/chat/arboles`), `api/arbolPersonalizado/` | Parcial: crear, listar, versionar, publicar y archivar integrados y probado con HTTP simulado; prueba manual contra el backend pendiente |
| RF-26 | Presentación de mensajes del chat | `chat` · `ChatConversationPage` (`/app/estudiante/chat/sesion/:idSesion`), `api/sesion/obtenerNodoActual.js`, `services/nodoActual.js` | Parcial: integrado y probado con HTTP simulado; prueba manual contra el backend pendiente |
| RF-26B | Presentación del árbol personalizado según perfil clínico | `chat` | Fuera del MVP: solo se usa el flujo grupal (RF-26B v1.3) |
| RF-27, RF-28, RF-29 | Captura de respuestas, validación y transición | `chat` · `components/NodeInput/` (un componente por tipo de entrada), `api/sesion/enviarRespuesta.js`, `services/resultadoRespuesta.js` | Parcial: integrado con `POST /chat/sesiones/{id}/respuestas` y probado con HTTP simulado; prueba manual contra el backend pendiente. La validación y la transición las decide el backend |
| RF-27B | Recolección de variables clínicas de perfil en terapia grupal | `chat` · marca de captura en `GroupTreeDetailPage` (`services/nodosAdmin.js`) | Parcial: la marca del nodo está en el editor; la recolección es del backend. Prueba manual pendiente |
| RF-30 | Persistencia de interacciones del chat | `chat` · `api/sesion/enviarRespuesta.js` | Parcial: la persistencia es del backend; el envío está integrado y probado con HTTP simulado; prueba manual contra el backend pendiente |
| RF-31, RF-32 | Estado conversacional y recuperación de sesión | `chat` · `ChatEntryPage`, `ChatConversationPage`, `api/sesion/obtenerHistorialInteracciones.js` | Parcial: integrado y probado con HTTP simulado; prueba manual contra el backend pendiente (ver «Nota RF-24 / RF-31») |
| RF-33 | Soporte multimedia en el chat | `chat` · `ChatMediaBlock` | Parcial: implementado con pruebas automatizadas; prueba manual pendiente |
| RF-34, RF-34B, RF-35 | Operación offline, precarga del árbol y sincronización diferida | `chat` · `ChatOfflinePage`, `services/offline/`, `services/sincronizacion/`, `storage/` | **Pospuesto: se deja para el final, fuera del MVP.** Hay código adelantado que se prueba con un simulador; el backend aún no expone sus endpoints |
| RF-36 | Etiquetado semántico de variables capturadas | `chat` · `TaxonomyVariablesPage` (`/app/administrativo/chat/variables`), `api/taxonomia/` | Parcial: la administración de variables está integrada y probado con HTTP simulado; prueba manual contra el backend pendiente. El etiquetado es del backend |
| RF-37 | Manejo de errores en la interacción conversacional | `chat` · `api/sesion/reportarErrorCliente.js` | Parcial: integrado con `POST /chat/errores-cliente` y probado con HTTP simulado; prueba manual contra el backend pendiente |
| RF-39, RF-39B | Evento interno para M05 y perfil clínico vigente | Backend (sin pantalla propia) | Fuera de alcance FE |
| RF-43 (con RF-25) | Botón SOS Craving | `chat` · `SosButton` (global en `StudentLayout`), `SosInterventionPage` (`/app/estudiante/sos`), `services/sos/`; autoría del flujo: `SosFlowsPage` (`/app/administrativo/chat/sos`) y el árbol en `/sos/:flowId` | Parcial: MVP frontend implementado y probado con HTTP simulado (autoría del flujo, además, contra el backend en local); RF-43 v2.0 (pregunta del deseo, omisión, `COMPLETA`/`INCOMPLETA`, elección de retomar y paleta fría) implementado y probado con HTTP simulado en v0.40, con pruebas manuales desde la PWA satisfactorias contra el backend local; integración contra el backend desplegado y medición de < 300 ms en navegador pendientes (ver «Nota RF-43» y «Nota RF-43, autoría del flujo») |
| RF-40 | Creación de entradas de diario | `diario` · `api/configuracion/`, `api/entradas/`, `services/`, `pages/NewDiaryEntryPage/` (`/app/estudiante/diario/nueva`) | Implementado con los endpoints de `develop` y probado con mocks; pendiente la prueba manual con el backend y la BD de desarrollo. CA-8 (sugerencia aceptada) cubierto con RF-49 |
| RF-42 | Registro de estado emocional en la entrada | `diario` · `api/catalogos/`, `services/`, `pages/NewDiaryEntryPage/` (`/app/estudiante/diario/nueva`) | Implementado con los endpoints de `develop` (BE #106) y probado con mocks; pendiente la prueba manual con el backend y la BD de desarrollo (ver nota) |
| RF-44 | Captura automática de contexto temporal | `diario` · `api/entradas/`, `services/` (nunca envía fecha ni hora), `pages/NewDiaryEntryPage/` (`/app/estudiante/diario/nueva`) | Implementado con los endpoints de `develop` (BE #106) y probado con mocks; pendiente la prueba manual con el backend y la BD de desarrollo (ver nota) |
| RF-45 | Control de extensión de la entrada | `diario` · `api/configuracion/`, `services/conteoPalabras.js`, `pages/NewDiaryEntryPage/` (`/app/estudiante/diario/nueva`) | Implementado con los endpoints de `develop` (BE #106) y probado con mocks; pendiente la prueba manual con el backend y la BD de desarrollo (ver nota) |
| RF-46 | Almacenamiento inmutable de entradas | `diario` · `api/entradas/` (solo crea; sin edición ni borrado), `pages/NewDiaryEntryPage/` (`/app/estudiante/diario/nueva`) | Implementado con los endpoints de `develop` (BE #106) y probado con mocks; pendiente la prueba manual con el backend y la BD de desarrollo (ver nota) |
| RF-103 | Registro del nivel de deseo de consumo en la entrada del diario | `diario` · `services/entradaDiario.js`, `pages/NewDiaryEntryPage/` (`/app/estudiante/diario/nueva`) | Implementado y probado con mocks; pendiente la prueba manual (ver notas) |
| RF-41 | Guía de escritura para el diario | `diario` · `api/guias/`, `services/guiasDiario.js`, `pages/NewDiaryEntryPage/` (`GuiasOpcionales`, `useGuiasOpcionales`) | Implementado con `GET /diario/guias` de `develop` y probado con mocks; pendiente la prueba manual con guías reales, incluido el cambio de unidad (ver nota) |
| RF-47, RF-48 | Historial cronológico y aislamiento por usuario | `diario` · `api/historial/`, `services/historialDiario.js`, `utils/diaBogota.js`, `pages/DiaryHistoryPage/` (`/app/estudiante/diario`) | Parcial: implementado y probado con HTTP simulado; el backend (`develop`) ya permite leer el historial sin consentimiento vigente, en solo lectura (RF-52). Pendiente la prueba manual contra el backend real (ver nota) |
| RF-49, RF-156 (lectura) | Nube de palabras sugerida (HU #413) | `diario` · `api/sugerencias/`, `services/controladorNube.js`, `services/sugerenciaDiario.js`, `components/SuggestedWordsCloud/` (montada en `StudentLayout`), precarga en `pages/NewDiaryEntryPage/` | Cubierto y verificado contra el backend real con una base local (ver nota). Falta que psicología apruebe el banco de palabras y los títulos |
| RF-50, RF-51 | Diario | `diario` | Pendiente |
| RF-157 | Supresión o anonimización de entradas por solicitud del titular | `diario` | Por auditar |
| RF-155 | Catálogo de estados emocionales (HU #435) | `diario` · `api/catalogos/`, `pages/NewDiaryEntryPage/`, filtro de `pages/DiaryHistoryPage/` | Cubierto: los estados salen siempre del backend; si se publica otra versión con el formulario abierto, al rechazarse el estado se recargan los vigentes sin perder el texto ni el deseo. Verificado contra el backend real con una base local. Sin pantalla administrativa: RF-155 la excluye del MVP |
| RF-52 | Protección de privacidad de las entradas | `diario` · `pages/NewDiaryEntryPage/components/EntryTextArea.jsx` | Parcial: advertencia permanente del editor (Restricciones). El resto del RF (acceso, cifrado, auditoría) es de otro alcance |
| RF-57, RF-58 | Frecuencia diaria, promedio por unidad y tendencia de consumo del estudiante | `seguimiento` · `api/consumo/consultarFrecuenciaConsumo.js`, `services/consumptionFrequency.js`, `pages/ConsumptionFrequencyPage/` | Implementados e integrados con `GET /seguimiento/me/frecuencia-consumo`. Validación real exitosa desde la PWA el 2026-12-18. |
| RF-59 | Racha de días sin vapeo y señal `RACHA_EN_PAUSA` | `seguimiento` · `api/racha/consultarRacha.js`, `services/streak.js`, `types/streak.js`, `components/StreakCard/`, `pages/ConsumptionFrequencyPage/` (`/app/estudiante/progreso/frecuencia`) | Implementado e integrado con `GET /seguimiento/me/racha`; pruebas automatizadas de la feature. El frontend solo presenta la racha y el máximo histórico calculados por M05; el cálculo de ausencias y la emisión de la señal son del backend. Validación manual desde la PWA el 2026-12-18 (recorrido principal); `EN_PAUSA`, ausencias prolongadas, la señal y los datos tardíos no se verificaron manualmente. |
| RF-73, RF-81 | Resumen «Mi progreso» del estudiante y acceso solo a sus propios datos | `seguimiento` · `api/resumen/consultarResumen.js`, `types/progressSummary.js`, `services/progressSummary.js`, `pages/ProgressSummaryPage/` (`/app/estudiante/progreso`); destino «Progreso» en `app/layouts/StudentLayout/` | Implementado e integrado con `GET /seguimiento/me/resumen`; pruebas automatizadas de la feature y de la navegación. El frontend solo presenta lo persistido por M05 y nunca envía `id_usuario`. Validación manual desde la PWA (recorrido principal, sin unidad cerrada); los estados `DESACTUALIZADO` (con datos), `CALCULANDO` y `ERROR_CALCULO` y los resultados de cierre no se verificaron manualmente (ver nota). |
| RF-71, RF-76 | Historial de progreso por unidad e histórico de indicadores del estudiante | `seguimiento` · `api/historico/consultarHistorico.js`, `types/indicatorHistory.js`, `services/indicatorHistory.js`, `pages/IndicatorHistoryPage/` (`/app/estudiante/progreso/historico`); acceso desde «Mi progreso» | Implementado e integrado con `GET /seguimiento/me/historico` (indicador y rango); pruebas automatizadas de la feature y de la navegación. El frontend solo presenta lo persistido por M05, en el orden del backend, y nunca envía `id_usuario`. Validación manual principal en la PWA realizada con los datos de `brisa_dev`; los escenarios de unidades cerradas quedan pendientes de integración. Discrepancia abierta entre el RF y el backend sobre los valores de la unidad en curso (ver nota). |
| RF-77 | Exposición del seguimiento por participante a M-08 (listado RF-142, ficha RF-128, historial RF-129, exportación RF-145, bandeja y atención RF-146 y RF-147) | `administracion` · `ParticipantTrackingPage`, `ParticipantTrackingProfilePage`, `PendingAlertsPage`, `ParticipantExportButton`; `api/seguimientoParticipantesApi.js`, `api/alertasPendientesApi.js`, `api/participantExportApi.js` | Integrado con el backend (puerto y adaptador de M-05 implementados en el backend por Samuel Perdomo). Frontend auditado y corregido en v0.38, sin datos ficticios; pruebas automatizadas y validación manual en la PWA superadas, salvo la descarga CSV con filas (pendiente del primer cierre de unidad). Ver «Nota RF-77». |
| RF-53 a RF-83 (excepto RF-57, RF-58, RF-59, RF-71, RF-73, RF-76, RF-77 y RF-81) | Seguimiento | `seguimiento` y `administracion` | Cobertura parcial; consultar las filas específicas de cada requerimiento. |
| RF-119 | Registro de cambios de la historia y de Brisa (consulta del personal, solo lectura) | `gamificacion` · `NarrativeHistoryPage` (`/app/administrativo/participantes/:codigoParticipante/historial-narrativo`), `BrisaHistoryPage` (`/app/administrativo/narrativa/brisa`), `ParticipantNarrativeLink` (lo entrega `app/router` a la ficha, C-ARQ-2), `api/narrativeHistory/` | Integrado con `GET /admin/participantes/:codigo_participante/historial-narrativo` y `GET /admin/narrativa/brisa/historial`. Pruebas automatizadas; recorrido manual en navegador contra el backend local antes de mover las pantallas a la feature. Sin datos reales hasta que M06 emita eventos. Muestra qué cambió y cuándo, no quién. |
| RF-104 a RF-118, RF-120, RF-121, RF-167 a RF-169 | Gamificación y storytelling (usa `--accent-*`) | `gamificacion` | Pendiente |
| RF-84 a RF-86 | Banco de mensajes, términos restringidos y momentos de entrega | `notifications` · `NotificationContentPage`, `api/` | Parcial: integrado y probado con HTTP simulado; prueba manual pendiente |
| RF-87 a RF-89 | Límite diario, intervalo mínimo y franjas horarias | `notifications` · `NotificationSettingsPanel`, `api/getNotificationSettings.js`, `api/updateNotificationSetting.js` | Parcial: configuración integrada y probada con HTTP simulado; la aplicación de las reglas es del backend |
| RF-90 a RF-102, RF-158 a RF-162, RF-164, RF-165, RF-170, RF-171 | Notificaciones: entrega, historial, métricas, bandeja e identidad | `notifications` · suscripción push (`PushNotificationsPrompt`) e identidad del emisor (RF-170) | Pendiente / mayormente backend. Existe la suscripción push; el resto, por auditar |
| RF-172 | Aviso al equipo por nuevo estudiante | `app` · `public/push-sw.js` (destino `PARTICIPANTES` → `/app/administrativo/cohortes`), `NotificationNavigationListener` en el router y retorno al destino tras iniciar sesión (`RequireAuth`, `useLoginPage`, `getReturnPath`) | Implementado con pruebas automáticas (HU-25); el texto y el envío son del backend. Prueba manual en dispositivos pendiente |
| RF-122 a RF-145, RF-147 a RF-151, RF-166 | Módulo administrativo | `administracion` y, cuando aplica, la feature dueña del dato | Parcial: las filas siguientes detallan los RF con pantalla; el resto, por auditar |
| RF-123 | Bitácora de auditoría administrativa (consulta) | `administracion` · `AuditLogPage` (`/app/administrativo/auditoria`), `AuditEntryCard`, `AuditActor` | Integrada con `GET /administrativo/auditoria`. Cambio 2026-11-30: actor visible (quién realizó cada acción); implementado con pruebas automatizadas (HTTP simulado), verificación manual contra el backend pendiente (ver nota) |
| RF-124 | Gestión de cohortes de participantes | `administracion` · `CohortFormPage`, `CohortDetailPage`, `CohortForm`; `cronograma` · `ScheduleCard`, `SchedulePanelPage` | Integrada. Cambio 2026-12-05: un cronograma por cohorte (selector con libres, no disponibles con motivo y base excluido), duración de la plantilla y acceso al panel del cronograma; probado con HTTP simulado y recorrido contra el backend real (ver nota «Cronograma por cohorte») |
| RF-125 | Gestión de participantes activos de una cohorte | `administracion` · `CohortDetailPage`, `ParticipantAssignmentPanel` | Integrada. Cambio 2026-12-05: asignar y retirar mueve el cronograma del participante (sin cambios de interfaz); verificado contra el backend real |
| RF-132 | Vista agregada de la cohorte activa | `administracion` · `CohortAggregatePage` (`/app/administrativo/cohortes/:idCohorte/vista-agregada`) | Integrada con `GET /admin/cohortes/:id_cohorte/vista-agregada` (RF-78), con filtros de modalidad y unidad temporal, y probada con HTTP simulado. El backend la alimenta con el M05 real. Sin demostración. Validada manualmente desde la PWA con datos reales (v0.39, ver nota) |
| RF-133 | Vista agregada de progresión narrativa y gamificación | `administracion` · `CohortNarrativePage` (`/app/administrativo/cohortes/:idCohorte/vista-narrativa`) | Integrada con `GET /admin/cohortes/:id_cohorte/vistas/narrativa` y probada con HTTP simulado. Sin datos hasta que M06 exponga RF-117: el backend responde «fuente no disponible». Prueba manual contra el backend pendiente (ver nota) |
| RF-134 | Vista agregada de efectividad de notificaciones | `administracion` · `CohortNotificationsPage` (`/app/administrativo/cohortes/:idCohorte/vista-notificaciones`) | Integrada con `GET /admin/cohortes/:id_cohorte/vistas/notificaciones` y probada con HTTP simulado. Sin datos hasta que M07 exponga RF-101: el backend responde «fuente no disponible». Prueba manual contra el backend pendiente (ver nota) |
| RF-140 | Dashboard principal | `administracion` · `CohortDashboard`, montado en `PsychologyHomePage` (`/app/administrativo`) | Integrado con el backend. M05 ya es real en el backend; las fuentes agregadas de M06 (RF-117) y M07 (RF-101) siguen pendientes y el panel llega `PARCIAL`. Validado manualmente desde la PWA (v0.39, ver nota). |
| RF-141 | Evolución temporal de indicadores por unidad del cronograma | `administracion` · `CohortEvolutionPage` (`/app/administrativo/cohortes/:idCohorte/evolucion`) | Integrada con el backend (RF-78), con filtros de modalidad y de alcance (`incluir_historicas`). El proveedor M05 ya es real en el backend. Sin demostración. Validada manualmente desde la PWA con unidades insuficientes y todos los filtros (v0.39); pendientes la evolución con dos unidades cerradas y el rango de fechas de RF-135 (ver nota). |
| RF-144 | Exportación CSV de indicadores agregados de la cohorte activa | `administracion` · `CohortExportButton` en `CohortDetailPage` | Integrado con el endpoint de RF-144 (ver nota) |
| RF-142 | Listado de participantes de una cohorte con sus indicadores | `administracion` · `ParticipantTrackingPage` (`/app/administrativo/cohortes/:idCohorte/seguimiento`) | Integrado con el endpoint real y probado con HTTP simulado; tabla ordenable, consulta en la URL y debounce de 300 ms (v0.14); tres contadores de alertas (activas, atendidas y resueltas, PR #169 del backend) en v0.41, con validación manual desde la PWA satisfactoria (2026-12-21). Pendiente: rendimiento HTTP y de extremo a extremo, y la prueba con el M05 real que ya usa el backend (ver notas) |
| RF-128 | Ficha individual de seguimiento de un participante | `administracion` · `ParticipantTrackingProfilePage` (`/app/administrativo/cohortes/:idCohorte/seguimiento/:codigoParticipante`) | Integrada con el endpoint real y probada con HTTP simulado. Cambio 2026-11-30: pestañas «Seguimiento» y «Alertas» y errores con el `mensaje` del backend; RF-130, RF-131 y M04 siguen solo en demostración (ver «Nota RF-128 y RF-129, pestañas»). Prueba manual pendiente |
| RF-129 | Historial de alertas de un participante | `administracion` · pestaña «Alertas» de `ParticipantTrackingProfilePage` (`?pestana=alertas`), `AlertHistorySection` | Integrado con el endpoint real y probado con HTTP simulado; solo lectura, paginado de 20 (ver «Nota RF-128 y RF-129, pestañas»). Prueba manual pendiente |
| RF-145 | Exportación CSV individual del historial cuantitativo de un participante | `administracion` · `ParticipantExportButton` y `ParticipantExportDialog` en `ParticipantTrackingProfilePage` | Implementada contra el endpoint real y probada con HTTP simulado; se habilita cuando la API confirma el código A7 del participante y sigue deshabilitada en la demostración. Los errores muestran el `mensaje` del backend (v0.31). Prueba manual pendiente (ver nota) |
| RF-146 | Bandeja de alertas pendientes por cohorte | `administracion` · `PendingAlertsPage` (`/app/administrativo/cohortes/:idCohorte/alertas/pendientes`) | Integrada con el endpoint real, probada con HTTP simulado; pendiente la prueba con el M05 real que ya usa el backend (ver nota) |
| RF-147 | Marcar alerta como atendida (irreversible, con motivo) | `administracion` · `AttendAlertDialog` en `PendingAlertsPage` | Integrada con el endpoint real, probada con HTTP simulado; prueba contra backend de integración pendiente (ver nota) |
| RF-38 | Trazabilidad de la interacción conversacional (consulta administrativa) | `administracion` · `ParticipantSessionsPage`, `SessionTraceabilityPage` (`/app/administrativo/chat/participantes/:codigoParticipante/sesiones[/:idSesion/trazabilidad]`) | Parcial: integración HTTP real implementada y probada con HTTP simulado; verificación contra el backend desplegado y código A7 de M08 pendientes (ver nota). Cambio 2026-12-10: la cabecera de ambas pantallas muestra la cohorte vigente del participante o «Sin cohorte asignada», junto al código A7; probado con HTTP simulado, prueba manual pendiente. La cohorte reduce el anonimato en grupos pequeños |
| RF-48, RF-52 | Consulta administrativa seudonimizada y auditada del diario | `administracion` · `ParticipantDiaryPage` (`/app/administrativo/participantes/:codigoParticipante/diario`), `ParticipantDiaryLink` en la ficha RF-128 | Implementada y probada con HTTP simulado contra el contrato de la rama backend `feat/m08-diario-admin-roles-filtros`; integración real con Neon y auditoría real pendientes (ver nota) |
| RF-79, RF-136 | Configuración global de los parámetros de seguimiento de M05 desde M08 | `administracion` · `ThresholdSettingsPage` (`/app/administrativo/configuracion/umbrales`), `ThresholdParameterCard`, `ThresholdEditors`; sección «Parámetros» de `AdminLayout` | Implementada y probada con HTTP simulado contra `GET` y `PATCH /admin/configuracion/umbrales` de `Brisa-Backend/develop`; sin escrituras reales en Neon, validación manual supervisada pendiente (ver nota) |

Nota «Cronograma por cohorte» (HU «El cronograma se asocia a la cohorte, no al participante»; RF-17, RF-22, RF-124 y RF-125; ramas `feat/administracion-cronograma-por-cohorte` en el frontend y `feat/administrativo-cronograma-por-cohorte` en el backend; contrato del backend `docs/CONTRATO_HU_CRONOGRAMA_POR_COHORTE.md`):

- **Contrato:** `GET /cronograma/obtener-cronogramas` agrega a cada cronograma `cohorte: { idCohorte, nombreCohorte } | null`, `inicioPlantilla` y `finPlantilla` (camelCase, como el resto del payload). `administracion/api/cohortesApi.js` los traduce a `isBase`, `cohort` y `templateStart`/`templateEnd`; la feature `cronograma` lee el JSON tal cual (`utils/scheduleCohort.js`).
- **Formulario de cohorte:** solo se eligen cronogramas activos y libres. El base y los de otra cohorte se listan como «Cronogramas no disponibles», con el motivo en texto. Junto a las fechas se muestra la duración de la plantilla, y se avisa antes de enviar si el periodo no coincide. Al editar, la duración solo se revisa si cambian las fechas o el cronograma.
- **Errores por `codigo`:** `CRONOGRAMA_YA_ASIGNADO_A_COHORTE`, `CRONOGRAMA_BASE_NO_ASIGNABLE`, `CRONOGRAMA_NO_ACTIVO` y `CRONOGRAMA_NO_ENCONTRADO` se muestran en el campo del cronograma, y refrescan el catálogo. `FECHAS_COHORTE_NO_COINCIDEN_CRONOGRAMA` se muestra en la fecha de fin y `FECHA_INICIO_COHORTE_NO_EDITABLE` en la de inicio. El `mensaje` del backend, que nombra el cronograma y la cohorte, se muestra tal cual. Al retirar, `CRONOGRAMA_BASE_NO_DISPONIBLE` llega por el aviso de error que ya existía.
- **Cronogramas:** el listado y el panel indican la cohorte, «Cronograma base» o «Sin cohorte». El panel enlaza al detalle de la cohorte. El detalle de la cohorte enlaza al panel del cronograma (salvo en demostración). Se eliminó la asignación manual (`AssignSchedulePage`, su ruta, la entrada del menú y `assingSchuldeToUser`).
- **Recorrido contra el backend real (2026-12-05):** base local desechable, 51 pasos HTTP, todos con el status esperado.
  - Cronograma base y piloto creados con unidades, contenidos y recursos, y activados.
  - Rechazos con nombres: periodo que no coincide (422), base (422) y segunda cohorte con el mismo cronograma (409).
  - Cohorte activada y 2 participantes asignados.
  - Como estudiante: el cronograma y el contenido vigente son los de la cohorte desde `fecha_inicio_programa` (medianoche de Bogotá). En el chat (RF-24), el nodo de la semana 2 queda en espera hasta el día 8 del programa.
  - Retiro: vuelve al base desde `now()` y su pausa futura queda `ANULADA`.
  - El estudiante sin cohorte sigue en el base (CA-I2).
  - La asignación individual responde 409 `ASIGNACION_POR_COHORTE`.
  - La interfaz no se recorrió en un navegador; sus piezas tienen pruebas con HTTP simulado que usan el JSON real.

Nota «Unidades continuas» (HU «Unidades temporales continuas, sin días libres»; RF-09 a RF-24; rama `feat/cronograma-unidades-continuas`; contrato del backend `docs/CONTRATO_HU_UNIDADES_TEMPORALES_CONTINUAS.md`):

- **Regla:** la fecha de fin de una unidad es su último día (inclusivo), y cada unidad empieza el día siguiente al fin de la anterior. Antes el cálculo del estudiante dejaba fuera el día de fin, y en cada cambio de unidad había un día sin unidad vigente.
- **Panel:** en un cronograma inactivo, `utils/temporalUnitContinuity.js` detecta los días sin unidad (o compartidos) con la misma regla que el backend. El panel los lista con nombres y fechas y deshabilita «Validar y activar». La unidad cuenta como «activa» hasta el final de su último día.
- **Crear unidad:** el inicio llega prellenado con el día siguiente al último fin (`suggestedStartDate` en el `state` de la navegación), y el campo de fin explica que es el último día de la unidad.
- **Duración de la cohorte:** la regla de fechas no cambia, pero el texto «El cronograma «X» dura N días» cuenta el primer y el último día (una plantilla del 4 al 17 dura 14 días), igual que el mensaje de `FECHAS_COHORTE_NO_COINCIDEN_CRONOGRAMA`.
- **Errores:** si el backend rechaza la activación con `UNIDADES_TEMPORALES_NO_CONTINUAS` (422), el diálogo de activación muestra su `message` tal cual, igual que el resto de rechazos de activación.

Nota RF-24 / RF-31 (terapia completada): un estudiante completa una sola vez cada árbol publicado (flujo y versión). Si `POST /chat/sesiones/iniciar` responde con `sesion.estado_actual = 'COMPLETADA'` (con `reanudada: false`), el backend no creó otra sesión: devuelve la sesión completada del árbol vigente con su nodo final e `historial_reciente`. `ChatEntryPage` muestra entonces «¡Has terminado tu terapia!», indica que las respuestas quedaron guardadas y que podrá comenzar otra conversación cuando se publique un nuevo árbol para su modalidad y perfil; no ofrece «Comenzar» ni «Continuar», solo «Ver conversación» (consulta de solo lectura en `ChatConversationPage`) y «Volver al inicio». El estado `COMPLETADA` prevalece sobre `reanudada`.

Nota RF-22B (registro de pausas administrativas con el cronograma del participante; ramas `feat/cronograma-validar-pausa-rf22b` en el backend y `feat/cronograma-cronograma-asignado-pausa-rf22b` en el frontend; RF-22B v1.0): al elegir un participante, el administrativo ve a qué cronograma pertenece y entre qué fechas va, antes de llenar el formulario.

- **Contrato:** `GET /cronograma/usuarios/{id_usuario}/cronograma-asignado` (ADMINISTRATIVO y COORDINADOR_PSI, sesión COMPLETA, `Cache-Control: no-store`) responde `{ tiene_cronograma, id_cronograma, nombre_cronograma, estado_cronograma, fecha_inicio_usuario, fecha_fin_usuario, puede_registrar_pausa, motivo_no_disponible, mensaje_no_disponible }`. El POST de pausas rechaza con `{ status, codigo, mensaje }`: 404 `PARTICIPANTE_NO_ENCONTRADO`; 422 `SIN_CRONOGRAMA_ASIGNADO`, `CRONOGRAMA_NO_ACTIVO`, `CRONOGRAMA_SIN_UNIDADES` y `FECHA_INICIO_FUERA_RANGO` (con el rango); 409 `PAUSA_SOLAPADA` (con las fechas de la pausa con la que choca); 400 `FECHAS_PAUSA_INVALIDAS`; 500 `ERROR_REGISTRO_PAUSA`. `mensaje_no_disponible` es el mismo texto que el POST daría para ese motivo.
- **Interfaz:** tarjeta «Cronograma asignado» (nombre, estado con texto e ícono, inicio y fin en `dd/MM/yyyy`) con estados cargando, listo, no disponible y error. Sin cronograma o con uno no disponible, «Registrar pausa» queda deshabilitado y se muestra `mensaje_no_disponible` tal cual. La fecha de inicio lleva `min`/`max` y el rango como pista; es una validación previa (C-ERR-5). Los rechazos se normalizan con `toApiError` y se decide por `codigo`.
- **Fechas:** cada día elegido se envía como medianoche de Bogotá (`YYYY-MM-DDT00:00:00-05:00`). El primer día permitido es el primero cuya medianoche no queda antes de `fecha_inicio_usuario`; el último, el día de `fecha_fin_usuario` en Bogotá.
- **Cambio de participante:** la consulta anterior se cancela y su respuesta tardía se descarta.
- **Verificación:** pruebas automatizadas (Vitest en `node`, HTTP simulado) de servicios, API, hook, tarjeta, formulario y página. Pendiente la verificación manual contra el backend de los cinco casos (sin cronograma, cronograma INACTIVO, inicio fuera de rango, solapamiento y registro exitoso), que se documenta en el PR.

Nota RF-37 (errores de la conversación; ajusta RF-27 y RF-32): el frontend del chat presenta los errores que decide el backend (ADR-0004) y permite retomar la conversación desde un estado seguro sin perder las respuestas registradas.

- **Manejo de errores:** los errores HTTP de la conversación se normalizan con `toApiError` (`{ status, codigo, mensaje, campo, reintentable }`) y los de `POST /chat/sesiones/iniciar` con `toChatApiError`; se decide por `codigo` y estado HTTP, nunca por el texto. Se muestra el `mensaje` seguro del backend; los únicos textos propios son los de ADR-0004 D2 (sin conexión y respuesta sin mensaje). Solo la falta de respuesta y los 5xx son reintentables; ningún 409 lo es. Nunca se muestran trazas, SQL, rutas internas ni otros detalles técnicos. Cada petición de la conversación (inicio, nodo actual, historial, respuestas y reporte de errores) envía un `X-Request-Id` generado en el cliente, y el error conserva `requestId`: el que devolvió el servidor o, si no hubo respuesta, el enviado. `toChatApiError` no trata un error HTTP ya normalizado como falta de conexión. `CHAT_ERROR_CODE` incorpora los códigos del filtro conversacional del backend (entre ellos `ESTADO_INCONSISTENTE`, `RECURSO_NO_DISPONIBLE` y `LIMITE_REPORTES`). Los demás módulos que comparten `apiClient` no cambian: `requestId` solo se agrega cuando existe.
- **Límite de errores (ErrorBoundary):** `ChatErrorBoundary` envuelve `ChatConversationPage`. Un error inesperado al presentar la conversación no derriba la aplicación: se muestra «Ocurrió un error inesperado. Inténtalo de nuevo.» y «Tus respuestas guardadas no se perdieron.», con «Reintentar» (vuelve a montar la conversación, que se recarga desde el servidor) y «Volver al chat». No se muestra ni se envía el detalle técnico. Los errores de las peticiones HTTP no llegan a este límite: los tratan el hook y los servicios.
- **Respuestas inválidas:** en el mismo nodo se cuentan las respuestas rechazadas por validación del backend (HTTP 400, salvo `TIPO_ENTRADA_NO_PERMITIDO`), una sola vez por `id_interaccion`; no cuentan los errores de red, los 409 ni los 5xx. Al tercer rechazo consecutivo se muestra «Parece que estás teniendo dificultades con esta pregunta. Si lo necesitas, puedes pedir ayuda para continuar.» con el botón «Pedir ayuda». El contador se reinicia cuando se acepta una respuesta o cambia el nodo. La respuesta sigue editable, el historial se conserva y la pregunta no se omite («Omitir nodo» sigue pendiente en A5). Como no existe un flujo de ayuda para el estudiante, «Pedir ayuda» solo muestra una orientación para contactar al equipo de psicología, sin rutas ni endpoints propios; la integración real con RF-43 (SOS) sigue pendiente.
- **Recursos multimedia:** se conserva RF-33. Un recurso que no carga provoca una única recarga del nodo para obtener URL nuevas; si sigue sin cargarse, se marca como no disponible, el resto de la conversación continúa y su `idRecurso` viaja en `recursos_no_presentados` del siguiente envío. Un `503 RECURSO_NO_DISPONIBLE` al cargar el nodo muestra el mensaje del backend con «Reintentar» manual. La recuperación de un recurso nunca reenvía una respuesta, y un POST de respuesta cuyo resultado es incierto no se reenvía automáticamente: el reintento es manual y reutiliza el mismo `id_interaccion`.
- **Registro de errores del cliente:** `POST /chat/errores-cliente` (cookie y `X-CSRF-Token`) se usa solo para lo que el backend no puede registrar: `ERROR_PRESENTACION` (desde `ChatErrorBoundary`), `RECURSO_NO_DISPONIBLE` (recurso que sigue sin mostrarse tras el reintento) y `SIN_CONEXION`. El cuerpo lleva solo `codigo` e `id_sesion` (si es un UUID): nunca trazas, mensajes, respuestas del estudiante ni URL. Los errores HTTP no se vuelven a reportar porque el backend ya los registra. Es una operación secundaria: nunca lanza ni bloquea la conversación, y un fallo del propio reporte no se reporta. Límite propio: un mismo código por sesión una vez por minuto, como máximo 5 reportes por minuto (el backend admite 10) y una pausa de un minuto tras un 429.
- **Recuperación ante 409:** ante un 409 `NODO_DESACTUALIZADO` o `ESTADO_INCONSISTENTE` en una conversación en curso, la respuesta pendiente se descarta (no se repite) y el último estado válido se pide a `POST /chat/sesiones/iniciar`, como en RF-32: se reemplazan el nodo actual, el hilo (`historial_reciente`) y la secuencia (`ultima_secuencia`), sin duplicar mensajes, y el `mensaje` del backend queda como aviso informativo. El cliente no decide cuál fue el último nodo válido. Hay una sola recuperación automática hasta la siguiente respuesta aceptada: si /iniciar falla, se muestra su error y «Reintentar» consulta por GET; un segundo `NODO_DESACTUALIZADO` en ese intervalo se resincroniza por GET y un segundo `ESTADO_INCONSISTENTE` se muestra con «Volver al chat». Si /iniciar entrega otra sesión, se abre esa; si entrega una `COMPLETADA`, queda en solo lectura. Esto sustituye, para esos dos códigos, el comportamiento 8, CA-27-9 y el estado «`NODO_DESACTUALIZADO`: recargar el nodo actual» de RF-27, y el comportamiento 7 de RF-32. `SECUENCIA_FUERA_DE_ORDEN`, `NODO_TERMINAL` y `SESION_NO_ACTIVA` siguen resincronizándose por GET (nodo actual e historial); los demás 409 conservan su tratamiento.
- **Limitaciones:** sin conexión el reporte no puede llegar: solo un `SIN_CONEXION` queda pendiente en memoria y se intenta una vez cuando vuelve la red; si antes se cierra la pestaña, se pierde, y los demás códigos se descartan. No hay garantía de entrega. La conexión entre el hook y sus efectos (llamada a /iniciar y envío de reportes) no tiene pruebas automatizadas porque el proyecto no usa Testing Library; las pruebas cubren, con mocks, el reducer, los servicios, la capa de API y los componentes. No se ejecutaron pruebas de integración contra el backend ni se verificó el registro en `chat.registro_errores`: deben hacerse con una base aislada. El umbral de tres rechazos no está definido en el contrato del backend («por definir») y debe confirmarse con el equipo.

Nota RF-39 (evento de sesión finalizada hacia M05; RF-39 v2.0, estado «Pendiente» en la especificación): RF-39 es una integración interna del backend. Al finalizar una sesión con interacciones válidas, Chat emite el evento asíncrono `CHAT_SESION_FINALIZADA` hacia M05 por `chat.sesion-finalizada`, sin bloquear al estudiante ni mostrarle nada. El frontend no emite ni espera el evento y no tiene endpoint para ello.

- **Backend (Leandro, revisado por lectura de código en `develop`):** la migración `20261121001000_chat_eventos_seguimiento_rf39` crea el outbox `chat.eventos_seguimiento` (estados `ENCOLADO`, `ENTREGADO`, `ERROR_REINTENTO`; orígenes `CIERRE_SESION`, `SINCRONIZACION_OFFLINE`) y el trigger `trg_evento_sesion_finalizada`, que inserta el evento en la misma transacción que pasa `estado_sesiones` a `COMPLETADA`, solo si existe una respuesta válida. La restricción `UNIQUE (id_sesion, origen_evento)` con `ON CONFLICT DO NOTHING` evita duplicados. Un `CHECK` exige dimensiones clínicas `null` en GRUPAL y completas en PERSONALIZADA, y la modalidad y las dimensiones se toman de la sesión cerrada. `BullMqEventosSeguimientoWorker` revisa el outbox cada 200 ms, publica en BullMQ (`jobId = id_evento`, reintentos y backoff exponencial configurables), entrega a M05 con `EventEmitter2` y marca `ENTREGADO` solo tras la confirmación; si no hay listener o falla, marca `ERROR_REINTENTO` y vuelve a ofrecer el evento tras `CHAT_SEGUIMIENTO_REENCOLAR_MS`. Sin `CHAT_SEGUIMIENTO_REDIS_URL` los eventos quedan en PostgreSQL. Contrato: `application/ports/evento-sesion-finalizada.ts` (versión `1.0`, `timestamp` ISO 8601 UTC) y `docs/CONTRATO_RF39_EVENTO_SESION_FINALIZADA.md`.
- **Frontend (comportamiento existente, sin cambios en RF-39):** la respuesta del `POST` de respuestas con `estado_sesion: COMPLETADA`, o un nodo terminal, lleva la conversación al estado `COMPLETADA` (RF-31): se muestra «¡Has terminado tu terapia!», no hay formulario, `ENVIAR` se ignora y el historial se conserva. El cierre no depende de M05. Pruebas unitarias con mocks en `conversationState.test.js`, `SesionCompletada.test.jsx` y `ChatEntryPage.test.jsx`.
- **Integración pendiente de validación:** no se ejecutó ninguna prueba con PostgreSQL, Redis ni M05, y no se midió la entrega en menos de 500 ms. Las pruebas del backend (`test/chat/evento-sesion-finalizada-rf39.e2e-spec.ts`) requieren una base desechable `brisa_rf39_*` y un Redis aislado, y hoy no compilan con la firma vigente de `ProcesarRespuestaUseCase` (piden 4 dependencias y la prueba pasa 2). En el repositorio no existe un módulo M05 con listener para `chat.sesion-finalizada`, así que los eventos no pueden entregarse y se reintentan indefinidamente. La emisión con origen `SINCRONIZACION_OFFLINE` depende de RF-35, la verificación del etiquetado de RF-36 queda pendiente y el outbox no registra el número de reintentos que pide la trazabilidad del RF.

Nota RF-39B (perfil clínico vigente para M05; RF-39B v1.0.1, estado «Pendiente» en la especificación): RF-39B es una consulta interna del monolito, sin ruta HTTP. M05 importa `ChatModule` e inyecta `PerfilClinicoVigentePort`, cuya operación `obtener(idUsuario)` devuelve `{ id_usuario, tipo_dependencia, tipo_craving, modalidad_terapeutica_activa, estado_perfil_clinico, fecha_clasificacion, fuente_clasificacion }` en cualquier momento, sin depender del evento de RF-39. No tiene responsabilidad de frontend.

- **Backend (Leandro, revisado por lectura de código en `develop`):** `ChatModule` registra y exporta el puerto (`application/ports/perfil-clinico-vigente.port.ts`) con el adaptador `PrismaPerfilClinicoVigenteAdapter`, que lee `chat.v_perfil_clinico_vigente` (migración `20261120235000_chat_perfil_clinico_vigente_rf39b`). La vista toma la modalidad de la asignación vigente de `chat.tipo_terapia` y el perfil de `chat.perfil_clinico`; calcula `PENDIENTE_PERFIL` con `COALESCE` sin añadirlo a los enums de PostgreSQL; usa `ACTIVO` con ambas dimensiones, `PENDIENTE` si falta alguna y hay una sesión activa o una captura parcial, y `NO_CLASIFICADO` en otro caso; `fecha_clasificacion` es la última actualización del perfil (o `null` sin dimensiones) y `fuente_clasificacion` es `CHAT`. Solo incluye estudiantes con registro completo y al menos una sesión `ACTIVA` o `COMPLETADA`, y es `security_invoker` con los permisos públicos revocados. Errores de dominio: `SIN_SESION_CONVERSACIONAL` (equivale a 422) si el estudiante no aparece en la vista y `VALOR_CLINICO_INVALIDO` (equivale a 400) ante valores fuera de catálogo o sin modalidad vigente. Contrato: `docs/CONTRATO_RF39B_PERFIL_CLINICO_VIGENTE.md`.
- **Integración (Juan Esteban, validada en ejecución sin base de datos):** `test/chat/perfil-clinico-vigente-consumidor.e2e-spec.ts` simula a M05 con la inyección real de NestJS y el adaptador real, sustituyendo solo `PrismaService` por filas con la forma de la vista. Comprueba que un módulo externo que importa `ChatModule` recibe el adaptador real y que sin esa importación el puerto no se resuelve; que se consulta la vista con el UUID como parámetro; los escenarios GRUPAL sin perfil, perfil completo y PERSONALIZADA; y los dos errores de dominio (10 de 10 superadas). Esta prueba no verifica la vista SQL.
- **Pendiente de validación:** el e2e de Leandro (`test/chat/perfil-clinico-vigente.e2e-spec.ts`, 6 pruebas), que verifica la vista contra PostgreSQL, no se ejecutó porque requiere una base local desechable `brisa_rf39b_*`. En el repositorio no existe un módulo M05 que consuma el puerto. Diferencias con la especificación por confirmar con el equipo: las sesiones `PAUSADA` no cuentan como sesión disponible, la falta de modalidad vigente produce `VALOR_CLINICO_INVALIDO` en lugar de un perfil pendiente con HTTP 200, y `fuente_clasificacion` solo admite `CHAT`.

Nota M08 Etapa 2 (común a RF-132, RF-133, RF-134, RF-140, RF-141 y RF-144; rama `feat/m08-etapa2-admin-juan`): nació solo como frontend; hoy las seis consultan la API real del backend (actualizado en v0.32). Las seis funcionalidades son consultas de solo lectura sobre agregados de cohorte; ninguna muestra datos individuales.

- **Patrón común:** página (o componente) → hook → fachada en `data/` → adaptador de `api/` → servicio puro de interpretación. La fuente de demostración es solo para desarrollo: se carga con `import()` dinámico si `import.meta.env.DEV && import.meta.env.VITE_M08_DEMO === 'true'`. Sin ese modo siempre se consulta la API y nunca se muestran datos sustitutos. Desde v0.39, RF-132, RF-141 y RF-144 no tienen demostración: en ese modo muestran «No disponible en la demostración» sin consultar la API. Conservan su variable de escenario RF-133 (`VITE_M08_NARRATIVE_AGGREGATE_SCENARIO`), RF-134 (`VITE_M08_NOTIFICATIONS_AGGREGATE_SCENARIO`) y el panel RF-140 (`VITE_M08_DASHBOARD_SCENARIO`, solo sobre M-06 y M-07). Pruebas estáticas y la revisión de `dist/` confirman que ningún dato ficticio llega al build de producción.
- **Envoltura común RF-78:** `services/aggregateViewEnvelope.js` resuelve para RF-132, RF-133 y RF-134 el aislamiento por cohorte (una respuesta de otra cohorte no deja datos), la situación de la vista según `estado` y `motivo_sin_datos` (disponible, desactualizada, sin consolidar, suprimida, no disponible, error) y la fecha. Cada vista aplica después su propia lista explícita de campos. Ningún valor se calcula, redondea ni convierte a porcentaje; la adherencia de RF-132, RF-140 y RF-141 ya llega en escala 0 a 100 y solo se le añade el signo «%» (ver nota RF-132). Un dato ausente es «No disponible», nunca 0. «Sin consolidar» es un estado funcional, no un error.
- **Cohorte consultada:** RF-132, RF-133, RF-134 y RF-141 se consultan por cohorte (rutas `/cohortes/:idCohorte/...`, enlazadas desde el detalle de la cohorte), mientras el Excel habla de la «cohorte activa». RF-140 y RF-144 sí exigen la cohorte en estado ACTIVA. Por confirmar si las vistas deben limitarse a la cohorte activa.
- **Navegación:** ninguna funcionalidad añade entradas al menú; las rutas nuevas mantienen «Cohortes» como sección activa y las guardas de RF-122. El detalle de la cohorte agrupa en «Vistas de la cohorte» los accesos a RF-142, RF-132, RF-133, RF-134, RF-141 y RF-146 (1, 2 o 3 columnas según el ancho) y debajo la exportación de RF-144.
- **Datos de demostración coherentes:** los mocks de la Cohorte Piloto B están alineados entre sí: 22 participantes asignados en RF-125 (18 activos, 3 pendientes de validación, 1 inactivo), y la distribución narrativa de RF-133 que suma 18 (RF-132 y RF-141 ya no tienen datos ficticios desde v0.39). Los activos `PART-0015` a `PART-0030` tienen además referencia, perfil e historial de seguimiento (RF-142, RF-128, RF-129) con valores fijos. `data/demoFixtureCoherence.test.js` vigila esta coherencia. Las respuestas de RF-132 y RF-141 con la forma real del backend que usan las pruebas viven en `test-utils/aggregateFixtures.js`, fuera de la aplicación.
- **Integración:** los adaptadores están en `api/vistasAgregadasApi.js` (RF-132, RF-133, RF-134, RF-140 y RF-141) y `api/cohortExportApi.js` (RF-144). Un 503 de RF-132 a RF-134 con el último respaldo válido se muestra marcado como desactualizado. RF-132, RF-140 y RF-141 se validaron manualmente desde la PWA en v0.39 (ver sus notas); en las demás sigue **pendiente** la prueba manual contra el backend. La revisión visual en navegador (390, 800, 1280 y 1440 px) no se ha hecho y queda para el equipo.

Nota RF-132 (vista agregada conductual; contrato de referencia con `estado`, `estado_agregacion`, `ultimo_timestamp_disponible`, `motivo_sin_datos`, `mensaje` y `datos`): muestra, en este orden, alertas pendientes de inactividad y de craving, participantes activos y adherencia promedio, y la distribución por nivel de progreso de RF-70, con los campos de RF-78. Una vista desactualizada se marca y conserva su fecha; sin vista anterior se muestra «no disponible» con reintento.

- **RF-78 (v0.39):** el backend de RF-78 alimenta RF-132 (vista conductual), RF-140 (sección conductual del panel) y RF-141 (evolución). `tasa_adherencia_promedio` llega en escala 0 a 100 con un decimal (RF-67) y se muestra como «34,0 %» (`utils/formatAdherence.js`), sin multiplicar; un valor fuera de 0 a 100 es «No disponible». `total_sin_participacion` es obligatorio y se muestra tal cual como «Participantes sin participación»: forma parte de los activos, no entra en ningún nivel y nunca se calcula restando. Niveles oficiales: INICIAL, EN_AVANCE, AVANZADO y COMPLETADO; una distribución vacía es válida («Sin niveles calculados»).
- **Filtros (RF-135 parcial):** modalidad terapéutica (GRUPAL o PERSONALIZADA; «Todas» no envía el parámetro) e `id_unidad_temporal` del catálogo real del cronograma («Estado actual de la cohorte» no lo envía). El frontend no filtra datos: muestra como aplicados solo los de `filtros_aplicados`, advierte los de `filtros_omitidos` con la `advertencia` del backend y señala como «sin confirmar» los pedidos que el servidor no informa. Sin datos para la combinación (`PENDIENTE` con filtros) es un estado funcional; un 400 o un 404 `UNIDAD_TEMPORAL_NO_ENCONTRADA` es «Filtro no válido» con el mensaje del backend. Al cambiar un filtro la vista anterior se retira y una respuesta tardía se descarta. Nada se guarda en el navegador.
- **Estados:** disponible, sin consolidar (`PENDIENTE`, sin error ni reintento), copia desactualizada (`DESACTUALIZADA`, con aviso y su fecha), no disponible sin copia (con reintento), suprimida, acceso no permitido y no disponible en la demostración.
- **Decisiones:** los nombres de cada elemento de la distribución (`nivel`, `total_usuarios`) siguen el adaptador del backend. `AGREGADO_SUPRIMIDO` solo se presenta cuando la fuente lo declara: el umbral N < 5 no está aprobado, queda pendiente de confirmar con Psicología y el frontend no aplica ninguna supresión propia.
- **Pendiente (backend):** el filtro por rango de fechas de RF-135 no está implementado; la interfaz no lo ofrece y lo indica.
- **Validación manual (v0.39, PWA contra el backend real):** aprobada la consulta general (2 participantes activos, 0 sin participación, adherencia promedio 34,0 %, alertas de inactividad y craving 0 y 0, distribución de niveles vacía), los filtros GRUPAL y PERSONALIZADA, el filtro por unidad temporal, los filtros combinados y «Quitar filtros». No se simularon errores (copia desactualizada, 503, 400/404 de filtros, permisos): esos estados están cubiertos solo por pruebas automatizadas.
- **Pendiente:** la rama `feat/m08-etapa2-cohortes-avanzadas` (commit `538d9d3`, sin fusionar) contiene una versión anterior de RF-132 sobre `/cohorte-activa` con otro contrato; esta implementación la sustituye y conviene no fusionar ambas.

Nota RF-133 (vista agregada narrativa; contrato de referencia `GET /admin/cohortes/{id_cohorte}/vistas/narrativa`): muestra la distribución por fase (INICIO, DESARROLLO, CIERRE, siempre en ese orden), usuarios con el programa completado, usuarios con al menos un logro y total de logros desbloqueados. Una fase que no llega aparece como «No disponible» y una fase desconocida se ignora. El `mensaje` de M06 (por ejemplo, usuarios sin perfil narrativo excluidos) se muestra como aviso sin bloquear los datos.

- **Diferencias con el Excel:** RF-133 y RF-117 definen `total_usuarios_cohorte` y RF-117 `fecha_actualizacion`, que el contrato de referencia no trae. Se muestran si llegan y su valor no se inventa; la fecha se toma de `ultimo_timestamp_disponible` cuando `fecha_actualizacion` falta.

Nota RF-134 (vista agregada de notificaciones; contrato de referencia `GET /admin/cohortes/{id_cohorte}/vistas/notificaciones`): muestra tasa de apertura promedio, tasa de conversión promedio y notificaciones enviadas, entregadas y descartadas. Las tasas son proporciones (RF-100: abiertas/entregadas y sesiones/abiertas): se muestran con su valor original entre 0 y 1, sin convertir a porcentaje. Una tasa `null` o `NO_CALCULABLE` es «No disponible»; cero envíos con tasas nulas es un estado válido, distinto de «sin consolidar».

- **RF por corregir:** RF-134 define «descartadas» como no entregadas (fallidas, expiradas o canceladas), mientras RF-98, RF-100 y RF-101 las definen como interacciones DESCARTADA sobre notificaciones entregadas, sin canceladas ni expiradas. La interfaz sigue la segunda definición (en el panel RF-140 lo aclara su texto de ayuda) y el Excel debe unificarse con M07.

Nota RF-140 (panel principal de la cohorte activa): es la primera sección del Dashboard administrativo existente, sin ruta ni menú nuevos. Como las features no se importan entre sí, `PsychologyHomePage` (feature `users`) recibe el panel como propiedad `cohortDashboard` desde `app/router`. Se conservan, debajo, «Indicadores del programa» (consulta real `/usuarios/estadisticas-programa`, ajena a RF-140) y «Accesos de gestión».

- **Orquestación:** `GET /admin/dashboard` identifica la cohorte activa y consulta RF-132, RF-133 y RF-134 en paralelo. El cliente interpreta cada envoltura por separado y consulta el detalle de la cohorte solo para completar el nombre de la cabecera. `200 SIN_COHORTE_ACTIVA` ofrece el acceso a RF-124. `409 COHORTE_ACTIVA_AMBIGUA` orienta a la gestión de cohortes y `409 COHORTE_ACTIVA_CAMBIO` permite reintentar.
- **Alertas críticas:** el panel muestra `total_alertas_criticas_pendientes` tal como llega del backend, incluido cero. `null` se muestra como «No disponible». El total sigue la vigencia de la vista conductual.
- **Reintentos y respaldo:** la recarga usa el endpoint consolidado. El reintento aplica la sección solicitada a las métricas que ya se ven. Si cambia la cohorte o se deniega el acceso, se reemplaza el panel completo. Un `503 FUENTES_DASHBOARD_NO_DISPONIBLES` puede incluir los últimos datos consolidados, marcados como desactualizados y con su fecha de origen. Los datos y la caché de demostración quedan disponibles solo en desarrollo.
- **Presentación:** widgets compactos (barras para las distribuciones y anillos sobre la escala 0 a 1 para las tasas, siempre con el valor original visible). La adherencia se muestra en porcentaje (escala 0 a 100, sin indicador gráfico) junto a los participantes sin participación. Con M-06 y M-07 todavía sin conectar, el backend responde `PARCIAL` con sus `advertencias`: es un estado del panel, no un error, y la sección conductual se muestra con sus datos reales. En la demostración la sección conductual queda «No disponible en la demostración» y el total de alertas críticas «No disponible»; las secciones de M-06 y M-07 conservan su demostración, independientes. Animaciones solo de entrada, desactivadas con `prefers-reduced-motion`.
- **Validación manual (v0.39, PWA contra el backend real):** aprobado el panel con los datos conductuales reales y el estado `PARCIAL` por la indisponibilidad de M-06 y M-07, la actualización del panel y la navegación hacia las vistas. No se simularon el 503 del panel, la ambigüedad de cohortes activas ni el reintento por sección: están cubiertos solo por pruebas automatizadas.
- **Pendiente:** los accesos que pide RF-140 hacia RF-135, RF-143 y RF-136 a RF-139 no existen todavía y no se muestran.

Nota RF-141 (evolución temporal; RF-141 v1.0.1): tres gráficos propios (SVG y HTML, sin librerías) de adherencia promedio, distribución de niveles de progreso y craving promedio por unidad del cronograma (RF-55), nunca por fecha. Cada indicador tiene su propio eje, ajustado a los valores recibidos; no hay escalas clínicas, umbrales ni interpolación. Solo la adherencia se muestra en porcentaje (escala 0 a 100 de RF-67, sin multiplicar).

- **Integración:** la vista consulta `GET /admin/cohortes/:id_cohorte/evolucion` por defecto. Obtiene el cronograma de `GET /admin/cohortes/:id_cohorte` y, siempre que la serie trae al menos una unidad, consulta `GET /cronograma/obtener-unidades-temporales/:idCronograma` con el cliente de sesión y su cabecera CSRF. El catálogo aporta el nombre y orden oficiales. El intérprete descarta la serie completa si el orden difiere, faltan unidades intermedias o los datos no coinciden con el catálogo.
- **Vacíos:** una unidad sin datos conserva su posición, se marca «Sin datos» y no se une con línea a sus vecinas; `null` nunca se muestra como 0 y una distribución ausente no equivale a ceros.
- **Filtros:** modalidad terapéutica («Todas» no envía el parámetro) y alcance: «Todas las unidades transcurridas» (predeterminado, sin parámetro) o «Solo la última unidad transcurrida» (`incluir_historicas=false`). M-08 aplica el alcance en `construirEvolucionTemporal()`; no tiene relación con las cohortes inactivas de `VistaCohortePort.obtener()`. Los filtros aplicados, omitidos o sin confirmar se presentan como en RF-132 y el frontend no filtra datos.
- **Estados:** `PENDIENTE` (200 con `datos: null`) es un estado propio con el `mensaje` del backend, sin reintento. Con el alcance completo, menos de dos unidades muestra el mensaje funcional (el del backend si llega). Con `incluir_historicas=false` confirmado en `filtros_aplicados`, una sola unidad es una respuesta válida, se presenta con su etiqueta del catálogo y nunca como «insuficiente»; la decisión se toma por campos estructurados, no por el texto del mensaje. Un `503 SEGUIMIENTO_NO_DISPONIBLE` permite reintentar y no muestra una serie de respaldo. Si la serie requiere el catálogo y este falla, la vista no presenta los indicadores. Longitudes inconsistentes, unidades repetidas o ajenas al catálogo descartan la serie.
- **Estado y pendientes:** el backend ya conecta el proveedor real de M05 (`EvolucionSeguimientoAdapter`, RF-78); la validación manual desde la PWA (v0.39) aprobó el estado de unidades insuficientes (`id_ultima_unidad_transcurrida: null` y series vacías) y los filtros GRUPAL, PERSONALIZADA, «Solo la última unidad transcurrida» (`incluir_historicas=false`) y «Todas las unidades transcurridas», además de la navegación entre vistas. **Pendiente de validación manual:** la evolución con dos unidades cerradas e indicadores históricos definitivos; tampoco se simularon el `PENDIENTE`, el 503 ni los errores de filtros, cubiertos solo por pruebas automatizadas. El rango de fechas de RF-135 sigue pendiente en el backend (cualquier otro parámetro responde 400 `FILTROS_RF135_NO_DISPONIBLES`). Desde v0.39 no hay series simuladas: en la demostración la vista indica que no está disponible.

Nota RF-144 (exportación CSV): el botón «Exportar indicadores CSV» del detalle de la cohorte activa consulta `GET /admin/cohortes/:id_cohorte/exportacion.csv` con el UUID de la cohorte y la sesión administrativa. Usa el nombre entregado en `Content-Disposition` y descarga el mismo archivo UTF-8 que envía el backend. Desde v0.39 no hay generación local: se construía con los indicadores ficticios de RF-132, retirados; en la demostración el botón queda deshabilitado con el aviso «no disponible en la demostración».

- **Formato:** una fila de encabezado y una de datos con 18 columnas de lista blanca en orden fijo (nombre de la cohorte, estado y fecha de cada vista, indicadores de RF-132 y de RF-134). Sigue RFC 4180 (coma, CRLF, comillas duplicadas), UTF-8 con BOM, números con punto decimal y sin redondeo, y neutralización de textos que empiezan por `=`, `+`, `-`, `@` o tabulador. El backend genera el archivo; antes de descargarlo, el frontend comprueba el tipo `text/csv`, el nombre del contrato, el encabezado exacto (sin columnas extra ni reordenadas), una sola fila de datos y que la vista conductual esté `DISPONIBLE` o `DESACTUALIZADA` (`services/cohortExportResponse.js`).
- **Datos faltantes:** RF-132 es obligatorio (sin consolidar: 422 de FA3; con error: 500 de FA5). Si RF-134 no está disponible se exporta igualmente, con su estado `NO_DISPONIBLE` y sus valores «No disponible». Una vista desactualizada se exporta indicándolo en su columna de estado. La cohorte debe estar ACTIVA (422 de FA2). FA1 usa el 403 oficial.
- **Auditoría y privacidad**. El backend aplica la lista blanca, registra la exportación antes de entregar el archivo e ignora `include_pii` y selectores de columnas. Si responde `ERROR_REGISTRO_AUDITORIA`, la interfaz informa el fallo y bloquea la descarga.
- **Fuentes de datos**. La vista conductual requiere M05 (RF-78) o un respaldo válido. M07 (RF-101) aporta las métricas de notificaciones cuando están disponibles.

Nota RF-38 (trazabilidad administrativa de sesiones del chat; rama `feat/m03-rf38-trazabilidad-frontend-juan`; contrato del backend `Brisa-Backend/docs/CONTRATO_HU_TRAZABILIDAD_SESION.md`, PR #74, versión de la rama `feat/m03-rf38-trazabilidad-admin-juan`): interfaz de M08 para que Psicología consulte, en solo lectura, las sesiones conversacionales de un participante y la trazabilidad de cada una. Es la primera integración HTTP real del M08: no usa fuentes de demostración ni sustituye errores por datos ficticios.

- **Rutas:** `/app/administrativo/chat/participantes/:codigoParticipante/sesiones` (`ParticipantSessionsPage`) y `/app/administrativo/chat/participantes/:codigoParticipante/sesiones/:idSesion/trazabilidad` (`SessionTraceabilityPage`), dentro de `RequireAuth(ADMINISTRATIVO)` → `AdminLayout`. La sección activa del menú es «Chat». Los enlaces se construyen con `utils/chatTraceabilityRoutes.js`, que valida el código A7 y el UUID; con un identificador inválido no hay enlace.
- **Consumo HTTP** (`api/chatTraceability/`, `apiClient` con cookie y `toApiError`):
  - `GET /chat/admin/participantes/{codigo}/sesiones` con `limite=20` y `cursor`. El cursor se envía tal cual, sin decodificarlo.
  - `GET /chat/admin/sesiones/{id}/trazabilidad?codigo_participante=…`, siempre con el código, para que el backend compruebe la pertenencia de la sesión.
  - Solo GET. No hay `X-Request-Id`, porque el generador vive en la feature `chat` y las features no se importan entre sí.
  - La auditoría RF-123 la hace el backend; el frontend no la duplica.
- **Validación y normalización** (servicios puros):
  - `participantSessionsResponse.js` y `sessionTraceResponse.js` aplican listas explícitas de campos.
  - Comprueban que `id_participante` (y `id_sesion` en la trazabilidad) sean los pedidos; si no, el estado es `MISMATCH` y no se muestra nada.
  - Una estructura inválida o una secuencia repetida dan `INVALID_RESPONSE`, sin datos parciales.
  - `total` no se confunde con los elementos cargados, y las sesiones SOS se conservan.
  - Los registros se ordenan por `secuencia` ascendente.
  - Solo un registro `VERIFICADO` sin motivo conserva `tipo_nodo`, `texto_nodo` y `etiqueta_respuesta`. Un `NO_VERIFICABLE`, o un valor desconocido, los descarta aunque lleguen.
- **Presentación:**
  - **Listado:** tarjetas con modalidad y estado (texto, ícono y color) y fechas en hora de Colombia dentro de `<time>`. El UUID es secundario. Muestra «Mostrando N de total» y «Cargar más sesiones» mientras haya `siguiente_cursor`.
  - **Trazabilidad:** línea de tiempo vertical (`<ol>`) con:
    - número de interacción y fecha;
    - contenido verificado con su texto exacto, o una advertencia con el motivo traducido y su código, sin texto;
    - tipo de entrada y valor registrado sin modificar (texto, número, booleano, lista, objeto como JSON, o `null`);
    - etiquetas como explicación adicional;
    - `CONTINUAR` con `null` presentado como avance sin respuesta;
    - «Fin del flujo conversacional» si `id_nodo_destino` es `null`;
    - datos técnicos plegados.
  - Todo se pinta como texto con React, sin `dangerouslySetInnerHTML`.
- **Errores** (por estado HTTP y `codigo`, nunca por texto; ADR-0004):

  | Estado HTTP | Comportamiento |
  | --- | --- |
  | 400 | Solicitud no válida |
  | 401 | Redirige a `/login`, como el chat |
  | 403 | Acceso denegado |
  | 404 `PARTICIPANTE_NO_ENCONTRADO` | Participante no encontrado |
  | 404 `SESION_NO_ENCONTRADA` | Sesión no encontrada o no vinculada |
  | 422 `HISTORIAL_INCONSISTENTE` | Historial no mostrado |
  | 5xx | Consulta no disponible |
  | Sin conexión | Texto D2 |

  - Se muestra el `mensaje` del backend si llega. «Reintentar» solo aparece sin respuesta, ante un 5xx o una respuesta inválida, y siempre por acción del usuario.
  - Un 401 o 403 al cargar más bloquea también lo ya mostrado. Otro error conserva lo cargado y ofrece reintento.
- **Privacidad:**
  - **Sin persistencia:** nada se guarda en `localStorage`, `sessionStorage` ni IndexedDB, no hay `console`, la URL lleva solo el código A7 y el UUID, y no hay precarga de otras sesiones.
  - **Peticiones canceladas:** cada página se vuelve a montar por participante y sesión, cancela su petición (`AbortController`) y descarta respuestas tardías.
  - **PWA:** sin `runtimeCaching`, solo precachea el app shell (C-PWA-2), y el backend responde `no-store`.
  - **Sin escritura ni descarga:** no hay edición, eliminación, reenvío, descarga ni exportación.
- **Dependencia del código A7 (M08):**
Nota RF-123, actor visible (rama `feat/administracion-actor-bitacora-rf123`; backend `feat/administrativo-actor-bitacora-rf123`).

- **Contrato:** cada entrada de `GET /administrativo/auditoria` trae `actor`. Para el personal llega `{ rol: ADMINISTRATIVO | COORDINADOR_PSI, correo_electronico }`; para el estudiante, `{ rol: ESTUDIANTE, codigo_participante }`, sin correo. Llega `null` si el intento no tuvo identidad válida o si el usuario ya no existe.
- **Interfaz:** `AuditActor` muestra «Realizado por:» (solo para lector de pantalla), el correo y el rol en texto («Administrativo», «Coordinación de psicología»). Del participante muestra su seudónimo y «Participante». Sin actor muestra «Sin identidad: intento sin sesión válida». También cubre al personal sin correo, al participante sin seudónimo y un rol no reconocido, que se muestra tal cual.
- **Privacidad:** `services/auditEntry.js` agrega `actor` a la lista explícita de campos y descarta el correo de un estudiante aunque llegue. La IP, la sesión y el identificador del recurso siguen fuera.
- **Acciones de todos los módulos (2026-12-01):** el backend registra toda escritura con sesión de cualquier módulo como `REGISTRO`, `MODIFICACION` o `ELIMINACION`, con la plantilla de la ruta como recurso. El frontend solo agrega sus etiquetas («Registro», «Modificación», «Eliminación») en `types/auditAction.js` y `AuditEntryCard`; la integración no cambia.
- **Pendiente:** verificación manual contra el backend con ADMINISTRATIVO y COORDINADOR_PSI (acceso propio, intento denegado de un estudiante, 401 sin sesión), a 360 px y con teclado.

  - **Actualización (v0.13):** la ficha RF-128 ya está integrada con el backend (ver «Nota RF-142 y RF-128»). El código A7 sale del listado RF-142, se comprueba su pertenencia activa a la cohorte y lo confirma la respuesta del perfil (200 con el mismo `codigo_participante`, o 204).
  - `ParticipantSessionsLink` aparece en la ficha con un participante confirmado por la API real (perfil o sin perfil) y un código con formato `P-` y 8 hexadecimales. En la demostración no aparece: sus códigos `PART-XXXX` son ficticios.
  - Ya no existe la referencia opaca `seg-…`: la ruta de la ficha lleva el código del participante.
- **RF-148:** `readOnlyRestriction.guard.test.jsx` sustituye la invariante temporal «el M08 aún no hace ninguna petición HTTP» por una lista explícita de adaptadores permitidos, como preveía. Solo están los dos de RF-38: en `api/`, solo `apiClient.get` y hacia `/chat/admin/`. Las reglas permanentes contra escrituras siguen vigentes, y `utils/chatTraceabilityRoutes.js` se declara como referencia de consulta.
- **Estado:**
  - **Implementado:** lo anterior.
  - **Verificado con pruebas automatizadas** (Vitest en `node`, HTTP simulado): servicios, adaptadores, hooks (paginación, cancelación, respuestas tardías, reintento), páginas, línea de tiempo, enlace de la ficha y rutas protegidas.
  - **Pendiente:** integración real contra el backend desplegado con una sesión administrativa de prueba (no se ejecutó: el PR #74 no está integrado y no había un ambiente autorizado), revisión visual en navegador (360, 768, 1024 y 1440 px) y fuente auténtica del código A7.
  - **Limitaciones:** al volver de la trazabilidad, el listado se vuelve a pedir desde la primera página. Las interacciones de teclado y foco no tienen prueba automática (ADR-0002).

Nota RF-43 (botón SOS «Tengo ganas de vapear», MVP; rama `feat/m03-rf43-sos-craving-juan`; contrato del backend `Brisa-Backend/docs/CONTRATO_RF43_SOS_CRAVING.md`, estado BORRADOR, rama `develop`): el estudiante abre con un toque una intervención breve de autorregulación. El backend fija el límite, decide el estado final y registra la duración.

- **Botón global:** `components/SosButton` se monta una sola vez en `StudentLayout`. Por eso solo existe bajo la guarda `ESTUDIANTE`: nunca aparece para administrativos ni sin sesión.
  - En móvil flota sobre la barra inferior sin taparla, y `main` reserva su alto para no cubrir el final de la página.
  - Lleva el texto visible «Tengo ganas de vapear», ícono `LifeBuoy` y foco visible.
  - No se muestra dentro de `/app/estudiante/sos`.
  - Un toque, sin confirmación: el `POST /chat/sos/activar` sale en el mismo evento y la pantalla SOS se abre de inmediato en estado «Abriendo…».
  - El doble toque se bloquea con un candado síncrono y con el almacén `services/sos/intervencionSosActual.js`, que guarda una intervención por pestaña y solo en memoria. Con una intervención en curso, otro toque vuelve a ella sin activar otra.
  - Al desmontarse el layout (cierre de sesión) la intervención se descarta.
- **Apariencia y arrastre del botón:** desde RF-43 v2.0 (v0.40) el botón usa una paleta fría índigo, sin rojo (tokens `--sos-*` en `tokens.css`; tema claro `#3949AB`, oscuro `#5563C1`), con texto e ícono blancos y estados de hover, active, foco y deshabilitado. Contraste del texto: claro 7,7:1 normal, 9:1 hover, 10,4:1 presionado y 5,2:1 deshabilitado; oscuro 5,3:1, 5,9:1, 7,2:1 y 6,1:1. El anillo de foco da 9,8:1 (claro) y 9,6:1 (oscuro) sobre el fondo, y el botón se distingue del fondo oscuro con 3,6:1. No cambia `--danger` ni la paleta de los demás botones; tamaño, posición, `z-index`, arrastre y teclado siguen igual.
  - Se arrastra con Pointer Events (mouse, toque y lápiz). Un desplazamiento de menos de 8 px es un toque y activa el SOS; uno mayor es un arrastre que mueve el botón y anula el `click` que le sigue.
  - Al soltarlo se ajusta al borde horizontal más cercano.
  - Queda siempre dentro de la pantalla, sin tapar el encabezado ni la barra inferior móvil (`data-sos-limite`) y respetando las áreas seguras.
  - La posición se recalcula al cambiar el tamaño o la orientación de la pantalla y se conserva en memoria al navegar.
  - Con el teclado, las flechas lo mueven; Enter y Espacio siguen activándolo.
  - Por debajo de 340 px el texto queda solo para el lector de pantalla.
  - Lógica pura en `components/SosButton/posicionSosButton.js`; medición del DOM en `useSosButtonPosition.js`.
- **Instrucciones dentro del SOS:** desde v0.40, `SosInterventionPage` pinta los bloques `INSTRUCCION` en la misma burbuja de Brisa que los bloques `TEXTO` (`ChatMessageBubble`, con el texto del backend tal cual y sus saltos de línea), mediante la prop `instruccionEnBurbuja` de `ChatNodeMessage`. La prop está desactivada por defecto: en el chat normal (RF-26) `INSTRUCCION` sigue como texto secundario, y los multimedia no cambian.
- **Contexto de origen:** `services/sos/contextoOrigenSos.js` arma `{ modulo, ruta, estado: null }`.
  - `modulo` se deduce de la ruta (`CHAT`, `CONTENIDO`, `CRONOGRAMA`, `DIARIO`, `PERFIL` u `OTRO`).
  - `ruta` es la ruta interna con su consulta, sin fragmento.
  - `estado` va siempre `null`: ninguna pantalla del estudiante expone hoy un estado restaurable (borradores, paso o desplazamiento). Restaurarlo exigiría cambios en otros módulos, fuera del alcance.
  - Nunca se envían respuestas, datos personales ni tokens.
- **Intervención:** `services/sos/controladorSos.js` es una máquina de estados sin React, con la API y el reloj inyectables. La página `SosInterventionPage` solo se suscribe a ella.
  - Reutiliza `ChatNodeMessage`, `NodeInputForm`, `crearCuerpo` (cuerpo RF-30 completo: `id_interaccion`, `secuencia`, `tipo_entrada`, `valor`, hora y conectividad), `mapNodoActual`, `enviarRespuesta` y `obtenerNodoActual`. El motor del chat normal no cambia.
  - Tras cada respuesta se pide el nodo actual de la sesión SOS (RF-26).
- **Pregunta inicial del deseo (RF-43 v2.0, v0.40):** al activar, `nodo_actual` es la escala opcional de 0 a 10 que entrega el backend: tipo estructural `MENSAJE`, `entrada.tipo: ESCALA` con `obligatorio: false`. Su texto («Del 0 al 10, ¿qué tan fuerte es tu deseo de vapear ahora?») se muestra tal cual, sin una pregunta propia del frontend. Forma parte de los 60 s de la intervención.
  - `NodeInputForm` recibe la prop opcional `textoOmitir`, que solo pasa `SosInterventionPage` («Prefiero no responder»). Con una `ESCALA` no obligatoria pinta ese botón explícito, que envía `valor: null` por el mismo `onResponder` y con el cuerpo RF-30 de `crearCuerpo`. «Continuar» exige entonces un valor elegido, para que omitir nunca sea implícito. 0 y 10 viajan tal cual; 0 no se confunde con `null`.
  - Con una respuesta en curso ambos botones se deshabilitan, y el controlador descarta una segunda pulsación (un solo envío). Sin la prop, el chat normal no cambia: una escala opcional sigue enviando `null` con «Continuar».
  - El frontend no asigna, estima ni envía un nivel supuesto. `nivel_deseo_reportado` y el evento `CHAT_SOS_ACTIVADO` v2.0 hacia M-05 los produce solo el backend al cerrar la intervención; el navegador no emite eventos.
- **Cuenta regresiva:** `services/sos/tiempoSos.js`. La duración sale de `fin_maximo_servidor − inicio_servidor`; el cliente nunca supone 60 s.
  - La cuenta se ancla al envío del POST: se descuenta la latencia y el tiempo mostrado nunca supera al del servidor.
  - Solo se usan duraciones, no la hora absoluta del dispositivo, así que el desfase del reloj local no influye.
  - El tiempo transcurrido es el mayor entre el reloj monotónico y el de pared. Así funciona con la pestaña oculta, con el equipo suspendido y con un cambio de hora.
  - La cuenta se recalcula cada 250 ms y al volver a la pestaña (`visibilitychange`, `pageshow` y `focus`).
  - Agotado el tiempo no se envían más respuestas y se pide el cierre `TIEMPO_AGOTADO` una sola vez.
- **Cierre obligatorio:** `POST /chat/sos/:id_intervencion/finalizar`. Se pide una sola vez por intervención.
  - Motivos: `COMPLETADA` al presentarse el nodo final, o cuando la respuesta confirma `estado_sesion: COMPLETADA` aunque el último nodo no se pueda pedir; `CERRADA_POR_USUARIO` con «Terminar el ejercicio»; `TIEMPO_AGOTADO` al agotarse la cuenta o con 409 `TIEMPO_AGOTADO` al responder.
  - Se muestran `estado` y `duracion_segundos` tal cual: el cliente no calcula ni sobrescribe la duración. Desde RF-43 v2.0 los estados finales son `COMPLETA` e `INCOMPLETA` (el cierre por tiempo devuelve `INCOMPLETA`); `EXPIRADA` dejó de existir en el contrato y un estado fuera de él se trata como desconocido.
  - Con 409 `INTERVENCION_FINALIZADA` o 404 `INTERVENCION_NO_ENCONTRADA` se muestra «No pudimos confirmar cómo terminó el ejercicio.» y el mensaje del backend. No se inventa un cierre exitoso.
  - Sin conexión o con 5xx se ofrece reintentar con el mismo motivo.
  - Una respuesta que llega con la intervención ya cerrada se descarta.
- **Recursos de apoyo:** al terminar, o si falla el cierre, se muestran los `recursos_apoyo` recibidos al activar, sin agregar nombres ni números propios. Solo un número marcable lleva enlace `tel:` (con `aria-label`); `POR_CONFIRMAR` u otro texto se muestra sin enlace.
- **Retorno:** `services/sos/retornoSos.js`. Manda lo que devuelve el cierre (`contexto_retorno`, `sesion_pausada`); si no llegó, se usa lo conocido de la activación.
  - Toda ruta se valida: debe ser interna de `/app/estudiante`, sin `//`, `\`, `..` ni fragmento, y nunca la propia pantalla SOS. En otro caso se vuelve al inicio del estudiante.
  - Desde RF-43 v2.0 (v0.40), si hay `sesion_pausada`, venga de donde venga el estudiante, después de los recursos de apoyo se pregunta «¿Quieres retomar la sesión que dejaste en pausa?» con «Retomar» y «Ahora no». La pregunta solo aparece con el cierre confirmado por el backend (respuesta de `finalizar`, o 409 `INTERVENCION_FINALIZADA` / 404 `INTERVENCION_NO_ENCONTRADA`, que indican que ya estaba cerrado). Mientras el cierre está en curso o falló sin confirmación, la intervención puede seguir activa: no se ofrece «Retomar» ni se llama a `/iniciar`. Se conservan el error, «Intentar cerrar de nuevo» y la salida sin reanudar, con el aviso «Podrás retomar la sesión que dejaste en pausa cuando el ejercicio se cierre.»
  - «Retomar» llama a `POST /chat/sesiones/iniciar` (RF-32) una sola vez y comprueba que sea la misma sesión y el mismo `id_nodo_actual`. Si coinciden, se abre con los datos en memoria (`recordarInicioSesion`); si no, se avisa antes de abrir la que entregó el backend. Un error de `/iniciar` se muestra y las dos opciones siguen disponibles.
  - «Ahora no» no llama a `/iniciar`, no crea ni cierra sesiones y la terapia sigue `PAUSADA`: vuelve a `contexto_retorno.ruta` validada. Si esa ruta es del chat, va a `/app/estudiante`, porque las pantallas del chat retoman la sesión al abrirse (`ChatEntryPage` llama a `/iniciar`). Sin ruta segura también va a `/app/estudiante`.
  - Sin sesión pausada no se pregunta nada: se vuelve a la ruta de origen. Sin sesión previa no se crea ninguna.
- **Errores y privacidad:** se decide por `status` y `codigo` y se muestra el `mensaje` del backend (ADR-0004).
  - Ante un 401 se redirige a `/login`.
  - 403 `CSRF_INVALIDO`, 404 `SIN_FLUJO_SOS` y 409 `INTERVENCION_EN_CURSO` se muestran sin reintento automático. El 409 explica que el ejercicio no se puede continuar en esa pestaña. Desde v0.40, con ese 409 la otra intervención sigue abierta y el cliente no la cierra, no la reemplaza ni la responde: si el estudiante venía del chat, «Volver a lo que estabas haciendo» va a `/app/estudiante`, porque las pantallas del chat llamarían a `/chat/sesiones/iniciar` (la misma regla de ruta que «Ahora no», en `retornoSos.js`). Desde otro módulo vuelve a su ruta validada. Los demás errores de activación no cambian.
  - Sin conexión o con 5xx se puede reintentar.
  - Un 400 al responder deja el formulario editable; la siguiente respuesta lleva otro `id_interaccion`.
  - Otros conflictos al responder bloquean las respuestas y solo queda cerrar.
  - Nada se guarda en `localStorage`, `sessionStorage` ni en el historial del navegador, y no hay `console.log`. No se muestra el perfil clínico.
- **Medición (objetivo < 300 ms):** `services/sos/medicionSos.js` registra marcas de User Timing para «toque → interfaz SOS visible» (`brisa-sos:toque-a-interfaz`, medida en el siguiente cuadro con `requestAnimationFrame`) y «toque → nodo real del backend» (`brisa-sos:toque-a-nodo`). Para leerlas en DevTools: `performance.getEntriesByType('measure').filter((m) => m.name.startsWith('brisa-sos:'))`. **No se ha medido todavía en un navegador.**
- **Huecos del contrato (por corregir):**
  1. No hay un endpoint para recuperar una intervención en curso. Tras F5 o en otra pestaña, la activación responde 409 `INTERVENCION_EN_CURSO` solo con `id_intervencion` y `fin_maximo_servidor`, sin `id_sesion_sos`, nodo ni recursos, así que el ejercicio no se puede continuar. Termina con el cierre automático del backend (`INCOMPLETA` desde RF-43 v2.0).
  2. El 404 `SIN_FLUJO_SOS` no trae `recursos_apoyo`: en ese caso solo se muestra el mensaje del backend.
  3. Tras un fallo de red en la activación, el reintento puede recibir 409 si el primer POST sí llegó (mismo caso que 1).
  4. Si el nodo inicial del flujo ya es terminal, el cierre `COMPLETADA` queda `INCOMPLETA`: la función SQL exige que la sesión SOS esté `COMPLETADA`, y eso solo ocurre al responder.
  5. Según el contrato, hasta regenerar el cliente Prisma, `GET /chat/sesiones/:id/nodo-actual` podría no leer sesiones con `modalidad = SOS`. Hay que confirmarlo en el ambiente integrado.
  6. `/iniciar` puede devolver otra sesión o recuperar el puntero desde el historial. El frontend lo detecta y avisa, pero no puede impedir que el backend cree una sesión nueva.
  7. Si el estudiante sale de la pantalla SOS a mitad del ejercicio, la cuenta no corre fuera de ella. Al volver con el botón se cierra como `TIEMPO_AGOTADO` si ya venció, o la cierra el backend.
- **Estado:**
  - **Implementado:** lo anterior.
  - **Verificado con pruebas automatizadas** (Vitest en `node`, HTTP simulado): adaptadores, controlador (activación, RF-30, nodo final y `COMPLETADA`, cierre anticipado, expiración, latencia, desfase y suspensión, respuestas tardías, 400, 401, 404, 409 y red), almacén, retorno y reanudación, botón, página, layouts y router.
  - **Pendiente:** integración contra el backend desplegado con un estudiante de prueba. Incluye activar a mitad de sesión y recuperar el mismo nodo, completar dentro de 60 s, y cerrar hacia los 15 s comprobando `INCOMPLETA` y la duración real. También queda pendiente la medición de < 300 ms en navegador y la revisión visual (360, 768 y 1024 px).
  - **RF-43 v2.0 (v0.40), verificado con pruebas automatizadas:** escala opcional 0–10 del backend; respuestas 7, 0 y 10 y la omisión (`valor: null`) con el cuerpo RF-30 completo; doble pulsación sin doble envío; formularios del chat normal sin cambios; cierres `COMPLETA` e `INCOMPLETA` con la duración del servidor; cierre por usuario y por tiempo durante la pregunta; `EXPIRADA` ya no se presenta; «Retomar» (un solo `/iniciar`, identidad y nodo, reanudación no exacta y error; nunca con el cierre en curso o fallido) y «Ahora no» (sin `/iniciar`); 409 `INTERVENCION_EN_CURSO` desde el chat y desde otro módulo, sin cerrar ni reemplazar la intervención existente; sin sesión pausada; rutas de retorno externas, de otra área o inválidas; contraste de la paleta en ambos temas y regresión del botón global. El hook de la página tiene ahora prueba propia (`useSosInterventionPage.test.js`, invocado como función con React simulado).
  - **RF-43 v2.0, pruebas manuales desde la PWA (2026-12-21):** con un estudiante de prueba y el backend local (`develop`) sobre `brisa_dev`, el equipo ejecutó los escenarios funcionales de la intervención y reportó todos como satisfactorios; también se comprobó la corrección visual de las instrucciones.
    - Antes de las pruebas, consultas de solo lectura confirmaron las migraciones `20261216030000_chat_cierre_sos_rf43_v2` y `20261216030100_chat_flujo_sos_rf43_v2` aplicadas, la columna `nivel_deseo_reportado`, un solo flujo SOS (versión 2, `PUBLICADO`) con la escala opcional inicial y ninguna intervención `EN_CURSO`.
    - Después, otra consulta de solo lectura sobre el estudiante de prueba mostró 3 intervenciones cerradas: una `COMPLETA` (40 s, nivel 7), una `INCOMPLETA` cerca del límite (58 s, nivel 7) y una `INCOMPLETA` sin nivel (7 s, desde el chat). Cada una tiene su evento `CHAT_SOS_ACTIVADO` en `chat.eventos_seguimiento`, en estado `ENTREGADO`.
    - No verificado con consultas: el contenido del evento entregado, el episodio y el `nivel_deseo_reportado` en M-05, y que la intervención sin nivel corresponda a «Prefiero no responder» y no a salir antes de responder. Siguen pendientes la integración contra el backend desplegado y la medición de < 300 ms.

Nota RF-43, autoría del flujo del botón SOS (rama `feat/sos-admin-flujo`): psicología crea y edita la conversación del botón en `/app/administrativo/chat/sos` (pestaña «Botón SOS»).

- **Alta:** `POST /chat/admin/flujos-sos` (`api/arbol/crearFlujoSos.js`), solo con el nombre. La lista usa `GET /chat/admin/flujos?modalidad=SOS`.
- **Un borrador a la vez:** con un borrador abierto el formulario se deshabilita y se enlaza. Es una regla de la interfaz; el backend admite varios.
- **Editor:** el árbol usa `GroupTreeDetailPage`. Con `modalidad: 'SOS'` se ocultan «Contenido asociado» y «Captura de perfil clínico», el regreso y el clon van a la lista SOS y los textos de confirmación no hablan de unidad temporal.
- **Publicación:** reemplaza la versión publicada en la misma operación (requiere el backend de la rama `feat/seguimiento-consolidacion-chat-rf53`; con un backend anterior responde 409 y hay que archivar la publicada primero).
- **Nodo inicial (RF-43 y RF-25, rama `feat/chat-sos-editor-rf43`):** el backend crea con el borrador la pregunta del deseo de vapear. `services/nodoSos.js` bloquea en ese nodo «espera respuesta», tipo de respuesta, mínimo, máximo, «obligatoria», variable y las casillas inicial y final; el texto y las etiquetas siguen editables. Si el nodo está mal configurado no se bloquea, para poder corregirlo. En los demás nodos no se puede marcar un segundo inicial. Requiere el backend de `feat/chat-sos-admin-rf43`.
- **Contenido:** la guía de la pantalla explica que ese primer nodo ya viene creado, pide una transición para cualquier respuesta y un recorrido de 60 s como máximo. El texto de los ejercicios lo define psicología; la interfaz no los valida.
- **Transición del nodo inicial:** desde la pregunta del deseo se ofrece solo el destino y se envía `SIEMPRE` (cualquier respuesta, también sin número); no se pide rango ni mensaje de error.
- **Texto en `bloques` (RF-26):** si el contenido del nodo usa `bloques` (así nace la pregunta SOS), el editor lee y escribe el bloque de texto y conserva los demás (`services/contenidoNodo.js`, también para los otros árboles).
- **Estado:** probado con HTTP simulado y recorrido el 2026-12-16 en el navegador contra el backend de `feat/chat-sos-admin-rf43` en local (base desechable): crear, editar y publicar; el estudiante ve la escala y luego los nodos; con la v2 publicada a mitad de sesión, la sesión abierta termina con la v1 y la siguiente usa la v2; `COORDINADOR_PSI` usa el panel; estudiante y sin sesión reciben 403 y 401. Pendiente la prueba contra el backend desplegado.

Nota de diseño: inicio del estudiante centrado en el chat (rama `feat/estudiante-redisenio-inicio-juan`; solo presentación, sin cambios de endpoints ni de reglas de negocio). El chat terapéutico (M03) pasa a ser la acción principal del inicio.

- **Orden del inicio** (`users/pages/StudentHomePage`), en una columna en móvil:
  1. Bienvenida compacta («Hola, {nombre}» con el nombre de la sesión, `getDisplayName`).
  2. «Tu espacio terapéutico» (`TherapeuticSpaceCard`).
  3. «Estado del programa» (`ProgramStatusSection`).
  4. «Tu contenido actual».
  5. «Otras herramientas para ti».

  Desde 1024 px, «Estado del programa» y «Tu contenido actual» van en dos columnas; desde 768 px, las herramientas van en tres columnas. La bienvenida no lleva emoji, por la regla del proyecto «Nunca emoji en la interfaz».
- **Tarjeta del chat:** «Ir a mi chat» lleva a `/app/estudiante/chat`, nunca a un `idSesion`. `ChatEntryPage` sigue creando o reanudando la sesión.
  - El inicio no llama a `POST /chat/sesiones/iniciar` ni a ninguna API del chat (hay una guarda de pruebas sobre el código del inicio).
  - No se muestran sesión, progreso, modalidad ni disponibilidad: no hay una fuente real para esos datos en el inicio.
- **Acceso al chat:** solo `REGISTRO_COMPLETO` con alcance `COMPLETA` confirma el acceso (`accessConfirmed`). En ese caso, el botón del chat es la única acción verde sólida.
  - En cualquier otro estado (consentimiento pendiente, revisión pendiente, sesión limitada o desconocido), el aviso completo de `RegistrationStatusNotice`, con su acción, va antes del chat.
  - En esos estados el botón del chat pasa a secundario y se aclara que el acceso depende del registro.
- **Estado del programa:** `RegistrationStatusNotice` tiene `variant="compact"`, con los mismos textos, tono y etiqueta; solo se usa con el registro completo. A su lado va `AssignedScheduleSummary`, con su propia consulta: un registro completo no se presenta como cronograma activo.
- **Contenido actual:** `CurrentContentAccessCard` tiene `variant="compact"` (`CompactCurrentContent`). Usa el mismo `useCurrentContents`, sin peticiones nuevas, y no repite el resumen del cronograma.
  - Estados: carga, error con reintento, sin contenido, y uno o varios contenidos (nombre, unidad temporal y «Vigente»).
  - «Ver contenido vigente» es una acción secundaria.
  - La variante completa no cambia.
- **Otras herramientas:** son Diario, Progreso y Mascota (`STUDENT_TOOL_MODULES`). El chat sale de la cuadrícula, pero no del catálogo. Cada herramienta conserva su disponibilidad real: sin pantalla, se muestra como «Disponible próximamente» y sin enlace.
- **Navegación del estudiante** (`studentNavigation.js`): tres destinos, Inicio, Chat y Contenido, en la barra superior (tableta y escritorio) y en la barra inferior móvil, que pasa a tres columnas con ícono y etiqueta visibles y foco visible.
  - Chat queda activo en `/chat` y en sus conversaciones (`/chat/sesion/...`, sin conexión).
  - La intervención SOS (`/app/estudiante/sos`) no activa ninguna sección.
  - La altura de la barra inferior no cambia: los límites del botón SOS arrastrable (RF-43) siguen igual.
- **Estado:**
  - **Verificado con pruebas automatizadas:** inicio, herramientas, variante compacta, navegación, layout y router.
  - **Pendiente:** revisión visual en navegador (360, 430, 768, 1024 y 1440 px; modo claro y oscuro).

Nota RF-146 y RF-147 (M08, etapa 4, tarea 1; rama `feat/m08-etapa4-juan`). Contrato confirmado leyendo el backend (`GestionAlertasController` y sus DTO, casos de uso y excepciones): Psicología consulta las alertas pendientes de una cohorte y marca una alerta como atendida, de forma irreversible y con motivo.

- **Ruta:** `/app/administrativo/cohortes/:idCohorte/alertas/pendientes` (`PendingAlertsPage`). Va bajo la guarda `ADMINISTRATIVO` y `AdminLayout`, y se accede con «Ver alertas pendientes» en «Vistas de la cohorte» del detalle. Con seis accesos, la rejilla pasa a 1, 2 o 3 columnas. «Volver a la cohorte» regresa al detalle, y la página se monta de nuevo por cohorte (`key`).
- **RF-146 · `GET /admin/cohortes/:id_cohorte/alertas/pendientes`:** acepta `tipo_alerta` (opcional: `CRAVING_ELEVADO` o `INACTIVIDAD`), `offset` y `limit` (20 por defecto; el backend admite hasta 100). La respuesta no lleva envoltura `{ data }`: `{ items: [{ id_alerta, tipo_alerta, fecha_generacion, codigo_participante }], total, offset, limit }`.
  - El filtro y la paginación los resuelve el servidor y se conserva su orden (la más antigua primero).
  - 204: «Sin alertas pendientes».
  - 200 con `items: []` y `total > 0` (página fuera de rango, por ejemplo tras atender la última de la página): se pide la última página existente, sin inventar elementos.
  - 400 solicitud no válida; 401 lleva a `/login`; 403 acceso denegado; 404 `COHORTE_NO_ENCONTRADA`; 503 `M05_NO_DISPONIBLE` con reintento.
  - Un error de red o 5xx nunca se muestra como una lista vacía. Una respuesta que no cumple el contrato no se presenta a medias.
  - Cada consulta se cancela (`AbortController`) y su respuesta se descarta si llega tarde.
- **RF-147 · `POST /admin/alertas/:id_alerta/atender`:** el cuerpo es exactamente `{ accion: "MARCAR_ATENDIDA", motivo }`, con cookie y X-CSRF-Token de `apiClient`. El identificador va en la URL. El tipo y el participante no se envían: el backend los toma de M05. La respuesta 200 es `{ id_alerta, estado: "ATENDIDA", fecha_atencion }`.
  - **Diálogo (`AttendAlertDialog`):** muestra el tipo, el seudónimo y el aviso de acción definitiva, y pide el «Motivo de atención» con contador.
    - Abrirlo no envía nada; el envío sale solo con «Confirmar atención».
    - Hay candado contra el doble envío y, mientras se procesa, no se puede cerrar.
    - La lista no se modifica de forma optimista: tras el 200 se muestra la confirmación y se vuelve a consultar.
  - **Respuestas** (se decide por `status` y `codigo`):
    - 409 `ALERTA_YA_ATENDIDA` o `ALERTA_NO_ACTIVA` y 404 `ALERTA_NO_ENCONTRADA`: aviso y actualización.
    - 422 `MOTIVO_INVALIDO`, o 400 de `ValidationPipe`, que en el backend actual valida el cuerpo antes que el dominio: se conserva el motivo para corregirlo.
    - 503: el diálogo sigue abierto y la alerta no cambia.
    - 500 `ERROR_TRANSACCION`, otro 5xx o falta de respuesta: no hay éxito ficticio. Se exige «Actualizar alertas» antes de otro intento, porque sin respuesta el resultado no se conoce.
    - 401: lleva a `/login`.
- **Diferencias con el contrato inicial:** el backend actual exige un **motivo obligatorio de 10 a 500 caracteres** (medido tras recortar espacios: `MotivoAtencion` y `ck_alerta_motivo`), que no figuraba en el contrato inicial suministrado. El frontend valida lo mismo antes de enviar y envía el texto recortado. RF-146 no aparece en el Excel (ver la nota de códigos irregulares).
- **Dependencia de M05 (actualizada en v0.31):** el backend ya consume el M05 real (`SeguimientoIndividualAdapter`), no un adaptador simulado. La integración desde el frontend con esos datos **no se ha probado**. Siguen simulados, **solo de forma provisional**, la progresión narrativa (`MockNarrativaIndividualAdapter`, hasta que M06 exponga RF-116) y la interacción con notificaciones (`MockNotificacionesIndividualAdapter`, hasta que M07 exponga RF-98 y RF-100).
- **Separación de funcionalidades:**
  - RF-129 (historial individual de alertas de la ficha) es solo consulta y no cambia.
  - RF-140 (alertas críticas del panel) es otro agregado: su total no se usa como total de la bandeja.
  - RF-146 tiene su propio total, del GET. RF-147 es la única acción de escritura.
- **Modo de demostración** (`VITE_M08_DEMO=true`): las cohortes son ficticias, así que la bandeja no consulta ni escribe en el servidor (`data/pendingAlertsSource.js` lo impide) y solo muestra el aviso «No disponible en la demostración». No hay simulador para esta funcionalidad.
- **RF-148:** `api/alertasPendientesApi.js` se añade a la lista explícita de adaptadores HTTP de la guarda. Su escritura va a `/admin/alertas/...`, no a un recurso protegido.
- **Estado:**
  - **Implementado:** lo anterior.
  - **Verificado con pruebas automatizadas** (Vitest en `node`, HTTP simulado): adaptador, reglas puras, fuente, hook, página, acceso desde la cohorte, rutas y guarda RF-148.
  - **Pendiente:** prueba contra un backend de integración con una sesión administrativa (no se ejecutó) y revisión visual en navegador (360 a 1440 px, claro y oscuro).

Nota RF-145 (M08, etapa 4, tarea 2; rama `feat/m08-etapa4-juan`). Contrato confirmado leyendo el backend (`ExportacionIndividualController`, su caso de uso, la entidad del CSV y sus excepciones): Psicología exporta en CSV, para interconsultas, el historial cuantitativo por unidad temporal de un participante.

- **Dónde:** acción «Exportar CSV» (`components/ParticipantExportButton`) en la ficha de seguimiento (`ParticipantTrackingProfilePage`), debajo del acceso a las sesiones del chat. La ficha sigue siendo de consulta: es su único botón y solo lee.
- **Contrato · `GET /admin/participantes/{codigo_participante}/exportacion.csv`:** va por `apiClient` con `responseType: 'blob'` y la cookie de sesión, nunca con `window.open` ni un enlace directo.
  - **Identificador:** solo el seudónimo A7 (`P-` y 8 hexadecimales, normalizado a mayúsculas). Una referencia opaca (`seg-…`), un UUID, un correo o un código ficticio (`PART-…`) se rechazan sin petición.
  - **Permisos:** el backend exige `ACCESO_INDIVIDUAL` al `ADMINISTRATIVO`; `COORDINADOR_PSI` tiene una excepción. El frontend no decide ni simula permisos.
  - **Respuesta 200:** `text/csv; charset=utf-8`, `Cache-Control: no-store` y `Content-Disposition: attachment; filename="seguimiento_individual_YYYYMMDD.csv"` (fecha de Colombia, calculada por el backend). El cuerpo es UTF-8 con BOM, RFC 4180, separador coma y CRLF.
  - **Columnas exactas, en orden:** `orden_unidad_temporal`, `nombre_unidad`, `fecha_inicio_unidad`, `fecha_fin_unidad`, `nivel_progreso`, `tasa_adherencia`, `craving_promedio`, `alertas_generadas`, `alertas_atendidas`. Sin seudónimo, sin texto de diario ni de chat. Un dato ausente llega como «No disponible».
  - **Errores** (`{ status, codigo, mensaje }`; con `blob` el JSON llega como Blob y se lee como JSON, nunca se descarga): 400 código mal formado; 401 sesión; 403 `SIN_PERMISO_INDIVIDUAL`; 404 `PARTICIPANTE_NO_ENCONTRADO`; 409 `INCONSISTENCIA_PARTICIPANTE`; 422 `SIN_INDICADORES`; 500 `EXPORTACION_ABORTADA`; 503 `M05_NO_DISPONIBLE`.
  - **CORS:** el backend expone `Content-Disposition` (`exposedHeaders` en `main.ts`). Si no llegara, la respuesta se trata como inválida: no se inventa un nombre.
- **Capas:** `api/participantExportApi.js` (petición y clasificación de errores), `services/participantExportResponse.js` (validación del 200), `data/participantExportSource.js` (modo), `hooks/useParticipantExport.js` (estado), `components/ParticipantExportDialog` y `components/ParticipantExportButton` (presentación). Se reutiliza `utils/downloadCsv.js` de RF-144; sus columnas y reglas no.
- **Validación del 200 antes de descargar:** nombre exacto del contrato; tipo `text/csv`; BOM en los tres primeros bytes; UTF-8 válido; CSV RFC 4180 bien formado; encabezado con las nueve columnas en su orden; al menos una fila; cada fila con nueve celdas; orden y conteos de alertas enteros no negativos, con atendidas ≤ generadas. Se descarga el mismo Blob recibido: bytes, BOM y MIME intactos. La URL temporal se libera tras el clic.
- **Confirmación:** al pulsar «Exportar CSV» se abre un `<dialog>` modal nativo. Identifica al participante solo por su seudónimo y advierte que el archivo contiene información personal y sensible, que la descarga queda registrada en la auditoría y que el CSV solo trae indicadores cuantitativos.
  - Ofrece «Cancelar» (recibe el foco al abrir) y «Confirmar exportación». Al cerrar, el foco vuelve al botón. Mientras se genera el archivo no se puede cerrar.
  - Abrir o cancelar no hace ninguna petición. El GET sale solo al confirmar, una vez a la vez: el doble clic no duplica la petición ni el registro de auditoría.
- **Resultados:** «Descarga iniciada» indica que el navegador recibió el archivo, no que quedó guardado. Cada error muestra el `mensaje` del backend tal cual (C-ERR-1) y aclara aparte que no se descargó ningún archivo. Solo hay texto propio donde el backend no puede informar (C-ERR-4): sin conexión, respuesta ilegible o sin mensaje, y cuando el navegador no logra iniciar la descarga.
- **Cancelación e identidad:** salir de la ficha o cambiar de participante aborta la petición en curso y descarta su resultado. La acción se monta de nuevo por participante.
- **Auditoría:** la hace siempre el backend, en la misma transacción que genera el CSV; si falla, responde 500 y no envía el archivo. El frontend no registra nada aparte ni puede verificar esa transacción.
- **Dependencia de identidad (RF-128 / RF-142), actualizada en v0.13:** la ficha ya consulta el backend real (ver «Nota RF-142 y RF-128»).
  - La acción se **habilita** cuando la API real confirma al participante (perfil 200 del mismo código, o 204), tras comprobar su pertenencia activa a la cohorte. Usa la misma condición que el acceso a las sesiones del chat (RF-38).
  - Sigue **deshabilitada** en la demostración («No disponible en la demostración») y con un código que no sea A7 («Disponible cuando la ficha muestre el código verificado del participante»).
  - Tras un 403, 404, 409, una respuesta inconsistente o fuera de la cohorte, la ficha no confirma el código y la acción no se muestra.
  - En la demostración no se pide ningún archivo ni se genera un CSV ficticio que aparente estar auditado. No hay simulador.
  - Las validaciones del CSV, el modal, la descarga y el tratamiento de errores no cambiaron.
- **RF-148:** `api/participantExportApi.js` se añade a la lista explícita de adaptadores HTTP de la guarda. Solo hace GET y su ruta no apunta a un recurso protegido.
- **Estado:**
  - **Implementado:** lo anterior.
  - **Verificado con pruebas automatizadas** (Vitest en `node`, HTTP simulado): API, intérprete del CSV, fuente, hook, modal (contenido, foco y teclado), botón y montaje en la ficha. Los casos 403 y 500 se prueban con dobles de transporte, sin tocar permisos reales ni la auditoría.
  - **Pendiente:** prueba contra un backend de integración con permiso individual vigente; revisión visual en navegador (360 a 1440 px, claro y oscuro).

Nota RF-142 y RF-128 (M08, etapa 4; rama `feat/m08-etapa4-juan`). Integración del recorrido de seguimiento con los endpoints existentes. Contrato confirmado leyendo el backend (`IndicadoresParticipantesController`, `SeguimientoIndividualController`, sus DTO, casos de uso, políticas y excepciones).

- **Rutas:**
  - Listado: `/app/administrativo/cohortes/:idCohorte/seguimiento` (`ParticipantTrackingPage`).
  - Ficha: `/app/administrativo/cohortes/:idCohorte/seguimiento/:codigoParticipante` (`ParticipantTrackingProfilePage`). El segmento final es el código del participante que entregó el listado; ya no hay referencia opaca `seg-…`.
- **RF-142 · `GET /admin/cohortes/{id_cohorte}/participantes/indicadores`** (`api/seguimientoParticipantesApi.js`, por `apiClient`). Roles `ADMINISTRATIVO` y `COORDINADOR_PSI`, alcance `COMPLETA`, sin permiso individual.
  - **Parámetros:** `nivel_progreso` (INICIAL, EN_AVANCE, AVANZADO, COMPLETADO), `adherencia_min` y `adherencia_max` (0 a 1, mínimo ≤ máximo), `con_alertas` (true o false), `orden_campo` (codigo_participante, nivel_progreso, tasa_adherencia, alertas_activas, alertas_atendidas), `orden_direccion` (ASC o DESC), `offset` y `limit` (1 a 100; 20 por defecto). Solo se envía lo definido; un rango de adherencia contradictorio no se envía.
  - **Respuesta 200:** `{ items: [{ codigo_participante, nivel_progreso, tasa_adherencia, alertas_activas, alertas_atendidas, alertas_resueltas, tipos_alerta_activa }], total, offset, limit, mensaje? }`, sin envoltura `{ data }`. Una cohorte sin participantes activos responde `items: []`, `total: 0` y `mensaje`.
  - **Contadores de alertas (v0.41; depende del PR #169 del backend, ya en `develop`):** el backend clasifica cada alerta en una sola categoría (`categoria-alerta.policy`) y el frontend solo presenta los tres contadores, sin reconstruirlos desde el historial:
    - `alertas_activas`: vigentes en M-05 sin atención administrativa en M-08.
    - `alertas_atendidas`: marcadas como atendidas en M-08 (RF-147); una alerta atendida y luego resuelta en M-05 cuenta solo aquí.
    - `alertas_resueltas`: resueltas en M-05 sin atención en M-08.
    - Los tipos clínicos (`CRAVING_ELEVADO`, `INACTIVIDAD`) siguen en `tipos_alerta_activa` y no son categorías de estado.
    - `services/trackingResponse.js` exige los tres como enteros no negativos (`resolvedAlertCount` en el registro interno, dentro de la lista explícita de campos). Un contador ausente, negativo, decimal, de texto o `null` hace la respuesta inválida: no se presenta y no se convierte en 0.
    - `con_alertas` sigue filtrando solo por `alertas_activas` (política del backend). No hay filtro ni orden por `alertas_resueltas`: el backend no admite ese `orden_campo`, y `trackingQuery.js`, `TrackingControls` y `TRACKING_SORT_FIELD` no cambian.
    - **Pruebas automatizadas (v0.41):** tres contadores distintos (1, 2, 3) y los tres en 0, en la interpretación, la tabla y las tarjetas; `alertas_resueltas` negativo, decimal, de texto, `null` o ausente invalida la respuesta; `con_alertas=true` y `false` dependen solo de las activas, con atendidas y resueltas a ambos lados del filtro (emulación de la política del backend); el orden `alertas_resueltas` se ignora y no hay opción ni botón para él; lista explícita de campos con `resolvedAlertCount`.
    - **Validación manual desde la PWA (2026-12-21):** satisfactoria en todos los escenarios ejecutados, contra el backend `develop` con el PR #169. Se comprobó que el listado presenta los tres contadores (activas, atendidas y resueltas) tal como los entrega el backend; la columna «Alertas resueltas» en la tabla de escritorio, junto a las de activas y atendidas y sin orden, y el indicador en las tarjetas móviles; y que el filtro `con_alertas`, el orden, la paginación, la ficha, el historial, la bandeja de alertas pendientes y la atención RF-147 conservan su comportamiento. No se registran participantes ni cantidades concretas de esta validación.
  - **Estado de cálculo (RF-56), aditivo:** cada item puede traer `estado_adherencia` y `estado_nivel` (`{ estado, fecha_ultimo_calculo } | null`). Se avisan `CALCULANDO`, `ERROR_CALCULO` y `DESACTUALIZADO` junto al último valor; ausente, `ACTUALIZADO` o desconocido no muestran nada.
  - **Política del backend:** los filtros se combinan; con un rango de adherencia queda fuera quien no tiene adherencia; el nivel se ordena por su orden canónico; las filas sin dato van al final; el desempate es por código. El frontend no filtra ni ordena.
  - **Errores:** 400 `PARAMETRO_INVALIDO`, 401, 403, 404 `COHORTE_NO_ENCONTRADA`, 500 `ERROR_LISTADO_INDICADORES`, 503 `M05_NO_DISPONIBLE`, error de red o respuesta inválida. Ninguno deja registros visibles. 401 lleva a `/login`; 503, 500, red y respuesta inválida ofrecen reintentar; 400 ofrece limpiar los filtros.
  - **Presentación:** el nivel es una categoría (Inicial, En avance, Avanzado, Completado), nunca un porcentaje. La adherencia 0.41 se muestra como «41 %» solo en la presentación. `null` se muestra «No disponible», nunca 0. También se muestran las alertas activas con sus tipos, las atendidas y, desde v0.41, las resueltas. En la tabla (`TrackingTable`, desde `lg`) «Alertas resueltas» es la columna siguiente a «Alertas atendidas», con un encabezado de texto sin botón ni `aria-sort` porque no es ordenable. En las tarjetas (`TrackingEntryCard`, por debajo de `lg`) se añade «Alertas resueltas: N» tras las atendidas, con la misma fila, ícono atenuado y tokens. Un 0 del backend se muestra como 0. Página fuera de rango (`items: []` con `total > 0`): se pide la última página.
- **RF-128 · `GET /admin/participantes/{codigo_participante}/perfil-seguimiento`.** Exige `ACCESO_INDIVIDUAL` vigente al `ADMINISTRATIVO`; `COORDINADOR_PSI` pasa sin permiso por decisión del backend (`PermisoIndividualGuard`). El frontend no otorga, simula ni evade permisos.
  - **Respuesta 200:** `codigo_participante`, `indicadores_adherencia { tasa_adherencia, dias_con_registro }`, `indicadores_progreso { nivel_progreso, unidades_completadas }`, `tendencia_consumo`, `alertas_activas [{ id_alerta, tipo_alerta, fecha_generacion, estado_resolucion }]`, `fecha_actualizacion` y `modo_consulta: "SOLO_LECTURA"`. 204 sin perfil.
  - **Interpretación directa del DTO:** no se exige ni se inventa un campo de autorización. La autorización es la respuesta 200 tras las guardas. El perfil debe declarar el mismo `codigo_participante` pedido (si no, se bloquea entero) y `modo_consulta` SOLO_LECTURA. Lista explícita de campos; un tipo distinto del contrato invalida la ficha.
  - **Errores:** 403 `SIN_PERMISO_INDIVIDUAL`, 404 `PARTICIPANTE_NO_ENCONTRADO`, 409 `INCONSISTENCIA_PARTICIPANTE`, 503 `M05_NO_DISPONIBLE`, 500 `ERROR_CONSULTA_SEGUIMIENTO`, red o respuesta inválida. Ninguno muestra datos; 401 lleva a `/login`.
  - **Estado de cálculo (RF-56), aditivo:** `estados_indicadores { tasa_adherencia, dias_con_registro, tendencia_consumo, nivel_progreso }`, cada uno `{ estado, fecha_ultimo_calculo } | null`, con el mismo criterio de presentación (`IndicatorStateBadge`).
  - **Estados de resolución:** `alertas_activas` puede traer `ATENDIDA` (RF-147) y `PENDIENTE`; se añadieron sus etiquetas.
- **Identidad y pertenencia a la cohorte (decisión de seguridad):** el perfil individual no declara la cohorte. Antes de pedirlo, `data/trackingSource.js` hace dos comprobaciones:
  - Solo acepta un seudónimo A7 (`P-` y 8 hexadecimales, normalizado). Con una referencia `seg-…`, un UUID, un correo o un código ficticio no se hace ninguna petición.
  - Comprueba que el código es miembro **ACTIVO** de la cohorte de la ruta. Usa la fuente autorizada que ya existía, `GET /admin/cohortes/{id_cohorte}/participantes` (membresías de RF-125: mismos roles, sin datos individuales de seguimiento). Solo se usan `codigo_participante` y `estado`.
  - Si no es miembro activo, se muestra «Participante fuera de la cohorte» y el perfil no se pide. Vale también para el acceso directo por URL: no se confía en el estado de navegación del navegador.
  - **Coste:** dos peticiones por ficha. El backend audita cada consulta individual.
- **Aislamiento:** la ficha se monta de nuevo por cohorte y código. Cada consulta se cancela (`AbortController`) al cambiar de participante o salir, y su resultado tardío se descarta. Al empezar una consulta se borran el código y el perfil anteriores.
- **Secciones de la ficha:** el historial de alertas (RF-129) ya está integrado en la pestaña «Alertas» (ver «Nota RF-128 y RF-129, pestañas»). La progresión narrativa (RF-130), la interacción con notificaciones (RF-131) y la ubicación temporal (M04) siguen sin integrar. En la API no se consultan y un aviso discreto indica que aún no están disponibles, sin ocultar el perfil. En la demostración siguen como estaban.
- **Modo de demostración** (`VITE_M08_DEMO=true`): la fuente ficticia del listado y de la ficha responde con las mismas formas del contrato real y rechaza con `{ status, codigo }`, sin HTTP.
  - **Conversión:** los perfiles ficticios conservan su progreso y adherencia numéricos (0 a 100). El nivel se deriva por tramos de 25 puntos y la adherencia se divide entre 100; es una convención solo de la demostración.
  - **Códigos:** los ficticios (`PART-XXXX`) abren la ficha de demostración; no son A7. Por eso RF-38 y RF-145 siguen deshabilitados allí.
  - **Separación:** el modo se fija al montar la página; los datos ficticios nunca se mezclan con los del backend y no llegan al build de producción.
- **Diferencias con el contrato provisional anterior (eliminadas):**
  - Campos `access`, `cohortId` y `reference` en las respuestas.
  - Progreso y adherencia como porcentajes de 0 a 100.
  - Filtros por umbral mínimo de progreso.
  - Orden por `progreso`, `adherencia` o `alertas` en minúsculas.
  - Página de 5 registros.
  - Referencia opaca `seg-…` en la ruta.
  - Modo «integración pendiente».
- **RF-148:** `api/seguimientoParticipantesApi.js` se añade a la lista explícita de adaptadores HTTP de la guarda. Solo hace GET y sus rutas no apuntan a recursos protegidos.
- **Dependencia de M05 (actualizada en v0.31):** el backend ya consume el M05 real (`SeguimientoIndividualAdapter`), no un adaptador simulado. La integración desde el frontend con esos datos **no se ha probado**. Siguen simulados, **solo de forma provisional**, la progresión narrativa (`MockNarrativaIndividualAdapter`, hasta que M06 exponga RF-116) y la interacción con notificaciones (`MockNotificacionesIndividualAdapter`, hasta que M07 exponga RF-98 y RF-100).
- **Estado:**
  - **Implementado:** lo anterior.
  - **Verificado con pruebas automatizadas** (Vitest en `node`, red simulada): adaptador, consulta, intérpretes, clasificación de errores, fuente real (incluida la comprobación de pertenencia), demostración, hooks, páginas y el recorrido completo listado → ficha.
  - **Pendiente:** prueba contra un backend de integración; revisión visual en navegador (360 a 1440 px, claro y oscuro); integración de RF-130, RF-131 y de M04 (RF-129 ya está integrado).

Nota de cierre RF-142 (v0.14; rama `feat/m08-etapa4-juan`, sobre `bfe5efb`). Auditoría de los criterios del listado y corrección solo de las brechas comprobadas. No cambia RF-128, RF-145, RF-146 ni RF-147, ni el backend.

- **Brechas encontradas y corregidas:**
  - **Debounce:** no existía. Los cambios de filtros y orden se guardan como borrador y llegan a la consulta 300 ms después del último (`TRACKING_DEBOUNCE_MS`). Paginar, limpiar los filtros y ordenar desde un encabezado de columna son inmediatos.
  - **URL:** la consulta solo vivía en el estado del hook. Ahora vive en la URL: `?nivel=…&adherencia_min=…&adherencia_max=…&alertas=…&orden=…&direccion=…&pagina=…` (`services/trackingQuery.js`: `parseTrackingSearch`, `toTrackingSearch`). La adherencia va en % (25, 50, 75) y la página empieza en 1.
  - **Presentación:** solo había tarjetas. Desde `lg` (1024 px) el listado es una tabla accesible (`components/TrackingTable`): `caption`, encabezados `scope="col"` con un botón de orden y `aria-sort`, y filas encabezadas por el código. Por debajo de `lg` se mantienen las tarjetas. Ambas pintan las mismas filas de la misma respuesta; no hay una segunda pantalla ni una segunda consulta.
  - **Controles durante la carga:** antes se bloqueaban. Ahora siguen disponibles, porque la consulta anterior se cancela.
- **Reglas de la URL:**
  - Solo se leen sus siete parámetros, y cada valor pasa por la misma normalización que los controles.
  - Un parámetro ajeno (por ejemplo `correo` o `incluir_texto`) o un valor inválido se descarta y nunca llega al backend.
  - La URL se reescribe en su forma canónica con `replace`, sin entrada nueva en el historial.
  - Una página no numérica, menor que 1 o mayor que 10 000 equivale a la 1.
  - Un cambio de filtro u orden vuelve a la página 1.
- **Navegación sin recarga:** la URL cambia con `navigate` de React Router, nunca con `window.location`. Los cambios de filtros, orden y página añaden una entrada al historial, así que atrás y adelante restituyen la consulta. Un borrador pendiente hecho sobre otra URL deja de valer.
- **Sin peticiones duplicadas:** la consulta se identifica por su forma canónica, así que dos URL equivalentes no repiten la petición. Una consulta nueva cancela la anterior (`AbortController`) y descarta su respuesta tardía.
- **Volver de la ficha:** al volver de la ficha con el botón atrás del navegador se recupera el listado con sus filtros. El enlace «Volver» de la ficha (RF-128) no se modificó.
- **Ruta de la ficha (decisión):** se conserva `/app/administrativo/cohortes/:idCohorte/seguimiento/:codigoParticipante` y no se adopta `/admin/participantes/:codigo`. Motivos:
  - `/admin/...` es el prefijo de la API del backend. Las vistas administrativas del frontend viven en `/app/administrativo/` con las guardas de RF-122.
  - El perfil no declara la cohorte. La cohorte de la ruta es la que permite comprobar, antes de pedir el perfil, que el código es miembro **ACTIVO** de ella, también con acceso directo por URL. Una ruta global solo contaría con el permiso individual del backend.
  - Esta ruta mantiene el regreso a la cohorte y el contexto que usan RF-38 y RF-145.
- **Seguridad de la proyección:**
  - El frontend construye solo `nivel_progreso`, `adherencia_min`, `adherencia_max`, `con_alertas`, `orden_campo`, `orden_direccion`, `offset` y `limit`.
  - Cada registro expone solo `code`, `progressLevel`, `adherence`, `activeAlertCount`, `attendedAlertCount` y `activeAlertTypes`.
  - `services/trackingContract.test.js` fija esas listas recorriendo todas las consultas posibles (más de 5000). Falla si se añade un parámetro o un campo, o si algún nombre o valor coincide con el patrón restringido del backend.
- **Saneamiento en el backend:** no se modificó y ya tiene pruebas automatizadas:
  - `campos-restringidos.policy.spec.ts`.
  - `indicadores-participantes.controller.http.spec.ts`: responde 200 sanitizado y el caso de uso recibe los campos restringidos.
  - `listar-indicadores-participantes.use-case.spec.ts`: audita `INTENTO_EXTRACCION_RESTRINGIDA` con severidad ALTA, estado DENEGADA y `campos_descartados`, y responde 200.
  - La comprobación del registro de auditoría en un entorno real queda para un entorno de integración controlado y depende de Samuel (backend). Procedimiento: con una cuenta de prueba, una petición con `incluir_texto=true&texto_diario=1&mensajes_chat=1&correo=1`; esperar 200 sin esos campos y una fila de auditoría ALTA. No se ejecutó contra la base compartida.
- **Rendimiento (criterio p95 ≤ 2000 ms):**
  - **Frontend con transporte simulado (medido).** Prueba: `pages/ParticipantTrackingPage/trackingPerformance.test.jsx`, con 500 participantes sintéticos.
    - Recorrido medido: fuente real en modo API, `apiClient` simulado que filtra, ordena y pagina con la política del backend, validación del contrato y render de la tabla y las tarjetas.
    - Mediciones: 30 por escenario tras 5 de calentamiento, en Node con Vitest, en el equipo de desarrollo.
    - Resultado (2026-11-26): p95 entre 9 y 46 ms; máximo 65 ms.
      - Consulta inicial: p95 43,8 ms.
      - Filtros combinados con orden DESC: p95 14,6 ms.
      - Orden por nivel, página 5: p95 45,6 ms.
      - Última página: p95 9,5 ms.
    - Para ver los valores: `npx vitest run src/features/administracion/pages/ParticipantTrackingPage/trackingPerformance.test.jsx --silent=false`.
    - Excluye la red, el backend, M05, la base de datos y el pintado del navegador; **no demuestra que el backend cumpla los 2 s**.
  - **HTTP del backend (no medido).** El backend tiene una prueba unitaria de 500 participantes sin N+1, que mide una sola ejecución con dependencias simuladas, no un p95.
    - Medición pendiente en el entorno de integración, con una cohorte de 500 participantes activos preparada por backend.
    - Procedimiento: al menos 30 peticiones GET por escenario (los cuatro anteriores), con `curl -s -o /dev/null -w "%{time_total}\n"` y el token de una cuenta de prueba; calcular p50 y p95.
    - Depende de Samuel. El backend ya usa el M05 real (v0.31), así que la medición lo incluiría.
  - **De extremo a extremo (no medido).** Mismo entorno, desde el cambio de filtro hasta la tabla pintada: herramientas de rendimiento del navegador, 30 mediciones. Incluye los 300 ms del debounce, que forman parte del diseño.
- **Pruebas añadidas o ajustadas:**
  - Hook: URL → consulta, URL no canónica, URL equivalentes sin repetir la petición, debounce de 300 ms (299 ms sin navegar, 300 ms con una sola navegación), reinicio del plazo, borrador obsoleto tras atrás o adelante, paginación, limpieza y orden por columna inmediatos.
  - Página: tabla y tarjetas, `aria-sort`, enlaces a la ficha, ausencia de campos de entrada y de datos personales en la tabla, y paso de `search` y `navigate` del router.
  - Consulta: forma canónica, valores inválidos y orden por columna.
  - Más las pruebas de contrato y de rendimiento.
- **Pendiente:** las mediciones HTTP y de extremo a extremo y la auditoría real (Samuel, entorno de integración); la revisión visual en navegador de la tabla (1024 a 1440 px) y de las tarjetas (360 a 1023 px), en claro y oscuro.

Nota RF-40, RF-42, RF-44, RF-45, RF-46 y RF-103 (registrar entrada del diario, HU #395; rama `feat/m02-395-registrar-entrada-diario`):

- **Contrato:** `GET /diario/configuracion`, `GET /diario/catalogos/estados-emocionales` y `POST /diario/entradas` de BE #106 (`e5359d76`), ya en `develop` del backend. El JSON de éxito y de error está en la descripción de #114.
- **Datos:** la petición nunca lleva fecha, hora ni `id_usuario`; la fecha y la hora las pone el servidor (RF-44). El conteo de palabras usa los vectores compartidos y el del servidor es la fuente de verdad (RF-45).
- **Errores:** se decide por `codigo` y se muestra el `mensaje` del backend; los textos del RF, antes de enviar o sin respuesta.
- **Pendiente:** la prueba manual con el backend y la BD de desarrollo.

Nota de cierre funcional M02 · registrar entrada (v0.19; rama `fix/m02-diario-cierre-funcional`, sobre `26fd6fa`). Revisión de lo pendiente sin rediseñar el módulo.

- **Estado del contrato:** los endpoints de BE #106 (`GET /diario/configuracion`, `GET /diario/catalogos/estados-emocionales`, `POST /diario/entradas`) ya están en `develop` del backend. Lo pendiente es la prueba manual con el backend y la BD de desarrollo, no un merge.
- **RF-52, advertencia permanente (nuevo):** `EntryTextArea` muestra siempre, entre la etiqueta y el campo, «No escribas nombres, teléfonos ni datos que permitan identificarte» (`TEXTO_DIARIO.ADVERTENCIA_PRIVACIDAD`, literal del RF actualizado).
  - Aviso con los tokens `--info-*` y un ícono decorativo. No es una alerta: no interrumpe al lector de pantalla.
  - El campo la referencia en `aria-describedby`, así que se anuncia al enfocarlo.
  - Está presente mientras el formulario esté disponible, con o sin error, y no depende de un error.
  - El Excel del repositorio no incluye aún esa frase en RF-52; se usó la del RF actualizado que entregó el responsable.
- **Texto de ejemplo del campo (cambio):** «Este espacio es solo para ti. Escribe con honestidad…» sugería acceso exclusivo, que RF-48 y RF-52 no garantizan (permiten accesos administrativos autorizados y auditados). Ahora dice «Escribe con tus palabras qué pasó y cómo te sentiste…».
- **Consentimiento (verificado, sin cambios):** ante `DIARIO_CONSENTIMIENTO_NO_VIGENTE` (403, en la carga y en el guardado) se muestra el `mensaje` del backend («Debe aceptar el consentimiento informado para usar el diario.»), sin formulario si ocurre al abrir, y el enlace «Ir al consentimiento informado» a `/registro/consentimiento`.
  - Con sesión iniciada, esa ruta es el recorrido de actualización («Actualización requerida», «Nuevo Consentimiento»): carga el documento vigente y lo registra con `POST /usuarios/actualizar-consentimiento` para el usuario de la sesión. Es la misma ruta que usan el login (`getPostLoginPath`) y el aviso del Inicio.
  - `ReconsentPage` (`/registro/reconsentimiento`) no sirve aquí: pertenece a la revisión del registro inicial, depende del borrador en memoria y sin él envía a crear una cuenta.
  - No se elevan permisos ni el alcance: tras aceptar se relee la sesión real. 401 lleva a `/login`; otro 403 muestra el mensaje del backend sin enlace; el 403 de consentimiento no ofrece reintentar.
  - Al volver del consentimiento se llega al Inicio y el borrador se pierde. Es consecuencia de la decisión de privacidad (el borrador vive solo en el estado del componente) y no hay un requisito que pida conservarlo.
- **Acceso desde Inicio (verificado, sin cambios):** la tarjeta «Diario» de «Otras herramientas para ti» enlaza a `/app/estudiante/diario/nueva` (`studentModules.js`, `ModuleGrid`, PR #122). La ruta está bajo `RequireAuth` con rol `ESTUDIANTE`. Es un enlace nativo (teclado) y la cuadrícula pasa de una a tres columnas desde `md`. No se añadió otro acceso.
- **RF-49 y CA-8:** resueltos en la v0.22 (ver la nota de la HU #413).
- **Formulario (verificado, sin cambios):** texto de 1 a 100 palabras con la gramática del backend y NFC; estado emocional del catálogo vigente; deseo de 1 a 5 o «No estoy seguro» (escala deshabilitada, sin nivel en la petición); fecha solo del servidor; sin editar ni eliminar; guarda síncrona contra el doble envío; confirmación con fecha; textos de RF-46 sin conexión.
- **Pruebas añadidas:** advertencia de RF-52 (texto exacto, siempre visible, posición, accesibilidad, texto de ejemplo); página del diario; hook del formulario (doble envío, éxito, «No estoy seguro», validación, consentimiento al abrir y al guardar, otro 403, 401, sin conexión, `id_sugerencia`); enlace del consentimiento. Todas con mocks: ninguna escribe en la BD.
- **Pendiente:** la prueba manual del responsable con el backend y la BD de desarrollo compartida (cada guardado crea una entrada inmutable).

Nota RF-47 y RF-48, historial del diario (v0.20; HU #409, rama `feat/m02-409-historial-diario-glass`).

- **Contrato:** `GET /diario/entradas` con `offset`, `fecha_inicio`, `fecha_fin`, `codigo_estado` y `nivel_deseo_consumo`. El tamaño de página lo fija el backend y nunca se envía `id_usuario`: el aislamiento de RF-48 es del servidor.
- **Día de Colombia:** las entradas se agrupan por día en UTC-5 (una de las 23:30 y otra de las 00:10 quedan en días distintos), y los filtros de fecha envían el día elegido, como pide la HU.
- **Sin consentimiento vigente:** el historial se sigue mostrando, en solo lectura; el backend ya lo permite en `develop`. El catálogo de estados aún responde 403 en ese caso, así que solo se oculta el filtro por estado.
- **Acceso (cambio):** la tarjeta «Diario» del Inicio lleva ahora al historial, desde donde se crea una entrada; el editor enlaza a «Mi diario».

Nota RF-49, nube de palabras (v0.22; HU #413).

- **Quién decide:** el backend resuelve qué evento corresponde y con qué palabras. El frontend pregunta con `REAPERTURA` al entrar al portal y al volver a primer plano, y con `CHAT` al salir de una conversación. Evaluar no renueva la sesión, así que no espera una interacción.
- **Dónde:** Inicio, Contenido vigente y «Mi diario». En el chat, el SOS o el editor queda pendiente, sin contarse como ignorada. La hoja no es modal y va por debajo del botón SOS (RF-43).
- **Tamaño:** según `peso` (1 a 5); sin peso, uno decorativo y estable por palabra.
- **Fallos:** evaluar o ignorar fallan en silencio. Si al aceptar o al guardar la sugerencia ya no es válida, se escribe sin vincularla.

Nota RF-48 y RF-52, consulta administrativa del diario (v0.23; rama `feat/m08-consulta-diario-seudonimizada`). Solo frontend; contrato leído en la rama backend `feat/m08-diario-admin-roles-filtros` (puede no estar aún en `develop`).

- **Contrato:** `GET /admin/participantes/:codigo_participante/diario` con `offset`, `limit` (1–100; aquí siempre 20) y los opcionales `fecha_inicio`, `fecha_fin` (`YYYY-MM-DD`, días de Colombia incluidos) y `codigo_estado`. Respuesta `{ codigo_participante, items, total, offset, limit }`; cada ítem trae `id_entrada`, `estado_emocional`, `codigo_estado`, `nivel_deseo_consumo`, `deseo_no_seguro`, `fecha_hora_registro`, `contenido_texto` y `conteo_palabras`. `Cache-Control: no-store`. Roles: `ADMINISTRATIVO` y `COORDINADOR_PSI` con sesión completa (la ruta frontend usa la guarda del área administrativa con ambos roles; el estudiante no entra).
- **Filtros y paginación:** se aplican en el servidor y `total` corresponde al conjunto filtrado. Escribir no consulta: la consulta sale solo con «Aplicar filtros», «Limpiar filtros», «Anterior»/«Siguiente» o «Reintentar». Fechas y rango se validan antes de llamar (fecha real del calendario, inicio ≤ fin); el código se normaliza a mayúsculas y debe cumplir `^[A-Z][A-Z0-9_]{1,39}$`. Aplicar o limpiar vuelve a la página 1; `offset = (página − 1) × 20`. Sin precarga ni reintentos automáticos; la petición se aplaza un tic para que el doble montaje de StrictMode no duplique la consulta auditada.
- **Estado emocional:** no existe un catálogo administrativo (el de `/diario/catalogos/estados-emocionales` es del rol `ESTUDIANTE` y no se usa en M08). Se escribe el código exacto; un código inexistente llega como 400 `PARAMETRO_INVALIDO`. Limitación de usabilidad aceptada hasta que exista un catálogo administrativo; no se inventa ni se deduce una lista de la página.
- **Seudonimización y privacidad:** solo el código A7 en ruta, encabezado y enlaces; nunca `id_usuario`, nombre, correo ni documento. La respuesta se valida entera (código, `offset`, `limit`, total, campos, orden descendente e ids únicos) o no se muestra nada; se proyectan solo los campos del contrato. El texto se muestra íntegro como texto React (`whitespace-pre-wrap`), sin HTML. Sin almacenamiento, URL, consola ni telemetría con contenido. Una consulta nueva borra de inmediato las entradas anteriores; las respuestas de una consulta sustituida o tras desmontar se ignoran; la página se monta de nuevo por participante. El texto libre no es anónimo: el aviso de solo lectura lo indica y no se censura.
- **Errores (por estado y `codigo`, con el `mensaje` del backend):** 400 `PARAMETRO_INVALIDO`, 401 (redirección al inicio de sesión), 403 `ACCESO_DENEGADO`, 404 `PARTICIPANTE_NO_DISPONIBLE` (genérico, sin distinguir inexistente de sin consentimiento), 500 `ERROR_REGISTRO_AUDITORIA` («Consulta no registrada», nunca confundido con un diario vacío), 503 `DIARIO_CONSULTA_NO_DISPONIBLE`, sin conexión y respuesta inconsistente. Ninguno deja entradas visibles; reintentar es manual y solo en 5xx o sin conexión.
- **Auditoría:** solo del backend (`CONSULTA_DIARIO` síncrona antes de leer). El frontend no hace llamadas adicionales ni lee la bitácora.
- **Navegación:** «Consultar diario» en la ficha RF-128 con el mismo criterio que «Sesiones del chat» (código A7 confirmado por la API real, nunca la demostración ni la referencia `seg-…`) y regreso a la ficha. La página funciona con la URL directa, sin depender de M05. No se añadió acceso desde el listado RF-142 para no duplicar la navegación.
- **Solo lectura:** sin edición, eliminación, exportación ni descarga. La guarda RF-148 registra `api/participantDiary/consultarDiarioParticipante.js` como adaptador solo GET y `utils/participantDiaryRoutes.js` como archivo de rutas sin HTTP.
- **Pruebas (HTTP simulado, sin Neon):** servicio (validación, parámetros, respuesta, errores, paginación), adaptador, hook (sin consulta al escribir, StrictMode, filtros, páginas, limpieza, errores, respuestas tardías, almacenamiento y consola), página (texto íntegro, hora de Colombia, deseo y «No estoy seguro», estados, solo lectura, responsive), filtros, enlace, ficha y router. Verificaciones del 2026-12-08: suite completa sin `VITE_M08_*` en verde; con esas variables, los mismos 37 fallos preexistentes de `administracion/data`; ESLint de `administracion` y `app/router`, build y `git diff --check` correctos.
- **Pendiente:** integración real con la rama backend y Neon (consulta, filtros, roles, 404, bitácora). La auditoría real no se ha comprobado.

Nota RF-79 y RF-136, parámetros de seguimiento (v0.29; rama `feat/m08-configuracion-umbrales-rf79-rf136`). Solo frontend; contrato leído en `Brisa-Backend/develop` (controlador `configuracion-umbrales.controller.ts`, caso de uso `actualizar-umbral.use-case.ts`, filtro `actualizar-umbral.filter.ts`, adaptador `umbrales-seguimiento.adapter.ts` y validadores de M05 en `valor-parametro-seguimiento.ts` y `seguimiento.fn_validar_valor_parametro`).

- **Contrato:** `GET /admin/configuracion/umbrales` → `{ items: [{ tipo_umbral, valor, unidad_medida, fecha_actualizacion }] }` (`Cache-Control: no-store`). `PATCH /admin/configuracion/umbrales/:tipo_umbral` con `{ valor_nuevo, valor_anterior_esperado, justificacion_cambio? }` (máximo 500 caracteres tras recortar) → `{ tipo_umbral, valor_anterior, valor_vigente, unidad_medida, cambio_aplicado }`. Se usa PATCH (RF-79, control optimista atómico en M05); el `PUT` heredado de RF-136 no se usa. Roles `ADMINISTRATIVO` y `COORDINADOR_PSI` con sesión completa; el PATCH exige la cabecera `X-CSRF-Token`, que añade el interceptor existente de `apiClient` (no se leen ni guardan tokens nuevos).
- **Catálogo (13, ni más ni menos):** numéricos `CRAVING_ELEVADO` 1–4, `NIVEL_CRAVING_SOS` 1–5 y `UMBRAL_TENDENCIA` 1–100 (decimales); `INACTIVIDAD` 1–60, `AUSENCIA_RUPTURA_RACHA` 2–7, `RANGO_FRECUENCIA_DIARIA` 1–200, `MINIMO_ENTRADAS_ANALISIS` 1–100 y `HORAS_ABANDONO_SESION` 1–168 (enteros); `PESOS_ADHERENCIA` (`chat`, `diario`, `gamificacion`, `notificaciones`) y `PESOS_PROGRESO` (`consumo`, `adherencia`, `emocional`); `CLASIFICACION_PROGRESO`; `PUNTAJE_EMOCIONAL`; `REFERENCIA_CUMPLIMIENTO_DIARIO`. Los valores vigentes vienen siempre del GET; `types/thresholdSettings.js` solo guarda nombre, descripción, editor y límites. Las descripciones se derivaron de los RF de origen que siembra la migración de M05; conviene que Psicología las revise.
- **Editores y validación previa (C-ERR-5, espejo de M05):** campo de texto por número (punto decimal, sin signo ni exponente; si JavaScript no representa exactamente lo escrito, se rechaza en lugar de redondear). Pesos: cada uno mayor que 0 y suma exacta 1 calculada en decimal con `BigInt` (como M05), con suma actual y cuánto falta o sobra; no se normalizan ni redondean y se respeta la estructura del objeto recibido. Clasificación: tres límites internos crecientes en (0, 100); el primer mínimo es 0, el último máximo 100 y cada mínimo es el máximo anterior, así que no hay huecos ni solapamientos; tabla de las cuatro filas. Niveles `INICIAL`, `EN_AVANCE`, `AVANZADO`, `COMPLETADO` (el adaptador de M08 traduce `CONSOLIDADO`; el frontend no añade otra traducción). Puntajes emocionales: tabla con las claves que envía el backend, 0 a 100, sin agregar ni quitar estados. Referencia: selector `OPTIMO`/`MINIMO`.
- **Respuesta del GET:** se acepta completa o se rechaza completa (13 tipos únicos, forma del valor, unidad y fecha con zona). Las fechas se muestran en hora de Colombia; las unidades sin tilde del adaptador (`dias`, `proporcion`, `categoria`) se muestran con tilde.
- **Concurrencia:** el GET guarda una copia inmutable del valor (`original`); `valor_anterior_esperado` es siempre esa copia, nunca el borrador. 409 `CONFLICTO_CONCURRENCIA_UMBRAL`: mensaje exacto del backend, aviso «La configuración cambió en otra sesión» y botón «Recargar»; el parámetro no se puede guardar hasta recargar y la recarga descarta su borrador (lo anuncia el aviso). Una recarga conserva los borradores sin guardar de los demás parámetros con su valor de referencia: si también cambiaron, su PATCH responderá 409. Nunca se reintenta un PATCH.
- **Resultado del guardado:** `cambio_aplicado: true` → «Cambio guardado», nueva referencia y una sola recarga del GET para la fecha vigente. `false` → «El valor ya estaba vigente», sin recarga ni afirmación de cambio (solo ocurre si lo escrito equivale al valor vigente, por ejemplo `3.0` frente a `3`). Una escritura a la vez (bloqueo síncrono contra doble clic) y nunca mientras se recarga.
- **Errores (por estado y `codigo`, texto del backend sin alterar; aclaración propia aparte):** 400 `VALOR_UMBRAL_INVALIDO` (u otro 400 como `CONFIGURACION_SOLO_GLOBAL`), 401 (inicio de sesión, sin valores en pantalla), 403 (rol, sesión o CSRF), 404 `TIPO_UMBRAL_NO_EXISTE`, 409, 500 `ERROR_GUARDAR_UMBRAL` y 503. Tras 404, 409, 5xx, falta de conexión o una respuesta 200 ilegible no se sabe con certeza el valor vigente: el parámetro exige «Recargar» antes de volver a guardar. Ningún error de guardado borra los valores mostrados; una recarga fallida tampoco (se advierte que son los de la última consulta correcta).
- **Navegación:** sección propia «Parámetros» (`SlidersHorizontal`) en `adminNavigation.js`, activa en `/app/administrativo/configuracion/umbrales`, en escritorio, tableta y menú móvil. «Ajustes» sigue siendo la pestaña del panel y no se duplica. La ruta está dentro de la guarda del área administrativa (ambos roles; el estudiante no entra) y de `AdminLayout`, sin `<main>` ni navegación propios.
- **Seguridad y alcance:** configuración estrictamente global: no hay edición por participante y el cuerpo nunca lleva identificadores de usuarios o participantes. Sin almacenamiento, URL ni consola con valores. La autorización final y la validación final son del backend. La guarda RF-148 registra `api/configuracion/listarUmbrales.js` y `api/configuracion/actualizarUmbral.js` (ruta `/admin/configuracion`, fuera de los recursos protegidos).
- **Historial:** M05 registra cada cambio efectivo en `seguimiento.parametros_historial` (valor anterior, nuevo, versión, actor y fecha) y M08 lo audita como `CONFIGURACION_UMBRALES`; no se recalculan registros históricos. No hay un endpoint para consultar ese historial desde M08, así que la pantalla no lo muestra.
- **Pruebas (HTTP simulado, sin Neon):** servicio (catálogo, números exactos, pesos, rangos, puntajes, referencia, justificación, respuestas, combinación de lecturas y errores), adaptadores con el `apiClient` real y transporte simulado (PATCH, cuerpo exacto, `X-CSRF-Token`, errores y sin reintentos), hook (StrictMode, sin peticiones al escribir, esperado inmutable, aplicado, `cambio_aplicado: false`, 409 entre dos lecturas, «Recargar», 400/403/404/500/503, red, respuesta ilegible, 401 y doble clic), página (13 parámetros, editores, unidades, fechas, avisos con el texto exacto, estados y privacidad del código), navegación, layout y router. Siete mutaciones del hook y del servicio (esperado tomado del borrador, sin bloqueo de doble clic, GET sin aplazar, recarga que pisa borradores, guardar tras 409, sin recarga tras aplicar, suma en coma flotante) son detectadas por las pruebas.
- **Pendiente:** validación manual real de escritura bajo supervisión del responsable, con un parámetro y un cambio seguros elegidos de antemano. No se ha ejecutado ningún PATCH real.

---

## 7. Dudas sobre un RF: se corrige la causa

Este documento **no lleva un registro de aclaraciones**. Si hace falta una aclaración, es señal de que algo está mal y se corrige en su origen:

| Causa | Qué se corrige |
|---|---|
| El RF está mal explicado (ambiguo, incompleto o contradictorio) | El RF, en el Excel |
| El contrato es inconsistente (entre el RF, el JSON del backend y los SDD) | El contrato: el backend o el SDD que corresponda |
| La implementación de un desarrollador o de un agente de IA es errónea | El código |

- **C-ACL-1.** Quien encuentra la duda identifica cuál de las tres causas es y la informa a Samuel Perdomo con la corrección propuesta (C-GOB-3). No se abre una aclaración ni se crea un `ACLARACIONES.md`.
- **C-ACL-2.** Mientras no se corrija la causa, el código NO DEBE inventar la respuesta; PUEDE implementarse la parte no afectada.
- **C-ACL-3.** Los identificadores `A-NNN` que aún aparecen en comentarios del código, PR o commits son históricos y no se crean nuevos.

  - **Integración real validada (2026-12-18):** se realizó una prueba desde la PWA con un estudiante y un cronograma base activo. Se registraron 4 vapeos mediante Chat y, tras habilitar Redis local, M05 procesó el reporte. La pantalla de Progreso mostró 1 día reportado, promedio de 4 vapeos y una disminución del 33,3 % respecto a la línea base. Se validó el recorrido principal de extremo a extremo; los escenarios adicionales no se verificaron manualmente.

Nota RF-57 y RF-58, frecuencia y tendencia de consumo (v0.34; rama `feat/m05-frecuencia-tendencia-consumo-rf57-rf58`). Solo frontend; contrato leído en `Brisa-Backend/develop` (`frecuencia-consumo.controller.ts`, `frecuencia-consumo.filter.ts`, `consultar-frecuencia-consumo.use-case.ts`, calculadores `RF-57_v1.3` y `RF-58_v2.1`). Primera pantalla de la feature `seguimiento` (C-ORG-7).

- **Ruta y navegación:** `/app/estudiante/progreso/frecuencia`, dentro de `StudentLayout` y protegida por el rol `ESTUDIANTE`. Se entra desde la tarjeta «Progreso» del inicio, que deja de estar «Disponible próximamente». No se añade destino a la barra inferior.
- **Contrato:** `GET /seguimiento/me/frecuencia-consumo` con `id_unidad_temporal` opcional (`Cache-Control: no-store`). Sin el parámetro, el backend elige la unidad vigente. El usuario sale de la sesión: nunca se envía un identificador de estudiante. El GET lee cálculos persistidos y no recalcula. URL con la constante `SEGUIMIENTO` de `shared/utils/constans.jsx`.
- **Respuesta:** se acepta completa o se rechaza completa. Se exigen 14 fechas consecutivas y en orden; `EXPLICITO_POSITIVO` con valor > 0, `EXPLICITO_CERO` con 0 y `NO_REPORTADO` con `null`. También se validan los catálogos de tendencia, referencia, causa, estado del indicador, tipo de valor y estado de la unidad. `frecuencia_unidad` puede ser `null` (sin unidad) y `nombre_unidad` puede llegar vacío. Una advertencia desconocida se ignora.
- **Presentación:** gráfica de barras propia, sin dependencias nuevas y con tokens. Los tres tipos de día se distinguen por forma y texto, no solo por color: barra proporcional con su valor, círculo con «0», casilla punteada con «–». Los días no se unen con líneas. La gráfica es decorativa para lectores de pantalla; los valores están en una tabla equivalente dentro de un `<details>`. El promedio, los días reportados y los días sin reporte son los del backend. Un promedio `null` se muestra como «Sin datos suficientes» si no hubo reportes, y como «No calculado» si los hubo; nunca como 0.
- **Tendencia:** reducción, estable, incremento o no calculada, con ícono Lucide y texto. El porcentaje aparece solo si `variacion_porcentual` no es `null`; un incremento desde una referencia en cero se muestra sin porcentaje. Se indica si la comparación es con la unidad anterior o con la línea base. Las causas `DATOS_INSUFICIENTES` y `PERIODO_SIN_REFERENCIA` tienen texto propio. Ante un incremento se usa un mensaje de apoyo que no culpa.
- **Estado del cálculo:** valor provisional o definitivo solo cuando hay unidad, y fecha del último cálculo en hora de Colombia solo si existe. Con `frecuencia_unidad: null` se avisa que todavía no hay una unidad disponible para consultar el promedio y la tendencia, sin afirmar que haya una unidad en curso. Solo `CALCULANDO` afirma que hay un cálculo en curso; `DESACTUALIZADO` y `ERROR_CALCULO` no prometen una actualización. Con un cálculo registrado, los avisos aclaran que lo visible corresponde al último cálculo y puede no incluir los reportes más recientes. Sin `fecha_ultimo_calculo` (o con una ilegible) se informa que todavía no hay un cálculo registrado y no se habla de «últimos resultados». `REGISTROS_EXCLUIDOS_POR_RANGO` muestra su aviso sin sumar ni presentar esos registros. Regresión con la forma de la primera respuesta real (sin unidad, sin cálculo, `DESACTUALIZADO`, 14 días sin reporte).
- **Unidades:** el selector ofrece la unidad actual (consulta sin filtro) y las unidades anteriores de `historial_unidades`, solo con los IDs que entregó la consulta sin filtro. El backend solo devuelve unidades anteriores con promedio calculado: la lista no se presenta como el catálogo completo del cronograma. El historial muestra «Unidad N» y su promedio.
- **Errores (por `status` + `codigo`):**
  - 401 `NO_AUTENTICADO` lleva a `/login`.
  - 403 `ROL_NO_PERMITIDO` muestra un acceso denegado propio, sin el mensaje del backend ni datos.
  - 404 `UNIDAD_TEMPORAL_NO_ENCONTRADA` explica el problema y ofrece «Ver mi unidad actual».
  - Red, respuesta inválida y 5xx ofrecen reintentar.
  - Ningún error deja datos anteriores a la vista.
- **Cancelación y privacidad:** cada consulta tiene su `AbortController`. Cambiar de unidad, recargar o desmontar cancela la anterior e ignora su respuesta, y una cancelación no se muestra como error. Sin reintentos automáticos. Nada se guarda en `localStorage`, `sessionStorage` ni en la URL, y no hay `console`.
- **Pruebas (HTTP simulado, sin Neon):**
  - API: con y sin UUID, URL, señal, errores normalizados y cancelación.
  - Servicio: días, promedios, tendencias, estados, advertencias, fechas y respuestas inválidas.
  - Hook: carga, errores, cambio de unidad, cancelación y recarga.
  - Gráfica y página.
  - Router, tarjeta «Progreso» y la comprobación de privacidad del código.
  - Los datos sintéticos viven en `test-utils/`.
- **Limitaciones y pendientes:**
  - Falta la validación manual con sesiones reales `FRECUENCIA_VAPEO` bajo supervisión: positivo, cero explícito, día sin reporte, varios reportes en una fecha, promedio, unidad anterior, línea base, valores excluidos, provisional frente a definitivo y procesamiento pendiente.
  - Mientras haya trabajos de M05 pendientes, la pantalla puede mostrar datos anteriores.
  - El historial no incluye unidades sin datos ni el nombre de las unidades anteriores, porque el backend no lo entrega.
  - Las pruebas e2e del backend usan `RF57_TEST_DATABASE_URL` sobre una base local desechable y no se ejecutaron contra la base compartida.

Nota RF-59, racha de días sin vapeo (v0.35; rama `feat/m05-racha-dias-sin-vapeo-rf59`). Solo frontend; contrato leído en `Brisa-Backend/develop` (controlador de racha, `RachaFilter`, `consultar-racha.use-case.ts`, calculador `RF-59_v2.3`).

- **Ruta y navegación:** sin cambios. La tarjeta «Racha sin vapear» se integra en `/app/estudiante/progreso/frecuencia`, antes de la frecuencia y la tendencia de RF-57 y RF-58. Solo cambia la descripción del encabezado.
- **Contrato:** `GET /seguimiento/me/racha`, sin parámetros (`Cache-Control: no-store`). El usuario sale de la sesión: nunca se envía un identificador de estudiante. El GET lee la racha persistida y no recalcula. Campos: `racha_activa`, `estado_racha` (`ACTIVA`, `EN_PAUSA`, `SIN_RACHA`), `maximo_historico_racha`, `fecha_ultimo_consumo`, `fecha_ultima_ruptura`, `causa_ultima_ruptura` (`CONSUMO`, `AUSENCIA_PROLONGADA` o `null`), `estado_indicador` y `fecha_ultimo_calculo`.
- **Respuesta:** se acepta completa o se rechaza completa. Se validan los tipos, los catálogos y las invariantes del calculador: `SIN_RACHA` si y solo si la racha es 0, y el máximo histórico nunca menor que la racha actual. Una respuesta que las incumple se muestra como inválida sin afectar el resto de la página.
- **Presentación:** racha actual y máximo histórico del backend, con ícono Lucide y texto por estado. Mensajes empáticos según el estado y la causa de la ruptura: activa, en pausa por falta de registros recientes, reiniciada por un reporte de consumo o por varios días sin registros (el máximo histórico se conserva y se muestra la fecha del último reinicio solo si existe), o sin racha activa. Sin cálculo previo se muestra «Sin calcular», sin cifras y sin presentarlo como reinicio ni recaída. Los textos son una propuesta pendiente de revisión por psicología.
- **Estado del cálculo:** fecha del último cálculo en hora de Colombia solo si existe. Solo `CALCULANDO` afirma que hay un cálculo en curso; `DESACTUALIZADO` y `ERROR_CALCULO` avisan sin prometer una actualización. Reutiliza `CalculationNotices`, que recibe una etiqueta accesible opcional (`label`) para distinguir su región de la de RF-57 y RF-58.
- **Independencia de RF-57 y RF-58:** la racha tiene su propia consulta (`useStreakQuery`), su carga, su error y su reintento. El fallo de una consulta no oculta la otra, y el selector de unidad solo afecta la frecuencia. «Actualizar» recarga ambas. Un 401 en cualquiera lleva a `/login`; 403 `ROL_NO_PERMITIDO` muestra un acceso denegado propio, sin el mensaje del backend; red, 5xx y respuesta inválida ofrecen reintentar.
- **Límites del frontend:** React no calcula rachas, no clasifica días, no detecta ausencias y no usa el reloj del navegador. No hay conexión HTTP con `SenalesRachaPort`: la señal `RACHA_EN_PAUSA` es interna del backend. Cancelación con `AbortController`, sin reintentos automáticos, sin `localStorage`, `sessionStorage` ni `console`.
- **Pruebas automatizadas (HTTP simulado):** API, servicio, tarjeta, hook e integración en la página. 170/170 pruebas de `seguimiento`, 6017/6017 de la suite completa, `npx eslint src/features/seguimiento` y `npm run build` correctos.
- **Validación manual (2026-12-18, PWA con backend real):** tarjeta visible e integrada; respuesta real del endpoint; racha reiniciada tras un reporte de consumo positivo; racha activa de un día tras reportar cero vapeos con otro estudiante; frecuencia y tendencia funcionando; consultas independientes; aislamiento de datos entre estudiantes.
- **No verificado manualmente:** ausencias prolongadas, estado `EN_PAUSA`, señal `RACHA_EN_PAUSA`, datos tardíos y conservación de un máximo histórico mayor que la racha actual. Tienen cobertura automatizada reportada en el backend (`test/seguimiento/racha-rf59.e2e-spec.ts`, con `RF59_TEST_DATABASE_URL` sobre una base local desechable), que no se ejecutó en esta validación.

Nota RF-73 y RF-81, resumen «Mi progreso» (v0.36; rama `feat/m05-resumen-progreso-rf73-rf81`). Solo frontend; contrato leído en `Brisa-Backend/develop` (`ResumenSeguimientoController`, `ProgresoFilter`, `consultar-resumen-seguimiento.use-case.ts`). Reúne en una pantalla los indicadores ya calculados por M05.

- **Contrato:** `GET /seguimiento/me/resumen`, sin parámetros (`Cache-Control: no-store`). El usuario sale de la sesión (RF-81): nunca se envía `id_usuario`. El GET lee lo persistido y no recalcula; el frontend tampoco calcula indicadores, puntajes ni niveles. Cada indicador trae `disponible`, `estado_indicador` y `fecha_ultimo_calculo`; también llegan `unidad_actual` y `fecha_generacion`, que no se muestra.
- **Arquitectura:** `api/resumen/consultarResumen.js` (`apiClient`, `toApiError`, `AbortController`, sin reintentos); `types/progressSummary.js` (rutas, catálogo de niveles y textos; reutiliza los catálogos de tendencia, estado del indicador y tipo de valor); `services/progressSummary.js` (valida la respuesta y arma la vista; reutiliza la validación y la presentación de la racha de RF-59 y los títulos de tendencia de RF-58); `useProgressSummaryPage`; `ProgressSummaryPage` con `IndicatorCard`, `StaleIndicatorNotice` (sobre `CalculationNotices`), `FeedbackCard` y `ProgressLinks`.
- **Respuesta:** se acepta completa o se rechaza completa. Se validan los catálogos y la coherencia de `disponible` con cada valor: racha con las invariantes de RF-59 y disponible si y solo si hay cálculo; tendencia disponible si y solo si no es `NO_CALCULADA`; adherencia 0–100 (escala del backend para el estudiante) o `null`; etiquetas emocionales sin códigos repetidos; sin cierre, puntaje, nivel y marca de participación vacíos; con `sin_participacion`, nivel `null`.
- **Indicadores:** racha actual, estado y máximo histórico; tendencia de consumo; adherencia en porcentaje; estado emocional predominante (solo la `etiqueta` del backend, nunca el código; con empate se muestran todas); último puntaje y nivel, de la última unidad cerrada; retroalimentación de esa unidad, con el mensaje tal cual. Encabezado con la unidad actual solo si existe.
- **Presentación de casos especiales:**
  - `disponible: false` se muestra como «Todavía no hay datos disponibles» (o el texto propio del indicador), nunca como cero. Un 0 disponible sí se muestra: adherencia «0 %», racha «0 días».
  - Tendencia `NO_CALCULADA`: «Aún sin calcular».
  - `PROVISIONAL` y `DEFINITIVO` se identifican en tendencia y adherencia; una plantilla de retroalimentación provisional se indica.
  - Unidad cerrada sin participación: «Sin participación registrada», sin nivel ni puntaje (el backend guarda puntaje 0); nunca se presenta como «Inicial». `NO_CLASIFICABLE` se muestra como «Sin clasificar», con explicación.
  - Sin ningún indicador disponible, un único mensaje en lugar de seis tarjetas vacías.
- **Estado del cálculo:** cada tarjeta muestra la fecha del último cálculo en hora de Colombia solo si existe. Un aviso por estado (`ERROR_CALCULO`, `DESACTUALIZADO`, `CALCULANDO`) nombra los indicadores disponibles afectados; solo `CALCULANDO` afirma que hay un cálculo en curso. El `DESACTUALIZADO` por defecto de un indicador sin datos no genera aviso ni etiqueta. El estado se comunica con texto e ícono, no solo con color.
- **Errores y sesión:** 401 `NO_AUTENTICADO` lleva a `/login`; 403 `ROL_NO_PERMITIDO` muestra un acceso denegado propio, sin el mensaje del backend; red, 5xx y respuesta inválida ofrecen reintentar. Ningún error deja datos anteriores. Cada consulta tiene su `AbortController`; una respuesta tardía o cancelada se ignora y nada se guarda fuera de la página, así que otra sesión empieza vacía. Sin `localStorage`, `sessionStorage` ni `console`.
- **Ruta y navegación:**
  - `/app/estudiante/progreso`, dentro de `StudentLayout` y protegida por el rol `ESTUDIANTE`.
  - «Progreso» se añade a la navegación del estudiante, que pasa a cuatro destinos (Inicio, Chat, Progreso y Contenido; antes tres, ver la nota del inicio del estudiante). Queda activo en el resumen y en sus subrutas (frecuencia y logros), pero no en prefijos parecidos. La barra inferior móvil pasa a cuatro columnas con la misma altura, así que los límites del botón SOS no cambian. En tableta (768–1023 px) la barra superior usa la etiqueta corta «Contenido» y «Notificaciones» solo con ícono para no desbordarse; desde 1024 px se ve como antes.
  - La tarjeta «Progreso» del inicio lleva ahora al resumen (antes a `/progreso/frecuencia`). Frecuencia y logros muestran «Volver a Progreso» hacia el resumen.
  - «Explora tu progreso» enlaza a frecuencia (RF-57, RF-58 y RF-59), a «Mis logros» y a «Histórico de consumo». Los enlaces se muestran aunque el resumen falle.
  - **Decisión:** «Histórico de consumo» se conserva con ese nombre y destino: `/app/estudiante/progreso/frecuencia#historial-unidades`, la sección «Otras unidades» de frecuencia, que ahora existe aunque no haya unidades anteriores. Lleva la vista y el foco a la sección una sola vez por navegación: cambiar de unidad o actualizar la frecuencia no vuelve a desplazarla. No es el histórico de RF-76 (`GET /seguimiento/me/historico`), que no se integra en esta tarea, ni una pantalla propia.
- **Pruebas automatizadas (HTTP simulado):** API, servicio (contrato, respuestas inválidas, estados, provisional y definitivo, sin participación con puntaje 0 y nivel `null`, fechas), hook (carga, cancelación, respuesta tardía, errores y cambio de sesión), página, ancla del histórico, navegación y router. 375/375 pruebas de `seguimiento`, 457/457 de aplicación y navegación, 6240/6240 de la suite completa (441 archivos); ESLint de los archivos afectados y `npm run build` correctos.
- **Validación manual (PWA con backend local y `brisa_dev`):** indicadores comparados con el JSON real del endpoint; unidad actual visible; racha de un día con máximo histórico de uno; tendencia `REDUCCION` provisional; adherencia disponible del 0 %, provisional; estado emocional, último progreso y retroalimentación sin datos antes del cierre; indicadores sin datos en `DESACTUALIZADO` sin avisos innecesarios; navegación entre resumen, frecuencia, logros e histórico, y regreso; aislamiento entre dos estudiantes; formato móvil.
- **No verificado manualmente:** indicador disponible en `DESACTUALIZADO`, `CALCULANDO`, `ERROR_CALCULO`, puntaje y nivel tras el cierre de una unidad, retroalimentación de una unidad cerrada y unidad cerrada sin participación. Tienen cobertura automatizada en el frontend. El desplazamiento único al histórico se corrigió después de la validación manual y solo tiene cobertura automatizada.
- **Limitaciones:** `ultimo_progreso` no trae el nombre de la unidad cerrada, así que se indica «De tu última unidad cerrada». Los textos de los indicadores son una propuesta pendiente de revisión por psicología.

Nota RF-71 y RF-76, histórico de indicadores (v0.37; rama `feat/m05-historico-indicadores-rf71-rf76`). Solo frontend; contrato leído en `Brisa-Backend/develop` (`HistoricoController`, `ConsultarHistoricoDtoRequest`, `HistoricoFilter`, `consultar-historico.use-case.ts`, `domain/historico/historico-indicador.ts` y su prueba, `prisma-historial-progreso.repository.ts`).

- **Contrato:** `GET /seguimiento/me/historico?indicador=…&ultimas=…` (`Cache-Control: no-store`). `indicador` es obligatorio (`CONSUMO`, `ADHERENCIA`, `ESTADO_EMOCIONAL`, `CRAVING`, `PROGRESO`); `ultimas` es opcional (entero de 1 a 52, cuenta la unidad en curso). El usuario sale de la sesión: nunca se envía `id_usuario` ni otros parámetros. El GET lee lo persistido y no recalcula; el frontend tampoco. Respuesta `{ indicador, unidades[], mensaje }`; cada unidad trae periodo `AAAA-MM-DD`, `valor`, `tipo_valor`, `estado`, `causa` y `mensaje`, más `tendencia` (consumo), `nivel` y `sin_participacion` (progreso) o `estados_predominantes` y `distribucion` con etiqueta y porcentaje (estado emocional, con `valor: null`).
- **Arquitectura:** `api/historico/consultarHistorico.js` (`apiClient`, `toApiError`, `AbortController`, sin reintentos); `types/indicatorHistory.js` (catálogos de indicador, rango y causas, textos y escalas; reutiliza tipo de valor, estado por unidad, tendencia y niveles de RF-57, RF-58 y RF-70); `services/indicatorHistory.js` (valida y arma la vista); `useIndicatorHistoryPage`; `IndicatorHistoryPage` con `HistoryFilters`, `NumericHistoryChart` y `UnitHistoryItem`. Sin dependencias nuevas.
- **Respuesta:** se acepta completa o se rechaza completa. Debe ser del indicador pedido y, con «Últimas 4 unidades», no traer más de cuatro. Por unidad: identificador único, fechas reales con inicio ≤ fin, catálogos, `CALCULADA` si y solo si hay dato y causa solo sin dato. Rangos: adherencia y puntaje 0–100, craving 1–5, consumo ≥ 0. Sin participación, nivel `null`. Cada predominante emocional está en la distribución. Las unidades no se reordenan: el backend pone primero las de un cronograma anterior y el orden de unidad puede repetirse entre cronogramas.
- **Presentación:**
  - Filtros: indicador (inicia en Consumo) y periodo («Todo el programa» sin `ultimas`; «Últimas 4 unidades» con `ultimas=4`), como grupos de opciones nativos. Cambiar un filtro cancela la consulta anterior y vacía la vista: no se mezclan resultados.
  - Gráfica de columnas por unidad para consumo, adherencia, craving y progreso, con la escala desde 0 (0–100 %, 1–5 sobre una escala de 0 a 5, 0–100; consumo hasta su mayor promedio). Definitivo con barra llena, provisional con borde punteado, cero con un círculo y falta de dato con un guion; sin líneas entre unidades. Con más de 12 unidades se quitan las cifras y solo se rotulan los extremos (hasta 52 sin desbordar). Es decorativa para lectores de pantalla.
  - Detalle por unidad (lista ordenada, equivalente en texto): nombre, periodo, sello «Provisional» o «Definitivo», valor o «Sin dato» con la causa explicada, tendencia (consumo), nivel o «Sin participación registrada» (progreso), distribución con predominantes marcados (estado emocional; con empate, todos) y el `mensaje` del backend tal cual.
  - Las causas nunca se muestran como código: las 14 conocidas tienen un texto propio y una desconocida (incluso con un nombre como `constructor`) usa uno genérico. Las etiquetas emocionales son las del backend.
  - Puntaje 0 sin participación: se muestra «0 de 100» junto con «Sin participación registrada», sin nivel y nunca «Inicial». En «Mi progreso» (RF-73) ese puntaje no se muestra; aquí se muestra porque el histórico no oculta un valor recibido.
  - `unidades: []` no es un error: se muestra el `mensaje` del backend (o «Aún no hay métricas históricas disponibles.»), sin gráfica.
- **Errores y sesión:** 400 `INDICADOR_NO_VALIDO` o `PARAMETRO_INVALIDO` muestra el mensaje del backend sin reintento; 401 lleva a `/login`; 403 `ROL_NO_PERMITIDO` muestra un acceso denegado propio; 500 `ERROR_CONSULTA_HISTORICO` muestra su mensaje funcional; red y respuesta inválida ofrecen reintentar. Ningún error deja datos anteriores. Filtros y resultados solo viven en la página: otra sesión empieza en Consumo y sin datos. Sin `localStorage`, `sessionStorage` ni `console`. No se muestra texto del diario ni del chat.
- **Ruta y navegación:** `/app/estudiante/progreso/historico`, dentro de `StudentLayout` y protegida por el rol `ESTUDIANTE`; «Progreso» queda activo y la navegación sigue con cuatro destinos. «Explora tu progreso» añade «Histórico de indicadores» («Compara tu evolución en consumo, adherencia, emociones, craving y progreso.»). «Histórico de consumo» no cambia: sigue llevando a la sección «Otras unidades» de frecuencia (RF-57), con el mismo ancla y comportamiento.
- **Discrepancia abierta (unidad en curso):** el RF dice que la unidad en curso no muestra métricas en ningún indicador, pero `construirHistorico` y su prueba (`historico-indicador.spec.ts`) devuelven valores provisionales de una unidad sin cierre (por ejemplo adherencia `71.9` con `tipo_valor: PROVISIONAL` y `estado: CALCULADA`); el repositorio solo exige valores `DEFINITIVO` en unidades cerradas. El progreso de la unidad en curso sí llega sin dato (`UNIDAD_EN_CURSO`) y una unidad terminada sin cierre llega con `CIERRE_PENDIENTE`. El frontend presenta fielmente lo recibido, con el sello «Provisional» y el mensaje del backend, sin ocultar ni inventar valores. Si debe prevalecer el RF, el ajuste corresponde al contrato del backend (Samuel): que las unidades sin cierre lleguen con `valor: null`, `estado: NO_CALCULADA` y una causa (`UNIDAD_EN_CURSO` o `CIERRE_PENDIENTE`) en todos los indicadores, o que no se incluyan. El frontend no requiere cambios para ese caso. Si, por el contrario, se acepta mostrar provisionales, se debe ajustar el RF.
- **Pruebas automatizadas (HTTP simulado):** API (los cinco indicadores, sin `ultimas`, `ultimas=4`, sin identificadores, 400, 401, 403, 500, sin conexión y cancelación); servicio (contrato y 38 respuestas inválidas, orden, provisional y definitivo, cerrada sin dato con causa, cierre pendiente, cero válido, sin participación, distribución y empate, causas conocidas y desconocidas, incluidas las que coinciden con propiedades de JavaScript, fechas sin desplazamiento por zona horaria, vacío, escalas, 52 unidades, ausencia de texto de diario y chat); hook (filtros, cambio rápido, respuesta tardía, errores, recarga y cambio de sesión); página; router y navegación. 532/532 pruebas de `seguimiento`, 460/460 de aplicación y navegación, 6400/6400 de la suite completa (445 archivos); ESLint de los archivos afectados y `npm run build` correctos. Revisión visual con datos sintéticos a 360 y 768 px.
- **Validación manual (PWA con backend local y `brisa_dev`):** las pruebas principales funcionan correctamente. `brisa_dev` no tiene cierres, puntajes ni distribuciones emocionales por unidad (consulta de solo lectura), así que lo comprobable con datos reales es la unidad en curso con valores provisionales (consumo, adherencia y craving), el histórico vacío, los filtros y la navegación desde y hacia «Mi progreso».
- **Pendiente de integración con datos reales:** orden de varias unidades cerradas, valores definitivos, unidad cerrada sin dato con su causa, cierre pendiente, unidad sin participación, estado emocional con distribución y empate, y un histórico largo. Tienen cobertura automatizada; no se escribieron datos en la base compartida. Para probarlos de forma repetible conviene una base local desechable, como en las pruebas e2e del backend (`test/seguimiento/historico-rf71-rf76.e2e-spec.ts`, con `RF71_TEST_DATABASE_URL`).
- **Limitaciones:** si el catálogo emocional no tiene la etiqueta de un estado, el backend envía el código como etiqueta y el frontend no puede distinguirlo. Los textos de causas y escalas son una propuesta pendiente de revisión por psicología.

Nota RF-77, integración del seguimiento real de M-05 con M-08 (v0.38; rama `feat/m05-integracion-m08-seguimiento-rf77`). Auditoría, corrección de integración y pruebas; no se reimplementaron las pantallas. Backend leído en `Brisa-Backend/develop` (`ff35cbf`), sin modificarlo.

- **Arquitectura existente (backend, Samuel Perdomo):** `SeguimientoIndividualPort` de M-08 lo implementa `SeguimientoIndividualAdapter` sobre `ConsultaSeguimientoParticipantesPort` de M-05 (`PrismaConsultaSeguimientoParticipantesRepository`) y queda registrado como provider. Las seis operaciones existen: `obtenerPerfilSeguimiento`, `obtenerAlertasParticipante` (orden por fecha descendente, `total` aparte de la página), `buscarAlerta` (null si el id no es UUID o no existe), `obtenerAlertasActivasLote` y `obtenerIndicadoresLote` (una consulta por lote, sin N+1) y `obtenerHistorialCuantitativo` (solo unidades cerradas, con fechas efectivas).
- **Arquitectura existente (frontend):** listado (RF-142), ficha (RF-128), historial (RF-129), exportación (RF-145) y bandeja y atención (RF-146 y RF-147) ya consumían los endpoints reales mediante `apiClient` (sesión y `X-CSRF-Token`), con 204 como ausencia de datos, validación del seudónimo A7, comprobación de membresía activa antes de pedir la ficha y aislamiento por participante. Se conservan.
- **Escala y niveles:** M-05 guarda la adherencia en 0–100 con un decimal y el adaptador la entrega a M-08 en fracción 0–1 (71,9 → 0.719). El frontend la valida como fracción, no la vuelve a dividir y envía `adherencia_min` y `adherencia_max` en 0–1 (umbrales 25, 50 y 75 % → 0.25, 0.5 y 0.75); el orden lo hace el backend. `CONSOLIDADO` llega como `COMPLETADO`; `NO_CLASIFICABLE` y la unidad sin participación llegan como `null` y se muestran «No disponible», nunca «Inicial» ni 0. El craving conserva la escala 1–5 (solo en la exportación). La tendencia ausente llega como `NO_CALCULADA`.
- **Alertas:** M-05 informa `ACTIVA` o `RESUELTA` en inactividad (RF-68) y, sin estado de señal (craving, RF-63), el adaptador entrega `PENDIENTE`. Las abiertas son `ACTIVA` y `PENDIENTE` no atendidas en M-08; M-08 sustituye el estado por `ATENDIDA` con su propia resolución. El frontend no deduce estados por fecha ni por tipo.
- **Correcciones del frontend:**
  - `hasActiveSummaryMismatch` (`services/alertHistory.js`) solo contaba `ACTIVA` en el historial: con el contrato real, toda alerta de craving abierta (`PENDIENTE`) producía un aviso falso de desfase entre el resumen y el historial. Ahora cuenta `ACTIVA` y `PENDIENTE`.
  - Historial: un 200 con `items: []` y `total > 0` (página fuera de rango, la forma que devuelve el SQL real) se interpretaba como historial vacío. Ahora es `OUT_OF_RANGE`: con `offset > 0` vuelve a la primera página y en la primera se trata como respuesta incoherente.
  - Adherencia con un decimal en listado, tarjeta y ficha (0.719 → «71,9 %», antes «72 %»). Solo presentación: la escala enviada y recibida no cambia.
  - Estados de RF-56: `fecha_ultimo_calculo` se descartaba. Ahora `CALCULANDO`, `ERROR_CALCULO` y `DESACTUALIZADO` muestran «Último cálculo correcto» en hora de Colombia cuando el backend la entrega con zona; si falta o no es interpretable, se omite sin inventarla. `ACTUALIZADO` no muestra aviso.
- **Fechas:** `fecha_actualizacion` del perfil, generación y resolución de alertas se muestran en hora de Colombia solo si son ISO con zona; las fechas efectivas de unidad las escribe el backend en el CSV.
- **Exportación individual:** el CSV lo genera el backend (nueve columnas, UTF-8 con BOM, CRLF; adherencia en fracción, craving 1–5, sin seudónimo ni texto de diario o chat) y el frontend lo descarga con `apiClient` sin modificarlo. Sin unidades cerradas el backend responde 422 `SIN_INDICADORES` y no se genera ningún archivo.
- **Datos reales y simulados (C-ORG-6):** el listado (RF-142), la ficha (RF-128) y el historial (RF-129) solo consultan la API; la bandeja y la atención (RF-146 y RF-147) y la exportación (RF-145) no tienen simulador. Se retiraron la fuente y los datos ficticios del seguimiento (`data/trackingDemoSource.js`, `data/trackingDemoData.js`) con sus escenarios (`utils/trackingDemoScenario.js`, `utils/profileDemoScenario.js`, `utils/alertHistoryDemoScenario.js`) y sus pruebas, y `data/trackingSource.js` ya no carga nada con `import()`. Con `import.meta.env.DEV && VITE_M08_DEMO === 'true'` (cohortes ficticias) el seguimiento real no se consulta: el listado, la ficha, el historial y la exportación muestran «No disponible en la demostración», sin datos ficticios y sin mezclar cohortes ficticias con peticiones reales; los códigos ficticios no superan la validación A7. La política de orden y filtrado del servidor que usan las pruebas de rendimiento pasó de `data/trackingDemoQuery.js` a `test-utils/trackingServerPolicy.js` (solo pruebas). Siguen siendo demostrativas, y solo en desarrollo, las secciones de la ficha de RF-130 y RF-131 (M06 y M07, `engagementDemoSource.js`) y de M04 (`temporalLocationDemoSource.js`), aún sin integrar en la API; sus referencias sintéticas `seg-…` viven aisladas en `data/profileSectionDemoParticipants.js`, que no importa perfiles ni alertas de M-05. El build de producción no contiene datos ficticios del seguimiento (comprobado en `dist`) y `data/trackingDemoIsolation.test.js` fija el aislamiento. Las variables `VITE_M08_TRACKING_SCENARIO`, `VITE_M08_PROFILE_SCENARIO` y `VITE_M08_ALERT_HISTORY_SCENARIO` ya no tienen efecto.
- **Pruebas automatizadas (HTTP simulado):** `services/m05TrackingContract.test.js` con la forma real del adaptador (perfil 200 y 204, adherencia 0, 0.719 y 1, rechazo de escala 0–100, `COMPLETADO` y `null`, `NO_CALCULADA`, fecha en hora de Colombia, estados y sus fechas, respuesta de otro participante, campos no permitidos, listado y lote mezclado, historial con `ACTIVA`, `PENDIENTE`, `RESUELTA` y `ATENDIDA`, 204 y fuera de rango), más pruebas del aviso de estado, de la ficha, del historial y de la etiqueta de adherencia. Las pruebas existentes ya cubrían cambio de cohorte y participante, cancelación, filtros, bandeja vacía, atención simulada con doble envío bloqueado y recarga, descarga CSV y errores. Tras retirar los datos ficticios del seguimiento: 2835/2835 en `administracion` y 6369/6369 en la suite completa (las pruebas eliminadas solo cubrían la fuente ficticia).
- **Validación manual (PWA, 2026-12-19, `brisa_dev`, cuenta coordinadora):** superados el listado con indicadores y filtros (RF-142), la ficha (RF-128), el historial sin alertas (204), con una alerta pendiente (200) y con la alerta atendida (RF-129), la bandeja vacía (204), con alerta (200) y con sus filtros (RF-146), la atención desde la PWA (RF-147: la alerta deja de ser activa y queda en el historial como `ATENDIDA`) y el 422 de la exportación sin historial exportable (RF-145, sin descarga). La alerta usada es una semilla sintética de pruebas (una fila `CRAVING_ELEVADO` en `seguimiento.episodios_craving` con marca `RF77-P-DC22E095-CRAVING-001` en `referencia_datos_fuente`; no es un evento clínico) e inmutable por los triggers de M-05.
- **Indicadores calculados por M-05 (PWA, 2026-12-19, `P-DC22E095`):** con actividad real del estudiante, sin sembrar indicadores, una entrada del diario produjo una adherencia provisional de 14,3 % y 1 día con registro, y al completar el flujo de chat publicado de la unidad M-05 la recalculó a 67,9 %. La ficha (RF-128) mostró ambos valores y actualizó la fecha de cálculo; el nivel siguió «No disponible», la tendencia «No calculada» y las unidades completadas en 0, como corresponde a una unidad abierta. El listado (RF-142) reflejó el 67,9 %, el filtro de adherencia mínima del 50 % lo incluyó y el participante de control se mantuvo aparte.
- **Auditoría de RF-147 (consulta de solo lectura):** `administrativo.alertas_gestion_admin` contiene una única atención, la de esa alerta, con el participante y la cohorte correctos, estado `ATENDIDA`, fecha de atención y responsable con rol coordinador; `administrativo.bitacora_auditoria` contiene su registro `GESTION_ALERTA` sobre `ALERTA_PARTICIPANTE`, `EXITOSA`, severidad `ALTA`, del mismo actor, con `detalle.operacion = MARCAR_ATENDIDA`, sin el motivo y sin intentos fallidos. Ningún otro participante tiene atenciones ni alertas nuevas.
- **Textos:** la descripción del historial (`AlertHistorySection`) decía que solo las alertas «Activa» forman parte del resumen; ahora indica que las abiertas pueden figurar como «Activa» o «Pendiente» y que las atendidas se conservan en el historial sin contarse como activas; el aviso de desfase entre resumen e historial también menciona «Activa» y «Pendiente», como ya hacía su lógica. El 422 `SIN_INDICADORES` de RF-145 muestra «El participante aún no tiene indicadores calculados para exportar.», texto del backend (`contrato-excepciones.ts`) que el frontend presenta tal cual (C-ERR-1 y C-ERR-4); es inexacto cuando ya hay adherencia calculada pero ninguna unidad cerrada, y se corrige en el backend (pendiente de Samuel Perdomo), no con un texto propio.
- **Pendiente tras el primer cierre de unidad (2026-12-21):** descarga CSV con filas (RF-145), nivel por unidad y `unidades_completadas > 0`; tampoco se dispone aún de estados `ERROR_CALCULO` o `CALCULANDO`.
- **Defecto backend comunicado a Samuel Perdomo:** en `PrismaConsultaSeguimientoParticipantesRepository.indicadoresLote` las alertas se filtran con `NOT a.atendida`, y M-08 (`clasificarAlertasLote`) cuenta las atendidas entre esas mismas alertas, por lo que `alertas_atendidas` del listado RF-142 queda siempre en 0 y ordenar por ese campo no tiene efecto. Detectado por lectura del código y confirmado en la PWA el 2026-12-19: tras atender la alerta, el listado devuelve `alertas_activas: 0` y `alertas_atendidas: 0` (esperado 1). Las pruebas del caso de uso simulan el puerto y no lo cubren. Reproducción: atender una alerta abierta (RF-147) y consultar el listado de su cohorte. Esperado: la alerta cuenta en `alertas_atendidas`.
  - **Actualización (v0.41):** corregido en el backend por el PR #169 (`fix/listado-alertas-atendidas`), que además añade `alertas_resueltas` al contrato. El frontend lo integra en el listado (ver «Nota RF-142 y RF-128»). Comprobado por lectura del código de `develop` y verificado desde la PWA el 2026-12-21 (validación manual satisfactoria de v0.41).


---

## 8. Procedimiento de cambio de especificación

Los RF se actualizan paulatinamente, por lo que este contrato **asume cambio continuo**.

1. **Detección.** Quien note una versión nueva de un RF (columna «Versión» del Excel) abre una tarea «Sincronizar RF-XX vX.Y → vX.Z».
2. **Análisis de impacto.** Se compara el RF anterior y el nuevo, se localiza el RF en la matriz (sección 6) y se listan contratos, pruebas y código afectados.
3. **Actualización en orden.** Acuerdo → contrato (si cambian datos) → pruebas → código. **Nunca** al revés.
4. **Registro.** El PR anota la nueva versión y se actualiza la fila de la matriz; si el cambio es técnico y afecta a otras features, se registra en el historial de este documento.
5. **Compatibilidad.** Si el backend cambia el JSON, el frontend se adapta y el PR anota el cambio.

Reglas:

- **C-CAM-1.** Un PR de código que implementa una versión de RF distinta de la vigente en el Excel NO DEBE aprobarse.
- **C-CAM-2.** Antes de cada entrega o corte de sprint se DEBERÍA revisar el Excel para detectar RF modificados.
- **C-CAM-3.** Las versiones en el Excel tienen formatos inconsistentes (algunas celdas se leen como fecha, p. ej. «2026-01-01»); en el PR y en la matriz se normaliza a `X.Y.Z` y se pide corregir la celda en el Excel.

---

## 9. Definición de «Hecho» (DoD) por RF

Un RF del frontend se considera **Cubierto** cuando se cumple **todo** lo siguiente:

- [ ] El PR nombra el RF con su versión vigente y resume el acuerdo (criterios, estados, fuera de alcance).
- [ ] Cada criterio de aceptación tiene al menos una prueba, o una verificación manual documentada en el PR.
- [ ] Los estados de interfaz (carga, vacío, error, éxito y, si aplica, sin conexión) están implementados.
- [ ] Los errores se manejan por `codigo` y el `message` del backend se muestra tal cual.
- [ ] Cumple el Design System: solo tokens, sin colores hardcodeados, sin emoji, solo `lucide-react`, contraste AA 4.5:1, el estado nunca se comunica solo con color, inputs con error muestran mensaje de texto.
- [ ] Mobile-first a 360 px, una columna.
- [ ] `npx eslint src/features/<feature>` sin errores y `npm run test` en verde.
- [ ] No hay `console.log` de credenciales, datos de consumo ni respuestas del estudiante.
- [ ] La fila del RF en la matriz (sección 6) está actualizada en el mismo PR.
- [ ] El PR referencia el RF y su versión.

Plantilla de descripción de PR:

```markdown
## Especificación
- RF: RF-XX (vX.Y.Z) · Acuerdo: resumen o enlace a la tarea (sin ficha salvo pedido explícito)
- Criterios cubiertos: CA-XX-1, CA-XX-2
- Criterios NO cubiertos y motivo: …

## Verificación
- Pruebas añadidas: …
- Verificación manual: …
```

---

## 10. Reglas transversales derivadas de la especificación

Estas reglas ya existen en `CLAUDE.md` y se elevan aquí a cláusulas verificables del contrato:

- **C-SEG-1.** El frontend NO DEBE enviar `id_usuario` (lo toma el backend de la sesión) ni mostrar el perfil clínico (`tipo_dependencia`, `tipo_craving`) al estudiante.
- **C-SEG-2.** Las peticiones que modifican estado DEBEN llevar `X-CSRF-Token` (lo agrega `apiClient`); la sesión es por cookie.
- **C-PRI-1.** NO DEBE registrarse en consola ni en almacenamiento no controlado información de salud, consumo, credenciales ni respuestas del estudiante.

> **Aclaración · Manejo de errores.** El frontend **no maneja excepciones propias**: se comporta como presentador de las que maneja el backend. Su responsabilidad es hacerlas **accesibles, claras y específicas** para el usuario. Reglas C-ERR-1 a C-ERR-13.
>
> Es la contraparte del manejo de excepciones del backend (`Brisa-Backend/docs/SDD.md`, sección 2.3.7): allá, dominio, aplicación e infraestructura lanzan errores sin HTTP y **solo la capa de presentación** los traduce a status y cuerpo; aquí, **solo la frontera de red** (`toApiError`) lee esa respuesta HTTP, y el resto del frontend trabaja con un error ya normalizado. Regla de oro: **se normaliza una vez en la frontera, se decide por `status` + `codigo` en `services/` y se presenta tal cual en la vista.**
>
> Recorrido de un error:
>
> ```text
> Backend (filtro de presentación) ── HTTP status + cuerpo { codigo, mensaje | message, campo?, detalles? } + X-Request-Id
>        │
>        ▼
> shared/utils/apiClient.jsx ── (interceptor de respuesta, C-ERR-6)
>        │
>        ▼
> shared/utils/apiError.js · toApiError ── { status, codigo, mensaje, campo, reintentable, requestId? }
>        │
>        ▼
> features/<x>/api/ ── lanza el error normalizado (nunca objetos planos ni el error de axios)
>        │
>        ▼
> features/<x>/services/ ── decide por status + codigo → estado de pantalla (constantes en types/)
>        │
>        ▼
> hooks/ ── guarda el estado          pages/ y components/ ── pintan; ApiErrorMessage muestra mensaje tal cual
> ```

- **C-ERR-1.** **El frontend no define sus propias excepciones de negocio: presenta las que maneja el backend.** Las reglas, validaciones y rechazos (código, `message` o `mensaje`, `campo`, estado HTTP) los decide el backend; el frontend los hace **accesibles, claros y específicos** para el usuario, sin reinterpretarlos ni sustituirlos por textos inventados.
- **C-ERR-2.** Se decide por el `codigo` del backend, nunca por el texto. El mensaje del backend se muestra tal cual (puede venir en `message` o en `mensaje`; si es una lista, se unen sus partes).
- **C-ERR-3.** «Accesibles»: el error se anuncia a lectores de pantalla (`role="alert"`), se asocia a su campo cuando el backend indica `campo`, y nunca se comunica solo con color: lleva texto e ícono. «Claros y específicos»: se muestra el mensaje del caso concreto y, según corresponda, la acción posible (reintentar si el error es reintentable, iniciar sesión si es 401, volver al inicio).
- **C-ERR-4.** Los únicos textos de error que el frontend escribe son los de situaciones que el backend no puede informar porque no hay respuesta: **falta de conexión** (`SIN_CONEXION`) y **respuesta ilegible o sin mensaje** (texto genérico). No se agregan otros.
- **C-ERR-5.** Las validaciones previas del frontend (campo vacío, formato) solo ahorran un viaje al backend y siguen su regla; no sustituyen la validación del backend, que siempre prevalece.
- **C-ERR-6.** **Una sola frontera.** El tratamiento común vive en `shared/`: `shared/utils/apiError.js` (`toApiError`), el componente `shared/components/ui/ApiErrorMessage` y, cuando se active, el interceptor de respuesta de `shared/utils/apiClient.jsx`, que normaliza todo error con `toApiError`. **Fuera de `apiError.js`, ningún archivo lee `error.response`** ni interpreta el cuerpo crudo del backend. Cada feature reutiliza esta base en lugar de repetirla. Si el backend cambia un mensaje o un código, el frontend lo refleja sin tocar su propio texto.
- **C-ERR-7.** **Forma única del error.** Todo error que sale de `api/` tiene la forma `{ status, codigo, mensaje, campo, reintentable, requestId? }`:
  - `status`: estado HTTP, o `null` si no hubo respuesta.
  - `codigo`: el del backend; `SIN_CONEXION` si no hubo respuesta; `DESCONOCIDO` si la respuesta no trae código.
  - `mensaje`: el del backend (`mensaje` o `message`; si es una lista, sus partes unidas); vacío si no vino.
  - `campo`: el campo señalado por el backend, o `null`.
  - `reintentable`: `true` solo sin respuesta o con 5xx.
  - `requestId`: el `X-Request-Id` devuelto o enviado, solo cuando existe.

  NO DEBEN lanzarse objetos planos (`throw { status, codigo }`), errores crudos de axios ni errores con otra forma. Un módulo que necesite más datos del cuerpo (por ejemplo `detalles`) los toma en su función de `api/` y los agrega al error normalizado, sin cambiar los campos anteriores.
- **C-ERR-8.** **Responsabilidad por capa.**

  | Capa | Hace | NO DEBE |
  |---|---|---|
  | `shared/utils/` (`apiClient`, `apiError`) | Normalizar la respuesta HTTP; emitir el evento de sesión expirada (C-ERR-10) | Conocer códigos de un módulo concreto |
  | `features/<x>/api/` | Llamar al endpoint y lanzar el error normalizado; leer cuerpos `Blob` antes de normalizar (C-ERR-10) | Decidir qué ve el usuario; escribir textos de error; leer `error.response` fuera de `toApiError` |
  | `features/<x>/services/` | Traducir `status` + `codigo` a un estado de pantalla (por ejemplo «cohorte inexistente», «sin permiso», «reintentable») | Mostrar textos propios para errores que traen `mensaje` |
  | `features/<x>/types/` | Declarar los códigos y estados que el módulo reconoce, con `Object.freeze` y el mismo nombre que en el backend | Inventar códigos que el backend no envía (sección 2) |
  | `hooks/` | Guardar el error o el estado decidido y ofrecer acciones (reintentar, volver) | Comparar `codigo` |
  | `pages/`, `components/` | Pintar el estado; mostrar `mensaje` con `ApiErrorMessage` o junto al `campo` | Comparar `codigo` o `status`; leer el cuerpo del backend |
- **C-ERR-9.** **Las decisiones por código van en `services/`.** Toda comparación de `status` + `codigo` vive en `services/` (o, si solo normaliza, en `api/`) y usa constantes de `types/` congeladas, nunca cadenas sueltas. Se decide por la **combinación** `status` + `codigo`, porque el mismo `codigo` puede llegar con status distintos según el endpoint. Un código no reconocido no es un fallo: se muestra el `mensaje` del backend con el tratamiento genérico.
- **C-ERR-10.** **Casos especiales de la frontera.**
  - **Cancelación:** una petición cancelada (`AbortController`, `signal`) no es un error de conexión. Se deja pasar como cancelación y no se muestra ni se reporta.
  - **Descargas (`responseType: 'blob'`):** el cuerpo de error llega como `Blob`. Se lee como JSON antes de normalizar, para no perder `codigo` ni `mensaje`.
  - **Sesión expirada (401):** se atiende en **un único lugar** (`app/providers`), que recibe el evento de sesión expirada y redirige al inicio de sesión una sola vez. Quedan excluidos el inicio de sesión (ahí un 401 significa credenciales inválidas y se muestra su mensaje) y los endpoints que ya interpretan su propio 401 (confirmación de actividad y cierre de sesión remoto).
- **C-ERR-11.** **Privacidad de los errores.** NO DEBEN registrarse en consola, almacenamiento ni servicios externos las respuestas del backend, los cuerpos de error ni los datos de la petición (C-PRI-1). Si hace falta diagnosticar, solo se usan `status`, `codigo` y `requestId`. Nunca se muestran al usuario trazas, SQL, rutas internas ni detalles técnicos.
- **C-ERR-12.** **El contrato de errores es el del backend.** El cuerpo de error puede variar por módulo (`status` o `statusCode`, `mensaje` o `message`, con o sin `campo` y `detalles`); `toApiError` absorbe esas diferencias y el resto del frontend no asume un formato único. Para el frontend, el contrato de un error es el **status**, el **`codigo`**, las **claves** del cuerpo y los **headers** (`X-Request-Id`, `Retry-After`); un cambio en cualquiera de ellos es un cambio de contrato que el backend avisa (sección 11) y que el frontend registra en el PR. Cambiar solo el texto del mensaje no requiere cambios en el frontend.
- **C-ERR-13.** **Pruebas.**
  - Capa `api/`: para cada endpoint, que un error del backend llega normalizado con su `status` y `codigo`, y que la falta de conexión llega como `SIN_CONEXION`.
  - `services/`: cada combinación `status` + `codigo` reconocida produce el estado esperado, y un código desconocido cae en el tratamiento genérico.
  - Páginas: muestran el `mensaje` tal cual, con «Reintentar» solo si el error es reintentable.

  Las pruebas simulan el error con la forma real del backend, no con la forma normalizada.

Lista de revisión de errores para el PR (se suma al DoD de la sección 9):

- [ ] Ningún archivo nuevo lee `error.response` fuera de `shared/utils/apiError.js`.
- [ ] Las funciones de `api/` lanzan el error normalizado (C-ERR-7).
- [ ] Las decisiones por `status` + `codigo` están en `services/`, con constantes congeladas en `types/` (C-ERR-9).
- [ ] No se agregaron textos de error propios fuera de los de C-ERR-4.
- [ ] Las cancelaciones, las descargas `Blob` y el 401 siguen C-ERR-10.
- [ ] No se registra en consola ninguna respuesta del backend (C-ERR-11).
- [ ] Si cambió el contrato de error de un endpoint (C-ERR-12), el PR lo anota.
- **C-TXT-1.** Los textos normativos (consentimiento informado, nodos de chat) se muestran VERBATIM.
- **C-UI-1.** Textos visibles en español; nombres de componentes, páginas y hooks en inglés; features y `api/` pueden ir en español (C-ORG-5).
- **C-UI-2.** `--accent-*` queda reservado para gamificación (M06).
- **C-FLEX-1.** Los parámetros que la especificación declara configurables (tiempos de inactividad, umbrales, límites) DEBEN parametrizarse en un solo lugar y NO hardcodearse en varios sitios.

---

## 11. Roles y responsabilidades

| Rol | Responsabilidad en SDD |
|---|---|
| Responsable de especificación (analista/psicología) | Mantener el Excel; comunicar los cambios de versión de RF. |
| Frontend | Contratos propuestos, pruebas, código y matriz de la sección 6. |
| Backend | Mantener estable el JSON que expone y avisar de cualquier cambio de rutas, campos o códigos de error. |
| Revisor de PR | Verificar el DoD (sección 9) y que el PR no se aparte del RF ni del acuerdo. |

---

## 12. Adopción gradual

Aplicar SDD retroactivamente a todo el código sería inviable. Se adopta así:

1. **Contrato aprobado** (Samuel Perdomo, 2026-12-18). La matriz (sección 6) vive aquí; no se crea `docs/specs/` (C-DOC-3).
2. **Código nuevo:** toda tarea nueva sigue el flujo de la sección 5 desde el primer día.
3. **Código existente:** se documenta bajo demanda, en orden de riesgo: primero las partes con requisitos legales o de salud (RF-05 consentimiento, RF-01/02 credenciales), luego lo que se vaya a modificar.
4. **Revisión:** reevaluar este contrato al cierre de cada módulo y registrar los ajustes como nueva versión.

---

## 13. Referencias

- Metodología: Spec-Driven Development (especificación formal como artefacto primario que precede y guía la implementación).
- `CLAUDE.md` · arquitectura, convenciones y reglas de dominio.
- `Brisa-Backend/docs/SDD.md` · filosofía de documentación compartida (no proliferar `.md`).
- Historial de git: fichas de M03 y ADR históricos (C-DOC-5).
- `docs/prototipos/` · prototipos y Design System.

## Historial de este documento

| Versión | Fecha | Cambio |
|---|---|---|
| v0.1 | 2026-11-07 | Versión inicial (borrador). |
| v0.2 | 2026-11-21 | RF-24 / RF-31: estado de entrada «terapia completada»; no se reinicia un árbol ya completado. |
| v0.3 | 2026-11-22 | RF-37: manejo de errores de la conversación (normalización y `X-Request-Id`, límite de errores, tres respuestas inválidas y «Pedir ayuda», recursos multimedia, registro de errores del cliente) y recuperación de `NODO_DESACTUALIZADO` y `ESTADO_INCONSISTENTE` con /iniciar (ajusta RF-27 y RF-32). |
| v0.4 | 2026-11-22 | RF-39: trazabilidad del evento de sesión finalizada hacia M05 (backend revisado por lectura, comportamiento frontend existente e integración pendiente de validación). |
| v0.5 | 2026-11-22 | RF-39B: trazabilidad del perfil clínico vigente para M05 (backend revisado por lectura, consumidor de prueba validado sin base de datos y verificación de la vista pendiente). |
| v0.6 | 2026-11-22 | M08 Etapa 2: notas de RF-132, RF-133, RF-134, RF-140, RF-141 y RF-144 (solo frontend con datos de demostración), filas en la matriz de trazabilidad, coherencia de los datos de la Cohorte Piloto B y pendientes de integración con el backend. |
| v0.7 | 2026-11-23 | RF-38: interfaz administrativa de trazabilidad de sesiones del chat (listado por seudónimo A7 y línea de tiempo), primera integración HTTP del M08, guarda RF-148 con lista de adaptadores permitidos y dependencia del código A7 auténtico de M08. |
| v0.8 | 2026-11-23 | RF-43: botón SOS global del estudiante, pantalla de intervención con cuenta regresiva del servidor, cierre obligatorio por motivo, recursos de apoyo, retorno a la actividad anterior y huecos del contrato. |
| v0.9 | 2026-11-23 | RF-43: botón SOS rojo con token propio y arrastrable (puntero y teclado), con ajuste al borde y límites de pantalla. |
| v0.10 | 2026-11-25 | Inicio del estudiante centrado en el chat: tarjeta «Tu espacio terapéutico», estado del programa y contenido vigente compactos, «Otras herramientas para ti» sin el chat y navegación del estudiante con Inicio, Chat y Contenido. |
| v0.11 | 2026-11-26 | RF-146 y RF-147: bandeja de alertas pendientes por cohorte y atención irreversible con motivo (10 a 500 caracteres), integradas con los endpoints reales; dependencia del adaptador simulado de M05, separación de RF-129 y RF-140 y sin escrituras en modo de demostración. |
| v0.12 | 2026-11-26 | RF-145: exportación CSV individual desde la ficha de seguimiento, con confirmación previa, validación completa del CSV y descarga del archivo original; deshabilitada sin seudónimo A7 de una fuente real y en modo de demostración. |
| v0.13 | 2026-11-26 | RF-142 y RF-128: listado de seguimiento y ficha individual integrados con los endpoints reales; ruta de la ficha por código del participante, comprobación de pertenencia activa a la cohorte antes de pedir el perfil, demostración con las formas del contrato real, y RF-38 y RF-145 habilitados con el código confirmado por la API. |
| v0.14 | 2026-11-26 | Cierre de RF-142: debounce de 300 ms, filtros, orden y página en la URL (canónica, con atrás y adelante), tabla accesible con columnas ordenables en pantallas anchas, prueba de contrato de la proyección y medición de rendimiento del frontend con 500 participantes y transporte simulado; se conserva la ruta contextual de la ficha. |
| v0.15 | 2026-11-30 | Se adopta la filosofía de documentación del SDD del backend (sección 1.2): el contrato vive en el RF, el JSON del backend, el chat y el PR; no se crean fichas, `ACLARACIONES.md`, `TRAZABILIDAD.md` ni ADR nuevos sin pedido explícito. La matriz y las aclaraciones pasan a este documento. Fila y nota de RF-22B, y aclaraciones A-081 y A-082. |
| v0.16 | 2026-11-30 | RF-123: actor visible en la bitácora. Fila en la matriz y «Nota RF-123, actor visible». |
| v0.17 | 2026-12-01 | RF-123: etiquetas de las acciones generales `REGISTRO`, `MODIFICACION` y `ELIMINACION` registradas por el backend para cualquier módulo. |
| v0.17.1 | 2026-12-05 | RF-40, RF-42, RF-44, RF-45, RF-46 y RF-103: registro de entrada del diario; filas y nota en la sección 6 y aclaraciones A-083 a A-091. Se retira la ficha de RF-40 (C-DOC-3). |
| v0.18 | 2026-12-05 | RF-128 y RF-129: pestañas «Seguimiento» y «Alertas» en la ficha, historial de alertas integrado con el endpoint real y errores con el `mensaje` del backend. Fila de RF-129, «Nota RF-128 y RF-129, pestañas» y aclaraciones A-118 y A-119 (antes A-081 y A-082 en `ACLARACIONES.md` y luego A-088 y A-089, renumeradas porque esos números ya estaban en uso). |
| v0.19 | 2026-12-06 | M02, registrar entrada: advertencia permanente de privacidad de RF-52 en el editor y texto de ejemplo neutro; recorrido de consentimiento y acceso desde Inicio verificados (A-087 y A-088 resueltas); CA-8 pendiente del recorrido de RF-49. |
| v0.20 | 2026-12-07 | RF-47 y RF-48: historial del diario en `/app/estudiante/diario`, con filtros, días de Colombia y paginación; fila y nota en la sección 6, y la tarjeta «Diario» del Inicio abre el historial. |
| v0.21 | 2026-12-07 | RF-155 (HU #435): recarga de los estados emocionales cuando el backend rechaza uno que dejó de estar vigente; fila en la sección 6. El banco de palabras (RF-156) queda para la HU #413. |
| v0.22 | 2026-12-07 | RF-49 y lectura de RF-156 (HU #413): nube de palabras sugerida y precarga en «Nueva entrada»; CA-8 de RF-40 cubierto; filas y nota en la sección 6. |
| v0.23 | 2026-12-08 | RF-48 y RF-52: consulta administrativa seudonimizada del diario en `/app/administrativo/participantes/:codigoParticipante/diario`, con filtros en servidor, paginación de 20 y acceso desde la ficha RF-128; fila y nota en la sección 6. Integración real pendiente. |
| v0.24 | 2026-12-10 | Metodología de manejo de errores alineada con el refactor de excepciones del backend (sección 2.3.7 de su SDD): recorrido del error, C-ERR-6 a C-ERR-13 (una sola frontera, forma única del error, responsabilidad por capa, decisiones en `services/`, cancelación, `Blob` y 401, privacidad, contrato de error y pruebas) y lista de revisión para el PR. C-ARQ-3 y C-API-4 dejan de exigir errores con `code`; `apiError.js` se agrega a la tabla de `shared/utils/` y las desviaciones actuales a la sección 3.1. |
| v0.25 | 2026-12-10 | Cohorte del participante en cronograma: selector de participantes, historial de pausas, progreso e información temporal; filas RF-22, RF-22B y RF-23 y aclaración A-114. |
| v0.26 | 2026-12-10 | RF-38: cohorte del participante en las sesiones y en la trazabilidad del chat; fila en la sección 6. |
| v0.27 | 2026-12-13 | RF-43: pantalla administrativa para crear, editar y publicar el flujo del botón SOS. |
| v0.28 | 2026-12-14 | RF-56 (HU #469): estado de cálculo de los indicadores en el listado RF-142 y en la ficha RF-128; nota «RF-142 y RF-128» actualizada. |
| v0.29 | 2026-12-17 | RF-79 y RF-136: configuración de los 13 parámetros globales de seguimiento en `/app/administrativo/configuracion/umbrales` (GET y PATCH con control optimista), sección «Parámetros» en la navegación administrativa; fila y nota en la sección 6. Escritura real pendiente de validación supervisada. |
| v0.30 | 2026-12-18 | Autorizado por Samuel Perdomo. Regla de autoridad y consistencia (sección 0.1, C-GOB-1 a C-GOB-3). Los PR se envían a `develop` (C-GIT-2 a C-GIT-4), igual que en el backend. Aclaraciones repetidas renumeradas (A-113 a A-119). Encabezado al día y entrada repetida v0.16 (2026-12-05) renombrada a v0.17.1. |
| v0.31 | 2026-12-18 | Autorizado por Samuel Perdomo. Contrato aprobado. RF-34, RF-34B y RF-35 pospuestos al final, fuera del MVP (no eliminados). Los PR no ejecutan CI salvo Sonar (C-CICD-1); workflows documentados y Node 22. Español permitido en features y `api/` (C-ORG-5, C-UI-1). Tabla de módulos y matriz alineadas con el Excel; filas del chat auditadas contra el código. RF-145 muestra el `mensaje` del backend. `users` deja de importar `cronograma`: lo compone `app/router` (C-ARQ-2). M05 ya es real en el backend y los mocks restantes son provisionales. Nueva aclaración A-120. `CLAUDE.md` alineado con este documento. |
| v0.32 | 2026-12-18 | Autorizado por Samuel Perdomo. RF-132, RF-133 y RF-134: filas y notas al día, ya consultan la API real. Se registran A-096, A-097 y A-112, que se citaban sin estar en la sección 7. |
| v0.33 | 2026-12-18 | Autorizado por Samuel Perdomo. Se elimina el registro de aclaraciones (`A-NNN`): la sección 7 pasa a ser la regla de corregir la causa (RF, contrato o implementación). Fila y nota de RF-47 y RF-48 al día: el backend ya permite leer el historial sin consentimiento vigente. |
| v0.34 | 2026-12-18 | RF-57 y RF-58: implementación de frecuencia y tendencia de consumo en `seguimiento`, ruta `/app/estudiante/progreso/frecuencia` y acceso desde la tarjeta Progreso. Integración real validada mediante Chat, Redis y M05, con un registro de 4 vapeos y una disminución del 33,3 % respecto a la línea base. |
| v0.35 | 2026-12-18 | RF-59 v2.3: tarjeta de racha sin vapeo, integración con GET /seguimiento/me/racha, pruebas automatizadas y validación manual desde la PWA. |
| v0.36 | 2026-12-19 | RF-73 y RF-81: resumen «Mi progreso» en `/app/estudiante/progreso`, integrado con `GET /seguimiento/me/resumen`; «Progreso» en la navegación del estudiante (cuatro destinos), tarjeta del inicio hacia el resumen y enlace «Histórico de consumo» a «Otras unidades» de frecuencia. Fila y nota en la sección 6; pruebas automatizadas y validación manual del recorrido principal desde la PWA. |
| v0.37 | 2026-12-19 | RF-71 y RF-76: histórico de indicadores en `/app/estudiante/progreso/historico`, integrado con `GET /seguimiento/me/historico` (cinco indicadores, «Todo el programa» o «Últimas 4 unidades»), acceso «Histórico de indicadores» desde «Mi progreso» sin cambiar «Histórico de consumo». Fila y nota en la sección 6, pruebas automatizadas y discrepancia abierta sobre los valores provisionales de la unidad en curso. Validación manual principal en la PWA; escenarios de unidades cerradas pendientes de integración. |
| v0.38 | 2026-12-19 | RF-77: auditoría de la integración del seguimiento real de M-05 con M-08 (RF-128, RF-129, RF-142, RF-145, RF-146 y RF-147). Correcciones de presentación e integración (alertas `PENDIENTE` en el desfase, página fuera de rango del historial, adherencia con un decimal, fecha del último cálculo de RF-56), prueba de contrato con la forma real del adaptador; retirada de la fuente y los datos ficticios del seguimiento, que en la demostración queda «no disponible» (C-ORG-6). Fila y nota en la sección 6; defecto backend de `alertas_atendidas` documentado y confirmado. Validación manual en la PWA superada y auditoría de RF-147 verificada; descripción del historial corregida; pendientes la descarga CSV con filas (tras el cierre de unidad) y el texto del 422 de RF-145 (backend). |
| v0.39 | 2026-12-21 | RF-78 en el frontend (RF-132, RF-140 y RF-141): adherencia en escala 0 a 100 mostrada como porcentaje, `total_sin_participacion` obligatorio y aparte de los niveles, filtros de modalidad y unidad temporal (RF-132) y de modalidad y alcance `incluir_historicas` (RF-141) según `filtros_aplicados` y `filtros_omitidos`, estado `PENDIENTE` propio de la evolución, una sola unidad válida con `incluir_historicas=false` y catálogo consultado desde una unidad. Retiradas las demostraciones de RF-132, RF-141 y RF-144 («No disponible en la demostración»); M-06 y M-07 conservan la suya. Notas y filas de la sección 6 al día. Verificado con pruebas automatizadas (6489/6489), ESLint de la feature y build. Validación manual desde la PWA aprobada para RF-132 (consulta general y todos los filtros), RF-140 (`PARCIAL`, actualización y navegación) y RF-141 (unidades insuficientes y todos los filtros), sin errores funcionales; pendientes la evolución con dos unidades cerradas, la simulación de errores, la auditoría técnica y las pruebas manuales de rendimiento. RF-144 deja de generar CSV en la demostración y añade pruebas de rechazo del CSV real. Dependencias del backend: rango de fechas de RF-135 y regla de supresión N < 5 sin aprobar. |
| v0.40 | 2026-12-21 | RF-43 v2.0 en el frontend: pregunta inicial del deseo de vapear (escala opcional 0–10 del backend) dentro de los 60 s, con «Prefiero no responder» explícito (`textoOmitir` en `NodeInputForm`, `valor: null` con el cuerpo RF-30 de `crearCuerpo`); el nivel y el evento `CHAT_SOS_ACTIVADO` v2.0 hacia M-05 son responsabilidad del backend; estados finales `COMPLETA` e `INCOMPLETA` (se retira `EXPIRADA`); con una sesión pausada y el cierre confirmado, elección «Retomar» (RF-32) o «Ahora no» (sin `/iniciar`; desde el chat va a `/app/estudiante`), y sin «Retomar» mientras el cierre no se confirme; con 409 `INTERVENCION_EN_CURSO` al activar desde el chat, retorno a `/app/estudiante` sin `/iniciar`; «Continuar» exige un valor en la escala; bloques `INSTRUCCION` del SOS en la burbuja de Brisa (`instruccionEnBurbuja`), sin cambios en el chat normal; botón SOS con paleta fría índigo, AA en ambos temas. Verificado con pruebas automatizadas, ESLint de la feature y build, y con pruebas manuales desde la PWA contra el backend local, todas satisfactorias; consultas de solo lectura a `brisa_dev` confirmaron las intervenciones y sus eventos `CHAT_SOS_ACTIVADO` entregados. Pendientes la verificación del episodio en M-05, el backend desplegado y la medición de < 300 ms (ver «Nota RF-43»). |
| v0.41 | 2026-12-21 | RF-142: integración de `alertas_resueltas` (PR #169 del backend). Tres contadores independientes (activas, atendidas y resueltas), cada alerta en una sola categoría según el backend; validados como enteros no negativos obligatorios en `trackingResponse.js` (`resolvedAlertCount`); columna «Alertas resueltas» no ordenable en `TrackingTable` e indicador en `TrackingEntryCard`. `con_alertas`, filtros, orden y paginación sin cambios. Ficha, historial, bandeja y RF-147 sin cambios. Verificado con pruebas automatizadas, ESLint y build, y con validación manual satisfactoria desde la PWA el 2026-12-21 contra el backend actualizado: tres contadores, tabla en escritorio, tarjetas en móvil, filtros y pantallas relacionadas sin cambios. |
| v0.42 | 2026-12-23 | Autorizado por Samuel Perdomo. RF-119: nace la feature `gamificacion` (C-ORG-7) con el historial narrativo y el de Brisa en solo lectura. Suben a `shared/` el aviso (`Notice`), la paginación (`Pagination`), `formatAuditTimestamp` y `participantCode`, porque ahora los usan dos features (C-ORG-3); `administracion` conserva sus rutas anteriores como reexportación. |
