"""Prompt-family priors and within-family residuals for offline routing."""

from __future__ import annotations

import re
from dataclasses import dataclass
from typing import Hashable, Sequence, TypeVar

import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.kernel_ridge import KernelRidge
from sklearn.preprocessing import KernelCenterer, StandardScaler, normalize


@dataclass(frozen=True)
class AdvantageParameters:
    """Regularization for relative-score and USD residuals, plus budget policy."""

    prior_count: float = 100.0
    score_alpha: float = 36.0
    cost_alpha: float = 5.0
    frequency_power: float = 1.2
    specialist_weight: float = 0.0

    def __post_init__(self) -> None:
        values = (self.prior_count, self.score_alpha, self.cost_alpha, self.frequency_power)
        if not np.isfinite(values).all() or min(values) < 0 or min(self.score_alpha, self.cost_alpha) == 0:
            raise ValueError("Expected non-negative finite parameters and strictly positive alphas")
        if not 0 <= self.specialist_weight <= 1:
            raise ValueError("specialist_weight must be in [0, 1]")


# These are output contracts, not dataset IDs or a mapping from prompts to models.
_FORMAL = {"boxed", "choice", "many_choice", "confidence", "program"}
_SHORT_REQUEST = re.compile(r"^(name|give|specify|what|when|who|where|in which|which|how many)\b", re.I)


def _family(prompt: str) -> str:
    header = prompt[:320].lower()
    if r"\boxed{}" in header:
        return "boxed"
    if "$letter" in header:
        return "many_choice" if "abcdefgh" in header else "choice"
    if "confidence:" in header and "explanation:" in header:
        return "confidence"
    if "python program" in header and "specification" in header:
        return "program"
    if "<issue>" in header:
        return "patch"
    if "[Scenario ID:" in prompt[-80:]:
        return "dialogue"
    if "\n" not in prompt and (prompt.endswith("?") or _SHORT_REQUEST.match(prompt)):
        return "fact"
    return "open"


_TERMS = [
    re.compile(pattern) for pattern in (
        r"\b(when|date|year|month|day)\b", r"\b(who|name|whose)\b",
        r"\b(how many|number|percent)\b", r"\b(where|city|country|state)\b",
        r"\b(first|last|oldest)\b", r"\b(what|which)\b", r"\b(born|died|birth|death)\b",
        r"\b(film|actor|movie|series|season)\b", r"\b(order|refund|exchange|return)\b",
        r"\b(flight|baggage|travel)\b", r"\b(internet|mobile|phone|wifi)\b",
        r"\b\d{4}\b", r"[\u4e00-\u9fff]",
    )
]


def _structure(prompt: str) -> list[float]:
    prefix = prompt[:8000]
    body = prefix.split("\n\n", 1)[-1]
    lower = body.lower()
    return [
        np.log1p(len(prompt)), np.log1p(len(prompt.split())), np.log1p(prompt.count("\n")),
        np.log1p(len(prefix.split("</issue>", 1)[0])),
        len(prefix) / max(1, len(prefix.split())), prompt.count("\n") / max(1, len(prompt)),
        *(len(re.findall(pattern, prefix)) / max(1, len(prefix))
          for pattern in (r"\d", r"[A-Z]", r"[^a-zA-Z0-9\s]", r"[^\x00-\x7f]")),
        *(np.log1p(body.count(mark)) for mark in '\\$={*_?"`\n.,/[:'),
        *(float(marker in prefix) for marker in (
            "\nA. ", "\nB)", "class Solution", "```", "<issue>", "[start of", "Example",
            "Test resolution", "\nYou ",
        )),
        *(float(pattern.search(lower) is not None) for pattern in _TERMS),
    ]


_Key = TypeVar("_Key", bound=Hashable)


def _groups(keys: Sequence[_Key]) -> dict[_Key, list[int]]:
    groups: dict[_Key, list[int]] = {}
    for row, key in enumerate(keys):
        groups.setdefault(key, []).append(row)
    return groups


class _Residual:
    """A common observation mask lets several outputs share one factorization."""

    def __init__(self, kernel: np.ndarray, targets: np.ndarray, alpha: float):
        self.mean = targets.mean(axis=0)
        self.center = KernelCenterer()
        model = KernelRidge(alpha=alpha, kernel="precomputed").fit(
            self.center.fit_transform(kernel), targets - self.mean
        )
        # Prediction needs the dual coefficients, not the square training Gram matrix.
        self.dual = model.dual_coef_

    def predict(self, kernel: np.ndarray) -> np.ndarray:
        return self.center.transform(kernel) @ self.dual


class _LexicalKernel:
    """Train-only TF-IDF, also defined for groups with no shared tokens."""

    def __init__(self, texts: list[str], *, characters: bool = False):
        self.limit = 2200 if characters else 5000
        self.vectorizer = TfidfVectorizer(
            analyzer="char_wb" if characters else "word",
            ngram_range=(3, 4) if characters else (1, 2),
            sublinear_tf=True, min_df=2,
        )
        self.matrix = None
        seen = set()
        tokenize = self.vectorizer.build_analyzer()
        for text in texts:
            tokens = set(tokenize(text[:self.limit]))
            if not seen.isdisjoint(tokens):
                self.matrix = self.vectorizer.fit_transform(t[:self.limit] for t in texts)
                break
            seen.update(tokens)

    def similarity(self, texts: list[str] | None) -> np.ndarray | float:
        if self.matrix is None:
            return 0.0
        lhs = self.matrix if texts is None else self.vectorizer.transform(t[:self.limit] for t in texts)
        return (lhs @ self.matrix.T).toarray()


# The frozen encoder and the general structure features truncate long inputs.
# Count code morphology throughout the supplied context, without retaining it.
_PATCH_PATTERNS = tuple(re.compile(rgx) for rgx in (
    r"\b[A-Z]+[a-z]+\b", r"\b[A-Z]{2,}\b", r"\b[A-Z]\w+ [A-Z]\w+", r"\w+",
    r"\d+", r"\d{4}", r"[^\x00-\x7f]", r"[\\$]", r"\b(?:python|code|class|function)\b",
    r"\b(?:return|raise|assert|yield)\b", r"\b(?:change|update|modify|edit)\b",
    r"\b(?:not|never|cannot|must|always)\b",
))


def _patch_shape(text: str) -> np.ndarray:
    return np.log1p([
        len(text), len(text.partition("</issue>")[0]), text.count("\n"), text.count("?"),
        len(text.split()), *(len(pattern.findall(text)) for pattern in _PATCH_PATTERNS),
    ])


def _dialogue_shape(text: str) -> np.ndarray:
    lower = text.lower()
    return np.log1p([
        len(text), len(text.partition("\n")[0]), text.count("\n"),
        *(term in lower for term in (
            "change", "book", "flight", "mobile", "order", "product", "refund", "cancel",
            "agent", "transfer", "no ", "do not", "exchange", "payment", "resolution",
            "return", "order #", "however",
        )),
    ])


_EXPERT_ALPHA = {"choice": 10.0, "confidence": 18.0, "patch": 14.0, "dialogue": 32.0}


class _FamilyFit:
    def __init__(
        self, family: str, texts: list[str], vectors: np.ndarray,
        advantages: np.ndarray, costs: np.ndarray, prior: np.ndarray, hp: AdvantageParameters,
    ):
        self.vectors = vectors
        self.scaler = StandardScaler()
        self.shapes = self.scaler.fit_transform([_structure(t) for t in texts]).clip(-3, 3)
        self.words = _LexicalKernel(texts)
        self.family = family
        self.weight = hp.specialist_weight
        self.characters = None
        self.extra_shape = None
        if self.weight and family in {"choice", "confidence"}:
            self.characters = _LexicalKernel(texts, characters=True)
        if self.weight and family in {"patch", "dialogue"}:
            self.extra_shape = _patch_shape if family == "patch" else _dialogue_shape
            self.extra_scaler = StandardScaler()
            self.extra = self.extra_scaler.fit_transform([self.extra_shape(t) for t in texts]).clip(-3, 3)
        score_kernel, cost_kernel, expert_kernel = self._kernels(vectors, self.shapes, None)
        # More flexibility for heterogeneous factual and repository queries;
        # stronger pooling for highly standardized formats and open requests.
        factor = {"fact": 1 / 3, "patch": 1 / 3, "choice": 1, "dialogue": 1}.get(family, 3)
        strength = hp.prior_count if family in _FORMAL else 0.0
        self.heads = []
        masks = np.isfinite(advantages)
        for columns in _groups([mask.tobytes() for mask in masks.T]).values():
            rows = np.flatnonzero(masks[:, columns[0]])
            if not len(rows):
                continue
            obs = np.ix_(rows, columns)
            both = np.ix_(rows, rows)
            target = advantages[obs]
            score = _Residual(score_kernel[both], target, hp.score_alpha * factor)
            cost = _Residual(cost_kernel[both], costs[obs], hp.cost_alpha)
            expert = None
            if expert_kernel is not None:
                expert = _Residual(expert_kernel[both], target, _EXPERT_ALPHA[family])
            base = (len(rows) * score.mean + strength * prior[columns]) / (len(rows) + strength)
            self.heads.append((columns, rows, base, score, cost, expert))

    def _kernels(self, vectors, shapes, texts):
        semantic = vectors @ self.vectors.T
        structure = shapes @ self.shapes.T / shapes.shape[1]
        length = np.exp(-0.5 * (shapes[:, :1] - self.shapes[:, 0]) ** 2)
        local = semantic ** 4
        words = self.words.similarity(texts)
        score = semantic + local + structure + 0.25 * length + words
        expert = None
        if self.characters is not None:
            expert = semantic + semantic ** 6 + words + self.characters.similarity(texts)
        elif self.extra_shape is not None:
            extra = self.extra if texts is None else self.extra_scaler.transform(
                [self.extra_shape(t) for t in texts]
            ).clip(-3, 3)
            expert = extra @ self.extra.T / extra.shape[1]
            if self.family == "patch":
                expert += structure + semantic + semantic ** 6 + words
        return score, structure + length + local, expert

    def predict(self, texts, vectors, scores, costs):
        shapes = self.scaler.transform([_structure(t) for t in texts]).clip(-3, 3)
        sk, ck, ek = self._kernels(vectors, shapes, texts)
        for columns, rows, base, score, cost, expert in self.heads:
            residual = score.predict(sk[:, rows])
            if expert is not None:
                residual += self.weight * (expert.predict(ek[:, rows]) - residual)
            elif self.family == "many_choice":
                # Few reliable local switches among near-tied models in long option lists.
                residual *= 1 - 0.5 * self.weight
            scores[:, columns] = base + residual
            costs[:, columns] = np.clip(
                cost.mean + cost.predict(ck[:, rows]), 0.2 * cost.mean, 6 * cost.mean
            )
        return scores, costs


class AdvantageEstimator:
    def __init__(self, prompts, embeddings, scores, costs, hp: AdvantageParameters):
        vectors = normalize(embeddings.astype(np.float64))
        self.dimension = vectors.shape[1]
        advantage = scores - np.nanmean(scores, axis=1, keepdims=True)
        self.global_advantage = np.nanmean(advantage, axis=0)
        self.global_cost = np.nanmean(costs, axis=0)
        families = [_family(prompt) for prompt in prompts]
        groups = _groups(families)
        formal = advantage[[family in _FORMAL for family in families]]
        counts = np.isfinite(formal).sum(axis=0)
        prior = np.divide(
            np.nansum(formal, axis=0), counts, out=self.global_advantage.copy(), where=counts > 0
        )
        self.fits = {}
        self.penalties = {}
        for family, rows in groups.items():
            self.fits[family] = _FamilyFit(
                family, [prompts[i] for i in rows], vectors[rows],
                advantage[rows], costs[rows], prior, hp,
            )
            # Macro quality gives rare formats more value per query than frequent ones.
            self.penalties[family] = (len(rows) * len(groups) / len(prompts)) ** hp.frequency_power

    def penalty(self, prompt: str) -> float:
        return self.penalties.get(_family(prompt), 1.0)

    def predict(self, prompts, embeddings):
        if embeddings.shape[1] != self.dimension:
            raise ValueError("Embedding dimension differs from training")
        vectors = normalize(embeddings.astype(np.float64))
        scores = np.tile(self.global_advantage, (len(prompts), 1))
        costs = np.tile(self.global_cost, (len(prompts), 1))
        for family, rows in _groups([_family(t) for t in prompts]).items():
            if family not in self.fits:
                continue
            for start in range(0, len(rows), 512):
                batch = rows[start:start + 512]
                scores[batch], costs[batch] = self.fits[family].predict(
                    [prompts[i] for i in batch], vectors[batch], scores[batch], costs[batch]
                )
        # A shared offset preserves pairwise gaps; these are not success probabilities.
        scores -= scores.min(axis=1, keepdims=True)
        scores /= np.maximum(1.0, scores.max(axis=1, keepdims=True))
        return scores, costs
