const test = require("node:test");
const assert = require("node:assert");
const { Bank } = require("../src/bank");

function setup() {
  const b = new Bank();
  b.openAccount("A", "Alice", 1000);
  b.openAccount("B", "Bob", 500);
  return b;
}

test("deposit increases balance", () => {
  const b = setup();
  b.deposit("A", 250);
  assert.strictEqual(b.getAccount("A").balance, 1250);
});

test("withdraw decreases balance", () => {
  const b = setup();
  b.withdraw("A", 400);
  assert.strictEqual(b.getAccount("A").balance, 600);
});

test("withdraw more than balance is rejected", () => {
  const b = setup();
  assert.throws(() => b.withdraw("B", 501), /Insufficient funds/);
});

test("transfer moves money between accounts", () => {
  const b = setup();
  b.transfer("A", "B", 300);
  assert.strictEqual(b.getAccount("A").balance, 700);
  assert.strictEqual(b.getAccount("B").balance, 800);
});

test("transfer to same account is rejected", () => {
  const b = setup();
  assert.throws(() => b.transfer("A", "A", 10), /same account/);
});

test("negative or zero amount is rejected", () => {
  const b = setup();
  assert.throws(() => b.deposit("A", 0), /positive/);
  assert.throws(() => b.deposit("A", -5), /positive/);
});

test("unknown account is rejected", () => {
  const b = setup();
  assert.throws(() => b.deposit("Z", 10), /not found/);
});

test("every transaction is recorded and emitted", () => {
  const b = setup();
  let emitted = 0;
  b.on("transaction", () => emitted++);
  b.deposit("A", 10);
  b.transfer("A", "B", 10);
  assert.strictEqual(b.transactions.length, 2);
  assert.strictEqual(emitted, 2);
  assert.strictEqual(b.transactions[0].type, "TRANSFER");
});
