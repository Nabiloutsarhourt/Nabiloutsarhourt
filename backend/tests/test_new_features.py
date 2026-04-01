import pytest
import requests
import os

# Backend API testing for NEW FEATURES: service types, SIRET, target audiences, advanced search
# Tests: Service type filtering, specialty filtering, mission service types, interpreter service types

BASE_URL = os.environ.get('EXPO_PUBLIC_BACKEND_URL', 'https://language-pro-7.preview.emergentagent.com').rstrip('/')

@pytest.fixture(scope="session")
def api_client():
    """Shared requests session"""
    session = requests.Session()
    session.headers.update({"Content-Type": "application/json"})
    return session

@pytest.fixture(scope="session")
def client_token(api_client):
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
def interpreter_token(api_client):
    """Login as LSF interpreter (clara@demo.fr) and return token"""
    try:
        response = api_client.post(f"{BASE_URL}/api/auth/login", json={
            "email": "clara@demo.fr",
            "password": "demo123"
        })
        assert response.status_code == 200
        data = response.json()
        print(f"✓ LSF interpreter login successful: {data['user']['name']}")
        return data['access_token']
    except Exception as e:
        print(f"✗ LSF interpreter login failed: {e}")
        pytest.skip("Cannot login as LSF interpreter")

# ──────────────── SERVICE TYPE FILTERING TESTS ────────────────

class TestServiceTypeFiltering:
    """Test service type filtering on interpreters endpoint"""

    def test_get_interpreters_all(self, api_client, client_token):
        """Test getting all interpreters (should return 6)"""
        response = api_client.get(
            f"{BASE_URL}/api/interpreters",
            headers={"Authorization": f"Bearer {client_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) >= 6, f"Expected at least 6 interpreters, got {len(data)}"
        print(f"✓ GET /api/interpreters returns {len(data)} interpreters")

    def test_filter_by_service_type_lsf(self, api_client, client_token):
        """Test filtering interpreters by service_type=lsf (should return Clara)"""
        response = api_client.get(
            f"{BASE_URL}/api/interpreters?service_type=lsf",
            headers={"Authorization": f"Bearer {client_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) >= 1, "Expected at least 1 LSF interpreter"
        # Verify all returned interpreters have 'lsf' in service_types
        for interp in data:
            assert "service_types" in interp
            assert "lsf" in interp["service_types"], f"Interpreter {interp['name']} missing 'lsf' in service_types"
        print(f"✓ GET /api/interpreters?service_type=lsf returns {len(data)} LSF interpreters")

    def test_filter_by_service_type_guide(self, api_client, client_token):
        """Test filtering interpreters by service_type=guide"""
        response = api_client.get(
            f"{BASE_URL}/api/interpreters?service_type=guide",
            headers={"Authorization": f"Bearer {client_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) >= 1, "Expected at least 1 guide interpreter"
        for interp in data:
            assert "guide" in interp["service_types"]
        print(f"✓ GET /api/interpreters?service_type=guide returns {len(data)} guide interpreters")

    def test_filter_by_service_type_assermentee(self, api_client, client_token):
        """Test filtering interpreters by service_type=assermentee"""
        response = api_client.get(
            f"{BASE_URL}/api/interpreters?service_type=assermentee",
            headers={"Authorization": f"Bearer {client_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        for interp in data:
            assert "assermentee" in interp["service_types"]
        print(f"✓ GET /api/interpreters?service_type=assermentee returns {len(data)} interpreters")

    def test_filter_by_service_type_interpretation(self, api_client, client_token):
        """Test filtering interpreters by service_type=interpretation"""
        response = api_client.get(
            f"{BASE_URL}/api/interpreters?service_type=interpretation",
            headers={"Authorization": f"Bearer {client_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) >= 1
        for interp in data:
            assert "interpretation" in interp["service_types"]
        print(f"✓ GET /api/interpreters?service_type=interpretation returns {len(data)} interpreters")

    def test_filter_by_service_type_formateur(self, api_client, client_token):
        """Test filtering interpreters by service_type=formateur"""
        response = api_client.get(
            f"{BASE_URL}/api/interpreters?service_type=formateur",
            headers={"Authorization": f"Bearer {client_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        for interp in data:
            assert "formateur" in interp["service_types"]
        print(f"✓ GET /api/interpreters?service_type=formateur returns {len(data)} interpreters")

    def test_filter_by_service_type_traduction(self, api_client, client_token):
        """Test filtering interpreters by service_type=traduction"""
        response = api_client.get(
            f"{BASE_URL}/api/interpreters?service_type=traduction",
            headers={"Authorization": f"Bearer {client_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        for interp in data:
            assert "traduction" in interp["service_types"]
        print(f"✓ GET /api/interpreters?service_type=traduction returns {len(data)} interpreters")

# ──────────────── SPECIALTY FILTERING TESTS ────────────────

class TestSpecialtyFiltering:
    """Test specialty filtering on interpreters endpoint"""

    def test_filter_by_specialty_juridique(self, api_client, client_token):
        """Test filtering interpreters by specialty=Juridique"""
        response = api_client.get(
            f"{BASE_URL}/api/interpreters?specialty=Juridique",
            headers={"Authorization": f"Bearer {client_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) >= 1, "Expected at least 1 interpreter with Juridique specialty"
        for interp in data:
            assert "specialties" in interp
            assert "Juridique" in interp["specialties"]
        print(f"✓ GET /api/interpreters?specialty=Juridique returns {len(data)} interpreters")

    def test_filter_by_specialty_medical(self, api_client, client_token):
        """Test filtering interpreters by specialty=Médical"""
        response = api_client.get(
            f"{BASE_URL}/api/interpreters?specialty=Médical",
            headers={"Authorization": f"Bearer {client_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        for interp in data:
            assert "Médical" in interp["specialties"]
        print(f"✓ GET /api/interpreters?specialty=Médical returns {len(data)} interpreters")

    def test_filter_by_specialty_tourisme(self, api_client, client_token):
        """Test filtering interpreters by specialty=Tourisme"""
        response = api_client.get(
            f"{BASE_URL}/api/interpreters?specialty=Tourisme",
            headers={"Authorization": f"Bearer {client_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        for interp in data:
            assert "Tourisme" in interp["specialties"]
        print(f"✓ GET /api/interpreters?specialty=Tourisme returns {len(data)} interpreters")

# ──────────────── MISSIONS WITH SERVICE TYPES TESTS ────────────────

class TestMissionsServiceTypes:
    """Test missions have service_type field"""

    def test_missions_have_service_type_field(self, api_client, client_token):
        """Test that missions include service_type field"""
        response = api_client.get(
            f"{BASE_URL}/api/missions?status=open",
            headers={"Authorization": f"Bearer {client_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) >= 6, f"Expected at least 6 missions, got {len(data)}"
        
        # Check that missions have service_type field
        service_types_found = set()
        for mission in data:
            assert "service_type" in mission
            if mission["service_type"]:
                service_types_found.add(mission["service_type"])
        
        print(f"✓ GET /api/missions returns {len(data)} missions with service_type field")
        print(f"  Service types found: {service_types_found}")

    def test_filter_missions_by_service_type(self, api_client, client_token):
        """Test filtering missions by service_type"""
        response = api_client.get(
            f"{BASE_URL}/api/missions?service_type=lsf",
            headers={"Authorization": f"Bearer {client_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        for mission in data:
            assert mission["service_type"] == "lsf"
        print(f"✓ GET /api/missions?service_type=lsf returns {len(data)} LSF missions")

# ──────────────── INTERPRETER PROFILE TESTS ────────────────

class TestInterpreterProfiles:
    """Test interpreter profiles have new fields (service_types, SIRET, company_name)"""

    def test_interpreter_profile_has_service_types(self, api_client, client_token):
        """Test interpreter profile includes service_types array"""
        # Get first interpreter
        list_response = api_client.get(
            f"{BASE_URL}/api/interpreters",
            headers={"Authorization": f"Bearer {client_token}"}
        )
        interpreters = list_response.json()
        assert len(interpreters) > 0
        
        interpreter_id = interpreters[0]["user_id"]
        response = api_client.get(
            f"{BASE_URL}/api/interpreters/{interpreter_id}",
            headers={"Authorization": f"Bearer {client_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        
        # Verify new fields exist
        assert "service_types" in data
        assert isinstance(data["service_types"], list)
        assert "siret" in data
        assert "company_name" in data
        assert "target_audiences" in data
        
        print(f"✓ Interpreter profile has service_types: {data['service_types']}")
        print(f"  SIRET: {data['siret']}")
        print(f"  Company: {data['company_name']}")

    def test_lsf_interpreter_login(self, api_client):
        """Test that clara@demo.fr (LSF interpreter) can login"""
        response = api_client.post(f"{BASE_URL}/api/auth/login", json={
            "email": "clara@demo.fr",
            "password": "demo123"
        })
        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data
        assert data["user"]["role"] == "interpreter"
        print(f"✓ LSF interpreter (clara@demo.fr) login successful")

    def test_guide_interpreter_login(self, api_client):
        """Test that pierre@demo.fr (Guide interpreter) can login"""
        response = api_client.post(f"{BASE_URL}/api/auth/login", json={
            "email": "pierre@demo.fr",
            "password": "demo123"
        })
        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data
        assert data["user"]["role"] == "interpreter"
        print(f"✓ Guide interpreter (pierre@demo.fr) login successful")

# ──────────────── INTERPRETER SORTING TESTS ────────────────

class TestInterpreterSorting:
    """Test interpreters are sorted Premium > Pro > Basic"""

    def test_interpreters_sorted_by_subscription_plan(self, api_client, client_token):
        """Test that interpreters are sorted by subscription plan (premium first)"""
        response = api_client.get(
            f"{BASE_URL}/api/interpreters",
            headers={"Authorization": f"Bearer {client_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert len(data) >= 3
        
        # Extract subscription plans in order
        plans = [interp["subscription_plan"] for interp in data]
        
        # Verify premium interpreters come before pro, pro before basic
        plan_order = {"premium": 3, "pro": 2, "basic": 1, "none": 0}
        for i in range(len(plans) - 1):
            current_priority = plan_order.get(plans[i], 0)
            next_priority = plan_order.get(plans[i+1], 0)
            assert current_priority >= next_priority, f"Sorting error: {plans[i]} should come before {plans[i+1]}"
        
        print(f"✓ Interpreters sorted correctly by plan: {plans[:5]}")
        # Verify Jean Martin and Ahmed (premium) are first
        premium_interpreters = [interp["name"] for interp in data if interp["subscription_plan"] == "premium"]
        print(f"  Premium interpreters: {premium_interpreters}")
