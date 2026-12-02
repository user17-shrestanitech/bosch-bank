const inr = (n) => "₹" + Number(n).toLocaleString("en-IN", { minimumFractionDigits: 2 });
const $ = (s) => document.querySelector(s);

function renderAccounts(accounts) {
  $("#accounts").innerHTML = accounts
    .map((a) => `<div class="card"><div class="id">${a.id}</div><div class="owner">${a.owner}</div><div class="bal">${inr(a.balance)}</div></div>`)
    .join("");
  document.querySelectorAll(".acctSelect").forEach((sel) => {
    const current = sel.value;
    sel.innerHTML = accounts.map((a) => `<option value="${a.id}">${a.id} – ${a.owner}</option>`).join("");
    if (current) sel.value = current;
  });
}

function addTx(tx, flash = true) {
  const row = document.createElement("tr");
  if (flash) row.className = "new";
  row.innerHTML = `<td>${tx.id}</td><td>${new Date(tx.time).toLocaleTimeString()}</td>
    <td class="${tx.type.toLowerCase()}">${tx.type}</td><td>${tx.from || "-"}</td><td>${tx.to || "-"}</td><td>${inr(tx.amount)}</td>`;
  $("#txBody").prepend(row);
  while ($("#txBody").children.length > 25) $("#txBody").lastChild.remove();
}

async function post(url, body) {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json();
  $("#msg").textContent = res.ok ? `✅ ${data.type} of ${inr(data.amount)} done (Tx #${data.id})` : `❌ ${data.error}`;
  $("#msg").className = res.ok ? "ok" : "err";
}

function wire(formId, url) {
  $(formId).addEventListener("submit", (e) => {
    e.preventDefault();
    post(url, Object.fromEntries(new FormData(e.target)));
    e.target.amount.value = "";
  });
}
wire("#depositForm", "/api/deposit");
wire("#withdrawForm", "/api/withdraw");
wire("#transferForm", "/api/transfer");

// Initial load
fetch("/api/transactions").then((r) => r.json()).then((txs) => txs.slice(0, 25).reverse().forEach((t) => addTx(t, false)));

// Real-time updates (Server-Sent Events)
const es = new EventSource("/api/stream");
es.addEventListener("accounts", (e) => renderAccounts(JSON.parse(e.data)));
es.addEventListener("transaction", (e) => addTx(JSON.parse(e.data)));
es.onopen = () => { $("#status").textContent = "● Live"; $("#status").className = "status on"; };
es.onerror = () => { $("#status").textContent = "● Reconnecting…"; $("#status").className = "status off"; };
