/**
 * The 10 pajarito UI branches. scripts/variants.sh holds the same name/port/branch list for the
 * shell scripts; scripts/check.mjs fails if the two drift or a screenshot is missing.
 */
export const REPO = 'https://github.com/heyleouy/pajarito-platform';
export const DS_REPO = 'https://github.com/heyleouy/pajarito-design-system';

export type Tool = 'pajarito' | 'Google Stitch' | 'Magic Patterns' | 'MagicPath';
export type ScreenId = 'explore' | 'demand-detail' | 'demand-new' | 'proposals' | 'connections' | 'profile';

/** The screens every card shows, in order. Captured by scripts/capture.mjs (default set). */
export const SCREENS: { id: ScreenId; label: string }[] = [
  { id: 'explore', label: 'Explorar' },
  { id: 'demand-detail', label: 'Detalle de pedido' },
  { id: 'demand-new', label: 'Publicar pedido' },
  { id: 'proposals', label: 'Propuestas' },
  { id: 'connections', label: 'Conexiones' },
  { id: 'profile', label: 'Perfil' },
];

export interface Variant {
  name: string;
  port: number;
  tool: Tool;
  concept: string;
  /** One line on the concept's idea. */
  pitch: string;
  sourceUrl: string | null;
  /** Screens the source tool designed (in words; covers screens beyond SCREENS too). */
  covered: string[];
  /** Extra source renders worth showing on the variant page: file stem -> caption. */
  extras: Record<string, string>;
}

const STITCH = 'https://stitch.google.com/projects/9988106417459322694';
const MAGIC_PATTERNS = 'https://www.magicpatterns.com/os/3wQe8bn1Znfsn3Vifw9X73';
const MAGICPATH = 'https://www.magicpath.ai/files/479486195223629824';
const MP_SCREENS = ['Explorar (desktop y mobile)', 'Mis pedidos', 'Publicar pedido', 'Propuestas', 'Conexiones', 'Notificaciones', 'Perfil'];
const MPATH_EXTRAS = {
  preview: 'Preview de MagicPath',
  'explore-light': 'Explorar, tema claro',
  'filters-modal': 'Modal de filtros',
  'proposal-modal': 'Modal de propuesta',
};

export const VARIANTS: Variant[] = [
  {
    name: 'current',
    port: 4401,
    tool: 'pajarito',
    concept: 'UI actual (Pacific)',
    pitch: 'La interfaz de main: sidebar, tarjetas de pedido y detalle en panel lateral.',
    sourceUrl: null,
    covered: ['Todas las pantallas'],
    extras: {},
  },
  {
    name: 'stitch-a',
    port: 4402,
    tool: 'Google Stitch',
    concept: 'Fluid Command',
    pitch: 'Barra de comando arriba, lista densa con IDs mono e inspector acoplado; paleta ⌘K.',
    sourceUrl: STITCH,
    covered: ['Explorar (desktop y mobile)'],
    extras: { 'hybrid-sidebar': 'Referencia híbrida: Fluid Command + Pacific Sidebar' },
  },
  {
    name: 'stitch-b',
    port: 4403,
    tool: 'Google Stitch',
    concept: 'Quiet Data',
    pitch: 'Rail angosto, tabla tipográfica con columnas e inspector de 400px.',
    sourceUrl: STITCH,
    covered: ['Explorar (desktop y mobile)'],
    extras: {},
  },
  {
    name: 'stitch-c',
    port: 4404,
    tool: 'Google Stitch',
    concept: 'Pacific Native',
    pitch: 'Paneles flotantes redondeados, feed compacto agrupado por día y spotlight ⌘K.',
    sourceUrl: STITCH,
    covered: ['Explorar (desktop y mobile)'],
    extras: { 'hybrid-sidebar': 'Referencia híbrida: Fluid Command + Pacific Sidebar' },
  },
  {
    name: 'magicpatterns-fluid-command',
    port: 4405,
    tool: 'Magic Patterns',
    concept: 'Fluid Command',
    pitch: 'Cápsula de navegación arriba, filtros como tokens, filas de una línea agrupadas por día y detalle acoplado.',
    sourceUrl: MAGIC_PATTERNS,
    covered: MP_SCREENS,
    extras: {},
  },
  {
    name: 'magicpatterns-quiet-data',
    port: 4406,
    tool: 'Magic Patterns',
    concept: 'Quiet Data',
    pitch: 'Tablas tipográficas, vistas guardadas y filtros escritos como oración.',
    sourceUrl: MAGIC_PATTERNS,
    covered: MP_SCREENS,
    extras: {},
  },
  {
    name: 'magicpatterns-pacific-native',
    port: 4407,
    tool: 'Magic Patterns',
    concept: 'Pacific Native',
    pitch: 'Listas agrupadas, sheets, wizard y la conexión como momento modal.',
    sourceUrl: MAGIC_PATTERNS,
    covered: MP_SCREENS,
    extras: {},
  },
  {
    name: 'magicpath-fluid-command',
    port: 4408,
    tool: 'MagicPath',
    concept: 'Fluid Command',
    pitch: 'Panel flotante con tabla y detalle a la derecha.',
    sourceUrl: MAGICPATH,
    covered: ['Explorar, con detalle, filtros y modal de propuesta'],
    extras: MPATH_EXTRAS,
  },
  {
    name: 'magicpath-quiet-data',
    port: 4409,
    tool: 'MagicPath',
    concept: 'Quiet Data',
    pitch: 'Tabla silenciosa con barra lateral.',
    sourceUrl: MAGICPATH,
    covered: ['Explorar, con detalle, filtros y modal de propuesta'],
    extras: MPATH_EXTRAS,
  },
  {
    name: 'magicpath-pacific-native',
    port: 4410,
    tool: 'MagicPath',
    concept: 'Pacific Native',
    pitch: 'Tarjetas en grilla y una barra inferior flotante.',
    sourceUrl: MAGICPATH,
    covered: ['Explorar, con detalle, filtros y modal de propuesta'],
    extras: MPATH_EXTRAS,
  },
  {
    name: 'liquid-glass',
    port: 4411,
    tool: 'Magic Patterns',
    concept: 'Liquid Glass · Azul',
    pitch: 'Vidrio para la navegación y los paneles, tarjetas tipográficas en grilla, tema azul.',
    sourceUrl: 'https://www.magicpatterns.com/os/pJxDERTi8tYm5ZPXmQEntn',
    covered: ['Todas las pantallas: públicas, app y admin', 'Design system'],
    extras: {},
  },
];

export const branchOf = (v: Variant) => `ui/${v.name}`;
export const branchUrl = (v: Variant) => `${REPO}/tree/${branchOf(v)}`;
export const inventoryUrl = (v: Variant) => `${REPO}/blob/${branchOf(v)}/docs/ui-variants/${v.name}.md`;
export const liveUrl = (v: Variant) => `http://127.0.0.1:${v.port}`;
export const shot = (v: Variant, s: string, w: 'desktop' | 'mobile') => `/shots/${v.name}/${s}@${w === 'desktop' ? 1440 : 390}.png`;
export const source = (v: Variant, s: string, w: 'desktop' | 'mobile') => `/sources/${v.name}/${s}@${w}.png`;
