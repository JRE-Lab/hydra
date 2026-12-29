import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import net from "node:net";
import { test } from "node:test";
import { page } from "../src/report.js";
import { scanPath, scanSource } from "../src/scan.js";

const read = (name) => readFileSync(new URL(`../contracts/${name}.sol`, import.meta.url), "utf8");
const statuses = async (name, source) => (await scanSource(`${name}.sol`, source)).flatMap((r) => r.findings.map((f) => `${f.function} ${f.rule}: ${f.status}`));

test("confirms the three sample bugs and nothing else", async () => {
  const all = (await scanPath("contracts")).flatMap((r) => r.findings.map((f) => ({ contract: r.contract, ...f })));
  assert.deepEqual(all.filter((f) => f.status === "confirmed").map((f) => f.contract), ["OpenBank", "OpenSafe", "OriginWallet"]);
  assert.equal(all.filter((f) => f.status === "not confirmed").length, 4);
});

test("removing the lock turns a safe contract into a confirmed bug", async () => {
  const broken = read("GuardedBank").replace("external oneAtATime {", "external {");
  assert.deepEqual(await statuses("GuardedBank", broken), ["withdraw reentrancy: confirmed"]);
});

test("removing the owner check turns a safe contract into confirmed bugs", async () => {
  const broken = read("CheckedSafe").replaceAll("        _onlyOwner();\n", "").replaceAll("        _onlyOwner();\r\n", "");
  assert.deepEqual(await statuses("CheckedSafe", broken), ["setOwner missing-access-check: confirmed", "withdrawAll missing-access-check: confirmed"]);
});

test("updating the balance first removes the reentrancy warning", async () => {
  const fixed = `pragma solidity ^0.8.20; contract Bank { mapping(address => uint256) public balances;
    function deposit() external payable { balances[msg.sender] += msg.value; }
    function withdraw() external { uint256 a = balances[msg.sender]; balances[msg.sender] = 0; (bool ok, ) = msg.sender.call{value: a}(""); require(ok); } }`;
  assert.deepEqual(await statuses("Bank", fixed), []);
});

test("says it could not test, instead of calling a contract safe", async () => {
  const needsSetup = read("OpenSafe").replace("address public owner = msg.sender;", "address public owner; constructor(address o) { owner = o; }");
  const [result] = await scanSource("OpenSafe.sol", needsSetup);
  assert.equal(result.findings[0].status, "could not test");
  assert.match(result.findings[0].proof, /setup values/);
});

test("refuses contracts that import other files", async () => {
  await assert.rejects(scanSource("A.sol", 'pragma solidity ^0.8.20; import "./Other.sol"; contract A {}'), /imports are not supported/);
});

test("makes no network connections", async (t) => {
  const connect = t.mock.method(net.Socket.prototype, "connect", () => { throw new Error("network used"); });
  await scanPath("contracts");
  assert.equal(connect.mock.callCount(), 0);
});

test("the report escapes text taken from a contract", () => {
  const html = page([{ contract: "<script>", findings: [{ status: "confirmed", rule: "reentrancy", function: "f", line: 1, why: "", proof: "" }] }]);
  assert.ok(!html.includes("<script>"));
});

test("the command line works, and --strict fails when a bug is confirmed", () => {
  const run = (...a) => spawnSync(process.execPath, ["src/cli.js", ...a], { encoding: "utf8" });
  assert.match(execFileSync(process.execPath, ["src/cli.js", "contracts"], { encoding: "utf8" }), /3 confirmed, 4 not confirmed/);
  assert.equal(run("contracts/OpenBank.sol", "--strict").status, 1);
  assert.equal(run("contracts/SafeWallet.sol", "--strict").status, 0);
  assert.equal(run().status, 2);
});
