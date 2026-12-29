// A private blockchain that lives in memory. It has no network code and disappears after each test.
import { createEVM } from "@ethereumjs/evm";
import { Common, Hardfork, Mainnet } from "@ethereumjs/common";
import { Account, bytesToHex, createAddressFromString, hexToBytes, setLengthLeft } from "@ethereumjs/util";

export const ETHER = 10n ** 18n;
const GAS = 10_000_000n;
const word = (v) => BigInt(v).toString(16).padStart(64, "0");

/** Encode a call. Only fixed-size values and plain bytes are needed here. */
export function encode(selector, values = []) {
  let head = "", tail = "";
  for (const v of values) {
    if (typeof v === "object") {
      head += word(values.length * 32 + tail.length / 2);
      tail += word(v.bytes.length / 2) + v.bytes.padEnd(Math.ceil(v.bytes.length / 64) * 64, "0");
    } else head += word(v);
  }
  return selector + head + tail;
}

export async function createChain() {
  const common = new Common({ chain: Mainnet, hardfork: Hardfork.Shanghai });
  const evm = await createEVM({ common });
  const state = evm.stateManager;
  const address = (a) => createAddressFromString(a);
  return {
    async person(n) {
      const a = "0x" + (0x1000 + n).toString(16).padStart(40, "0");
      await state.putAccount(address(a), new Account(0n, 100n * ETHER));
      return a;
    },
    async deploy(from, bytecode, value = 0n) {
      const r = await evm.runCall({ caller: address(from), origin: address(from), data: hexToBytes("0x" + bytecode), value, gasLimit: GAS });
      if (r.execResult.exceptionError || !r.createdAddress) throw new Error("the contract could not be deployed");
      return r.createdAddress.toString();
    },
    async call(from, to, data, value = 0n) {
      const r = await evm.runCall({ caller: address(from), origin: address(from), to: address(to), data: hexToBytes("0x" + data), value, gasLimit: GAS });
      return !r.execResult.exceptionError;
    },
    balance: async (a) => (await state.getAccount(address(a)))?.balance ?? 0n,
    async addressAt(contract, slot, offset) {
      const raw = setLengthLeft(await state.getStorage(address(contract), hexToBytes("0x" + word(slot))), 32);
      return bytesToHex(raw.slice(32 - offset - 20, 32 - offset));
    },
  };
}
