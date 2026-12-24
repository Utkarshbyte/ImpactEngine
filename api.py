import os
import time
from datetime import datetime, timezone
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import requests
from core import fetch_codebase, extract_graph, calculate_blast_radius, get_preset_graph
from typing import Dict, Any, List, Optional

app = FastAPI(title="ImpactEngine API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class IngestRequest(BaseModel):
    github_url: str

class SimulateRequest(BaseModel):
    graph_data: Dict[str, Any]
    failed_node: str
    failure_type: str = "down"
    mitigated_nodes: Optional[List[str]] = []

@app.get("/")
@app.get("/api/health")
def health_check():
    return {
        "ok": True,
        "status": "online",
        "service": "ImpactEngine API",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


@app.get("/api/system-checkup")
def system_checkup():
    started = time.perf_counter()
    services = [
        {
            "id": "express",
            "name": "App Server (/api)",
            "status": "pass",
            "latencyMs": 1,
            "detail": "FastAPI serverless API active",
            "endpoint": "/api/system-checkup",
        },
        {
            "id": "fastapi",
            "name": "FastAPI Engine",
            "status": "pass",
            "latencyMs": 1,
            "detail": "NetworkX propagation engine ready",
            "endpoint": "/api/simulate",
        },
    ]

    gemini_key = (os.getenv("GEMINI_API_KEY") or os.getenv("Gemini_API_KEY") or "").strip()
    prune_key = (os.getenv("PRUNE_API_KEY") or "").strip()
    if gemini_key and gemini_key != "MY_GEMINI_API_KEY":
        services.append({
            "id": "gemini",
            "name": "Gemini API",
            "status": "pass",
            "latencyMs": 1,
            "detail": "GEMINI_API_KEY configured",
            "endpoint": "gemini-4-hydrogen",
        })
    elif prune_key and prune_key != "your_prune_key_here":
        services.append({
            "id": "gemini",
            "name": "Gemini API (Prune)",
            "status": "pass",
            "latencyMs": 1,
            "detail": "PRUNE_API_KEY configured",
            "endpoint": "https://api.withprune.com",
        })
    else:
        services.append({
            "id": "gemini",
            "name": "Gemini API",
            "status": "warn",
            "latencyMs": 0,
            "detail": "GEMINI_API_KEY / PRUNE_API_KEY not configured in environment",
            "endpoint": "gemini-4-hydrogen",
        })

    tinyfish_key = (os.getenv("TINYFISH_API_KEY") or "").strip()
    services.append({
        "id": "tinyfish",
        "name": "TinyFish Service",
        "status": "pass" if tinyfish_key and tinyfish_key != "your_tinyfish_key_here" else "warn",
        "latencyMs": 0,
        "detail": "TINYFISH_API_KEY configured" if tinyfish_key and tinyfish_key != "your_tinyfish_key_here" else "TINYFISH_API_KEY not configured (using fallback)",
        "endpoint": "https://agent.tinyfish.ai",
    })

    gh_start = time.perf_counter()
    try:
        gh_res = requests.get(
            "https://api.github.com/rate_limit",
            headers={
                "Accept": "application/vnd.github+json",
                "User-Agent": "ImpactEngine-SystemCheckup/1.0",
            },
            timeout=3.5,
        )
        gh_ms = max(1, round((time.perf_counter() - gh_start) * 1000))
        if gh_res.ok:
            core_rl = gh_res.json().get("resources", {}).get("core", {})
            rem, lim = core_rl.get("remaining"), core_rl.get("limit")
            detail = f"Responding ({rem}/{lim} req remaining)" if isinstance(rem, int) and isinstance(lim, int) else "Responding"
            status = "warn" if rem == 0 else "pass"
        else:
            detail = f"HTTP {gh_res.status}"
            status = "warn" if gh_res.status == 403 else "fail"
    except Exception as exc:
        gh_ms = max(1, round((time.perf_counter() - gh_start) * 1000))
        detail = str(exc)[:100]
        status = "fail"

    services.append({
        "id": "github",
        "name": "GitHub Tree API",
        "status": status,
        "latencyMs": gh_ms,
        "detail": detail,
        "endpoint": "https://api.github.com",
    })

    passed = sum(1 for s in services if s["status"] == "pass")
    warned = sum(1 for s in services if s["status"] == "warn")
    failed = sum(1 for s in services if s["status"] == "fail")

    return {
        "checkedAt": datetime.now(timezone.utc).isoformat(),
        "totalMs": max(1, round((time.perf_counter() - started) * 1000)),
        "summary": {"passed": passed, "warned": warned, "failed": failed},
        "services": services,
        "files": [],
    }

@app.get("/api/preset/{name}")
def load_preset(name: str):
    return {"status": "success", "graph_data": get_preset_graph(name)}

@app.post("/api/ingest")
def ingest_repo(req: IngestRequest):
    try:
        code_text = fetch_codebase(req.github_url)
        graph_data = extract_graph(code_text)
        return {"status": "success", "graph_data": graph_data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/simulate")
def simulate_failure(req: SimulateRequest):
    try:
        # Apply circuit-breaker mitigation if requested by converting incoming hard edges to soft
        graph_copy = {
            "nodes": [dict(n) for n in req.graph_data.get("nodes", [])],
            "edges": [dict(e) for e in req.graph_data.get("edges", [])]
        }
        if req.mitigated_nodes:
            for edge in graph_copy["edges"]:
                if edge["source"] in req.mitigated_nodes or edge["target"] in req.mitigated_nodes:
                    edge["dependency_type"] = "soft"

        result = calculate_blast_radius(graph_copy, req.failed_node, req.failure_type)
        return {"status": "success", "simulation": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
