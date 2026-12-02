// Core banking logic (in-memory). Kept separate from the web server so it can be unit-tested.
const { EventEmitter } = require("events");

class Bank extends EventEmitter {
  constructor() {
    super();
    this.accounts = new Map();
    this.transactions = [];
    this.nextTxId = 1;
  }

  openAccount(id, owner, balance = 0) {
    if (this.accounts.has(id)) throw new Error(`Account ${id} already exists`);
    if (balance < 0) throw new Error("Opening balance cannot be negative");
    const acc = { id, owner, balance };
    this.accounts.set(id, acc);
    return { ...acc };
  }

  getAccount(id) {
    const acc = this.accounts.get(id);
    if (!acc) throw new Error(`Account ${id} not found`);
    return acc;
  }

  listAccounts() {
    return [...this.accounts.values()].map((a) => ({ ...a }));
  }

  _amount(value) {
    const amt = Number(value);
    if (!Number.isFinite(amt) || amt <= 0) throw new Error("Amount must be a positive number");
    return Math.round(amt * 100) / 100;
  }

  _record(type, from, to, amount) {
    const tx = { id: this.nextTxId++, type, from, to, amount, time: new Date().toISOString() };
    this.transactions.unshift(tx);
    this.transactions = this.transactions.slice(0, 100);
    this.emit("transaction", tx);
    return tx;
  }

  deposit(id, value) {
    const amount = this._amount(value);
    this.getAccount(id).balance += amount;
    return this._record("DEPOSIT", null, id, amount);
  }

  withdraw(id, value) {
    const amount = this._amount(value);
    const acc = this.getAccount(id);
    if (acc.balance < amount) throw new Error("Insufficient funds");
    acc.balance -= amount;
    return this._record("WITHDRAW", id, null, amount);
  }

  transfer(fromId, toId, value) {
    if (fromId === toId) throw new Error("Cannot transfer to the same account");
    const amount = this._amount(value);
    const from = this.getAccount(fromId);
    const to = this.getAccount(toId);
    if (from.balance < amount) throw new Error("Insufficient funds");
    from.balance -= amount;
    to.balance += amount;
    return this._record("TRANSFER", fromId, toId, amount);
  }
}

module.exports = { Bank };
