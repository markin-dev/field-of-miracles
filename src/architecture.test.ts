import { readdirSync, readFileSync } from 'node:fs';
import { posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';

// Правила — по таблице слоёв из docs/architecture.md

type Layer = 'game' | 'platform' | 'ui' | 'entry';

type LayerRule = {
  layers: Layer[];
  packages: string[];
};

type SourceFile = {
  path: string;
  content: string;
};

type Violation = {
  path: string;
  rule: string;
  detail: string;
};

type ImportCheckParams = {
  path: string;
  layer: Layer;
  specifier: string;
};

const FOLDER_LAYERS: Layer[] = ['game', 'platform', 'ui'];

const LAYER_RULES: Record<Layer, LayerRule> = {
  game: { layers: [], packages: [] },
  platform: { layers: ['game'], packages: [] },
  ui: { layers: ['platform', 'game'], packages: ['vue'] },
  entry: { layers: ['ui', 'platform', 'game'], packages: ['vue'] },
};

// Правила игры — чистый TypeScript: без случайности, времени и браузерных объектов
const PURE_LAYERS: Layer[] = ['game'];
const TEST_PACKAGES = ['vitest', '@vue/test-utils'];

const IMPURE_PATTERNS: RegExp[] = [
  /\bMath\.random\b/,
  /\bDate\.now\b/,
  /\bperformance\.now\b/,
  /\bnew\s+Date\b/,
  /\bwindow\b/,
  /\bdocument\b/,
  /\blocalStorage\b/,
];

const IMPORT_PATTERNS: RegExp[] = [
  /\b(?:import|export)\s+[\w$*{},\s]+?\s+from\s*['"]([^'"]+)['"]/g,
  /\bimport\s*['"]([^'"]+)['"]/g,
  /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
];

const SOURCE_EXTENSIONS = ['.ts', '.vue'];
const SRC_DIR = fileURLToPath(new URL('.', import.meta.url));

// Сам этот файл не проверяется: в фикстурах ниже намеренно лежат запрещённые импорты
const SELF_PATH = 'architecture.test.ts';

const isTestFile = (path: string): boolean => path.endsWith('.test.ts');

const getLayer = (path: string): Layer | null => {
  const segments = path.split('/');

  if (segments.length === 1) {
    return 'entry';
  }

  return FOLDER_LAYERS.find((layer) => layer === segments[0]) ?? null;
};

const getPackageName = (specifier: string): string => {
  const segments = specifier.split('/');

  return specifier.startsWith('@') ? segments.slice(0, 2).join('/') : segments[0];
};

const resolveTarget = ({ path, specifier }: { path: string; specifier: string }): string => {
  if (specifier.startsWith('@/')) {
    return specifier.slice(2);
  }

  return posix.normalize(posix.join(posix.dirname(path), specifier));
};

const extractImports = (content: string): string[] =>
  IMPORT_PATTERNS.flatMap((pattern) => [...content.matchAll(pattern)].map((match) => match[1]));

const isLocalSpecifier = (specifier: string): boolean => specifier.startsWith('./') || specifier.startsWith('@/');

const isPackageAllowed = ({ path, layer, specifier }: ImportCheckParams): boolean => {
  const packageName = getPackageName(specifier);

  if (LAYER_RULES[layer].packages.includes(packageName)) {
    return true;
  }

  return isTestFile(path) && (TEST_PACKAGES.includes(packageName) || specifier.startsWith('node:'));
};

const checkImport = ({ path, layer, specifier }: ImportCheckParams): Violation[] => {
  if (specifier.split('/').includes('..')) {
    return [{ path, rule: 'parent-import', detail: `'${specifier}': используй './' или '@/'` }];
  }

  if (!isLocalSpecifier(specifier)) {
    return isPackageAllowed({ path, layer, specifier })
      ? []
      : [{ path, rule: 'package-import', detail: `слой '${layer}' не может импортировать пакет '${specifier}'` }];
  }

  const targetLayer = getLayer(resolveTarget({ path, specifier }));

  if (targetLayer === null) {
    return [{ path, rule: 'unknown-layer', detail: `'${specifier}' ведёт в папку вне слоёв` }];
  }

  const isAllowed = targetLayer === layer || LAYER_RULES[layer].layers.includes(targetLayer);

  return isAllowed
    ? []
    : [{ path, rule: 'layer-import', detail: `слой '${layer}' не может импортировать слой '${targetLayer}' ('${specifier}')` }];
};

const checkPurity = ({ path, layer, content }: SourceFile & { layer: Layer }): Violation[] => {
  if (!PURE_LAYERS.includes(layer) || isTestFile(path)) {
    return [];
  }

  return IMPURE_PATTERNS.filter((pattern) => pattern.test(content)).map((pattern) => ({
    path,
    rule: 'impurity',
    detail: `в слое '${layer}' запрещено ${pattern.source}; случайность и время передавай в действии, браузерные API — через platform`,
  }));
};

const checkFile = ({ path, content }: SourceFile): Violation[] => {
  const layer = getLayer(path);

  if (layer === null) {
    return [{ path, rule: 'unknown-layer', detail: 'файл лежит в папке, которой нет в docs/architecture.md' }];
  }

  return [
    ...extractImports(content).flatMap((specifier) => checkImport({ path, layer, specifier })),
    ...checkPurity({ path, layer, content }),
  ];
};

const findArchitectureViolations = (files: SourceFile[]): Violation[] => files.flatMap(checkFile);

const formatViolation = ({ path, rule, detail }: Violation): string => `${path}: ${rule} — ${detail}`;

const readSourceFiles = (): SourceFile[] =>
  readdirSync(SRC_DIR, { recursive: true, encoding: 'utf8' })
    .filter((path) => SOURCE_EXTENSIONS.some((extension) => path.endsWith(extension)))
    .filter((path) => path !== SELF_PATH)
    .map((path) => ({ path, content: readFileSync(posix.join(SRC_DIR, path), 'utf8') }));

const getRules = (file: SourceFile): string[] => findArchitectureViolations([file]).map(({ rule }) => rule);

afterEach(() => vi.clearAllMocks());

describe('findArchitectureViolations', () => {
  it.each([
    { title: 'platform imports game', path: 'platform/storage/a.ts', content: "import type { GameState } from '@/game/types';" },
    { title: 'ui imports platform', path: 'ui/pult/A.vue', content: "import { openBoardWindow } from '@/platform/screen/openBoardWindow';" },
    { title: 'ui imports own layer', path: 'ui/board/A.vue', content: "import { useA } from '@/ui/composables/useA';" },
    { title: 'ui imports vue', path: 'ui/composables/useA.ts', content: "import { ref } from 'vue';" },
    { title: 'file imports same folder', path: 'game/questions/a.ts', content: "import { b } from './b';" },
    { title: 'entry imports nested layer', path: 'App.vue', content: "import PultScreen from './ui/pult/PultScreen.vue';" },
    { title: 'entry imports css', path: 'main.ts', content: "import './styles.css';" },
    { title: 'multiline type import', path: 'platform/a.ts', content: "import type {\n  GameState,\n  GameAction,\n} from '@/game/types';" },
    { title: 'test file imports vitest and node', path: 'game/a.test.ts', content: "import { it } from 'vitest';\nimport { readFileSync } from 'node:fs';" },
    { title: 'test file uses Math.random', path: 'game/a.test.ts', content: 'const x = Math.random();' },
    { title: 'platform uses window', path: 'platform/a.ts', content: "window.open('', 'board');" },
  ])('Should report nothing when $title', ({ path, content }) => {
    expect(getRules({ path, content })).toEqual([]);
  });

  it.each([
    { title: 'game imports ui', path: 'game/a.ts', content: "import { x } from '@/ui/x';", rule: 'layer-import' },
    { title: 'game imports platform', path: 'game/a.ts', content: "import { x } from '@/platform/x';", rule: 'layer-import' },
    { title: 'platform imports ui', path: 'platform/a.ts', content: "import { x } from '@/ui/x';", rule: 'layer-import' },
    { title: 'game re-exports ui', path: 'game/a.ts', content: "export * from '@/ui/x';", rule: 'layer-import' },
    { title: 'game imports ui dynamically', path: 'game/a.ts', content: "const x = import('@/ui/x');", rule: 'layer-import' },
    { title: 'game imports ui for side effects', path: 'game/a.ts', content: "import '@/ui/x';", rule: 'layer-import' },
    { title: 'game has multiline import from ui', path: 'game/a.ts', content: "import {\n  a,\n  b,\n} from '@/ui/x';", rule: 'layer-import' },
    { title: 'game imports vue', path: 'game/a.ts', content: "import { ref } from 'vue';", rule: 'package-import' },
    { title: 'platform imports vue', path: 'platform/a.ts', content: "import { ref } from 'vue';", rule: 'package-import' },
    { title: 'game source imports vitest', path: 'game/a.ts', content: "import { it } from 'vitest';", rule: 'package-import' },
    { title: 'ui imports parent directory', path: 'ui/board/A.vue', content: "import { x } from '../composables/x';", rule: 'parent-import' },
    { title: 'game uses Math.random', path: 'game/a.ts', content: 'const x = Math.random();', rule: 'impurity' },
    { title: 'game uses Date.now', path: 'game/a.ts', content: 'const x = Date.now();', rule: 'impurity' },
    { title: 'game uses performance.now', path: 'game/a.ts', content: 'const x = performance.now();', rule: 'impurity' },
    { title: 'game uses new Date', path: 'game/a.ts', content: 'const x = new Date();', rule: 'impurity' },
    { title: 'game uses window', path: 'game/a.ts', content: 'const x = window.innerWidth;', rule: 'impurity' },
    { title: 'game uses document', path: 'game/a.ts', content: 'const x = document.title;', rule: 'impurity' },
    { title: 'game uses localStorage', path: 'game/a.ts', content: "const x = localStorage.getItem('a');", rule: 'impurity' },
    { title: 'file is outside layers', path: 'misc/a.ts', content: '', rule: 'unknown-layer' },
    { title: 'entry imports folder outside layers', path: 'main.ts', content: "import { x } from './misc/x';", rule: 'unknown-layer' },
  ])('Should report $rule when $title', ({ path, content, rule }) => {
    expect(getRules({ path, content })).toEqual([rule]);
  });

  it('Should name file and rule in formatted message', () => {
    const [violation] = findArchitectureViolations([{ path: 'game/a.ts', content: "import { x } from '@/ui/x';" }]);

    expect(formatViolation(violation)).toBe("game/a.ts: layer-import — слой 'game' не может импортировать слой 'ui' ('@/ui/x')");
  });
});

describe('src', () => {
  it('Should follow architecture rules from docs/architecture.md', () => {
    expect(findArchitectureViolations(readSourceFiles()).map(formatViolation)).toEqual([]);
  });
});
