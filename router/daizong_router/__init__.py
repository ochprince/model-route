"""DaizongRouter: the evaluated offline router.

This package is the submission object: it owns prompt features, capability
and cost prediction, and the routing decision. LLMRouterBench-specific data
loading and export live outside this package.
"""

from .advantage import AdvantageParameters
from .features import (
    DEFAULT_EMBEDDING_MODEL,
    DEFAULT_EMBEDDING_REVISION,
    embed_prompts,
    load_or_build_embeddings,
    prompt_digest,
    unique_prompts,
)
from .router import DaizongRouter, RouterHyperparameters, RoutingQuery, TrainingQuestion

__version__ = "0.1.0"

__all__ = [
    "AdvantageParameters",
    "DEFAULT_EMBEDDING_MODEL",
    "DEFAULT_EMBEDDING_REVISION",
    "DaizongRouter",
    "RouterHyperparameters",
    "RoutingQuery",
    "TrainingQuestion",
    "__version__",
    "embed_prompts",
    "load_or_build_embeddings",
    "prompt_digest",
    "unique_prompts",
]
