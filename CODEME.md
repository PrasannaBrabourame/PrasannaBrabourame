from dataclasses import dataclass
from typing import Tuple


class Meta(type):
    def __new__(cls, name, bases, attrs):
        new_cls = super().__new__(cls, name, bases, attrs)
        return dataclass(unsafe_hash=True, frozen=True)(new_cls)


class Bio(metaclass=Meta):
    name        : str = "Prasanna Brabourame"
    designation : str = "AI Implementation Strategist / Forward Deployed AI Specialist"
    company     : str = "NCS AI Central"
    base        : str = "Singapore"
    blog        : str = "https://prasannabrabourame.medium.com/"
    notes       : str = "https://prasannabrabourame.github.io/learning-guide/"


class Agents(metaclass=Meta):
    models      : Tuple[str, ...] = ("Claude", "Gemini")
    runtime     : Tuple[str, ...] = ("Vertex AI Agent Engine", "Model Context Protocol", "Cloud Run")
    retrieval   : Tuple[str, ...] = ("Vertex AI Search", "BigQuery", "Firestore")
    # the part that is actually load-bearing
    backstops   : Tuple[str, ...] = ("deterministic fallbacks", "rules engines", "guardrails",
                                     "PII redaction", "audit trails", "human-in-the-loop")


class Stack(metaclass=Meta):
    languages   : Tuple[str, ...] = ("Python", "TypeScript", "Node", "Go", "C#")
    frameworks  : Tuple[str, ...] = ("FastAPI", "React")
    databases   : Tuple[str, ...] = ("PostgreSQL", "MySQL", "MongoDB", "Redis", "Elasticsearch")
    cloud       : Tuple[str, ...] = ("GCP", "AWS", "Azure")
    misc        : Tuple[str, ...] = ("Docker", "Terraform")


class Social(metaclass=Meta):
    linkedin    : str = "prasannabrabourame"
    twitter     : str = "prasannabrabour"
    github      : str = "PrasannaBrabourame"
    medium      : str = "prasannabrabourame"
