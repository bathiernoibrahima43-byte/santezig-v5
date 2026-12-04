"""
SantéZig — voix wolof par modèles d'IA ouverts.

  • Synthèse vocale (TTS) : SpeechT5 affiné sur le wolof
      bilalfaye/speecht5_tts-wolof (licence MIT), vocodeur microsoft/speecht5_hifigan.
  • Reconnaissance de la parole (ASR) : Whisper small affiné sur le wolof
      M9and2M/whisper-small-wolof (licence MIT).

Les modèles se téléchargent depuis Hugging Face au premier usage (environ 1,5 Go
au total), puis tout fonctionne hors ligne. Un processeur ordinaire suffit ;
une carte graphique NVIDIA accélère le traitement si elle est présente.

Installation et préchargement (à faire une fois, avec Internet) :
    pip install -r backend/requirements-voice.txt
    python backend/voice.py --prefetch

Essais en ligne de commande :
    python backend/voice.py --say "Dalal ak jàmm ci SantéZig." --out essai.wav
    python backend/voice.py --transcribe enregistrement.wav

Chaque modèle se remplace par variable d'environnement :
    SANTEZIG_WO_TTS_MODEL, SANTEZIG_WO_TTS_VOCODER, SANTEZIG_WO_ASR_MODEL,
    SANTEZIG_SPEAKER_EMBEDDING (fichier .npy de 512 valeurs).
"""
from __future__ import annotations

import argparse
import hashlib
import io
import os
import re
import sys
import threading
import wave
from pathlib import Path

SAMPLE_RATE = 16_000
MAX_TTS_CHARS = 600
MAX_ASR_SECONDS = 60

TTS_MODEL = os.environ.get("SANTEZIG_WO_TTS_MODEL", "bilalfaye/speecht5_tts-wolof")
TTS_VOCODER = os.environ.get("SANTEZIG_WO_TTS_VOCODER", "microsoft/speecht5_hifigan")
ASR_MODEL = os.environ.get("SANTEZIG_WO_ASR_MODEL", "M9and2M/whisper-small-wolof")
CACHE_DIR = Path(os.environ.get("SANTEZIG_VOICE_CACHE", Path(__file__).with_name("voice_cache")))
SPEAKER_PATH = Path(os.environ.get("SANTEZIG_SPEAKER_EMBEDDING", CACHE_DIR / "speaker.npy"))
# Voix de référence utilisée par la fiche du modèle SpeechT5 wolof.
SPEAKER_DATASET, SPEAKER_INDEX = "Matthijs/cmu-arctic-xvectors", 7306


class VoiceUnavailable(RuntimeError):
    """Les dépendances ou les modèles vocaux ne sont pas disponibles."""


def dependencies() -> tuple[bool, str | None]:
    missing = []
    for mod in ("numpy", "torch", "transformers"):
        try:
            __import__(mod)
        except ImportError:
            missing.append(mod)
    if missing:
        return False, f"Modules manquants : {', '.join(missing)}. Installez backend/requirements-voice.txt."
    return True, None


# --------------------------------------------------------------------------- #
# Audio WAV (PCM 16 bits, mono)
# --------------------------------------------------------------------------- #
def wav_to_float(data: bytes):
    """Lit un WAV PCM et renvoie un signal float32 mono à 16 kHz."""
    import numpy as np

    try:
        with wave.open(io.BytesIO(data)) as w:
            channels, width, rate, frames = w.getnchannels(), w.getsampwidth(), w.getframerate(), w.getnframes()
            raw = w.readframes(frames)
    except (wave.Error, EOFError) as exc:
        raise ValueError("Fichier audio WAV invalide.") from exc
    if width != 2:
        raise ValueError("Audio attendu en PCM 16 bits.")
    audio = np.frombuffer(raw, dtype="<i2").astype(np.float32) / 32768.0
    if channels > 1:
        audio = audio.reshape(-1, channels).mean(axis=1)
    if rate != SAMPLE_RATE and len(audio):
        duration = len(audio) / rate
        target = np.linspace(0, duration, int(duration * SAMPLE_RATE), endpoint=False)
        audio = np.interp(target, np.arange(len(audio)) / rate, audio).astype(np.float32)
    if len(audio) > MAX_ASR_SECONDS * SAMPLE_RATE:
        raise ValueError(f"Enregistrement trop long (au plus {MAX_ASR_SECONDS} s).")
    return audio


def float_to_wav(audio, rate: int = SAMPLE_RATE) -> bytes:
    import numpy as np

    pcm = (np.clip(np.asarray(audio, dtype=np.float32), -1, 1) * 32767).astype("<i2")
    buf = io.BytesIO()
    with wave.open(buf, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(rate)
        w.writeframes(pcm.tobytes())
    return buf.getvalue()


def clean_text(text: str) -> str:
    text = re.sub(r"[\x00-\x1f\x7f]", " ", str(text or ""))
    text = re.sub(r"\s+", " ", text).strip()
    if not text:
        raise ValueError("Texte vide.")
    if len(text) > MAX_TTS_CHARS:
        raise ValueError(f"Texte trop long (au plus {MAX_TTS_CHARS} caractères).")
    return text


def split_sentences(text: str, limit: int = 180) -> list[str]:
    """Découpe en phrases courtes : SpeechT5 lit mieux des segments brefs."""
    parts, current = [], ""
    for piece in re.split(r"(?<=[.!?;:])\s+", text):
        if current and len(current) + len(piece) + 1 > limit:
            parts.append(current)
            current = piece
        else:
            current = f"{current} {piece}".strip()
    if current:
        parts.append(current)
    out = []
    for p in parts:  # dernier recours : couper sur les virgules
        while len(p) > limit:
            cut = p.rfind(",", 0, limit)
            cut = cut if cut > 20 else limit
            out.append(p[:cut].strip(" ,"))
            p = p[cut:].strip(" ,")
        if p:
            out.append(p)
    return out


# --------------------------------------------------------------------------- #
# Moteurs
# --------------------------------------------------------------------------- #
def _device():
    import torch

    return "cuda" if torch.cuda.is_available() else "cpu"


def load_speaker_embedding():
    """Charge (ou prépare une fois) le vecteur de voix de référence."""
    import numpy as np
    import torch

    if SPEAKER_PATH.exists():
        vec = np.load(SPEAKER_PATH).astype(np.float32)
    else:
        try:
            from datasets import load_dataset

            ds = load_dataset(SPEAKER_DATASET, split="validation")
            vec = np.asarray(ds[SPEAKER_INDEX]["xvector"], dtype=np.float32)
        except Exception as exc:  # pragma: no cover - dépend du réseau
            raise VoiceUnavailable(
                "Vecteur de voix introuvable. Lancez « python backend/voice.py --prefetch » avec Internet, "
                "ou indiquez un fichier .npy dans SANTEZIG_SPEAKER_EMBEDDING."
            ) from exc
        SPEAKER_PATH.parent.mkdir(parents=True, exist_ok=True)
        np.save(SPEAKER_PATH, vec)
    return torch.tensor(vec).reshape(1, -1)


class WolofTTS:
    name = TTS_MODEL

    def __init__(self, processor=None, model=None, vocoder=None, speaker=None):
        self._lock = threading.Lock()
        self.processor, self.model, self.vocoder, self.speaker = processor, model, vocoder, speaker

    @property
    def loaded(self) -> bool:
        return self.model is not None

    def load(self):
        if self.loaded:
            return self
        ok, reason = dependencies()
        if not ok:
            raise VoiceUnavailable(reason)
        try:
            from transformers import SpeechT5ForTextToSpeech, SpeechT5HifiGan, SpeechT5Processor

            device = _device()
            self.processor = SpeechT5Processor.from_pretrained(TTS_MODEL)
            self.model = SpeechT5ForTextToSpeech.from_pretrained(TTS_MODEL).to(device).eval()
            self.vocoder = SpeechT5HifiGan.from_pretrained(TTS_VOCODER).to(device).eval()
            self.speaker = load_speaker_embedding().to(device)
        except VoiceUnavailable:
            raise
        except Exception as exc:  # pragma: no cover - dépend du réseau / du cache
            self.model = None
            raise VoiceUnavailable(f"Modèle de voix wolof non chargé ({exc.__class__.__name__}). "
                                   "Lancez « python backend/voice.py --prefetch » avec Internet.") from exc
        return self

    def synthesize(self, text: str):
        self.load()  # d'abord : signale proprement l'absence des dépendances
        import numpy as np
        import torch

        silence = np.zeros(int(0.22 * SAMPLE_RATE), dtype=np.float32)
        max_tokens = getattr(self.model.config, "max_text_positions", 600)
        chunks = []
        with self._lock, torch.inference_mode():
            for sentence in split_sentences(text):
                inputs = self.processor(text=sentence, return_tensors="pt")
                ids = inputs["input_ids"][:, :max_tokens].to(self.model.device)
                speech = self.model.generate_speech(ids, self.speaker, vocoder=self.vocoder)
                chunks += [speech.detach().cpu().float().numpy(), silence]
        return np.concatenate(chunks[:-1]) if chunks else silence


class WolofASR:
    name = ASR_MODEL

    def __init__(self, pipe=None):
        self._lock = threading.Lock()
        self.pipe = pipe

    @property
    def loaded(self) -> bool:
        return self.pipe is not None

    def load(self):
        if self.loaded:
            return self
        ok, reason = dependencies()
        if not ok:
            raise VoiceUnavailable(reason)
        try:
            from transformers import pipeline

            self.pipe = pipeline(
                "automatic-speech-recognition", model=ASR_MODEL,
                device=0 if _device() == "cuda" else -1, chunk_length_s=30,
            )
        except Exception as exc:  # pragma: no cover - dépend du réseau / du cache
            raise VoiceUnavailable(f"Modèle de reconnaissance wolof non chargé ({exc.__class__.__name__}). "
                                   "Lancez « python backend/voice.py --prefetch » avec Internet.") from exc
        return self

    def transcribe(self, audio) -> str:
        self.load()
        if len(audio) < SAMPLE_RATE * 0.3:
            return ""
        with self._lock:
            out = self.pipe({"raw": audio, "sampling_rate": SAMPLE_RATE})
        text = out["text"] if isinstance(out, dict) else str(out)
        return re.sub(r"\s+", " ", text).strip()


_tts: WolofTTS | None = None
_asr: WolofASR | None = None


def get_tts() -> WolofTTS:
    global _tts
    _tts = _tts or WolofTTS()
    return _tts


def get_asr() -> WolofASR:
    global _asr
    _asr = _asr or WolofASR()
    return _asr


def set_engines(tts=None, asr=None):
    """Remplace les moteurs (tests ou autres modèles)."""
    global _tts, _asr
    if tts is not None:
        _tts = tts
    if asr is not None:
        _asr = asr


def speak_wav(text: str) -> bytes:
    """Synthèse avec cache disque : une phrase déjà dite est servie instantanément."""
    text = clean_text(text)
    tts = get_tts()
    tts.load()
    key = hashlib.sha256(f"{tts.name}\n{text}".encode("utf-8")).hexdigest()[:32]
    path = CACHE_DIR / "tts" / f"{key}.wav"
    if path.exists():
        return path.read_bytes()
    data = float_to_wav(tts.synthesize(text))
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(".tmp")
    tmp.write_bytes(data)
    tmp.replace(path)
    return data


def transcribe_wav(data: bytes) -> str:
    asr = get_asr().load()
    return asr.transcribe(wav_to_float(data))


def status() -> dict:
    ok, reason = dependencies()
    return {
        "available": ok,
        "reason": reason,
        "languages": ["wo"],
        "tts": {"model": get_tts().name, "loaded": get_tts().loaded},
        "asr": {"model": get_asr().name, "loaded": get_asr().loaded},
    }


# --------------------------------------------------------------------------- #
# Ligne de commande
# --------------------------------------------------------------------------- #
def main(argv=None):
    parser = argparse.ArgumentParser(description="Voix wolof de SantéZig")
    parser.add_argument("--prefetch", action="store_true", help="télécharger et préparer les modèles")
    parser.add_argument("--say", metavar="TEXTE", help="synthétiser une phrase wolof")
    parser.add_argument("--out", default="santezig-wolof.wav", help="fichier de sortie pour --say")
    parser.add_argument("--transcribe", metavar="FICHIER.wav", help="transcrire un enregistrement wolof")
    args = parser.parse_args(argv)

    if args.prefetch:
        print(f"Voix : {TTS_MODEL} + {TTS_VOCODER}")
        get_tts().load()
        print(f"Reconnaissance : {ASR_MODEL}")
        get_asr().load()
        print("Modèles prêts. SantéZig peut maintenant parler et comprendre le wolof hors ligne.")
    if args.say:
        Path(args.out).write_bytes(speak_wav(args.say))
        print(f"Audio écrit dans {args.out}")
    if args.transcribe:
        print(transcribe_wav(Path(args.transcribe).read_bytes()))
    if not (args.prefetch or args.say or args.transcribe):
        parser.print_help()


if __name__ == "__main__":
    sys.exit(main())
