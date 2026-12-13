function deepFreeze(value) {
  if (value && typeof value === 'object') {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }

  return value;
}

export const INSTALL_PLATFORM = Object.freeze({
  ANDROID: 'android',
  IOS: 'ios',
  DESKTOP: 'desktop',
  UNSUPPORTED: 'unsupported',
});

// 'nativo': el navegador entregó su aviso de instalación (ADR-0006).
export const INSTALL_MODE = Object.freeze({
  INSTALADA: 'instalada',
  NATIVO: 'nativo',
  INSTRUCCIONES: 'instrucciones',
});

// Teclas o íconos de menú que aparecen dentro de un paso. El componente
// decide con qué ícono pintar cada una.
export const INSTALL_KEY = Object.freeze({
  MENU_VERTICAL: 'menuVertical',
  MENU_HORIZONTAL: 'menuHorizontal',
  COMPARTIR: 'compartir',
});

export const INSTALL_TABS = deepFreeze([
  { platform: INSTALL_PLATFORM.ANDROID, label: 'Android' },
  { platform: INSTALL_PLATFORM.IOS, label: 'iPhone' },
  { platform: INSTALL_PLATFORM.DESKTOP, label: 'Computador' },
]);

export const INSTALL_SHEET_TEXT = Object.freeze({
  title: 'Instala Brisa',
  intro:
    'Brisa quedará en tu pantalla de inicio y se abrirá como cualquier ' +
    'otra app.',
  tabsLabel: 'Elige tu dispositivo',
  detected: 'Detectamos tu dispositivo; cámbialo si no es correcto.',
  close: 'Entendido',
  backdropLabel: 'Cerrar instrucciones',
});

const bold = (text) => ({ negrita: text });
const key = (name) => ({ tecla: name });

// Cada paso es una lista de fragmentos: texto, { negrita } o { tecla }.
// Así los pasos se pintan como JSX, sin HTML.
// Menús de Chrome, Edge, Firefox y Android revisados a mano por el
// responsable (2026-10-17).
export const INSTALL_INSTRUCTIONS = deepFreeze({
  // Con manifest y HTTPS (ADR-0006) el navegador ofrece «Instalar»: abre
  // Brisa como app y oculta el botón. Esta hoja solo aparece cuando el
  // navegador no entregó su aviso nativo (o la persona ya lo rechazó).
  [INSTALL_PLATFORM.ANDROID]: {
    steps: [
      [
        'Toca el menú ',
        key(INSTALL_KEY.MENU_VERTICAL),
        ' arriba a la derecha.',
      ],
      ['Desliza y elige ', bold('«Instalar y crear acceso directo»'), '.'],
      ['Elige ', bold('«Instalar»'), ' y confirma.'],
    ],
    note:
      'En Firefox, Opera o Samsung Internet busca «Instalar» o ' +
      '«Agregar a pantalla de inicio» en el menú.',
  },
  [INSTALL_PLATFORM.IOS]: {
    steps: [
      [
        'Toca los tres puntos ',
        key(INSTALL_KEY.MENU_HORIZONTAL),
        ' en la barra inferior.',
      ],
      ['Elige ', bold('«Compartir»'), ' ', key(INSTALL_KEY.COMPARTIR), '.'],
      ['Desliza y elige ', bold('«Agregar a inicio»'), '.'],
      ['Toca ', bold('«Agregar»'), ' arriba a la derecha.'],
    ],
    note:
      'Si ya ves el botón Compartir, tócalo directamente. Desde iOS 16.4 ' +
      'también funciona en Chrome y Edge; si no ves la opción, abre esta ' +
      'página en Safari.',
  },
  [INSTALL_PLATFORM.DESKTOP]: {
    intro:
      'Brisa quedará como una app en tu computador y se abrirá en su ' +
      'propia ventana.',
    groups: [
      {
        title: 'En Chrome',
        steps: [
          [
            'Toca el ícono ',
            bold('«Instalar»'),
            ' en la barra de direcciones, o sigue estos pasos:',
          ],
          [
            'Abre el menú ',
            key(INSTALL_KEY.MENU_VERTICAL),
            ' arriba a la derecha.',
          ],
          [
            'Entra a ',
            bold('«Enviar, guardar y compartir»'),
            ' y elige ',
            bold('«Instalar página como aplicación»'),
            '.',
          ],
          ['Confirma con ', bold('«Instalar»'), '.'],
        ],
      },
      {
        title: 'En Edge',
        steps: [
          [
            'Abre el menú ',
            key(INSTALL_KEY.MENU_HORIZONTAL),
            ' arriba a la derecha.',
          ],
          [
            'Entra a ',
            bold('«Más herramientas»'),
            ', luego a ',
            bold('«Aplicaciones»'),
            ' y elige ',
            bold('«Instalar este sitio como una aplicación»'),
            '.',
          ],
          ['Confirma con ', bold('«Instalar»'), '.'],
        ],
      },
      {
        title: 'En Opera',
        steps: [
          [
            'Toca el ícono ',
            bold('«Instalar»'),
            ' en la barra de direcciones.',
          ],
          ['Confirma con ', bold('«Instalar»'), '.'],
        ],
      },
      // Safari instala sitios en el Dock desde macOS Sonoma (Safari 17).
      {
        title: 'En Safari (Mac)',
        steps: [
          [
            'En la barra de menús, abre ',
            bold('«Archivo»'),
            ' y elige ',
            bold('«Añadir al Dock»'),
            '.',
          ],
          ['Confirma con ', bold('«Añadir»'), '.'],
        ],
      },
      // Firefox solo permite instalar sitios en Windows (versión 143+).
      {
        title: 'En Firefox (Windows)',
        steps: [
          [
            'En la barra de direcciones, toca el ícono ',
            bold('«Añadir pestaña a la barra de tareas»'),
            '.',
          ],
          ['Brisa queda en la barra de tareas y en el menú Inicio.'],
        ],
      },
    ],
    note:
      'Los nombres del menú pueden variar según la versión de tu ' +
      'navegador. Brisa también funciona en tu celular.',
  },
  [INSTALL_PLATFORM.UNSUPPORTED]: {
    intro: 'Tu navegador no permite agregar Brisa a la pantalla de inicio.',
    steps: [
      ['En Android, abre esta página en ', bold('Chrome'), '.'],
      ['En iPhone, ábrela en ', bold('Safari'), '.'],
      [
        'En computador, ábrela en ',
        bold('Chrome'),
        ', ',
        bold('Edge'),
        ' o ',
        bold('Safari'),
        '.',
      ],
    ],
  },
});
