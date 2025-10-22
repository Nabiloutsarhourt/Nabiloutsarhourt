from datetime import datetime, timedelta

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.storage import repository


@pytest.fixture(autouse=True)
def clear_repository():
    repository.clear()
    yield
    repository.clear()


@pytest.fixture()
def client():
    return TestClient(app)


def _sample_mission_payload():
    return {
        "mission_type": "interpretariat",
        "language": "arabe",
        "location": "Paris 12e",
        "scheduled_start": (datetime.utcnow() + timedelta(days=1)).isoformat(),
        "details": "Traduction audience tribunal",
        "created_by": "service-public-75",
        "service_public_contact": {
            "name": "Jean Dupont",
            "email": "jean.dupont@example.fr",
            "phone": "+33102030405",
        },
    }


def test_full_mission_workflow(client: TestClient):
    # Création par le service public
    response = client.post("/missions", json=_sample_mission_payload())
    assert response.status_code == 201
    mission = response.json()
    mission_id = mission["id"]
    assert mission["status"] == "pending"

    # Affectation par l'administrateur
    response = client.post(
        f"/missions/{mission_id}/assign",
        json={
            "interpreter_id": "interprete-1",
            "company_id": "societe-1",
            "rate_type": "horaire",
            "amount": 45.0,
            "unit": "heure",
        },
    )
    assert response.status_code == 200
    assert response.json()["status"] == "awaiting_acceptance"

    # Acceptation par l'interprète
    response = client.post(
        f"/missions/{mission_id}/interpreter-response",
        json={"accept": True, "comment": "Disponible"},
    )
    assert response.status_code == 200
    assert response.json()["status"] == "in_progress"

    # Déclaration de fin de mission
    response = client.post(
        f"/missions/{mission_id}/declare",
        json={
            "start_time": (datetime.utcnow() - timedelta(hours=3)).isoformat(),
            "end_time": datetime.utcnow().isoformat(),
            "hours_worked": 2.5,
            "notes": "Mission terminée sans incident",
            "attachments": ["requisition.pdf"],
        },
    )
    assert response.status_code == 200
    assert response.json()["status"] == "declared"

    # Validation administrateur
    response = client.post(
        f"/missions/{mission_id}/admin-validation",
        json={"approved": True, "comment": "Conforme"},
    )
    assert response.status_code == 200
    assert response.json()["status"] == "validated"

    # Contrôle financier par la société
    response = client.post(
        f"/missions/{mission_id}/financial-review",
        json={
            "amount_ht": 100.0,
            "amount_tva": 20.0,
            "amount_ttc": 120.0,
            "chorus_status": "mis_a_disposition",
            "comment": "Facturation validée",
            "reset_amounts": False,
        },
    )
    assert response.status_code == 200
    assert response.json()["status"] == "financial_review"

    # Paiement
    response = client.post(
        f"/missions/{mission_id}/payment",
        json={
            "payment_mode": "virement",
            "payment_date": datetime.utcnow().isoformat(),
            "reference": "VIR-12345",
        },
    )
    assert response.status_code == 200
    assert response.json()["status"] == "completed"

    # Statistiques
    stats = client.get("/missions/stats").json()
    assert stats["total"] == 1
    assert stats["by_status"]["completed"] == 1


def test_interpreter_refusal_returns_to_pending(client: TestClient):
    mission_id = client.post("/missions", json=_sample_mission_payload()).json()["id"]
    client.post(
        f"/missions/{mission_id}/assign",
        json={
            "interpreter_id": "interprete-2",
            "company_id": "societe-1",
            "rate_type": "forfait",
            "amount": 120.0,
            "unit": "mission",
        },
    )

    response = client.post(
        f"/missions/{mission_id}/interpreter-response",
        json={"accept": False, "comment": "Indisponible"},
    )
    data = response.json()
    assert data["status"] == "pending"
    assert data["interpreter_id"] is None


def test_admin_rejects_and_interpreter_resubmits(client: TestClient):
    mission_id = client.post("/missions", json=_sample_mission_payload()).json()["id"]
    client.post(
        f"/missions/{mission_id}/assign",
        json={
            "interpreter_id": "interprete-3",
            "company_id": "societe-2",
            "rate_type": "horaire",
            "amount": 60.0,
            "unit": "heure",
        },
    )
    client.post(
        f"/missions/{mission_id}/interpreter-response",
        json={"accept": True},
    )
    client.post(
        f"/missions/{mission_id}/declare",
        json={
            "hours_worked": 1.5,
            "notes": "Mission effectuée",
        },
    )

    response = client.post(
        f"/missions/{mission_id}/admin-validation",
        json={"approved": False, "comment": "Attestation manquante"},
    )
    assert response.status_code == 200
    assert response.json()["status"] == "needs_correction"

    # Ré-envoi par l'interprète
    response = client.post(
        f"/missions/{mission_id}/declare",
        json={
            "hours_worked": 1.5,
            "notes": "Attestation ajoutée",
            "attachments": ["attestation.pdf"],
        },
    )
    assert response.status_code == 200
    assert response.json()["status"] == "declared"
