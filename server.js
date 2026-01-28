const express = require('express');
const path = require('path');
const { execSync } = require('child_process');

const app = express();
const PORT = 3000;

/* =========================
   GLOBAL STATE (IN-MEMORY)
   ========================= */
const startTime = Date.now();

let degraded = false;
let lastFailureType = 'none';
let lastCrashTime = 'never';

/* =========================
   SAFETY NET (PRODUCTION)
   ========================= */
process.on('uncaughtException', (err) => {
  console.error('UNCAUGHT_EXCEPTION', err.message);
  process.exit(1);
});

process.on('unhandledRejection', (reason) => {
  console.error('UNHANDLED_REJECTION', reason);
  process.exit(1);
});

/* =========================
   HEALTH CHECK
   ========================= */
app.get('/health', (req, res) => {
  if (degraded) {
    return res.status(503).json({ status: 'degraded' });
  }
  res.status(200).json({ status: 'healthy' });
});

/* =========================
   STATUS (HUMAN READABLE)
   ========================= */
app.get('/status', (req, res) => {
  res.json({
    status: degraded ? 'degraded' : 'running',
    uptime_seconds: Math.floor((Date.now() - startTime) / 1000),
    pid: process.pid,
    memory_mb: Math.round(process.memoryUsage().rss / 1024 / 1024),
    lastFailureType,
    lastCrashTime
  });
});

/* =========================
   FAILURE SIMULATION
   ========================= */
app.get('/crash', (req, res) => {
  const type = req.query.type || 'unknown';

  lastFailureType = type;
  lastCrashTime = new Date().toISOString();

  console.log(`CRASH_TRIGGERED type=${type} time=${lastCrashTime}`);

  // Exception-style crash
  if (type === 'exception') {
    res.json({ message: 'Simulated exception crash', type });

    // Force exit AFTER response so Docker restarts
    setTimeout(() => {
      console.error('FATAL_EXCEPTION_EXIT');
      process.exit(1);
    }, 100);

    return;
  }

  // OOM-style crash
  if (type === 'oom') {
    console.log('Simulating memory pressure');
    const arr = [];
    while (true) {
      arr.push(Buffer.alloc(10 * 1024 * 1024));
    }
  }

  // Default crash
  res.json({ message: 'Crashing application now', type });
  process.exit(1);
});

/* =========================
   DASHBOARD DATA
   ========================= */
app.get('/dashboard-data', (req, res) => {
  let restartCount = 'error';

  try {
    restartCount = execSync(
      "docker inspect self-healing-node-app --format='{{.RestartCount}}'"
    )
      .toString()
      .trim();
  } catch (err) {
    console.error('FAILED_TO_FETCH_RESTART_COUNT');
  }

  // 🔴 CIRCUIT BREAKER (RESTART STORM PROTECTION)
  if (restartCount !== 'error' && Number(restartCount) >= 5) {
    degraded = true;
  }

  res.json({
    app: 'self-healing-node-app',
    status: degraded ? 'degraded' : 'running',
    restartCount,
    lastFailureType,
    lastCrashTime,
    updatedAt: new Date().toISOString()
  });
});

/* =========================
   DASHBOARD UI
   ========================= */
app.get('/dashboard', (req, res) => {
  res.sendFile(path.join(__dirname, 'dashboard.html'));
});

/* =========================
   START SERVER
   ========================= */
app.listen(PORT, () => {
  console.log(`Self-healing app running on port ${PORT}`);
});