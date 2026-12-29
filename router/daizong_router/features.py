"""Frozen text-embedding features for DaizongRouter."""

from __future__ import annotations

import hashlib
import json
import time
from pathlib import Path
from typing import Iterable, Mapping, Sequence

import numpy as np

DEFAULT_EMBEDDING_MODEL = "BAAI/bge-small-en-v1.5"
# commit pin returned by https://huggingface.co/api/models/BAAI/bge-small-en-v1.5
DEFAULT_EMBEDDING_REVISION = "5c38ec7c405ec4b44b94cc5a9bb96e735b38267a"


def prompt_digest(text: str) -> str:
    """Stable content address; the cache stores no prompt text."""

    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def unique_prompts(prompts: Iterable[str]) -> dict[str, str]:
    """Map digest -> prompt, sorted by digest for deterministic batching."""

    by_digest: dict[str, str] = {}
    for value in prompts:
        prompt = str(value)
        by_digest.setdefault(prompt_digest(prompt), prompt)
    return dict(sorted(by_digest.items()))


def load_or_build_embeddings(
    prompts: Iterable[str],
    cache_path: Path,
    model_name: str = DEFAULT_EMBEDDING_MODEL,
    revision: str = DEFAULT_EMBEDDING_REVISION,
    *,
    device: str | None = None,
    batch_size: int = 32,
    max_length: int = 512,
) -> tuple[dict[str, int], np.ndarray]:
    """Return a digest -> row map and an L2-normalized float32 matrix.

    A cache records only SHA-256 digests and vectors, never raw prompts. It is
    reused only when it covers exactly the supplied prompts.
    """

    prompt_map = unique_prompts(prompts)
    wanted = set(prompt_map)
    cache_path = Path(cache_path)
    meta_path = cache_path.with_suffix(cache_path.suffix + ".json")
    if cache_path.exists() and meta_path.exists():
        meta = json.loads(meta_path.read_text(encoding="utf-8"))
        if (
            meta.get("model") == model_name
            and meta.get("revision") == revision
            and meta.get("count") == len(prompt_map)
        ):
            data = np.load(cache_path, allow_pickle=False)
            hashes = [str(value) for value in data["hashes"].tolist()]
            if set(hashes) == wanted and len(hashes) == len(prompt_map):
                vectors = np.asarray(data["embeddings"], dtype=np.float32)
                return {digest: row for row, digest in enumerate(hashes)}, vectors

    from sentence_transformers import SentenceTransformer

    # CPU is the portable default: PyTorch MPS 2.16 stalled during this run's
    # CPU copy-back on macOS 26. A caller may opt into another device explicitly.
    selected_device = device or "cpu"
    model = SentenceTransformer(model_name, revision=revision, device=selected_device)
    model.max_seq_length = min(int(max_length), int(model.max_seq_length))
    hashes = list(prompt_map)
    started = time.time()
    vectors = model.encode(
        [prompt_map[digest] for digest in hashes],
        batch_size=batch_size,
        show_progress_bar=True,
        convert_to_numpy=True,
        normalize_embeddings=True,
    )
    vectors = np.asarray(vectors, dtype=np.float32)
    norms = np.linalg.norm(vectors, axis=1, keepdims=True)
    vectors = vectors / np.maximum(norms, 1e-12)
    # Use the persisted float16 representation for the current run as well as
    # later cache loads. This keeps fresh-encode and cached inference bitwise
    # consistent instead of letting float32 accumulation noise flip near ties.
    stored_vectors = vectors.astype(np.float16)

    cache_path.parent.mkdir(parents=True, exist_ok=True)
    np.savez_compressed(
        cache_path,
        hashes=np.asarray(hashes, dtype="U64"),
        embeddings=stored_vectors,
    )
    meta_path.write_text(
        json.dumps(
            {
                "model": model_name,
                "revision": revision,
                "device": selected_device,
                "max_seq_length": model.max_seq_length,
                "count": len(hashes),
                "dimension": int(vectors.shape[1]),
                "encode_seconds": round(time.time() - started, 2),
            },
            indent=2,
        )
        + "\n",
        encoding="utf-8",
    )
    return (
        {digest: row for row, digest in enumerate(hashes)},
        stored_vectors.astype(np.float32),
    )


def embed_prompts(prompts: Sequence[str], digest_to_row: Mapping[str, int], vectors: np.ndarray) -> np.ndarray:
    """Select rows by prompt digest; never reads labels or outputs."""

    rows = [digest_to_row[prompt_digest(prompt)] for prompt in prompts]
    return np.ascontiguousarray(vectors[rows], dtype=np.float32)
