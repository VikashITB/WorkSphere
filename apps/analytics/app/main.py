import os
from fastapi import Depends, FastAPI, Header, HTTPException
from pydantic import BaseModel

app = FastAPI(title="WorkSphere Analytics", version="0.1.0")

def require_service_key(x_service_key: str | None = Header(default=None)) -> None:
    expected = os.getenv("SERVICE_KEY", "replace-with-a-local-service-key")
    if x_service_key != expected:
        raise HTTPException(status_code=401, detail="Invalid service key")

class ProjectHealthRequest(BaseModel):
    project_id: str
    completed_tasks: int = 0
    total_tasks: int = 0

class WorkloadRequest(BaseModel):
    project_id: str
    assignments: dict[str, int]

@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}

@app.get("/ready")
def ready() -> dict[str, str]:
    return {"status": "ready"}

@app.post("/v1/analytics/project-health", dependencies=[Depends(require_service_key)])
def project_health(payload: ProjectHealthRequest) -> dict[str, float | str]:
    ratio = payload.completed_tasks / payload.total_tasks if payload.total_tasks else 0
    return {"project_id": payload.project_id, "completion_ratio": round(ratio, 4)}

@app.post("/v1/analytics/workload", dependencies=[Depends(require_service_key)])
def workload(payload: WorkloadRequest) -> dict[str, object]:
    return {"project_id": payload.project_id, "assignments": payload.assignments, "total_assignments": sum(payload.assignments.values())}
