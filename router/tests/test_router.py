"""DaizongRouter-owned tests; no LLMRouterBench package is imported here."""

import unittest

import numpy as np

from daizong_router import (
    DaizongRouter,
    RouterHyperparameters,
    RoutingQuery,
    TrainingQuestion,
    prompt_digest,
    unique_prompts,
)


class DaizongRouterTest(unittest.TestCase):
    def setUp(self):
        rng = np.random.default_rng(7)
        examples = []
        embeddings = []
        prompts = []
        for index in range(120):
            hard = index >= 60
            base = np.array([0.0, 1.0] if hard else [1.0, 0.0])
            vector = base + 0.02 * rng.standard_normal(2)
            vector = vector / np.linalg.norm(vector)
            prompt = f"prompt {index}"
            prompts.append(prompt)
            embeddings.append(vector)
            examples.append(
                TrainingQuestion(
                    prompt=prompt,
                    candidates=("cheap", "strong"),
                    scores={"cheap": 0.0 if hard else 1.0, "strong": 1.0},
                    costs={"cheap": 0.001, "strong": 0.02},
                )
            )
        self.examples = examples
        self.embeddings = np.asarray(embeddings, dtype=np.float32)
        self.router = DaizongRouter(
            ("cheap", "strong"),
            RouterHyperparameters(
                score_alpha=1.0,
                cost_alpha=1.0,
                knn_k=20,
                knn_weight=0.75,
                knn_temperature=0.05,
            ),
        ).fit(examples, self.embeddings)
        self.easy = RoutingQuery("unseen easy", ("cheap", "strong"))
        self.hard = RoutingQuery("unseen hard", ("cheap", "strong"))
        self.query_embeddings = np.asarray([[1.0, 0.0], [0.0, 1.0]], dtype=np.float32)
        self.scores, self.costs = self.router.predict(
            [self.easy.prompt, self.hard.prompt], self.query_embeddings
        )

    def test_predict_returns_bounded_finite_matrices(self):
        self.assertEqual(self.scores.shape, (2, 2))
        self.assertEqual(self.costs.shape, (2, 2))
        self.assertTrue(np.isfinite(self.scores).all())
        self.assertTrue(np.isfinite(self.costs).all())
        self.assertTrue(((self.scores >= 0.0) & (self.scores <= 1.0)).all())
        self.assertTrue((self.costs >= 0.0).all())

    def test_capability_and_cost_penalty_change_selection(self):
        accuracy_first = self.router.select(
            [self.easy, self.hard], self.scores, self.costs, cost_weight=0.0
        )
        cost_first = self.router.select(
            [self.easy, self.hard], self.scores, self.costs, cost_weight=100.0
        )
        self.assertEqual(accuracy_first, ["strong", "strong"])
        self.assertEqual(cost_first, ["cheap", "cheap"])

    def test_selection_is_restricted_to_eligible_models(self):
        strong_only = RoutingQuery("unseen hard", ("strong",))
        selected = self.router.select(
            [strong_only], self.scores[1:2], self.costs[1:2], cost_weight=1000.0
        )
        self.assertEqual(selected, ["strong"])

    def test_unknown_candidate_is_rejected(self):
        with self.assertRaises(ValueError):
            self.router.select(
                [RoutingQuery("unseen", ("unknown-model",))],
                self.scores[:1],
                self.costs[:1],
                cost_weight=0.0,
            )

    def test_instances_keep_independent_fits(self):
        before = self.router.predict(
            [self.easy.prompt, self.hard.prompt], self.query_embeddings
        )
        other = DaizongRouter(
            ("cheap", "strong"),
            RouterHyperparameters(knn_k=5, knn_weight=0.0),
        ).fit(self.examples[:30], self.embeddings[:30])
        other.predict([self.easy.prompt], self.query_embeddings[:1])
        after = self.router.predict(
            [self.easy.prompt, self.hard.prompt], self.query_embeddings
        )
        for left, right in zip(before, after):
            np.testing.assert_array_equal(left, right)

    def test_prompt_helpers_are_content_addressed(self):
        self.assertEqual(prompt_digest("same"), prompt_digest("same"))
        self.assertNotEqual(prompt_digest("same"), prompt_digest("different"))
        self.assertEqual(len(unique_prompts(["b", "a", "b"])), 2)


if __name__ == "__main__":
    unittest.main()
