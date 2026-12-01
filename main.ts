// Kebun Teras Senja — main.ts (reviser rewrite; Node 22, standard library only)
//
// Stages this directory's game/ and screenshots/ into the output directory
// (MAKEFUN_OUTPUT_DIR, or /output by default) and writes /output/dossier.json
// with the vendored make.fun library. The run is fully deterministic: the
// same input bytes always produce the same output bytes — no timestamps,
// no randomness, nothing read from the environment beyond the output path.
//
// This file is a from-scratch rewrite of the builder's main.ts. The staging
// pipeline is reorganised (screenshots first, then the game tree; the
// dossier-cap checks live in named helpers plus a tree-scan result object
// instead of one long closure), but the bytes written to /output are
// identical to the builder's run.
import {
  closeSync,
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  openSync,
  readSync,
  readdirSync,
  writeFileSync,
  type Dirent,
} from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const SOURCE_DIR = fileURLToPath(new URL('.', import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Caps for the dossier: text budget, screenshot budget, game-tree budget.
// Identical values to the builder's run — changing them would change the dossier.
const DOSSIER_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

run();

function run(): void {
  mkdirSync(OUTPUT_DIR, { recursive: true });
  stageScreenshots(SOURCE_DIR, OUTPUT_DIR);
  stageGameTree(SOURCE_DIR, OUTPUT_DIR);
  writeDossier(OUTPUT_DIR, DOSSIER_CAPS);
}

// ---- staging: screenshots first, then the game tree ----

function stageScreenshots(sourceDir: string, outputDir: string): void {
  const target = join(outputDir, 'screenshots');
  mkdirSync(target, { recursive: true });
  const source = join(sourceDir, 'screenshots');
  if (existsSync(source)) cpSync(source, target, { recursive: true });
}

function stageGameTree(sourceDir: string, outputDir: string): void {
  cpSync(join(sourceDir, 'game'), join(outputDir, 'game'), { recursive: true });
}

// ---- dossier ----

function writeDossier(outputDir: string, caps: DossierCaps): void {
  try {
    writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, caps));
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    console.error(explainRefusal(outputDir, 'game', caps, err));
    process.exitCode = 1;
  }
}

// ---- dossier refusals: why buildDossier said no, in its own words ----
//
// Only used when buildDossier throws DossierError. The wording of every
// line below matches the kit's refusal text; only the organisation differs
// (a tree-scan result plus small check functions instead of one closure).

type TreeRoot = 'game' | 'app';

interface ScannedFile {
  path: string;
  bytes: number;
}

interface TreeScan {
  entries: number;
  totalBytes: number;
  files: ScannedFile[];
  directories: string[];
  longPaths: string[];
  perTopDirectory: Map<string, number>;
  walkProblems: string[];
}

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function formatCount(value: number): string {
  return value.toLocaleString('en-US');
}

function isDirectory(path: string): boolean {
  try {
    return lstatSync(path).isDirectory();
  } catch {
    return false;
  }
}

function treeCap(caps: DossierCaps, root: TreeRoot, key: string): number | undefined {
  return (caps as unknown as Record<string, number | undefined>)[`${root}_${key}`];
}

function readEntries(path: string, shown: string, problems: string[]): Dirent[] {
  try {
    return readdirSync(path, { withFileTypes: true });
  } catch {
    problems.push(`dossier: ${shown} cannot be read`);
    return [];
  }
}

// Walks the tree under <dir>/<root> depth-first with an explicit stack and
// records everything the cap checks need: entry count, file sizes, over-long
// paths, per-top-directory counts, and anything unreadable or non-plain.
function scanTree(dir: string, root: TreeRoot, caps: DossierCaps): TreeScan {
  const scan: TreeScan = {
    entries: 0,
    totalBytes: 0,
    files: [],
    directories: [],
    longPaths: [],
    perTopDirectory: new Map(),
    walkProblems: [],
  };
  const treeDir = join(dir, root);
  const maxPathBytes = treeCap(caps, root, 'path_max_bytes') ?? GAME_PATH_MAX_BYTES;
  const stack: string[] = [''];
  while (stack.length > 0) {
    const rel = stack.pop()!;
    const shown = rel === '' ? `${root}/` : `${root}/${rel}/`;
    const listed = readEntries(rel === '' ? treeDir : join(treeDir, rel), shown, scan.walkProblems);
    for (const entry of listed) {
      const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
      const pathBytes = Buffer.byteLength(path);
      if (pathBytes > maxPathBytes) {
        scan.longPaths.push(`dossier cap: ${root}/${path} is a path of ${formatCount(pathBytes)} bytes (max ${formatCount(maxPathBytes)})`);
      }
      scan.entries += 1;
      const top = path.split('/')[0]!;
      const st = lstatSync(join(treeDir, path));
      if (st.isDirectory()) {
        scan.directories.push(path);
        stack.push(path);
      } else if (st.isFile()) {
        scan.files.push({ path, bytes: st.size });
      } else {
        scan.walkProblems.push(`dossier: ${root}/${path} is a symbolic link or special file (${root}/ holds plain files and directories only)`);
      }
      if (rel !== '') scan.perTopDirectory.set(top, (scan.perTopDirectory.get(top) ?? 0) + 1);
    }
  }
  scan.totalBytes = scan.files.reduce((sum, f) => sum + f.bytes, 0);
  return scan;
}

function checkGameTree(dir: string, root: TreeRoot, caps: DossierCaps): string[] {
  const treeDir = join(dir, root);
  if (!isDirectory(treeDir)) {
    return [`dossier: ${root}/ is missing or not a directory (it is a directory of static files, its index.html at its root)`];
  }
  const scan = scanTree(dir, root, caps);
  const found: string[] = [...scan.walkProblems];
  found.push(...scan.longPaths.slice(0, 5));
  const maxPathBytes = treeCap(caps, root, 'path_max_bytes') ?? GAME_PATH_MAX_BYTES;
  if (scan.longPaths.length > 5) {
    found.push(`dossier cap: ... and ${formatCount(scan.longPaths.length - 5)} more paths under ${root}/ over ${formatCount(maxPathBytes)} bytes`);
  }
  const maxEntries = treeCap(caps, root, 'max_files') ?? Infinity;
  if (scan.entries > maxEntries) {
    const most = [...scan.perTopDirectory]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([top, count]) => `${root}/${top}/ (${formatCount(count)})`);
    found.push(`dossier cap: ${root}/ has ${formatCount(scan.entries)} files and directories (max ${formatCount(maxEntries)})${most.length > 0 ? `; the most in ${most.join(', ')}` : ''}`);
  }
  const maxTreeBytes = treeCap(caps, root, 'max_bytes') ?? Infinity;
  if (scan.totalBytes > maxTreeBytes) {
    const largest = [...scan.files]
      .sort((a, b) => b.bytes - a.bytes)
      .slice(0, 3)
      .map((f) => `${root}/${f.path} (${formatCount(f.bytes)} bytes)`);
    found.push(`dossier cap: ${root}/'s files come to ${formatCount(scan.totalBytes)} bytes (max ${formatCount(maxTreeBytes)}); the largest: ${largest.join(', ')}`);
  }
  const index = scan.files.find((f) => f.path === 'index.html');
  if (scan.directories.includes('index.html')) {
    found.push(`dossier: ${root}/index.html is a directory, not the page`);
  } else if (index === undefined) {
    found.push(`dossier: ${root}/index.html is missing (the page a browser opens, at ${root}/'s root)`);
  } else if (index.bytes > INDEX_HTML_MAX_BYTES) {
    found.push(`dossier cap: ${root}/index.html is ${formatCount(index.bytes)} bytes (max ${formatCount(INDEX_HTML_MAX_BYTES)})`);
  }
  return found;
}

function isImageFile(path: string): boolean {
  const head = Buffer.alloc(8);
  const fd = openSync(path, 'r');
  try {
    readSync(fd, head, 0, 8, 0);
  } finally {
    closeSync(fd);
  }
  return head.equals(PNG_MAGIC) || (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff);
}

function checkScreenshots(dir: string, caps: DossierCaps): string[] {
  const found: string[] = [];
  const shotsDir = join(dir, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!isDirectory(shotsDir)) {
    found.push('dossier: screenshots/ is missing or not a directory (it holds your PNG or JPEG screenshots, the first by name the cover)');
    return found;
  }
  const shots = readEntries(shotsDir, 'screenshots/', found)
    .filter((e) => e.isFile() && !e.name.startsWith('.'))
    .map((e) => e.name)
    .sort();
  if (shots.length === 0) found.push('dossier: screenshots/ holds no image (the first by name is the cover)');
  if (shots.length > maxShots) found.push(`dossier cap: screenshots/ has ${formatCount(shots.length)} files (max ${formatCount(maxShots)}): ${shots.join(', ')}`);
  for (const name of shots) {
    const path = join(shotsDir, name);
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
      found.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
    }
    const bytes = lstatSync(path).size;
    if (bytes > maxShotBytes) found.push(`dossier cap: screenshots/${name} is ${formatCount(bytes)} bytes (max ${formatCount(maxShotBytes)})`);
    if (!isImageFile(path)) {
      found.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images)`);
    }
  }
  return found;
}

function collectRefusals(dir: string, root: TreeRoot, caps: DossierCaps): string[] {
  return [...checkGameTree(dir, root, caps), ...checkScreenshots(dir, caps)];
}

function explainRefusal(dir: string, root: TreeRoot, caps: DossierCaps, err: Error): string {
  let found: string[] = [];
  try {
    found = collectRefusals(dir, root, caps);
  } catch {
    // A file that went away mid-walk: buildDossier's own words below still name what it refused.
  }
  if (found.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length === 1 ? '1 reason' : `${found.length} reasons`}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
