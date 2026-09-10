import express from "express";
import path from "node:path";
import http from "node:http";
import https from "node:https";
import dotenv from "dotenv";
dotenv.config();

async function startServer() {
  const app = express();
  app.disable("x-powered-by");
  const proxyHops = Number(process.env.TRUST_PROXY_HOPS || 0);
  if (!Number.isInteger(proxyHops) || proxyHops < 0 || proxyHops > 2)
    throw new Error("Invalid TRUST_PROXY_HOPS");
  app.set("trust proxy", proxyHops);
  const production = process.env.NODE_ENV === "production";
  const backend = new URL(process.env.BACKEND_URL || "http://127.0.0.1:5000");
  app.use((req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    if (production) {
      res.setHeader("Strict-Transport-Security", "max-age=31536000");
      res.setHeader(
        "Content-Security-Policy",
        "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' https: data:; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
      );
    }
    next();
  });
  app.use(["/api", "/uploads"], (req, res) => {
    const transport = backend.protocol === "https:" ? https : http;
    const headers = { ...req.headers, host: backend.host };
    headers["x-forwarded-for"] = req.ip;
    const upstream = transport.request(
      new URL(req.originalUrl, backend),
      { method: req.method, headers, timeout: 65000 },
      (response) => {
        res.writeHead(response.statusCode || 502, response.headers);
        response.pipe(res);
      },
    );
    upstream.on("timeout", () => upstream.destroy(new Error("timeout")));
    upstream.on("error", () => {
      if (!res.headersSent)
        res.status(502).json({
          error: "The store service is unavailable. Please try again.",
        });
      else res.end();
    });
    req.on("aborted", () => upstream.destroy());
    req.pipe(upstream);
  });
  if (!production) {
    const { createServer } = await import("vite");
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const dist = path.resolve("dist/client");
    app.use(
      "/assets",
      express.static(path.join(dist, "assets"), {
        immutable: true,
        maxAge: "1y",
      }),
    );
    app.use(express.static(dist, { maxAge: 0 }));
    app.get("*", (_req, res) => res.sendFile(path.join(dist, "index.html")));
  }
  app.listen(
    Number(process.env.PORT || 3000),
    process.env.HOST || "127.0.0.1",
    () =>
      console.log("AuraStyle listening on port " + (process.env.PORT || 3000)),
  );
}
startServer().catch(() => {
  console.error(
    "AuraStyle server could not start. Check server configuration.",
  );
  process.exit(1);
});
