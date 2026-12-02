"""
API endpoint tests for HealthTrack.
"""
import time
from datetime import datetime


def create_test_user(client, username="testuser", email="test@example.com", password="FAKE_TEST_VALUE"):
    """Helper function to create a test user and return auth token."""
    user_data = {
        "email": email,
        "username": username,
        "full_name": "Test User",
        "password": password
    }
    response = client.post("/api/auth/register", json=user_data)
    assert response.status_code == 201
    
    # Login to get token
    login_data = {"username": username, "password": password}
    response = client.post("/api/auth/login", data=login_data)
    assert response.status_code == 200
    token = response.json()["access_token"]
    return token


def test_health_endpoint(client):
    """Test health check endpoint."""
    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert "status" in data
    assert "database" in data


def test_user_registration(client):
    """Test user registration."""
    user_data = {
        "email": "newuser@example.com",
        "username": "newuser",
        "full_name": "New User",
        "password": "password123"
    }
    response = client.post("/api/auth/register", json=user_data)
    assert response.status_code == 201
    data = response.json()
    assert data["email"] == "newuser@example.com"
    assert data["username"] == "newuser"
    assert "patient_id" in data
    assert data["patient_id"].startswith("PAT")


def test_user_login(client):
    """Test user login."""
    # First register
    token = create_test_user(client, "loginuser", "login@example.com")
    assert token is not None
    assert isinstance(token, str)


def test_create_symptom_success(client):
    """Test successful symptom creation with authentication."""
    token = create_test_user(client, "symptomuser1", "symptom1@example.com")
    headers = {"Authorization": f"Bearer {token}"}
    
    symptom_data = {
        "symptom_description": "Headache",
        "severity": 7
    }
    response = client.post("/api/symptoms", json=symptom_data, headers=headers)
    assert response.status_code == 201
    data = response.json()
    assert "patient_id" in data
    assert data["symptom_description"] == "Headache"
    assert data["severity"] == 7
    assert "id" in data
    assert "timestamp" in data


def test_create_symptom_unauthorized(client):
    """Test symptom creation fails without authentication."""
    symptom_data = {
        "symptom_description": "Headache",
        "severity": 5
    }
    response = client.post("/api/symptoms", json=symptom_data)
    assert response.status_code == 401


def test_create_symptom_empty_description(client):
    """Test symptom creation fails with empty description."""
    token = create_test_user(client, "emptyuser", "empty@example.com")
    headers = {"Authorization": f"Bearer {token}"}
    
    symptom_data = {"symptom_description": "", "severity": 5}
    response = client.post("/api/symptoms", json=symptom_data, headers=headers)
    assert response.status_code == 422


def test_create_symptom_whitespace_description(client):
    """Test symptom creation fails with whitespace-only description."""
    token = create_test_user(client, "whitespaceuser", "whitespace@example.com")
    headers = {"Authorization": f"Bearer {token}"}
    
    symptom_data = {"symptom_description": "   ", "severity": 5}
    response = client.post("/api/symptoms", json=symptom_data, headers=headers)
    assert response.status_code == 422


def test_create_symptom_missing_description(client):
    """Test symptom creation fails without description."""
    token = create_test_user(client, "missingdesc", "missingdesc@example.com")
    headers = {"Authorization": f"Bearer {token}"}
    
    symptom_data = {"severity": 5}
    response = client.post("/api/symptoms", json=symptom_data, headers=headers)
    assert response.status_code == 422


def test_create_symptom_severity_below_range(client):
    """Test symptom creation fails with severity < 1."""
    token = create_test_user(client, "belowrange", "below@example.com")
    headers = {"Authorization": f"Bearer {token}"}
    
    symptom_data = {"symptom_description": "Headache", "severity": 0}
    response = client.post("/api/symptoms", json=symptom_data, headers=headers)
    assert response.status_code == 422


def test_create_symptom_severity_above_range(client):
    """Test symptom creation fails with severity > 10."""
    token = create_test_user(client, "aboverange", "above@example.com")
    headers = {"Authorization": f"Bearer {token}"}
    
    symptom_data = {"symptom_description": "Headache", "severity": 11}
    response = client.post("/api/symptoms", json=symptom_data, headers=headers)
    assert response.status_code == 422


def test_create_symptom_severity_decimal(client):
    """Test symptom creation fails with decimal severity."""
    token = create_test_user(client, "decimaluser", "decimal@example.com")
    headers = {"Authorization": f"Bearer {token}"}
    
    symptom_data = {"symptom_description": "Headache", "severity": 5.5}
    response = client.post("/api/symptoms", json=symptom_data, headers=headers)
    assert response.status_code == 422


def test_create_symptom_missing_severity(client):
    """Test symptom creation fails without severity."""
    token = create_test_user(client, "missingsev", "missingsev@example.com")
    headers = {"Authorization": f"Bearer {token}"}
    
    symptom_data = {"symptom_description": "Headache"}
    response = client.post("/api/symptoms", json=symptom_data, headers=headers)
    assert response.status_code == 422


def test_get_my_symptom_history_empty(client):
    """Test retrieving history for user with no records."""
    token = create_test_user(client, "emptyhistory", "emptyhistory@example.com")
    headers = {"Authorization": f"Bearer {token}"}
    
    response = client.get("/api/symptoms/my-history", headers=headers)
    assert response.status_code == 200
    assert response.json() == []


def test_get_my_symptom_history_with_five_records(client):
    """Test retrieving patient history returns 5+ records in chronological order with unique timestamps."""
    token = create_test_user(client, "fiverecords", "fiverecords@example.com")
    headers = {"Authorization": f"Bearer {token}"}
    
    symptoms = [
        {"symptom_description": "Headache", "severity": 3},
        {"symptom_description": "Nausea", "severity": 5},
        {"symptom_description": "Fatigue", "severity": 7},
        {"symptom_description": "Dizziness", "severity": 2},
        {"symptom_description": "Fever", "severity": 9},
    ]
    
    # Create 5 symptoms with delays to ensure unique timestamps (even in SQLite)
    for symptom in symptoms:
        response = client.post("/api/symptoms", json=symptom, headers=headers)
        assert response.status_code == 201
        time.sleep(1.1)  # Longer delay for SQLite which only stores second precision
    
    # Retrieve history
    response = client.get("/api/symptoms/my-history", headers=headers)
    assert response.status_code == 200
    history = response.json()
    
    # Verify we have exactly 5 records
    assert len(history) == 5, f"Expected 5 records, got {len(history)}"
    
    # Verify all records have required fields
    for record in history:
        assert "id" in record
        assert "patient_id" in record
        assert "symptom_description" in record
        assert "severity" in record
        assert "timestamp" in record
    
    # Verify timestamps are in ascending order (oldest first)
    timestamps = [datetime.fromisoformat(record["timestamp"].replace("Z", "+00:00")) for record in history]
    assert timestamps == sorted(timestamps), "Timestamps should be in ascending order"
    
    # Verify all timestamps are different (requirement: unique timestamps)
    # Convert to seconds for SQLite compatibility
    timestamps_seconds = [ts.replace(microsecond=0) for ts in timestamps]
    assert len(timestamps_seconds) == len(set(timestamps_seconds)), "All timestamps should be unique (at second precision)"
    
    # Verify symptom descriptions match what we inserted (in order)
    descriptions = [record["symptom_description"] for record in history]
    expected_descriptions = [s["symptom_description"] for s in symptoms]
    assert descriptions == expected_descriptions


def test_patient_isolation(client):
    """Test that patients cannot see each other's records."""
    # Create two users
    token1 = create_test_user(client, "patient1", "patient1@example.com")
    token2 = create_test_user(client, "patient2", "patient2@example.com")
    
    headers1 = {"Authorization": f"Bearer {token1}"}
    headers2 = {"Authorization": f"Bearer {token2}"}
    
    # Patient 1 creates a symptom
    client.post("/api/symptoms", json={"symptom_description": "Patient1 Symptom", "severity": 5}, headers=headers1)
    
    # Patient 2 creates a symptom
    client.post("/api/symptoms", json={"symptom_description": "Patient2 Symptom", "severity": 7}, headers=headers2)
    
    # Patient 1 retrieves their history
    response = client.get("/api/symptoms/my-history", headers=headers1)
    assert response.status_code == 200
    pat1_history = response.json()
    assert len(pat1_history) == 1
    assert pat1_history[0]["symptom_description"] == "Patient1 Symptom"
    
    # Patient 2 retrieves their history
    response = client.get("/api/symptoms/my-history", headers=headers2)
    assert response.status_code == 200
    pat2_history = response.json()
    assert len(pat2_history) == 1
    assert pat2_history[0]["symptom_description"] == "Patient2 Symptom"
    
    # Verify different patient_ids
    assert pat1_history[0]["patient_id"] != pat2_history[0]["patient_id"]


def test_analytics_no_data(client):
    """Test analytics endpoint returns empty array for user with no data."""
    token = create_test_user(client, "noanalytics", "noanalytics@example.com")
    headers = {"Authorization": f"Bearer {token}"}
    
    response = client.get("/api/analytics/my-analytics", headers=headers)
    assert response.status_code == 200
    assert response.json() == []


def test_analytics_calculation(client):
    """Test analytics correctly calculates average severity per day."""
    token = create_test_user(client, "analytics", "analytics@example.com")
    headers = {"Authorization": f"Bearer {token}"}
    
    symptoms = [
        {"symptom_description": "Symptom A", "severity": 4},
        {"symptom_description": "Symptom B", "severity": 6},
        {"symptom_description": "Symptom C", "severity": 8},
    ]
    
    for symptom in symptoms:
        response = client.post("/api/symptoms", json=symptom, headers=headers)
        assert response.status_code == 201
        time.sleep(0.01)
    
    response = client.get("/api/analytics/my-analytics", headers=headers)
    assert response.status_code == 200
    analytics = response.json()
    assert len(analytics) > 0
    today_analytics = analytics[-1]
    assert today_analytics["average_severity"] == 6.0
    assert "date" in today_analytics
    # Verify date format
    datetime.strptime(today_analytics["date"], "%Y-%m-%d")


def test_root_endpoint(client):
    """Test root endpoint returns API information."""
    response = client.get("/")
    assert response.status_code == 200
    data = response.json()
    assert "message" in data
    assert "version" in data
    assert "docs" in data
    assert "authentication" in data


def test_create_symptom_severity_boundaries(client):
    """Test symptom creation succeeds at minimum (1) and maximum (10) severity boundaries."""
    token = create_test_user(client, "boundaryuser", "boundary@example.com")
    headers = {"Authorization": f"Bearer {token}"}

    res_min = client.post(
        "/api/symptoms",
        json={"symptom_description": "Mild itch", "severity": 1},
        headers=headers,
    )
    assert res_min.status_code == 201
    assert res_min.json()["severity"] == 1

    res_max = client.post(
        "/api/symptoms",
        json={"symptom_description": "Severe migraine", "severity": 10},
        headers=headers,
    )
    assert res_max.status_code == 201
    assert res_max.json()["severity"] == 10


def test_rapid_symptom_creation_unique_timestamps(client):
    """Test rapid creation of 5+ records produces unique, ascending, timezone-aware timestamps."""
    token = create_test_user(client, "rapiduser", "rapid@example.com")
    headers = {"Authorization": f"Bearer {token}"}

    descriptions = [f"Symptom {i}" for i in range(1, 6)]
    for idx, desc in enumerate(descriptions, start=1):
        response = client.post(
            "/api/symptoms",
            json={"symptom_description": desc, "severity": idx},
            headers=headers,
        )
        assert response.status_code == 201

    response = client.get("/api/symptoms/my-history", headers=headers)
    assert response.status_code == 200
    history = response.json()
    assert len(history) == 5

    timestamps = [
        datetime.fromisoformat(record["timestamp"].replace("Z", "+00:00"))
        for record in history
    ]
    assert all(ts.tzinfo is not None for ts in timestamps)
    assert timestamps == sorted(timestamps)
    assert len(set(timestamps)) == 5
    assert [record["symptom_description"] for record in history] == descriptions


def test_protected_endpoints_require_authentication(client):
    """Test that all patient-specific endpoints reject unauthenticated requests with 401."""
    assert client.get("/api/auth/me").status_code == 401
    assert client.get("/api/symptoms/my-history").status_code == 401
    assert client.get("/api/symptoms/PAT12345678").status_code == 401
    assert client.get("/api/analytics/my-analytics").status_code == 401
    assert client.get("/api/analytics/PAT12345678").status_code == 401


def test_cross_patient_symptom_access_forbidden(client):
    """Test that patients cannot access another patient's symptom history by patient_id."""
    token1 = create_test_user(client, "pat1_sym", "pat1_sym@example.com")
    token2 = create_test_user(client, "pat2_sym", "pat2_sym@example.com")

    headers1 = {"Authorization": f"Bearer {token1}"}
    headers2 = {"Authorization": f"Bearer {token2}"}

    me1 = client.get("/api/auth/me", headers=headers1).json()
    me2 = client.get("/api/auth/me", headers=headers2).json()

    client.post(
        "/api/symptoms",
        json={"symptom_description": "Patient 1 Cough", "severity": 4},
        headers=headers1,
    )
    client.post(
        "/api/symptoms",
        json={"symptom_description": "Patient 2 Fever", "severity": 8},
        headers=headers2,
    )

    # Own patient_id succeeds and returns ascending records
    own_res = client.get(f"/api/symptoms/{me1['patient_id']}", headers=headers1)
    assert own_res.status_code == 200
    assert len(own_res.json()) == 1
    assert own_res.json()[0]["symptom_description"] == "Patient 1 Cough"

    # Accessing another patient's patient_id is forbidden
    cross_res_1 = client.get(f"/api/symptoms/{me2['patient_id']}", headers=headers1)
    assert cross_res_1.status_code == 403

    cross_res_2 = client.get(f"/api/symptoms/{me1['patient_id']}", headers=headers2)
    assert cross_res_2.status_code == 403


def test_cross_patient_analytics_access_forbidden(client):
    """Test that patients cannot access another patient's analytics by patient_id."""
    token1 = create_test_user(client, "pat1_ana", "pat1_ana@example.com")
    token2 = create_test_user(client, "pat2_ana", "pat2_ana@example.com")

    headers1 = {"Authorization": f"Bearer {token1}"}
    headers2 = {"Authorization": f"Bearer {token2}"}

    me1 = client.get("/api/auth/me", headers=headers1).json()
    me2 = client.get("/api/auth/me", headers=headers2).json()

    client.post(
        "/api/symptoms",
        json={"symptom_description": "Patient 1 Pain", "severity": 3},
        headers=headers1,
    )
    client.post(
        "/api/symptoms",
        json={"symptom_description": "Patient 2 Pain", "severity": 9},
        headers=headers2,
    )

    # Own analytics endpoints return only own data
    own_res = client.get(f"/api/analytics/{me1['patient_id']}", headers=headers1)
    assert own_res.status_code == 200
    assert len(own_res.json()) == 1
    assert own_res.json()[0]["average_severity"] == 3.0

    my_ana_2 = client.get("/api/analytics/my-analytics", headers=headers2)
    assert my_ana_2.status_code == 200
    assert len(my_ana_2.json()) == 1
    assert my_ana_2.json()[0]["average_severity"] == 9.0

    # Cross-patient access is forbidden
    assert client.get(f"/api/analytics/{me2['patient_id']}", headers=headers1).status_code == 403
    assert client.get(f"/api/analytics/{me1['patient_id']}", headers=headers2).status_code == 403
