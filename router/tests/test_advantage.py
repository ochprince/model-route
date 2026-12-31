"""Regression tests for the opt-in relative-score estimator."""

import unittest

import numpy as np

from daizong_router import AdvantageParameters, DaizongRouter, RoutingQuery, TrainingQuestion


def example(text, first, second, offset=0):
    return TrainingQuestion(
        text, ("a", "b"), {"a": first + offset, "b": second + offset}, {"a": 0.01, "b": 0.1}
    )


class AdvantageTest(unittest.TestCase):
    def setUp(self):
        self.rows = [example(f"Who is person {i}?", 0.1, 0.6) for i in range(6)]
        self.rows += [example(f"<issue> fix {i}", 0.7, 0.2) for i in range(2)]
        self.embeddings = np.ones((8, 3))
        self.queries = [
            RoutingQuery("Who is new?", ("a", "b")),
            RoutingQuery("<issue> fix it", ("a", "b")),
        ]

    def fit(self, rows=None, **params):
        return DaizongRouter(("a", "b"), AdvantageParameters(**params)).fit(
            self.rows if rows is None else rows, self.embeddings
        )

    def test_families_and_candidate_mask(self):
        router = self.fit()
        scores, costs = router.predict([q.prompt for q in self.queries], self.embeddings[:2])
        self.assertEqual(router.select(self.queries, scores, costs, 0), ["b", "a"])
        self.assertEqual(router.select(self.queries, scores, costs, 20), ["a", "a"])
        only = RoutingQuery(self.queries[0].prompt, ("a",))
        self.assertEqual(router.select([only], scores[:1], costs[:1], 0), ["a"])
        np.testing.assert_allclose(costs, [[0.01, 0.1], [0.01, 0.1]])

    def test_frequency_weight_changes_selection_not_dollar_predictions(self):
        scores = np.array([[0.1, 0.2], [0.1, 0.2]])
        costs = np.array([[0.0, 0.08], [0.0, 0.08]])
        self.assertEqual(self.fit(frequency_power=1).select(self.queries, scores, costs, 1), ["a", "b"])
        self.assertEqual(self.fit(frequency_power=0).select(self.queries, scores, costs, 1), ["b", "b"])

    def test_relative_target_and_batch_independence(self):
        shifted = [example(r.prompt, r.scores["a"], r.scores["b"], i * 0.03)
                   for i, r in enumerate(self.rows)]
        original = self.fit()
        other = self.fit(shifted)
        texts = [q.prompt for q in self.queries] + ["Unseen format", "What else?"]
        full = other.predict(texts, self.embeddings[:4])
        for i, text in enumerate(texts):
            single = original.predict([text], self.embeddings[:1])
            for batch, one in zip(full, single):
                np.testing.assert_allclose(batch[i], one[0], atol=1e-12)

    def test_missing_observations_and_singleton_vocabulary(self):
        rows = self.rows.copy()
        rows[0] = TrainingQuestion("?", ("a",), {"a": 0.5}, {"a": 0.01})
        rows[-1] = TrainingQuestion("", ("a",), {"a": 0.5}, {"a": 0.01})
        router = self.fit(rows)
        scores, costs = router.predict(["?", "<issue>", "", r"\boxed{}"], self.embeddings[:4])
        self.assertTrue(np.isfinite(scores).all())
        self.assertTrue(((scores >= 0) & (scores <= 1)).all())
        np.testing.assert_allclose(costs[:, 1], 0.1)

    def test_within_family_semantic_signal(self):
        rows = [example("Identical format", *pair) for pair in [(1, 0), (0, 1)] * 4]
        embeddings = np.tile(np.eye(2), (4, 1))
        router = DaizongRouter(("a", "b"), AdvantageParameters()).fit(rows, embeddings)
        scores, _ = router.predict(["Identical format"] * 2, np.eye(2))
        np.testing.assert_array_equal(scores.argmax(axis=1), [0, 1])

    def test_specialists_preserve_costs_and_only_mix_residuals(self):
        for prefix in ("$LETTER ABCD", "Confidence: Explanation:", "$LETTER ABCDEFGHIJ",
                       "<issue>", "Scenario [Scenario ID:"):
            with self.subTest(prefix=prefix):
                rows = [
                    example(f"{prefix} {'refund' if i % 2 else 'flight'} {i}", *pair)
                    for i, pair in enumerate([(0.9, 0.1), (0.1, 0.9)] * 4)
                ]
                query = [f"{prefix} refund", f"{prefix} flight"]
                gaps = []
                for weight in (0, 0.5, 1):
                    router = self.fit(rows, specialist_weight=weight)
                    scores, costs = router.predict(query, self.embeddings[:2])
                    gaps.append(scores[:, 0] - scores[:, 1])
                    np.testing.assert_allclose(costs, [[0.01, 0.1], [0.01, 0.1]])
                    alone, _ = router.predict(query[:1], self.embeddings[:1])
                    np.testing.assert_allclose(scores[:1], alone, atol=1e-12)
                self.assertFalse(np.allclose(gaps[0], gaps[2]))
                np.testing.assert_allclose(gaps[1], (gaps[0] + gaps[2]) / 2, atol=1e-12)

    def test_patch_specialist_sees_beyond_embedding_and_prefix_limits(self):
        prefix = "<issue> adjust result </issue>" + " " * 8100
        prompts = [prefix + keyword for keyword in ("return", "abcdef")]
        rows = [example(prompts[i % 2], i % 2, 1 - i % 2) for i in range(8)]
        original, _ = self.fit(rows).predict(prompts, self.embeddings[:2])
        scores, _ = self.fit(rows, specialist_weight=1).predict(prompts, self.embeddings[:2])
        np.testing.assert_allclose(original[0], original[1])
        np.testing.assert_array_equal(scores.argmax(axis=1), [1, 0])

    def test_specialist_excludes_missing_candidate_and_handles_singletons(self):
        rows = self.rows.copy()
        rows[0] = TrainingQuestion("$LETTER", ("a",), {"a": 1.0}, {"a": 0.01})
        rows[-1] = TrainingQuestion("<issue> alone", ("b",), {"b": 0.4}, {"b": 0.1})
        router = self.fit(rows, specialist_weight=1)
        scores, costs = router.predict(["$LETTER", "<issue>"], self.embeddings[:2])
        self.assertTrue(np.isfinite(scores).all())
        np.testing.assert_allclose(costs, [[0.01, 0.1], [0.01, 0.1]])
        queries = [RoutingQuery("$LETTER", ("b",)), RoutingQuery("<issue>", ("a",))]
        self.assertEqual(router.select(queries, scores, costs, 0), ["b", "a"])

    def test_bad_input(self):
        for value in (-0.1, 1.1, np.nan):
            with self.assertRaises(ValueError):
                AdvantageParameters(specialist_weight=value)
        with self.assertRaises(ValueError):
            AdvantageParameters(score_alpha=0)
        with self.assertRaises(ValueError):
            self.fit([example("invalid", np.inf, 0)] * 8)
        with self.assertRaises(ValueError):
            self.fit().predict(["unseen"], np.ones((1, 5)))
