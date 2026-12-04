/**
 * Client des modèles d'IA wolof hébergés par le backend SantéZig
 * (voir backend/voice.py) : synthèse vocale et reconnaissance de la parole.
 * Les navigateurs ne proposent aucune voix ni dictée wolof : sans serveur,
 * l'application se replie sur le français et le signale.
 */
import { encodeWav, resampleLinear } from "./wav.js";
import { getApiBase } from "./sync.js";

const state = { checked: false, tts: false, asr: false, detail: null };
const listeners = new Set();
const audioCache = new Map(); // texte → objectURL
let currentAudio = null;

export const voiceServer = () => state;
export const onVoiceServerChange = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };

const api = (path) => `${getApiBase().replace(/\/$/, "")}/voice/${path}`;

/** Interroge le serveur : les dépendances d'IA sont-elles installées ? */
export async function checkVoiceServer() {
  if (!getApiBase()) { state.checked = true; state.tts = state.asr = false; listeners.forEach((f) => f(state)); return state; }
  try {
    const res = await fetch(api("status"), { cache: "no-store" });
    const body = await res.json();
    state.detail = body;
    state.tts = state.asr = Boolean(res.ok && body.available);
  } catch {
    state.tts = state.asr = false;
  }
  state.checked = true;
  listeners.forEach((f) => f(state));
  return state;
}

async function fetchSpeech(text) {
  if (audioCache.has(text)) return audioCache.get(text);
  const res = await fetch(api("tts"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, lang: "wo" }),
  });
  if (!res.ok) {
    if (res.status === 503) { state.tts = false; listeners.forEach((f) => f(state)); }
    throw new Error(`TTS ${res.status}`);
  }
  const url = URL.createObjectURL(await res.blob());
  audioCache.set(text, url);
  return url;
}

/** Lit un texte wolof avec la voix d'IA du serveur. */
export async function speakWolof(text) {
  const url = await fetchSpeech(text);
  currentAudio?.pause();
  currentAudio = new Audio(url);
  await currentAudio.play();
  return currentAudio;
}

export function stopWolof() {
  currentAudio?.pause();
  currentAudio = null;
}

/** Prépare en arrière-plan les phrases fréquentes (noms des symptômes…). */
export async function warmWolof(texts) {
  for (const text of texts) {
    if (!state.tts) return;
    try { await fetchSpeech(text); } catch { return; }
  }
}

/** Convertit un enregistrement (WebM, MP4…) en WAV 16 kHz mono. */
async function toWav16k(blob) {
  const data = await blob.arrayBuffer();
  const Ctx = window.AudioContext || window.webkitAudioContext;
  const ctx = new Ctx();
  try {
    const decoded = await ctx.decodeAudioData(data);
    const mono = new Float32Array(decoded.length);
    for (let c = 0; c < decoded.numberOfChannels; c++) {
      const ch = decoded.getChannelData(c);
      for (let i = 0; i < ch.length; i++) mono[i] += ch[i] / decoded.numberOfChannels;
    }
    if (window.OfflineAudioContext && decoded.sampleRate !== 16000) {
      const off = new OfflineAudioContext(1, Math.ceil(decoded.duration * 16000), 16000);
      const buf = off.createBuffer(1, mono.length, decoded.sampleRate);
      buf.copyToChannel(mono, 0);
      const src = off.createBufferSource();
      src.buffer = buf;
      src.connect(off.destination);
      src.start();
      return encodeWav((await off.startRendering()).getChannelData(0), 16000);
    }
    return encodeWav(resampleLinear(mono, decoded.sampleRate, 16000), 16000);
  } finally {
    ctx.close?.();
  }
}

/** Envoie un enregistrement au modèle de reconnaissance wolof. */
export async function transcribeWolof(blob) {
  const wav = await toWav16k(blob);
  const res = await fetch(`${api("asr")}?lang=wo`, { method: "POST", headers: { "Content-Type": "audio/wav" }, body: wav });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || `ASR ${res.status}`);
  return body.text || "";
}
