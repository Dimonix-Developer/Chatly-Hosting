const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const ROOT = path.join(__dirname, "..", "public");
const PORT = Number(process.env.PORT || 3000);
const servers = [];
const mime = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".svg": "image/svg+xml"
};

function send(res, status, data, type = "application/json; charset=utf-8") {
  res.writeHead(status, { "content-type": type, "cache-control": "no-store" });
  res.end(type.startsWith("application/json") ? JSON.stringify(data) : data);
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", chunk => {
      body += chunk;
      if (body.length > 16000) reject(new Error("Body too large"));
    });
    req.on("end", () => {
      try { resolve(JSON.parse(body || "{}")); }
      catch { reject(new Error("Invalid JSON")); }
    });
    req.on("error", reject);
  });
}

http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  if (req.method === "GET" && url.pathname === "/api/health") {
    return send(res, 200, { ok: true, service: "Chatly Hosting API", stage: "MVP-0.1", provisioning: "not-connected" });
  }
  if (req.method === "GET" && url.pathname === "/api/servers") {
    return send(res, 200, { servers, note: "Saved profiles only; no Minecraft process is provisioned yet." });
  }
  if (req.method === "POST" && url.pathname === "/api/servers") {
    try {
      const body = await readBody(req);
      const name = String(body.name || "").trim().slice(0, 24);
      const edition = String(body.edition || "");
      const version = String(body.version || "latest").trim().slice(0, 20);
      if (!name) return send(res, 400, { error: "Укажи название сервера." });
      if (!["java", "bedrock", "crossplay"].includes(edition)) {
        return send(res, 400, { error: "Неизвестный тип сервера." });
      }
      const item = {
        id: crypto.randomUUID(), name, edition, version,
        status: "profile-created", createdAt: new Date().toISOString()
      };
      servers.unshift(item);
      return send(res, 201, {
        server: item,
        message: "Профиль сохранён. Для запуска настоящего Minecraft-сервера нужен подключённый серверный узел."
      });
    } catch (error) {
      return send(res, 400, { error: error.message });
    }
  }

  const requested = url.pathname === "/" ? "/index.html" : url.pathname;
  const file = path.normalize(path.join(ROOT, requested));
  if (!file.startsWith(ROOT)) return send(res, 403, { error: "Forbidden" });
  fs.readFile(file, (error, data) => {
    if (error) return send(res, 404, "Not found", "text/plain; charset=utf-8");
    send(res, 200, data, mime[path.extname(file)] || "application/octet-stream");
  });
}).listen(PORT, "0.0.0.0", () => {
  console.log(`Chatly Hosting MVP running on port ${PORT}`);
});
