import os
import pytest


@pytest.mark.skipif(
    os.getenv("RUN_OLLAMA_TESTS") != "1",
    reason="Set RUN_OLLAMA_TESTS=1 with local qwen3:8b running",
)
def test_live_qwen_catalog_selection(app):
    app.config.update(OLLAMA_ENABLED=True, OLLAMA_TIMEOUT=120)
    response = app.test_client().post(
        "/api/stylist", json={"query": "Find a black cotton summer shirt under ₹1500"}
    )
    assert response.status_code == 200, response.json
    assert response.json["mode"] == "ollama", response.json
    assert response.json["suggestedProducts"] == [1]
    assert response.json["products"][0]["name"] == "Black Cotton Shirt"
    assert response.json["products"][0]["price"] == 999
