"""Smoke test: split, model mapping, and strict training/prediction separation."""

from baselines.schema import BaselineRecord

from modelroute_bench.adaptor import (
    adapt,
    group_questions,
    make_prediction_queries,
    make_training_examples,
)


class FixtureLoader:
    filters = {
        "datasets": ["toy"],
        "models": ["cheap", "strong"],
    }

    def split_by_dataset_then_prompt(self, records, train_ratio, random_seed, ood_datasets):
        n_train = int(len(records) // 2 * train_ratio)
        order = sorted({r.record_index for r in records})
        train_ids = set(order[:n_train])
        return (
            [r for r in records if r.record_index in train_ids],
            [r for r in records if r.record_index not in train_ids],
        )


def record(index: int, model: str) -> BaselineRecord:
    return BaselineRecord(
        dataset_id="toy",
        split="test",
        model_name=model,
        record_index=index,
        origin_query=f"question {index}",
        prompt=f"question {index}",
        prediction="",
        raw_output="",
        ground_truth="",
        score=1.0 if model == "strong" else 0.25,
        prompt_tokens=10,
        completion_tokens=5,
        cost=0.01 if model == "strong" else 0.001,
    )


records = [record(index, model) for index in range(8) for model in ("cheap", "strong")]
loader = FixtureLoader()
train_groups, test_groups = adapt(loader, records, seed=42)
group_questions(records)
training = make_training_examples(loader, train_groups)
queries = make_prediction_queries(loader, test_groups)

assert training and queries
assert all(set(item.costs) == set(item.scores) == set(item.candidates) for item in training)
assert all(not hasattr(query, "scores") and not hasattr(query, "costs") for query in queries)
assert all("strong" in query.candidates for query in queries)
assert all(item.candidates == ("cheap", "strong") for item in training)

# The official release has two indices whose prompt variants have disjoint
# model sets. Different prompt hashes must form distinct groups; the integer
# original index is not renumbered or silently merged.
conflict_records = [
    record(103, "strong"),
    BaselineRecord(
        **{**record(103, "cheap").__dict__, "prompt": "a different prompt for index 103"},
    ),
]
conflict_groups = group_questions(conflict_records)
assert len(conflict_groups) == 2
assert {key[2] for key in conflict_groups} == {103}
assert all(len(by_model) == 1 for by_model in conflict_groups.values())

try:
    adapt(loader, records, seed=42, train_ratio=1.0)
except ValueError:
    pass
else:
    raise AssertionError("empty test split must be rejected")

print("adaptor smoke: pass")
