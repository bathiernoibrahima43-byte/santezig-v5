"""Tests de l'API vocale wolof (moteurs simulés : aucun modèle n'est téléchargé)."""
import os
import sys
import tempfile
import unittest
from pathlib import Path

BACKEND = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND))
os.environ.setdefault("SANTEZIG_DB", tempfile.NamedTemporaryFile(suffix=".db", delete=False).name)
os.environ["SANTEZIG_VOICE_CACHE"] = tempfile.mkdtemp()

import app as api  # noqa: E402
import voice  # noqa: E402

try:
    import numpy as np
except ImportError:  # pragma: no cover
    np = None


class FakeTTS:
    name = "fake-tts"
    loaded = True

    def __init__(self):
        self.calls = 0

    def load(self):
        return self

    def synthesize(self, text):
        self.calls += 1
        return (0.2 * np.sin(np.linspace(0, 400, 8000))).astype(np.float32)


class FakeASR:
    name = "fake-asr"
    loaded = True

    def load(self):
        return self

    def transcribe(self, audio):
        assert audio.dtype == np.float32
        return "sama dënn dafay metti"


class VoiceUnavailableTest(unittest.TestCase):
    def setUp(self):
        self.client = api.app.test_client()
        self._deps = voice.dependencies
        voice.dependencies = lambda: (False, "Modules manquants : torch.")
        voice.set_engines(tts=voice.WolofTTS(), asr=voice.WolofASR())

    def tearDown(self):
        voice.dependencies = self._deps

    def test_status_and_503(self):
        body = self.client.get("/api/voice/status").get_json()
        self.assertFalse(body["available"])
        self.assertEqual(self.client.post("/api/voice/tts", json={"text": "Dalal ak jàmm"}).status_code, 503)
        self.assertEqual(self.client.post("/api/voice/asr", data=b"RIFF....", content_type="audio/wav").status_code, 503)


@unittest.skipIf(np is None, "numpy requis")
class VoiceApiTest(unittest.TestCase):
    def setUp(self):
        self.client = api.app.test_client()
        self.tts, self.asr = FakeTTS(), FakeASR()
        voice.set_engines(tts=self.tts, asr=self.asr)
        voice.CACHE_DIR = Path(tempfile.mkdtemp())  # cache neuf pour chaque test

    def test_tts_returns_wav_and_uses_cache(self):
        text = "Tike aas ñett, dugal ci néegu doktoor bi."
        r1 = self.client.post("/api/voice/tts", json={"text": text, "lang": "wo"})
        self.assertEqual(r1.status_code, 200)
        self.assertEqual(r1.mimetype, "audio/wav")
        self.assertEqual(r1.data[:4], b"RIFF")
        r2 = self.client.post("/api/voice/tts", json={"text": text, "lang": "wo"})
        self.assertEqual(r1.data, r2.data)
        self.assertEqual(self.tts.calls, 1, "la deuxième demande doit venir du cache")

    def test_tts_validation(self):
        self.assertEqual(self.client.post("/api/voice/tts", json={"text": ""}).status_code, 422)
        self.assertEqual(self.client.post("/api/voice/tts", json={"text": "x" * 700}).status_code, 422)
        self.assertEqual(self.client.post("/api/voice/tts", json={"text": "Bonjour", "lang": "fr"}).status_code, 400)

    def test_asr_roundtrip(self):
        wav = voice.float_to_wav(np.zeros(16000, dtype=np.float32))
        r = self.client.post("/api/voice/asr?lang=wo", data=wav, content_type="audio/wav")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.get_json()["text"], "sama dënn dafay metti")

    def test_asr_rejects_bad_audio(self):
        r = self.client.post("/api/voice/asr?lang=wo", data=b"not a wav", content_type="audio/wav")
        self.assertEqual(r.status_code, 422)

    def test_wav_roundtrip_and_resample(self):
        sig = (0.5 * np.sin(np.linspace(0, 100, 16000))).astype(np.float32)
        back = voice.wav_to_float(voice.float_to_wav(sig))
        self.assertEqual(back.shape, sig.shape)
        self.assertLess(float(np.abs(back - sig).max()), 1e-3)
        sig48 = voice.float_to_wav(np.zeros(48000, dtype=np.float32), rate=48000)
        self.assertEqual(voice.wav_to_float(sig48).shape[0], 16000)

    def test_sentence_split(self):
        parts = voice.split_sentences("Benn. " * 80, limit=100)
        self.assertTrue(all(len(p) <= 100 for p in parts))


if __name__ == "__main__":
    unittest.main()
