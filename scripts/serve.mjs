// Sirve la carpeta out/ igual que GitHub Pages: subcarpeta, index.html y 404.html.
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, resolve, sep } from "node:path";

const root = resolve("out");
const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const port = Number(process.env.PORT ?? 3000);
const types = {
  ".css": "text/css", ".html": "text/html; charset=utf-8", ".ico": "image/x-icon", ".jpg": "image/jpeg",
  ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8", ".woff2": "font/woff2",
};

const isFile = (path) => existsSync(path) && statSync(path).isFile();

createServer((req, res) => {
  const url = new URL(req.url, "http://localhost");
  const inside = url.pathname === base || url.pathname.startsWith(`${base}/`);
  let file = join(root, decodeURIComponent(url.pathname.slice(base.length)));
  if (inside && (file === root || file.startsWith(root + sep)) && existsSync(file) && statSync(file).isDirectory()) {
    if (!url.pathname.endsWith("/")) return res.writeHead(301, { location: `${url.pathname}/${url.search}` }).end();
    file = join(file, "index.html");
  }
  const found = inside && file.startsWith(root + sep) && isFile(file);
  if (!found) file = join(root, "404.html");
  res.writeHead(found ? 200 : 404, { "content-type": types[extname(file)] ?? "application/octet-stream" });
  createReadStream(file).pipe(res);
}).listen(port, () => console.log(`http://localhost:${port}${base}/`));
