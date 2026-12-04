"""Tests du backend : python -m unittest discover -s backend/tests"""
import json
import os
import sys
import tempfile
import unittest
from pathlib import Path

BACKEND = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND))
_tmp = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
os.environ["SANTEZIG_DB"] = _tmp.name

import app as api  # noqa: E402
from triage import compute_triage  # noqa: E402

CASES = json.loads((BACKEND.parent / "tests" / "triage-cases.json").read_text(encoding="utf-8"))


class TriageParityTest(unittest.TestCase):
    """Le moteur Python doit donner exactement les mêmes résultats que le moteur JS."""

    def test_shared_cases(self):
        for case in CASES:
            with self.subTest(case=case["name"]):
                r = compute_triage(case["input"])
                self.assertEqual(r["level"], case["level"])
                self.assertEqual(sorted(x["key"] for x in r["reasons"]), sorted(case["keys"]))


class ApiTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        api.app.config["TESTING"] = True
        cls.client = api.app.test_client()

    def patient(self, **extra):
        base = {"nom": "Awa Diatta", "age": 30, "sexe": "F", "cni": "2 784 1996 00412",
                "telephone": "77 123 45 67", "centre": "hrz", "symptoms": [], "days": 1}
        base.update(extra)
        return base

    def test_health(self):
        res = self.client.get("/api/health")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.get_json()["service"], "santezig")

    def test_create_recomputes_triage(self):
        # Un client qui prétend « niveau IA 3 » pour une douleur thoracique est corrigé par le serveur.
        res = self.client.post("/api/patients", json=self.patient(symptoms=["chest"], aiLevel=3))
        self.assertEqual(res.status_code, 201)
        body = res.get_json()
        self.assertEqual(body["aiLevel"], 1)
        self.assertEqual(body["cni"], "2 784 1996 00412")

    def test_validation(self):
        self.assertEqual(self.client.post("/api/patients", json=self.patient(cni="123")).status_code, 422)
        self.assertEqual(self.client.post("/api/patients", json=self.patient(telephone="12345")).status_code, 422)
        self.assertEqual(self.client.post("/api/patients", json=self.patient(centre="ailleurs")).status_code, 422)
        self.assertEqual(self.client.post("/api/patients", json=self.patient(age=200)).status_code, 422)

    def test_reclassification_requires_reason(self):
        pid = self.client.post("/api/patients", json=self.patient()).get_json()["id"]
        self.assertEqual(self.client.patch(f"/api/patients/{pid}", json={"level": 1}).status_code, 422)
        res = self.client.patch(f"/api/patients/{pid}", json={"level": 1, "reason": "Douleur atypique"})
        self.assertEqual(res.status_code, 200)
        body = res.get_json()
        self.assertEqual(body["level"], 1)
        self.assertEqual(body["history"][-1]["type"], "reclassified")

    def test_status_flow(self):
        pid = self.client.post("/api/patients", json=self.patient()).get_json()["id"]
        called = self.client.patch(f"/api/patients/{pid}", json={"status": "called"}).get_json()
        self.assertIsNotNone(called["calledAt"])
        done = self.client.patch(f"/api/patients/{pid}", json={"status": "done", "doctorNote": "RAS"}).get_json()
        self.assertEqual(done["status"], "done")
        self.assertEqual(done["doctorNote"], "RAS")

    def test_bulk_sync(self):
        res = self.client.post("/api/patients/bulk", json={"patients": [self.patient(id="a1"), self.patient(id="a2", cni="1")]})
        body = res.get_json()
        self.assertEqual(body["saved"], ["a1"])
        self.assertEqual(len(body["rejected"]), 1)

    def test_stats(self):
        self.client.post("/api/patients", json=self.patient())
        body = self.client.get("/api/stats").get_json()
        self.assertGreaterEqual(body["total"], 1)

    def test_static_whitelist(self):
        self.assertEqual(self.client.get("/").status_code, 200)
        self.assertEqual(self.client.get("/backend/app.py").status_code, 404)
        self.assertEqual(self.client.get("/assets/../backend/app.py").status_code, 404)


if __name__ == "__main__":
    unittest.main()
