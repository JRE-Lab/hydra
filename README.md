# HYDRA

HYDRA looks for likely bugs in smart contracts, and only confirms the ones it can prove.

![HYDRA report showing three confirmed bugs and four false alarms that were ruled out](docs/images/report.png)

*Real report from the sample contracts in this repo.*

## Why it matters

Smart contracts are small programs that hold money, and they are hard to change once they are live. Simple scanners raise many false alarms, which wastes a reviewer's time. HYDRA tries each suspected bug and shows what happened.

## How it works

1. **Suspect.** It reads the contract's structure and flags risky patterns. This step is meant to be overcautious.
2. **Try it.** It starts a private blockchain in memory. A made-up customer puts in 10 ETH, then a made-up attacker tries the bug.
3. **Decide.** A bug is confirmed only if the attacker ends up with money that isn't theirs, or becomes the owner.

| Bug it looks for | In plain words |
|---|---|
| Reentrancy | The contract pays out before updating its records, so it can be tricked into paying again |
| Missing access check | Anyone can take the money or make themselves the owner |
| Wrong identity check | It checks who started the transaction, not who is calling, so the owner can be tricked |

If HYDRA can't run a test, it says **could not test**. It never reports that as safe.

**It only works on source files on your computer.** It has no wallet, keys or way to connect to a real blockchain.

| File | What it does |
|---|---|
| `src/detect.js` | Finds suspicious patterns |
| `src/prove.js` | Tries each one |
| `src/chain.js` | The private in-memory blockchain |
| `src/report.js` | Builds the report page |
| `contracts/` | Three contracts with a bug and three safe look-alikes |

## Setup

You need Node.js 20 or newer.

```bash
git clone https://github.com/JRE-Lab/hydra.git
cd hydra
npm install
npm run demo
```

Then open `report/index.html`. To scan your own contract:

```bash
npm run scan -- path/to/Contract.sol
```

## Status

- **Working and tested:** all three checks, the proofs, the report and the command line.
- **Small on purpose:** it knows three kinds of bug, and handles single files with no imports or setup values. It does not follow inherited code.
- **Not an audit:** "not confirmed" means this one attack failed. It does not mean the contract is safe.
- **Only tried on small contracts** written for this project, not on real ones.

## Tests

```bash
npm test
```

The 9 tests also break the safe contracts on purpose, to check that HYDRA then catches the bug.

## How it was built

I designed, directed and tested this project, and built it with AI coding tools.

## License

[MIT](LICENSE)
