# DaizongRouter

**A local, trainable router that learns which model is worth using.**

English | [中文](README.zh.md)

## Summary

DaizongRouter is a Python library for cost-aware model routing. It learns from
observed outcomes on your own prompts: how well each candidate model performed
and what it cost. At inference it predicts capability and cost for every
eligible model, then selects the one that gives the best balance of the two.

The router runs locally and calls no external judge model. Its text encoder is
frozen, its estimators are small, and a fitted router is an ordinary Python
object that can be kept in memory or rebuilt from training data. DaizongRouter
is intentionally a routing package only: data loading, experiment management,
serving, and result validation belong to the application that embeds it.

## Why DaizongRouter

- **Cheapest sufficient capability.** The central question is not “which model
  is strongest?” but “which is the cheapest model likely to finish this task?”
- **Learning from observed outcomes.** Training records combine a prompt, the
  available model IDs, a score for each model, and its realized cost. No
  handwritten difficulty rules or external judge calls are required.
- **Cost is explicit.** Capability and cost are estimated separately, and a
  single `cost_weight` controls how strongly cost is traded against quality.
- **Question-specific candidate sets.** Every inference query carries its own
  eligible model IDs. The router never recommends a model that is unavailable
  for that request.
- **Local and lightweight by default.** The default feature encoder is a small
  frozen sentence-transformer; fitting Ridge estimators is fast on CPU.
- **Caller-owned data.** The library knows nothing about your data source,
  train/test protocol, evaluation metrics, or output file format.

## Installation

DaizongRouter targets Python 3.11. From the repository root:

```bash
uv venv --python 3.11 .venv
uv pip install --python .venv/bin/python -r router/requirements.txt
uv pip install --python .venv/bin/python --no-deps -e router
```

`requirements.txt` pins the versions used by the default configuration;
[`pyproject.toml`](pyproject.toml) declares the installable `daizong-router`
package and its dependency bounds.

## Quick start

```python
from pathlib import Path

from daizong_router import (
    DaizongRouter,
    RouterHyperparameters,
    RoutingQuery,
    TrainingQuestion,
    embed_prompts,
    load_or_build_embeddings,
)

# 1. Build training records from your own observations.
training = [
    TrainingQuestion(
        prompt="Explain why the scheduler retried the request.",
        candidates=("small-model", "large-model"),
        scores={"small-model": 0.2, "large-model": 0.9},
        costs={"small-model": 0.001, "large-model": 0.012},
    ),
    TrainingQuestion(
        prompt="Draft a short release note for a bug fix.",
        candidates=("small-model", "large-model"),
        scores={"small-model": 0.8, "large-model": 0.9},
        costs={"small-model": 0.001, "large-model": 0.012},
    ),
]
query = RoutingQuery(
    prompt="Summarize this incident in one sentence.",
    candidates=("small-model", "large-model"),
)

# 2. Encode prompt text with the router's default frozen encoder.
prompts = [item.prompt for item in training]
all_prompts = prompts + [query.prompt]
digest_to_row, vectors = load_or_build_embeddings(all_prompts, Path("embedding-cache.npz"))
training_embeddings = embed_prompts(prompts, digest_to_row, vectors)

# 3. Fit. Each instance has its own independent state.
router = DaizongRouter(
    ("small-model", "large-model"),
    hyperparameters=RouterHyperparameters(),
)
router.fit(training, training_embeddings)

# 4. Route the new request among its eligible models.
query_prompts = [query.prompt]
query_vectors = embed_prompts(query_prompts, digest_to_row, vectors)
scores, costs = router.predict(query_prompts, query_vectors)
selected = router.select([query], scores, costs, cost_weight=10.0)
print(selected[0])
```

The encoder cache must cover every prompt passed to `embed_prompts`; call
`load_or_build_embeddings` for the prompt set needed by the application.

## Method versions

Choose a method with the second argument to `DaizongRouter`, then fit a fresh
instance. All three versions use the same training records and inference API.

- **V3 · `specialist`**: `AdvantageParameters(specialist_weight=1.0)` uses
  format-specific corrections (`expert`). The `blend` preset mixes them
  equally with V2 and changes the cost weighting:
  `AdvantageParameters(specialist_weight=0.5, frequency_power=2.0)`.
- **V2 · `advantage`**: `AdvantageParameters()` learns relative scores within
  prompt formats (`quality`). Set `score_alpha=18.0` for the `local` preset.
- **V1 · `ridge`** (default): `RouterHyperparameters()` blends per-model
  Ridge regressions with outcomes from similar prompts.

See the [source tags and reports](../README.md#daizongrouter-method-history)
and [evaluation notes](docs/Method.md). The method numbers are independent
of the Python package version.

## Core API

| Object | Role |
| --- | --- |
| `DaizongRouter(model_names, hyperparameters=...)` | Fits capability/cost estimators and selects among eligible candidates |
| `TrainingQuestion(prompt, candidates, scores, costs)` | Supervised training input for one prompt |
| `RoutingQuery(prompt, candidates)` | Inference input containing no scores, costs, or labels |
| `RouterHyperparameters(...)` | Immutable estimator and neighbour parameters |
| `AdvantageParameters(...)` | Relative-advantage, specialist and cost-weighting parameters |
| `load_or_build_embeddings(prompts, cache_path, ...)` | Frozen prompt encoding with optional content-addressed caching |
| `embed_prompts(prompts, digest_to_row, vectors)` | Select cached vectors for a list of prompts |
| `prompt_digest(text)`, `unique_prompts(prompts)` | Deterministic prompt hashing and deduplication helpers |

`router.fit(training_questions, training_embeddings)` is called once per router
instance. `router.predict(prompts, embeddings)` returns two matrices shaped
`(queries, model_names)`: relative ranking score (V3/V2) or expected score (V1),
and predicted USD cost.
`router.select(queries, scores, costs, cost_weight)` masks each row to that
query's eligible candidates and returns one model ID per query.

## How routing works

For an eligible model \(m\), the default method estimates expected task capability
\(\hat p_m \in [0,1]\) and realized cost in USD \(\hat c_m\). It selects:

\[
m^\ast = \arg\max_{m \in B_q}
\bigl(\hat p_m(q) - \lambda \hat c_m(q)\bigr)
\]

where \(B_q\) is the set of eligible models for the prompt and \(\lambda\) is
the `cost_weight`.

- \(\lambda = 0\) prioritizes predicted capability only.
- Larger \(\lambda\) makes cost more important, so cheaper models win unless a
  stronger model is predicted to be sufficiently more capable.
- Sweeping \(\lambda\) at inference reveals multiple operating points on the
  same fitted router's performance–cost frontier.
- A small \(\lambda\) is expressive; a very large one approaches a
  cost-first policy.

This is a quantitative form of the **cheapest sufficient capability** rule:
do not pay for capability the request does not need.

### Capability and cost estimators

With the default `RouterHyperparameters`, DaizongRouter fits two separate Ridge regressions for each configured model:

- **Capability:** predicts the observed training score directly in `[0, 1]`.
- **Cost:** predicts `log1p(1000 * cost_usd)`, inverted to USD and clipped at
  zero before routing.

The final prediction blends the Ridge estimate with a local neighbour estimate:

\[
\hat p = (1-w)\,\hat p_{\mathrm{ridge}} + w\,\hat p_{\mathrm{knn}}
\]

and likewise for cost. The neighbour estimate takes the `k` nearest training
prompts by cosine similarity, weights them with
`softmax(similarity / temperature)`, and averages observed outcomes over
neighbours where that candidate is available.

The default `RouterHyperparameters` are:

| Parameter | Default | Meaning |
| --- | ---: | --- |
| `score_alpha` | `10.0` | Ridge regularization for capability |
| `cost_alpha` | `10.0` | Ridge regularization for log-cost |
| `knn_k` | `160` | Number of training neighbours |
| `knn_weight` | `0.75` | Weight of the neighbour estimate versus Ridge |
| `knn_temperature` | `0.05` | Softmax temperature for neighbour similarity |

Override them when constructing `RouterHyperparameters` for your workload.

### Optional relative-advantage estimator

Pass `AdvantageParameters()` from `daizong_router` as the second argument to
`DaizongRouter` to learn **which model has an edge** within each prompt format.
The estimator subtracts the mean available score per training question, pools
related response formats and fits kernel residuals from embeddings, training-only
TF-IDF and text structure. `predict` returns bounded ranking scores (not calibrated
probabilities) and USD estimates. `select` multiplies the cost penalty by
`(format_count / mean_format_count) ** frequency_power`, using training counts
only. Set `frequency_power=0` for equal cost weights across formats.

`AdvantageParameters(specialist_weight=1.0)` uses character features for
short option lists and confidence-formatted answers, full-context code
statistics for patches, and intent cues for dialogues. It also shrinks local
corrections for long option lists. Values between `0` (default) and `1` blend
the general and specialized corrections without changing the USD estimates.

This estimator targets offline workloads with recurring formats. It needs
quadratic training memory in the size of the largest format group. Unseen
formats use global training averages. See the [method notes](docs/Method.md)
for the assumptions and the evaluation protocol.

### Prompt features

The default encoder is `BAAI/bge-small-en-v1.5` at Hugging Face commit
`5c38ec7c405ec4b44b94cc5a9bb96e735b38267a`. It produces normalized 384-dimensional
CLS-pooled vectors with maximum sequence length 512 on CPU. Vectors are rounded
through float16 for both fresh encoding and cache persistence, keeping the two
paths consistent. The encoder is frozen, not fine-tuned.

Each router feature row is the normalized prompt embedding concatenated with
`[log1p(characters), log1p(whitespace_words)]`. Standardization statistics come
from the training examples supplied to `fit`.

## Data contract and safety

- **Training:** `TrainingQuestion.candidates`, `.scores`, and `.costs` must
  describe the same model IDs. Every configured model needs training
  observations. Missing values are never silently replaced with zero.
- **Inference:** `RoutingQuery` contains only a prompt and eligible candidate
  IDs. The caller should not pass held-out labels, realized costs, candidate
  answers, or evaluation scores into `fit` through router inputs.
- **Availability:** predictions for ineligible models are ignored. A query
  naming a model outside the configured pool is rejected.
- **Caching:** prompt hashes are SHA-256; the cache stores digests and vectors,
  not raw prompt text. The caller remains responsible for protecting the cache
  and its own training data.
- **Determinism:** a fitted router's predictions are deterministic for the same
  inputs and embeddings. Rebuilding from fresh data can vary with the encoder
  version, dependency versions, and platform numerics.

## Limits

- DaizongRouter is a learned approximation, not an oracle. Its choices depend
  on the coverage and quality of the observed training outcomes.
- The estimator is intentionally small and CPU-friendly. It does not reason
  like a general-purpose LLM judge and may miss rare requirements.
- Capability and cost are predicted from prompt features; actual latency,
  provider failures, and output quality can differ from training observations.
- Neighbour estimates can be less reliable far from the training distribution.
- The package routes among models you configure. It does not discover models,
  manage credentials, call providers, retry failed completions, or compute
  evaluation metrics.

## Development

Run the self-contained router tests:

```bash
PYTHONPATH=router /path/to/venv/bin/python -m unittest discover -s router/tests -v
```

The implementation lives in [`daizong_router/`](daizong_router): `router.py`
owns the estimator and decision logic, `features.py` owns the frozen encoder
and embedding cache helpers. The package has no dependency on a benchmark
framework or on the DSH plugin runtime.

## Relationship to ModelRoute

DaizongRouter grows out of the decision principle used by ModelRoute: serve a
request with the cheapest model capable of completing it. The production DSH
gateway under [`packages/dsh-llm-model-route/`](../packages/dsh-llm-model-route)
uses an external judge LLM for that judgment. DaizongRouter provides a
standalone, locally trainable alternative that can be embedded in other
applications.

## Optional benchmark integration

An end-to-end LLMRouterBench Performance–Cost adapter, including dataset
splitting, fixed seeds, decision export, and coverage checks, is documented in
[`benchmark/llmrouterbench/`](../benchmark/llmrouterbench). That harness is an
optional user of DaizongRouter and is not part of this package.

## License

Apache-2.0. See the repository [`LICENSE`](../LICENSE).
