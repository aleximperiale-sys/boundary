import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const IGNORED = new Set(['.git', 'node_modules', 'boundary-report', 'coverage', '.sf', '.sfdx']);
const SUPPORTED = ['.cls', '.permissionset-meta.xml', '.agent', '.flow-meta.xml', '.promptTemplate-meta.xml'];

export async function collectFiles(root) {
  const files = [];

  async function visit(directory) {
    const entries = await readdir(directory, { withFileTypes: true });
    for (const entry of entries) {
      if (IGNORED.has(entry.name)) continue;
      const absolute = path.join(directory, entry.name);
      if (entry.isDirectory()) await visit(absolute);
      else if (SUPPORTED.some((suffix) => entry.name.endsWith(suffix))) {
        files.push({
          absolute,
          path: path.relative(root, absolute).split(path.sep).join('/'),
          content: await readFile(absolute, 'utf8')
        });
      }
    }
  }

  await visit(root);
  return files.sort((a, b) => a.path.localeCompare(b.path));
}

export function lineAt(content, offset) {
  return content.slice(0, offset).split('\n').length;
}
