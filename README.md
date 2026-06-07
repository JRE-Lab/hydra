# HYDRA

**An autonomous pipeline for smart-contract vulnerability research: from verified source to a validated, submission-ready report.**

> **Status:** This repository documents HYDRA's architecture and module layout. The stage runners are being ported in from an earlier prototype; the pipeline design and the unified finding schema below are stable. See the [Roadmap](#roadmap).

---

## Overview

HYDRA takes a deployed contract address and runs it through an end-to-end vulnerability-research pipeline. It retrieves verified source, chains industry-standard analysis tools, uses Claude to triage and rank what they find, and then **validates each candidate on a forked mainnet with a deployed proof-of-concept exploit** before producing a CVSS-scored report. Only findings that actually reproduce reach the reporting stage, which keeps false positives out of submissions.

It is built as an offensive-security research tool. The same workflow that confirms a vulnerability with a working exploit is exactly what a careful evaluation of an autonomous agent's offensive-cyber capability needs.

## Pipeline

```
address ─▶ ingest ─▶ analysis ─▶ normalize+triage ─▶ validate (fork + PoC) ─▶ report
```

1. **Ingest.** Fetch verified source and compiler settings from a block explorer.
2. **Analysis.** Run Slither (static analysis), Mythril (symbolic execution), and Echidna (property fuzzing).
3. **Normalize and triage.** Unify findings into one schema, de-duplicate, and use Claude to rank exploitability and draft hypotheses.
4. **Validate.** Fork mainnet state and confirm each candidate with a deployed proof-of-concept exploit.
5. **Report.** Render CVSS-scored, platform-specific reports for Immunefi, Bugcrowd, and HackerOne.

## Tech stack

- **Language:** Python 3.11+
- **Analysis:** Slither, Mythril, Echidna
- **Chain tooling:** web3, Foundry / Anvil (forked-mainnet validation)
- **LLM:** Anthropic Claude API (triage, PoC drafting)
- **Reporting:** Jinja2 templates per bounty platform

## Repository layout

```
hydra/
├── hydra/
│   ├── cli.py               command-line entrypoint (scan, validate, report)
│   ├── pipeline.py          orchestrator across all stages
│   ├── ingest/              verified-source fetcher + contract model
│   ├── analysis/            Slither / Mythril / Echidna runners + normalizer
│   ├── triage/              de-dupe, LLM triage, CVSS scoring
│   ├── validate/            fork node, PoC generator, exploit runner
│   ├── report/              reporter + Immunefi/Bugcrowd/HackerOne templates
│   └── llm/                 Claude client + prompt templates
├── config/                  pipeline and per-scanner settings
├── tests/
└── docs/                    architecture and pipeline notes
```

## Quickstart

```bash
cp .env.example .env                 # ANTHROPIC_API_KEY, ETHERSCAN_API_KEY, MAINNET_RPC_URL
pip install -e .
docker compose up -d anvil           # forked-mainnet node for validation
hydra scan 0xYourContractAddress
```

## Responsible use

HYDRA is for **authorized** security research only: bug-bounty programs within their stated scope, contracts you own, or targets you have explicit written permission to test. Validation runs against an isolated **forked** mainnet, never against live state. Do not use it to attack systems you are not authorized to test.

## Roadmap

- [ ] Port the analysis runners (Slither, Mythril, Echidna)
- [ ] Port the validation stage (fork + PoC generation + exploit runner)
- [ ] LLM triage and CVSS scoring
- [ ] Report templates for each platform
- [ ] Benchmark: precision of validated findings vs. raw tool output

## License

[MIT](LICENSE)
