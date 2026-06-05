import { relative } from 'node:path';
import { cwd } from 'node:process';

export function displayPath(filePath) {
  try {
    const rel = relative(cwd(), filePath);
    if (rel && !rel.startsWith('..')) {
      return rel;
    }
  } catch {
    // fall through
  }

  return filePath;
}

export function formatReadingFile(filePath) {
  return `Reading ${displayPath(filePath)} 📄`;
}

export function formatUsingMcp(name) {
  return `Using MCP ${name} 🔌`;
}
