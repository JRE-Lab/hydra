# Pipeline

The orchestrator in `hydra/pipeline.py` runs stages in order and short-circuits findings that fail validation. Only findings that reproduce on the fork with a working PoC reach the reporting stage. This keeps false positives out of submitted reports.
