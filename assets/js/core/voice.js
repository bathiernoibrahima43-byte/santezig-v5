/**
 * Voix : dictée (Web Speech API), synthèse vocale, enregistrement de
 * messages avec visualisation de l'onde (Web Audio AnalyserNode),
 * détection de symptômes dans le texte dicté, carillon d'appel.
 */
import { SYMPTOMS } from "./data.js";
import { normalize } from "./dom.js";
import { speechLocale, getLang, t, tIn } from "./i18n.js";
import { voiceServer, speakWolof, stopWolof, transcribeWolof } from "./voice-server.js";
import { speakableWolof } from "./wolof.js";

const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
export const canDictate = Boolean(Recognition);
export const canSpeak = "speechSynthesis" in window;
export const canRecord = Boolean(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);

/* ---------------- Dictée ---------------- */
let activeRecognition = null;

/**
 * Lance une dictée. Renvoie une fonction d'arrêt.
 * @param {{continuous?:boolean, onInterim?:Function, onFinal?:Function, onEnd?:Function, onError?:Function}} opts
 */
export function dictate(opts = {}) {
  // Wolof : aucun navigateur ne sait le reconnaître → modèle d'IA wolof du serveur.
  if (getLang() === "wo" && voiceServer().asr && canRecord) return dictateWolof(opts);
  return dictateBrowser(opts);
}

function dictateBrowser({ continuous = false, onInterim, onFinal, onEnd, onError } = {}) {
  if (!Recognition) { onError?.("unsupported"); return () => {}; }
  activeRecognition?.abort();
  const rec = new Recognition();
  rec.lang = speechLocale();
  rec.continuous = continuous;
  rec.interimResults = true;
  rec.maxAlternatives = 1;
  rec.onresult = (event) => {
    let interim = "";
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const res = event.results[i];
      if (res.isFinal) onFinal?.(res[0].transcript.trim());
      else interim += res[0].transcript;
    }
    if (interim) onInterim?.(interim);
  };
  rec.onerror = (e) => onError?.(e.error === "not-allowed" || e.error === "service-not-allowed" ? "denied" : e.error);
  rec.onend = () => { if (activeRecognition === rec) activeRecognition = null; onEnd?.(); };
  activeRecognition = rec;
  try { rec.start(); } catch (err) { onError?.("start"); }
  return () => rec.stop();
}

/**
 * Dictée wolof : enregistre, puis envoie l'audio au modèle de reconnaissance
 * wolof du serveur. Même interface que la dictée du navigateur.
 */
function dictateWolof({ continuous = false, onStatus, onFinal, onEnd, onError, maxMs } = {}) {
  let recorder = null, stream = null, stopped = false, timer = null;
  const limit = maxMs ?? (continuous ? 45000 : 8000);
  (async () => {
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch {
      onError?.("denied"); onEnd?.(); return;
    }
    const mime = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"].find((m) => MediaRecorder.isTypeSupported?.(m)) || "";
    recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    const chunks = [];
    recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    recorder.onstop = async () => {
      clearTimeout(timer);
      stream.getTracks().forEach((tr) => tr.stop());
      onStatus?.(t("voiceTranscribing"));
      try {
        const text = await transcribeWolof(new Blob(chunks, { type: recorder.mimeType || "audio/webm" }));
        if (text) onFinal?.(text);
      } catch {
        onError?.("asr");
      }
      onEnd?.();
    };
    recorder.start(250);
    onStatus?.(t("voiceListening"));
    if (stopped) recorder.stop();
    else timer = setTimeout(() => recorder?.state === "recording" && recorder.stop(), limit);
  })();
  return () => { stopped = true; if (recorder?.state === "recording") recorder.stop(); };
}

/**
 * Reconnaît les symptômes cités dans une phrase, en français, anglais ou wolof
 * (« dama tàng », « sama dënn dafay metti »…). Un mot terminé par « ~ » doit
 * apparaître tel quel (mot entier) pour éviter les faux positifs.
 */
export function detectSymptoms(text) {
  const n = ` ${normalize(text).replace(/[^\p{L}\p{N}]+/gu, " ")} `;
  const match = (w) => (w.endsWith("~") ? n.includes(` ${w.slice(0, -1)} `) : n.includes(w));
  return SYMPTOMS.filter((s) => s.words.some(match)).map((s) => s.id);
}

/* ---------------- Synthèse vocale ---------------- */
export function speak(text, { rate = 0.95, lang } = {}) {
  if (!canSpeak || !text) return;
  stopWolof();
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang === "en" ? "en-GB" : lang === "fr" ? "fr-FR" : speechLocale();
  u.rate = rate;
  const voice = synth.getVoices().find((v) => v.lang?.toLowerCase().startsWith(u.lang.slice(0, 2)));
  if (voice) u.voice = voice;
  synth.speak(u);
}

/**
 * Fait parler l'application dans la langue choisie.
 *  - wolof + serveur : voix d'IA wolof (les chiffres sont écrits en mots) ;
 *  - français, anglais : voix du navigateur ;
 *  - wolof sans serveur, joola, pulaar : aucune voix disponible → français.
 * `paramsFor(lang)` fournit les variables traduites pour chaque langue.
 */
let fallbackListener = null;
export const onVoiceFallback = (fn) => { fallbackListener = fn; };

export async function say(key, paramsFor = () => undefined) {
  const lang = getLang();
  if (lang === "wo" && voiceServer().tts) {
    try {
      window.speechSynthesis?.cancel();
      await speakWolof(speakableWolof(t(key, paramsFor("wo"))));
      return;
    } catch { /* repli ci-dessous */ }
  }
  if (lang === "fr" || lang === "en") { speak(t(key, paramsFor(lang)), { lang }); return; }
  fallbackListener?.(lang);
  speak(tIn("fr", key, paramsFor("fr")), { lang: "fr" });
}

/* ---------------- Carillon (sans fichier audio) ---------------- */
let audioCtx;
export function chime() {
  try {
    audioCtx ??= new (window.AudioContext || window.webkitAudioContext)();
    const now = audioCtx.currentTime;
    [659.25, 523.25, 783.99].forEach((freq, i) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      const t0 = now + i * 0.32;
      gain.gain.setValueAtTime(0, t0);
      gain.gain.linearRampToValueAtTime(0.22, t0 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.9);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(t0);
      osc.stop(t0 + 1);
    });
  } catch {}
}

/* ---------------- Enregistrement avec onde ---------------- */
/**
 * @param {{canvas:HTMLCanvasElement, maxMs?:number, onTick?:Function, onStop:(blob:Blob)=>void}} opts
 */
export async function startRecording({ canvas, maxMs = 60000, onTick, onStop }) {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
  const mime = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"].find((m) => MediaRecorder.isTypeSupported?.(m)) || "";
  const recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
  const chunks = [];
  recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);

  // Visualisation de l'onde en direct.
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const source = ctx.createMediaStreamSource(stream);
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 1024;
  source.connect(analyser);
  const data = new Uint8Array(analyser.fftSize);
  const g = canvas.getContext("2d");
  const color = getComputedStyle(canvas).getPropertyValue("--wave") || getComputedStyle(document.documentElement).getPropertyValue("--l1-fill");
  const history = [];
  let raf;
  const started = performance.now();

  const draw = () => {
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== w * dpr) { canvas.width = w * dpr; canvas.height = h * dpr; }
    analyser.getByteTimeDomainData(data);
    let peak = 0;
    for (let i = 0; i < data.length; i++) peak = Math.max(peak, Math.abs(data[i] - 128) / 128);
    history.push(peak);
    const bars = Math.floor(w / 5);
    while (history.length > bars) history.shift();
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    g.fillStyle = color.trim() || "#D7193A";
    history.forEach((v, i) => {
      const bh = Math.max(3, Math.min(h, v * h * 1.8));
      g.beginPath();
      if (g.roundRect) g.roundRect(i * 5, (h - bh) / 2, 3, bh, 1.5);
      else g.rect(i * 5, (h - bh) / 2, 3, bh);
      g.fill();
    });
    const elapsed = performance.now() - started;
    onTick?.(elapsed);
    if (elapsed >= maxMs) stop();
    else raf = requestAnimationFrame(draw);
  };

  const stop = () => {
    if (recorder.state === "inactive") return;
    recorder.stop();
  };
  recorder.onstop = () => {
    cancelAnimationFrame(raf);
    stream.getTracks().forEach((t) => t.stop());
    ctx.close().catch(() => {});
    onStop(new Blob(chunks, { type: recorder.mimeType || "audio/webm" }));
  };

  recorder.start(250);
  raf = requestAnimationFrame(draw);
  return { stop };
}
