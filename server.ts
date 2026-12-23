import "dotenv/config";
import express from "express";
import fs from "fs";
import http from "http";
import path from "path";
import { createServer as createViteServer } from "vite";
import { app } from "./server/app";
import { attachGeminiLiveGateway } from "./server/liveGateway";

const PORT = Number(process.env.PORT ?? "3000") || 3000;

// ---- Mount Vite Dev Middleware or Static Production Build ----
async function startServer() {
  const isProd = process.env.NODE_ENV === "production";
  const distDir = path.resolve(process.cwd(), "dist");

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.resolve(distDir, "index.html"));
    });
  }

  const httpServer = http.createServer(app);
  attachGeminiLiveGateway(httpServer);

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`ALEX x FIRELINE server listening on http://localhost:${PORT} (Live WS: /ws/gemini-live)`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
