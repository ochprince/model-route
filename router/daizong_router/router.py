"""DaizongRouter: a trainable, offline approximation of ModelRoute's judge.

ModelRoute's production gateway asks an external language model which
capability tier can complete a request, then uses the cheapest such tier. The
benchmark workflow forbids invoking paid model APIs, so this module keeps that
decision rule and learns the judge locally from each seed's training split:

    p_m = predicted capability (score) of candidate m for the prompt
    c_m = predicted realized cost of candidate m for the prompt
    choose argmax_m (p_m - lambda * c_m) over eligible candidates m

Capability and cost are separate ridge models learned on frozen sentence
embeddings plus prompt-length features. An optional similarity-weighted
nearest-neighbour component can be blended with the ridge predictions. The
opt-in advantage estimator uses prompt-family priors and kernel residuals.
No test labels or costs enter this module.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Mapping, Sequence

import numpy as np
from sklearn.linear_model import Ridge
from sklearn.preprocessing import StandardScaler

from .advantage import AdvantageEstimator, AdvantageParameters


@dataclass(frozen=True)
class TrainingQuestion:
    """Router-native supervision for one prompt.

    Scores and realized costs are available only during training. The
    benchmark harness is responsible for constructing these from its train
    split; held-out data must never be placed here.
    """

    prompt: str
    candidates: tuple[str, ...]
    scores: Mapping[str, float]
    costs: Mapping[str, float]


@dataclass(frozen=True)
class RoutingQuery:
    """Inference input: only the prompt and the eligible model IDs."""

    prompt: str
    candidates: tuple[str, ...]


@dataclass(frozen=True)
class RouterHyperparameters:
    """Frozen before test inference; all values are recorded in the submission."""

    score_alpha: float = 10.0
    cost_alpha: float = 10.0
    knn_k: int = 160
    knn_weight: float = 0.75
    knn_temperature: float = 0.05


def _length_features(prompts: Sequence[str]) -> np.ndarray:
    rows = []
    for prompt in prompts:
        rows.append([
            math.log1p(len(prompt)),
            math.log1p(len(prompt.split())),
        ])
    return np.asarray(rows, dtype=np.float64)


class DaizongRouter:
    """Single fitted router for one seed; mutating one instance affects no other."""

    def __init__(
        self,
        model_names: Sequence[str],
        hyperparameters: RouterHyperparameters | AdvantageParameters = RouterHyperparameters(),
    ) -> None:
        self.model_names = tuple(model_names)
        if len(set(self.model_names)) != len(self.model_names) or not self.model_names:
            raise ValueError("model_names must be a non-empty unique sequence")
        self.hp = hyperparameters
        self._index = {name: index for index, name in enumerate(self.model_names)}
        self._advantage: AdvantageEstimator | None = None
        self._score_models: list[Ridge] = []
        self._cost_models: list[Ridge] = []
        self._scaler: StandardScaler | None = None
        self._train_embeddings: np.ndarray | None = None
        self._train_scores: np.ndarray | None = None
        self._train_costs: np.ndarray | None = None
        self._global_cost: np.ndarray | None = None

    def _feature_matrix(self, prompts: Sequence[str], embeddings: np.ndarray) -> np.ndarray:
        if embeddings.ndim != 2 or len(embeddings) != len(prompts):
            raise ValueError("Embedding shape does not match prompts")
        if not np.isfinite(embeddings).all():
            raise ValueError("Embeddings contain non-finite values")
        return np.concatenate([embeddings.astype(np.float64), _length_features(prompts)], axis=1)

    def fit(self, examples: Sequence[TrainingQuestion], embeddings: np.ndarray) -> "DaizongRouter":
        if not examples:
            raise ValueError("Cannot fit on an empty training split")
        if len(examples) != len(embeddings):
            raise ValueError("One embedding is required per training example")
        width = len(self.model_names)
        y_score = np.full((len(examples), width), np.nan, dtype=np.float64)
        y_cost = np.full((len(examples), width), np.nan, dtype=np.float64)
        for row, example in enumerate(examples):
            if not example.candidates or set(example.candidates) != set(example.scores) or set(example.scores) != set(example.costs):
                raise ValueError("Training candidate, score, and cost IDs differ")
            for model, score in example.scores.items():
                if not math.isfinite(score) or not math.isfinite(example.costs[model]):
                    raise ValueError("Training scores and costs must be finite")
                y_score[row, self._index[model]] = float(score)
            for model, cost in example.costs.items():
                y_cost[row, self._index[model]] = float(cost)
        if np.any(np.isnan(y_score).all(axis=0)) or np.any(np.isnan(y_cost).all(axis=0)):
            raise ValueError("At least one candidate model has no training observations")
        if np.any(y_score[np.isfinite(y_score)] < 0) or np.any(y_cost[np.isfinite(y_cost)] < 0):
            raise ValueError("Scores and costs must be non-negative")

        prompts = [example.prompt for example in examples]
        if isinstance(self.hp, AdvantageParameters):
            if embeddings.ndim != 2 or not np.isfinite(embeddings).all():
                raise ValueError("Expected a finite embedding matrix")
            self._advantage = AdvantageEstimator(prompts, embeddings, y_score, y_cost, self.hp)
            return self

        raw = self._feature_matrix(prompts, embeddings)
        scaler = StandardScaler().fit(raw)
        x = scaler.transform(raw)
        score_models: list[Ridge] = []
        cost_models: list[Ridge] = []
        for column in range(width):
            score_mask = np.isfinite(y_score[:, column])
            cost_mask = np.isfinite(y_cost[:, column])
            if int(score_mask.sum()) < 2 or int(cost_mask.sum()) < 2:
                raise ValueError(f"Candidate {self.model_names[column]} has too few observations")
            score_models.append(
                Ridge(alpha=self.hp.score_alpha).fit(x[score_mask], y_score[score_mask, column])
            )
            # log1p keeps small API costs well-conditioned; the inverse maps back to USD.
            cost_models.append(
                Ridge(alpha=self.hp.cost_alpha).fit(
                    x[cost_mask],
                    np.log1p(1000.0 * y_cost[cost_mask, column]),
                )
            )

        self._scaler = scaler
        self._score_models = score_models
        self._cost_models = cost_models
        self._train_embeddings = np.ascontiguousarray(embeddings, dtype=np.float32)
        self._train_scores = y_score
        self._train_costs = y_cost
        self._global_cost = np.nanmean(y_cost, axis=0)
        return self

    def _knn_estimates(self, embeddings: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
        assert self._train_embeddings is not None
        assert self._train_scores is not None and self._train_costs is not None
        assert self._global_cost is not None
        k = min(int(self.hp.knn_k), len(self._train_embeddings))
        if k <= 0 or self.hp.knn_weight <= 0:
            raise ValueError("kNN component is disabled")
        width = len(self.model_names)
        n_test = len(embeddings)
        est_score = np.empty((n_test, width), dtype=np.float64)
        est_cost = np.empty((n_test, width), dtype=np.float64)
        available_score = np.isfinite(self._train_scores)
        available_cost = np.isfinite(self._train_costs)
        filled_score = np.where(available_score, self._train_scores, 0.0)
        filled_cost = np.where(available_cost, self._train_costs, 0.0)
        global_score = np.nanmean(self._train_scores, axis=0)
        for start in range(0, n_test, 512):
            stop = min(start + 512, n_test)
            similarity = embeddings[start:stop] @ self._train_embeddings.T
            neighbours = np.argpartition(-similarity, kth=k - 1, axis=1)[:, :k]
            top_similarity = np.take_along_axis(similarity, neighbours, axis=1)
            logits = (top_similarity - top_similarity.max(axis=1, keepdims=True)) / self.hp.knn_temperature
            weights = np.exp(logits)
            for column in range(width):
                score_mask = available_score[neighbours, column].astype(np.float64)
                cost_mask = available_cost[neighbours, column].astype(np.float64)
                score_denom = (weights * score_mask).sum(axis=1)
                cost_denom = (weights * cost_mask).sum(axis=1)
                score_num = (weights * score_mask * filled_score[neighbours, column]).sum(axis=1)
                cost_num = (weights * cost_mask * filled_cost[neighbours, column]).sum(axis=1)
                est_score[start:stop, column] = np.where(
                    score_denom > 0, score_num / np.maximum(score_denom, 1e-301), global_score[column]
                )
                est_cost[start:stop, column] = np.where(
                    cost_denom > 0, cost_num / np.maximum(cost_denom, 1e-301), self._global_cost[column]
                )
        return est_score, est_cost

    def predict(self, prompts: Sequence[str], embeddings: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
        """Return score (relative for AdvantageParameters) and USD cost matrices."""

        if self._advantage is not None:
            if embeddings.ndim != 2 or len(embeddings) != len(prompts):
                raise ValueError("Embedding shape does not match prompts")
            return self._advantage.predict(prompts, embeddings)
        if not self._score_models or self._scaler is None:
            raise RuntimeError("fit() must be called before predict()")
        raw = self._feature_matrix(prompts, embeddings)
        x = self._scaler.transform(raw)
        ridge_score = np.column_stack(
            [model.predict(x) for model in self._score_models]
        )
        log_cost = np.column_stack([model.predict(x) for model in self._cost_models])
        ridge_score = np.clip(ridge_score, 0.0, 1.0)
        ridge_cost = np.maximum(np.expm1(np.clip(log_cost, 0.0, 20.0)) / 1000.0, 0.0)
        weight = float(self.hp.knn_weight)
        if weight > 0 and self.hp.knn_k > 0:
            if not 0.0 <= weight <= 1.0:
                raise ValueError("knn_weight must be in [0, 1]")
            knn_score, knn_cost = self._knn_estimates(embeddings)
            score = (1.0 - weight) * ridge_score + weight * knn_score
            cost = (1.0 - weight) * ridge_cost + weight * knn_cost
            return score, cost
        return ridge_score, ridge_cost

    def select(self, queries: Sequence[RoutingQuery], scores: np.ndarray, costs: np.ndarray, cost_weight: float) -> list[str]:
        """Apply DaizongRouter's cheapest-sufficient rule to learned numeric utilities.

        cost_weight is the frozen lambda for one exported configuration. The
        candidate mask is built only from the eligible model IDs on each
        RoutingQuery; predictions for ineligible IDs are ignored.
        """

        if not math.isfinite(cost_weight) or cost_weight < 0:
            raise ValueError("cost_weight must be finite and non-negative")
        if len(queries) != len(scores) or len(scores) != len(costs):
            raise ValueError("Prediction matrix shape does not match queries")
        selected: list[str] = []
        for row, query in enumerate(queries):
            candidate_indices = []
            for model in query.candidates:
                if model not in self._index:
                    raise ValueError(f"Query names a model outside the configured pool: {model}")
                candidate_indices.append(self._index[model])
            penalty = self._advantage.penalty(query.prompt) if self._advantage is not None else 1.0
            utilities = scores[row, candidate_indices] - cost_weight * penalty * costs[row, candidate_indices]
            best = int(np.argmax(utilities))
            chosen = query.candidates[best]
            if chosen not in query.candidates:
                raise AssertionError("Selected an unavailable model")
            selected.append(chosen)
        return selected
