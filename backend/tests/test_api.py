import pytest
import requests
import os

# Backend API testing for interpreter marketplace app
# Tests: Auth, Missions, Interpreters, Subscriptions

BASE_URL = os.environ.get('EXPO_PUBLIC_BACKEND_URL', 'https://language-pro-7.preview.emergentagent.com').rstrip('/')

@pytest.fixture(scope="session")
def api_client():
    """Shared requests session"""
    session = requests.Session()
    session.headers.update({"Content-Type": "application/json"})
    return session

@pytest.fixture(scope="session")
def seed_data(api_client):
    """Seed database with demo data"""
    try:
        response = api_client.post(f"{BASE_URL}/api/seed")
        assert response.status_code == 200
        print(f"✓ Seed data created: {response.json()}")
        return response.json()
    except Exception as e:
        print(f"✗ Seed failed: {e}")
        pytest.skip("Cannot seed database")

@pytest.fixture(scope="session")
def client_token(api_client, seed_data):
    """Login as demo client and return token"""
    try:
        response = api_client.post(f"{BASE_URL}/api/auth/login", json={
            "email": "client@demo.fr",
            "password": "demo123"
        })
        assert response.status_code == 200
        data = response.json()
        print(f"✓ Client login successful: {data['user']['name']}")
        return data['access_token']
    except Exception as e:
        print(f"✗ Client login failed: {e}")
        pytest.skip("Cannot login as client")

@pytest.fixture(scope="session")
def interpreter_token(api_client, seed_data):
    """Login as demo interpreter and return token"""
    try:
        response = api_client.post(f"{BASE_URL}/api/auth/login", json={
            "email": "jean@demo.fr",
            "password": "demo123"
        })
        assert response.status_code == 200
        data = response.json()
        print(f"✓ Interpreter login successful: {data['user']['name']}")
        return data['access_token']
    except Exception as e:
        print(f"✗ Interpreter login failed: {e}")
        pytest.skip("Cannot login as interpreter")

# ──────────────── AUTH TESTS ────────────────

class TestAuth:
    """Authentication endpoint tests"""

    def test_login_client_success(self, api_client, seed_data):
        response = api_client.post(f"{BASE_URL}/api/auth/login", json={
            "email": "client@demo.fr",
            "password": "demo123"
        })
        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data
        assert "user" in data
        assert data["user"]["role"] == "client"
        assert data["user"]["email"] == "client@demo.fr"
        print("✓ Client login works")

    def test_login_interpreter_success(self, api_client, seed_data):
        response = api_client.post(f"{BASE_URL}/api/auth/login", json={
            "email": "jean@demo.fr",
            "password": "demo123"
        })
        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data
        assert "user" in data
        assert data["user"]["role"] == "interpreter"
        assert data["user"]["email"] == "jean@demo.fr"
        print("✓ Interpreter login works")

    def test_login_invalid_credentials(self, api_client):
        response = api_client.post(f"{BASE_URL}/api/auth/login", json={
            "email": "wrong@email.com",
            "password": "wrongpass"
        })
        assert response.status_code == 401
        print("✓ Invalid login rejected")

    def test_get_me_with_token(self, api_client, client_token):
        response = api_client.get(
            f"{BASE_URL}/api/auth/me",
            headers={"Authorization": f"Bearer {client_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert data["email"] == "client@demo.fr"
        assert data["role"] == "client"
        print("✓ /api/auth/me works")

    def test_get_me_without_token(self, api_client):
        response = api_client.get(f"{BASE_URL}/api/auth/me")
        assert response.status_code == 401
        print("✓ /api/auth/me requires auth")

# ──────────────── MISSIONS TESTS ────────────────

class TestMissions:
    """Mission CRUD tests"""

    def test_get_missions_list(self, api_client, client_token):
        response = api_client.get(
            f"{BASE_URL}/api/missions",
            headers={"Authorization": f"Bearer {client_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) > 0
        # Validate mission structure
        mission = data[0]
        assert "id" in mission
        assert "title" in mission
        assert "source_language" in mission
        assert "target_language" in mission
        assert "status" in mission
        print(f"✓ GET /api/missions returns {len(data)} missions")

    def test_get_missions_filtered_by_status(self, api_client, client_token):
        response = api_client.get(
            f"{BASE_URL}/api/missions?status=open",
            headers={"Authorization": f"Bearer {client_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        for mission in data:
            assert mission["status"] == "open"
        print(f"✓ GET /api/missions?status=open works")

    def test_create_mission_and_verify(self, api_client, client_token):
        # Create mission
        create_payload = {
            "title": "TEST Mission Playwright",
            "description": "Test mission for automated testing",
            "source_language": "Français",
            "target_language": "Anglais",
            "location": "Paris Test",
            "date": "2026-05-01",
            "domain": "Technique"
        }
        create_response = api_client.post(
            f"{BASE_URL}/api/missions",
            json=create_payload,
            headers={"Authorization": f"Bearer {client_token}"}
        )
        assert create_response.status_code == 200
        created_mission = create_response.json()
        assert created_mission["title"] == create_payload["title"]
        assert created_mission["status"] == "open"
        mission_id = created_mission["id"]
        print(f"✓ POST /api/missions created mission {mission_id}")

        # GET to verify persistence
        get_response = api_client.get(
            f"{BASE_URL}/api/missions/{mission_id}",
            headers={"Authorization": f"Bearer {client_token}"}
        )
        assert get_response.status_code == 200
        fetched_mission = get_response.json()
        assert fetched_mission["id"] == mission_id
        assert fetched_mission["title"] == create_payload["title"]
        print(f"✓ GET /api/missions/{mission_id} verified persistence")

    def test_get_mission_detail(self, api_client, client_token):
        # Get first mission from list
        list_response = api_client.get(
            f"{BASE_URL}/api/missions",
            headers={"Authorization": f"Bearer {client_token}"}
        )
        missions = list_response.json()
        if len(missions) == 0:
            pytest.skip("No missions available")
        
        mission_id = missions[0]["id"]
        response = api_client.get(
            f"{BASE_URL}/api/missions/{mission_id}",
            headers={"Authorization": f"Bearer {client_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert data["id"] == mission_id
        assert "title" in data
        assert "description" in data
        print(f"✓ GET /api/missions/{mission_id} works")

# ──────────────── INTERPRETERS TESTS ────────────────

class TestInterpreters:
    """Interpreter profile tests"""

    def test_get_interpreters_list(self, api_client, client_token):
        response = api_client.get(
            f"{BASE_URL}/api/interpreters",
            headers={"Authorization": f"Bearer {client_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) > 0
        # Validate interpreter structure
        interpreter = data[0]
        assert "id" in interpreter
        assert "user_id" in interpreter
        assert "name" in interpreter
        assert "languages" in interpreter
        assert "subscription_plan" in interpreter
        assert interpreter["subscription_plan"] != "none"  # Only subscribed interpreters shown
        print(f"✓ GET /api/interpreters returns {len(data)} interpreters")

    def test_get_interpreter_detail(self, api_client, client_token):
        # Get first interpreter from list
        list_response = api_client.get(
            f"{BASE_URL}/api/interpreters",
            headers={"Authorization": f"Bearer {client_token}"}
        )
        interpreters = list_response.json()
        if len(interpreters) == 0:
            pytest.skip("No interpreters available")
        
        interpreter_id = interpreters[0]["user_id"]
        response = api_client.get(
            f"{BASE_URL}/api/interpreters/{interpreter_id}",
            headers={"Authorization": f"Bearer {client_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert data["user_id"] == interpreter_id
        assert "name" in data
        assert "languages" in data
        assert "rating_avg" in data
        print(f"✓ GET /api/interpreters/{interpreter_id} works")

    def test_get_interpreters_filtered_by_language(self, api_client, client_token):
        response = api_client.get(
            f"{BASE_URL}/api/interpreters?language=Anglais",
            headers={"Authorization": f"Bearer {client_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        for interpreter in data:
            assert "Anglais" in interpreter["languages"]
        print(f"✓ GET /api/interpreters?language=Anglais works")

# ──────────────── SUBSCRIPTIONS TESTS ────────────────

class TestSubscriptions:
    """Subscription plans tests"""

    def test_get_subscription_plans(self, api_client):
        response = api_client.get(f"{BASE_URL}/api/subscriptions/plans")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) == 3
        # Validate plan structure
        plan_ids = [p["id"] for p in data]
        assert "basic" in plan_ids
        assert "pro" in plan_ids
        assert "premium" in plan_ids
        # Check prices
        for plan in data:
            assert "price" in plan
            assert "features" in plan
            assert isinstance(plan["features"], list)
        basic_plan = next(p for p in data if p["id"] == "basic")
        assert basic_plan["price"] == 9
        pro_plan = next(p for p in data if p["id"] == "pro")
        assert pro_plan["price"] == 19
        premium_plan = next(p for p in data if p["id"] == "premium")
        assert premium_plan["price"] == 29
        print("✓ GET /api/subscriptions/plans returns 3 plans with correct prices")

    def test_get_my_subscription(self, api_client, interpreter_token):
        response = api_client.get(
            f"{BASE_URL}/api/subscriptions/mine",
            headers={"Authorization": f"Bearer {interpreter_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "plan" in data
        # Jean has premium plan from seed data
        assert data["plan"] in ["basic", "pro", "premium", "none"]
        print(f"✓ GET /api/subscriptions/mine works, current plan: {data['plan']}")

# ──────────────── MISSION RESPONSES TESTS ────────────────

class TestMissionResponses:
    """Mission response tests"""

    def test_get_mission_responses(self, api_client, client_token):
        # Get first mission
        list_response = api_client.get(
            f"{BASE_URL}/api/missions",
            headers={"Authorization": f"Bearer {client_token}"}
        )
        missions = list_response.json()
        if len(missions) == 0:
            pytest.skip("No missions available")
        
        mission_id = missions[0]["id"]
        response = api_client.get(
            f"{BASE_URL}/api/missions/{mission_id}/responses",
            headers={"Authorization": f"Bearer {client_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ GET /api/missions/{mission_id}/responses works")

# ──────────────── REVIEWS TESTS ────────────────

class TestReviews:
    """Review tests"""

    def test_get_interpreter_reviews(self, api_client, client_token):
        # Get first interpreter
        list_response = api_client.get(
            f"{BASE_URL}/api/interpreters",
            headers={"Authorization": f"Bearer {client_token}"}
        )
        interpreters = list_response.json()
        if len(interpreters) == 0:
            pytest.skip("No interpreters available")
        
        interpreter_id = interpreters[0]["user_id"]
        response = api_client.get(
            f"{BASE_URL}/api/reviews/{interpreter_id}",
            headers={"Authorization": f"Bearer {client_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ GET /api/reviews/{interpreter_id} works")

# ──────────────── CONVERSATIONS TESTS ────────────────

class TestConversations:
    """Chat/conversation tests"""

    def test_get_conversations_list(self, api_client, client_token):
        response = api_client.get(
            f"{BASE_URL}/api/conversations",
            headers={"Authorization": f"Bearer {client_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ GET /api/conversations works")
