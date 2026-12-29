# DaizongRouter

**DaizongRouter** is the **evaluated router** for the LLMRouterBench
Performance–Cost entry. Its distribution name is `daizong-router` and its
import module is `daizong_router`. It is an installable Python package at the
repository root, separate from both the DSH plugin bundles and the benchmark
harness.

The production DSH plugin asks an external judge LLM which capability tier can
complete a request and then chooses the cheapest sufficient tier. The benchmark
forbids paid model API calls and requires a trainable router, so this package
implements ModelRoute's decision principle as a locally trainable capability
and cost judge. It does not contain LLMRouterBench loaders, splits, evaluators,
scorers, or answer exports.

## Interface

```python
from daizong_router import (
    DaizongRouter,
    RouterHyperparameters,
    RoutingQuery,
    TrainingQuestion,
)

# Prompt embeddings are produced by the router's frozen encoder.
router = DaizongRouter(model_names, hyperparameters=RouterHyperparameters())
router.fit(training_questions, training_embeddings)

# Inference receives only a prompt and eligible candidate IDs.
scores, costs = router.predict(query_prompts, query_embeddings)
selected = router.select(routing_queries, scores, costs, cost_weight)
```

- `TrainingQuestion(prompt, candidates, scores, costs)` is training-only
  supervision. The caller builds it from its training split.
- `RoutingQuery(prompt, candidates)` contains only inference-time inputs.
- `router.select(...)` masks to `query.candidates` and returns one eligible
  model ID per query.
- The public feature helpers are `load_or_build_embeddings(prompts, cache_path,
  ...)`, `embed_prompts(...)`, `prompt_digest(text)` and
  `unique_prompts(prompts)`. Cached vectors are addressed by prompt SHA-256;
  the cache stores no prompt text.

## Method

For candidate model \(m\), the router estimates expected task capability
\(\hat p_m\in[0,1]\) and realized cost in USD \(\hat c_m\). It chooses:

\[
m^\ast=\arg\max_{m\in B_q}
\bigl(\hat p_m(q)-\lambda\hat c_m(q)\bigr)
\]

where \(B_q\) is the set of models eligible for the question and \(\lambda\)
is a frozen cost weight. This is the quantitative form of “use the cheapest
capability that can complete the request”. Varying \(\lambda\) at inference
traces a performance–cost frontier from the same fitted router.

### Fixed feature representation

- Encoder: `BAAI/bge-small-en-v1.5`, Hugging Face commit
  `5c38ec7c405ec4b44b94cc5a9bb96e735b38267a`.
- `sentence-transformers` produces normalized 384-dimensional CLS-pooled
  vectors with maximum sequence length 512 on CPU.
- Vectors are rounded through float16 for the current run and for cache
  persistence, so a fresh encode and a later cache load feed identical
  representations into the router.
- Router features are the normalized embedding plus
  `[log1p(characters), log1p(whitespace_words)]`, standardized with training
  statistics only.
- The encoder is frozen and is not trained. It is smaller than the paper's
  suggested `gte-Qwen2-7B-instruct`; this is a disclosed deviation for a
  reproducible CPU run.

### Fixed estimator and decision parameters

- Ridge score regression: `alpha = 10.0`, target is the observed training
  score in `[0,1]`.
- Ridge cost regression: `alpha = 10.0`, target is
  `log1p(1000 * cost_usd)`, inverted and clipped at zero for routing.
- Neighbour estimator: top `k = 160` training prompts by cosine similarity,
  softmax temperature `0.05`, weighted mean observed score/cost among
  neighbours where each model is available. Missing training values stay
  missing; they are never replaced with zero.
- Blend: `p = 0.25 * ridge_score + 0.75 * neighbour_score`; the same weights
  apply to cost.
- Cost weights used for the export:
  `lambda = 0, 0.3, 1, 3, 10, 30, 100, 300, 1000`.

Each training seed fits a fresh `DaizongRouter` instance. The same fitted
instance is swept across cost weights; only `select` changes `lambda`.
Hyperparameters were frozen using only a holdout carved out of seed 42's
training prompts, before held-out inference. No test score, label, cost, token
count, or candidate answer enters fitting or routing.

## Training data boundary

This package does not know what an LLMRouterBench question, dataset split, or
record index is. The benchmark harness is responsible for:

1. obtaining the official fixed data;
2. splitting prompts before constructing router examples;
3. passing only training questions and their scores/costs to `fit`;
4. giving `predict`/`select` only prompt text, embeddings derived from it, and
   eligible model IDs;
5. joining returned model IDs back to original question keys and validating
   coverage.

## Install and test

Python 3.11 is used. Install the evaluated package from the repository root,
for example:

```bash
uv pip install --python /path/to/venv/bin/python -r router/requirements.txt
uv pip install --python /path/to/venv/bin/python --no-deps -e router
```

Run router-only tests (no LLMRouterBench checkout or raw benchmark data
required):

```bash
PYTHONPATH=router /path/to/venv/bin/python -m unittest discover -s router/tests -v
```

The frozen package pins are in [`requirements.txt`](requirements.txt);
dependency bounds and the `daizong-router` package metadata are in
[`pyproject.toml`](pyproject.toml).

## Provenance and scope

DaizongRouter is an additive, disclosed offline approximation of ModelRoute's
cheapest-sufficient capability principle for the benchmark; the production DSH
JavaScript gateway under `packages/dsh-llm-model-route` remains the original
runtime implementation.
Benchmark-specific CLI, data revision pins, outputs and local submission files
are documented outside this package under `benchmark/llmrouterbench`.
