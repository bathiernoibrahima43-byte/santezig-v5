// Tests de la langue wolof : node --test tests/*.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { wolofNumber, ticketSpeech, speakableWolof } from "../assets/js/core/wolof.js";
import { encodeWav, resampleLinear } from "../assets/js/core/wav.js";
import { DICTS } from "../assets/js/core/i18n.js";

test("nombres wolof", () => {
  const cases = { 0: "tus", 1: "benn", 5: "juróom", 7: "juróom ñaar", 10: "fukk", 11: "fukk ak benn", 20: "ñaar fukk",
    25: "ñaar fukk ak juróom", 30: "fanweer", 35: "fanweer ak juróom", 60: "juróom benn fukk", 100: "téeméer",
    200: "ñaari téeméer", 1000: "junni" };
  for (const [n, w] of Object.entries(cases)) assert.equal(wolofNumber(Number(n)), w, `n = ${n}`);
});

test("tickets prononcés", () => {
  assert.equal(ticketSpeech("H-003", "wo"), "aas ñett");
  assert.equal(ticketSpeech("K-012", "wo"), "ka fukk ak ñaar");
  assert.equal(ticketSpeech("S-007", "fr"), "S, 7");
});

test("texte prêt pour la voix wolof : chiffres et symboles en mots", () => {
  assert.equal(speakableWolof("Lu mel ni 15 simili"), "Lu mel ni fukk ak juróom simili");
  assert.equal(speakableWolof("Yaram wu tàng (39,5 °C)"), "Yaram wu tàng fanweer ak juróom ñeent, wirgil juróom degre");
  assert.doesNotMatch(speakableWolof("Oksiseen 91 %"), /\d/);
});

test("traduction wolof complète, variables conservées", () => {
  const fr = DICTS.fr, wo = DICTS.wo;
  for (const key of Object.keys(fr)) {
    assert.ok(typeof wo[key] === "string" && wo[key].trim(), `clé manquante : ${key}`);
    const vars = (s) => [...new Set(s.match(/\{\w+\}/g) || [])].sort().join();
    assert.equal(vars(wo[key]), vars(fr[key]), `variables différentes : ${key}`);
  }
});

test("encodage WAV 16 bits mono", () => {
  const buf = encodeWav(new Float32Array([0, 1, -1, 0.5]), 16000);
  const v = new DataView(buf);
  assert.equal(buf.byteLength, 44 + 8);
  assert.equal(String.fromCharCode(...new Uint8Array(buf, 0, 4)), "RIFF");
  assert.equal(v.getUint32(24, true), 16000);
  assert.equal(v.getInt16(46, true), 32767);
  assert.equal(v.getInt16(48, true), -32768);
});

test("rééchantillonnage 48 kHz → 16 kHz", () => {
  const out = resampleLinear(new Float32Array(48000).fill(0.25), 48000, 16000);
  assert.equal(out.length, 16000);
  assert.ok(Math.abs(out[100] - 0.25) < 1e-6);
});
