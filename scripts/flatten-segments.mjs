// Next 16.5 en Windows exporta los archivos de precarga en subcarpetas (__next.a/b.txt)
// y el navegador los pide con puntos (__next.a.b.txt). En Linux no hace nada.
import { readdirSync, renameSync, rmSync } from "node:fs";
import { join, relative, sep } from "node:path";

function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const path = join(dir, entry.name);
    if (!entry.name.startsWith("__next.")) {
      walk(path);
      continue;
    }
    for (const file of readdirSync(path, { recursive: true, withFileTypes: true })) {
      if (!file.isFile()) continue;
      const source = join(file.parentPath, file.name);
      renameSync(source, join(dir, relative(dir, source).split(sep).join(".")));
    }
    rmSync(path, { recursive: true });
  }
}

walk("out");
