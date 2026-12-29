// Step 2: try each suspicion for real on a private chain. A bug counts only if the attacker
// ends up with someone else's money or becomes the owner.
import { readFileSync } from "node:fs";
import { compile } from "./compile.js";
import { createChain, encode, ETHER } from "./chain.js";

const [attackerCode] = compile("Attacker.sol", readFileSync(new URL("./Attacker.sol", import.meta.url), "utf8"));
const RUN = Object.values(attackerCode.selectors)[0];
const ether = (wei) => `${Number((wei * 1000n) / ETHER) / 1000} ETH`;

function selectorOf(contract, name, inputs) {
  const key = `${name}(${inputs.map((t) => t.replace("address payable", "address")).join(",")})`;
  return contract.selectors[key];
}

/** Fill in simple arguments: addresses become the attacker, numbers become the amount. */
function fill(inputs, who, amount) {
  return inputs.map((type) => {
    if (type.startsWith("address")) return who;
    if (/^uint\d*$/.test(type)) return amount;
    if (type === "bool") return 1;
    throw new Error(`cannot choose a value for ${type}`);
  });
}

export async function prove(contract, finding) {
  try {
    if (contract.abi.find((x) => x.type === "constructor")?.inputs.length) throw new Error("the contract needs setup values");
    const chain = await createChain();
    const [owner, customer, attacker] = [await chain.person(1), await chain.person(2), await chain.person(3)];
    const target = await chain.deploy(owner, contract.bytecode);

    // An honest customer puts 10 ETH in, using whichever way the contract accepts money.
    const payIn = contract.abi.find((x) => x.type === "function" && x.stateMutability === "payable" && !x.inputs.length);
    const payInData = payIn ? selectorOf(contract, payIn.name, []) : "";
    if (!(await chain.call(customer, target, payInData, 10n * ETHER))) throw new Error("no simple way to put money in");

    const selector = selectorOf(contract, finding.function, finding.inputs);
    const helper = await chain.deploy(attacker, attackerCode.bytecode, ETHER);
    const viaHelper = finding.rule !== "missing-access-check";
    const thief = viaHelper ? helper : attacker;
    const before = await chain.balance(thief);
    const data = encode(selector, fill(finding.inputs, thief, ETHER));

    if (finding.rule === "reentrancy") {
      if (!payIn) throw new Error("no deposit function to start from");
      await chain.call(attacker, helper, encode(RUN, [target, { bytes: payInData }, ETHER, { bytes: data }, 20]));
    } else if (finding.rule === "tx-origin") {
      // The owner is tricked into using the attacker's contract.
      await chain.call(owner, helper, encode(RUN, [target, { bytes: "" }, 0, { bytes: data }, 0]));
    } else {
      await chain.call(attacker, target, data);
    }

    const gained = (await chain.balance(thief)) - before;
    if (gained > 0n) return { status: "confirmed", proof: `The attacker took ${ether(gained)} of the 10 ETH a customer had put in.` };
    if (finding.variable) {
      const slot = contract.storage.find((s) => s.label === finding.variable);
      if ((await chain.addressAt(target, slot.slot, slot.offset)) === thief) return { status: "confirmed", proof: `The attacker became "${finding.variable}".` };
    }
    return { status: "not confirmed", proof: "The attack was tried and did not work." };
  } catch (error) {
    // Never report "safe" when the test could not run.
    return { status: "could not test", proof: `${error.message[0].toUpperCase()}${error.message.slice(1)}.` };
  }
}
