// Bosch Training Bank - tiny real-time banking web app (no external dependencies).
// Run: npm start  ->  http://localhost:3000
const http = require("http");
const fs = require("fs");
const path = require("path");
const { Bank } = require("./src/bank");

const PORT = process.env.PORT || 3000;
const SIMULATE = process.env.SIMULATE !== "false"; // live demo traffic on by default

// ---- Seed data ----
const bank = new Bank();
bank.openAccount("ACC1001", "Ajay Kumar", 50000);
bank.openAccount("ACC1002", "Nidhi Sharma", 75000);
bank.openAccount("ACC1003", "Dinesh Rao", 30000);
bank.openAccount("ACC1004", "Priya Menon", 120000);

// ---- Real-time push with Server-Sent Events (SSE) ----
const clients = new Set();
function broadcast(event, data) {
  const msg = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of clients) res.write(msg);
}
bank.on("transaction", (tx) => {
  broadcast("transaction", tx);
  broadcast("accounts", bank.listAccounts());
});

// ---- Demo simulator: random transfers every 4 seconds ----
if (SIMULATE) {
  setInterval(() => {
    const ids = [...bank.accounts.keys()];
    const from = ids[Math.floor(Math.random() * ids.length)];
    let to = ids[Math.floor(Math.random() * ids.length)];
    if (to === from) to = ids[(ids.indexOf(from) + 1) % ids.length];
    const amount = Math.floor(Math.random() * 2000) + 100;
    try { bank.transfer(from, to, amount); } catch { /* insufficient funds: skip */ }
  }, 4000);
}

// ---- Helpers ----
const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };

function sendJson(res, status, body) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (c) => (data += c));
    req.on("end", () => {
      try { resolve(data ? JSON.parse(data) : {}); } catch { reject(new Error("Invalid JSON")); }
    });
  });
}

// ---- Routes ----
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);

  try {
    if (req.method === "GET" && url.pathname === "/api/health") {
      return sendJson(res, 200, { status: "UP", time: new Date().toISOString() });
    }
    if (req.method === "GET" && url.pathname === "/api/accounts") {
      return sendJson(res, 200, bank.listAccounts());
    }
    if (req.method === "GET" && url.pathname === "/api/transactions") {
      return sendJson(res, 200, bank.transactions);
    }
    if (req.method === "GET" && url.pathname === "/api/stream") {
      res.writeHead(200, {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      });
      res.write(`event: accounts\ndata: ${JSON.stringify(bank.listAccounts())}\n\n`);
      clients.add(res);
      req.on("close", () => clients.delete(res));
      return;
    }
    if (req.method === "POST" && url.pathname === "/api/deposit") {
      const b = await readBody(req);
      return sendJson(res, 200, bank.deposit(b.account, b.amount));
    }
    if (req.method === "POST" && url.pathname === "/api/withdraw") {
      const b = await readBody(req);
      return sendJson(res, 200, bank.withdraw(b.account, b.amount));
    }
    if (req.method === "POST" && url.pathname === "/api/transfer") {
      const b = await readBody(req);
      return sendJson(res, 200, bank.transfer(b.from, b.to, b.amount));
    }

    // Static files from /public
    const file = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
    const full = path.join(__dirname, "public", path.normalize(file));
    if (!full.startsWith(path.join(__dirname, "public"))) return sendJson(res, 403, { error: "Forbidden" });
    fs.readFile(full, (err, content) => {
      if (err) return sendJson(res, 404, { error: "Not found" });
      res.writeHead(200, { "Content-Type": MIME[path.extname(full)] || "text/plain" });
      res.end(content);
    });
  } catch (e) {
    sendJson(res, 400, { error: e.message });
  }
});

server.listen(PORT, () => console.log(`Bosch Training Bank running at http://localhost:${PORT}`));
