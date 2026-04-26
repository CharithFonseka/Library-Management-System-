import "./loadEnv.js";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import authRoutes from "./routes/auth.js";
import bookRoutes from "./routes/books.js";
import borrowRoutes from "./routes/borrows.js";

function dbStatusLabel(readyState) {
  return (
    { 0: "disconnected", 1: "connected", 2: "connecting", 3: "disconnecting" }[readyState] || "unknown"
  );
}

function getDbNameFromUri(uri) {
  if (!uri) return "not set in .env";
  const withoutQuery = uri.split("?")[0];
  const tail = withoutQuery.split("/").slice(3).join("/");
  return tail && tail !== "" ? tail : "default (add /dbname to your connection string if needed)";
}

const app = express();

app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
  })
);
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/books", bookRoutes);
app.use("/api/borrows", borrowRoutes);

app.get("/api/health", (_req, res) => {
  const ok = mongoose.connection.readyState === 1;
  res.status(ok ? 200 : 503).json({
    ok,
    message: ok ? "Database is connected" : "Database is not connected",
    database: dbStatusLabel(mongoose.connection.readyState),
  });
});

// Simple status page in the browser (http://localhost:5000)
app.get("/", (_req, res) => {
  const ok = mongoose.connection.readyState === 1;
  res.status(200);
  res.type("html");
  res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Library API — status</title>
  <style>
    body { font-family: system-ui, sans-serif; max-width: 32rem; margin: 2rem auto; padding: 0 1rem; }
    .ok { color: #0d5c2a; background: #dcfce7; border: 1px solid #86efac; padding: 0.75rem 1rem; border-radius: 8px; }
    .bad { color: #991b1b; background: #fee2e2; border: 1px solid #fecaca; padding: 0.75rem 1rem; border-radius: 8px; }
    a { color: #1e3a5f; }
    code { background: #f1f5f9; padding: 0.1rem 0.35rem; border-radius: 4px; }
  </style>
</head>
<body>
  <h1>Library Management System — API</h1>
  <p><strong>Database (MongoDB Atlas):</strong></p>
  <p class="${ok ? "ok" : "bad"}">${
    ok ? "Connected — you can use the app." : "Not connected — check .env and restart the server."
  }</p>
  <p>State: <code>${dbStatusLabel(mongoose.connection.readyState)}</code> · database: <code>${getDbNameFromUri(
    process.env.MONGO_URI || ""
  )}</code></p>
  <p><a href="/api/health">/api/health</a> (JSON)</p>
  <p>Open the web app: <a href="http://localhost:5173" target="_blank" rel="noopener">http://localhost:5173</a></p>
</body>
</html>`);
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ message: err.message || "Internal server error" });
});

const PORT = process.env.PORT || 5000;

async function start() {
  if (!process.env.MONGO_URI) {
    console.error("ERROR: MONGO_URI is missing. Set it in server/.env");
    process.exit(1);
  }

  const dbName = getDbNameFromUri(process.env.MONGO_URI);

  mongoose.connection.on("disconnected", () => {
    console.warn("WARNING: MongoDB disconnected. Check your network and Atlas allowlist.");
  });
  mongoose.connection.on("error", (err) => {
    console.error("MongoDB connection error:", err.message);
  });

  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("------------------------------------------");
    console.log("  Database: OK — MongoDB is connected");
    console.log(`  Database name (from URI): ${dbName}`);
    console.log(`  State: ${dbStatusLabel(mongoose.connection.readyState)}`);
    console.log("------------------------------------------");
    app.listen(PORT, () => {
      console.log(`  HTTP server: http://localhost:${PORT}`);
      console.log(`  Health check: http://localhost:${PORT}/api/health`);
    });
  } catch (err) {
    console.error("------------------------------------------");
    console.error("  Database: FAILED — could not connect to MongoDB");
    console.error("  Error:", err.message);
    console.error("  Check MONGO_URI in .env, Atlas user/password, and IP allowlist.");
    console.error("------------------------------------------");
    process.exit(1);
  }
}

start();
