import app from "../dist-server/app.js";

const ALLOWED_REWRITE_PATH = /^\/(health|ready|v1(\/|$))/;

export default function handler(req, res) {
  const rawUrl = typeof req.url === "string" ? req.url : "/";
  const parsed = new URL(rawUrl, "http://localhost");
  if (parsed.pathname === "/api/index" || parsed.pathname === "/api") {
    const rewritten = parsed.searchParams.get("__path");
    if (rewritten !== null) {
      const target = rewritten.startsWith("/") ? rewritten : `/${rewritten}`;
      if (!ALLOWED_REWRITE_PATH.test(target) || target.includes("..")) {
        res.statusCode = 404;
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify({ error: "API route not found" }));
        return;
      }
      parsed.searchParams.delete("__path");
      const qs = parsed.searchParams.toString();
      req.url = qs ? `${target}?${qs}` : target;
      req.originalUrl = req.url;
    }
  }
  return app(req, res);
}
