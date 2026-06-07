# Architecture

HYDRA is a Python pipeline that takes a deployed contract address and produces validated, submission-ready vulnerability reports. It is built as a sequence of stages, each isolated behind a unified finding schema.

## Stages

1. Ingest: fetch verified source and compiler settings from a block explorer.
2. Analysis: run Slither (static analysis), Mythril (symbolic execution) and Echidna (fuzzing).
3. Normalize and triage: unify findings, de-duplicate, and use Claude to rank exploitability.
4. Validate: fork mainnet state and confirm each candidate with a deployed proof-of-concept exploit.
5. Report: render CVSS-scored, platform-specific reports for Immunefi, Bugcrowd and HackerOne.
