// Tiny static server for playing Gale Harbor locally: `node serve.ts`
// then open http://localhost:8080 — game/ is served, nothing else.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { dirname, extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const gameDir = join(dirname(fileURLToPath(import.meta.url)), "game");
const types: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
};

const server = createServer(async (request, response) => {
  const url = new URL(request.url || "/", "http://localhost");
  const relative = normalize(url.pathname === "/" ? "index.html" : url.pathname.slice(1));
  if (relative.startsWith("..")) {
    response.writeHead(403).end("forbidden");
    return;
  }
  try {
    const body = await readFile(join(gameDir, relative));
    response.writeHead(200, { "content-type": types[extname(relative)] || "application/octet-stream" });
    response.end(body);
  } catch {
    response.writeHead(404).end("not found");
  }
});

server.listen(8080, () => console.log("Gale Harbor at http://localhost:8080"));
