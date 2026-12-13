// Moonlight Bedtime Stories — zero-dependency Node server.
// Serves public/ and POST /api/story. Run: node server.js  (PORT env, default 3000)
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { generateStory } from "./lib/story-core.js";

const root = fileURLToPath(new URL("./public/", import.meta.url));
const port = parseInt(process.env.PORT || "3000", 10);

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".json": "application/json",
};

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(body);
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);

  if (url.pathname === "/api/health") {
    return sendJson(res, 200, { ok: true, llmConfigured: Boolean(process.env.LLM_API_KEY) });
  }

  if (url.pathname === "/api/story") {
    if (req.method !== "POST") return sendJson(res, 405, { error: "POST only" });
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 16384) req.destroy();
    });
    req.on("end", async () => {
      let body = {};
      try { body = JSON.parse(raw || "{}"); } catch { /* defaults apply */ }
      try {
        const story = await generateStory(body, process.env);
        sendJson(res, 200, story);
      } catch {
        sendJson(res, 500, { error: "story generation failed" });
      }
    });
    return;
  }

  // Static files
  const pathname = url.pathname === "/" ? "/index.html" : url.pathname;
  const filePath = normalize(join(root, pathname));
  if (!filePath.startsWith(root)) {
    res.writeHead(403); return res.end("Forbidden");
  }
  try {
    const data = await readFile(filePath);
    res.writeHead(200, { "Content-Type": MIME[extname(filePath)] || "application/octet-stream" });
    res.end(data);
  } catch {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not found");
  }
});

server.listen(port, () => {
  console.log(`Moonlight Bedtime Stories: http://localhost:${port}`);
  console.log(process.env.LLM_API_KEY
    ? `LLM provider configured (model: ${process.env.LLM_MODEL || "gpt-4o-mini"})`
    : "No LLM_API_KEY set — using built-in template story generator");
});
