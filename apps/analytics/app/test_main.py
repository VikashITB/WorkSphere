from fastapi.testclient import TestClient
from .main import app

client = TestClient(app)

def test_health_and_readiness() -> None:
    assert client.get("/health").json() == {"status": "ok"}
    assert client.get("/ready").json() == {"status": "ready"}

def test_project_health_requires_service_key_and_validates_payload() -> None:
    assert client.post("/v1/analytics/project-health", json={"project_id": "p"}).status_code == 401
    response = client.post("/v1/analytics/project-health", headers={"X-Service-Key": "replace-with-a-local-service-key"}, json={"project_id": "p", "completed_tasks": 2, "total_tasks": 4})
    assert response.status_code == 200
    assert response.json()["completion_ratio"] == 0.5

def test_workload_rejects_invalid_payload() -> None:
    response = client.post("/v1/analytics/workload", headers={"X-Service-Key": "replace-with-a-local-service-key"}, json={"project_id": "p"})
    assert response.status_code == 422
