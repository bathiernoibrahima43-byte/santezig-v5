/**
 * Outils de langue wolof (module pur, testé avec node --test).
 * - Nombres en toutes lettres : 25 → « ñaar fukk ak juróom ».
 * - Préparation d'un texte pour la synthèse vocale wolof : les chiffres
 *   et symboles sont écrits en mots, car les modèles de voix lisent mal
 *   les chiffres.
 */

const UNITS = ["tus", "benn", "ñaar", "ñett", "ñeent", "juróom", "juróom benn", "juróom ñaar", "juróom ñett", "juróom ñeent"];

/** Dizaines : 10 fukk, 20 ñaar fukk, 30 fanweer, 60 juróom benn fukk… */
function tens(t) {
  if (t === 1) return "fukk";
  if (t === 3) return "fanweer";
  return `${UNITS[t]} fukk`;
}

/** Forme liée devant « téeméer » / « junni » : ñaar → ñaari, juróom → juróomi. */
const linked = (n) => {
  const w = wolofNumber(n);
  return /[aeiouëéóà]$/.test(w) ? w : `${w}i`;
};

export function wolofNumber(n) {
  n = Math.floor(Math.abs(Number(n)));
  if (!Number.isFinite(n)) return "";
  if (n < 10) return UNITS[n];
  if (n < 100) {
    const t = Math.floor(n / 10), u = n % 10;
    return u ? `${tens(t)} ak ${UNITS[u]}` : tens(t);
  }
  if (n < 1000) {
    const h = Math.floor(n / 100), rest = n % 100;
    const head = h === 1 ? "téeméer" : `${linked(h)} téeméer`;
    return rest ? `${head} ak ${wolofNumber(rest)}` : head;
  }
  if (n < 1_000_000) {
    const k = Math.floor(n / 1000), rest = n % 1000;
    const head = k === 1 ? "junni" : `${linked(k)} junni`;
    return rest ? `${head} ak ${wolofNumber(rest)}` : head;
  }
  return String(n);
}

/** Nom des lettres de ticket tel qu'on les prononce au Sénégal. */
const LETTERS = { H: "aas", S: "ess", T: "te", K: "ka" };

/** « H-003 » → « aas ñett » (wolof), « H, 3 » (autres langues). */
export function ticketSpeech(ticket, lang) {
  const m = /^([A-Z])-0*(\d+)$/.exec(String(ticket || ""));
  if (!m) return String(ticket || "");
  const [, letter, num] = m;
  return lang === "wo" ? `${LETTERS[letter] || letter} ${wolofNumber(num)}` : `${letter}, ${Number(num)}`;
}

/** Prépare une phrase wolof pour la synthèse vocale. */
export function speakableWolof(text) {
  return String(text || "")
    .replace(/(\d+)[,.](\d+)/g, (_, a, b) => `${wolofNumber(a)}, wirgil ${wolofNumber(b)}`)
    .replace(/°C/g, " degre")
    .replace(/%/g, " pursaa")
    .replace(/\/simili/g, " ci benn simili")
    .replace(/\d+/g, (d) => wolofNumber(d))
    .replace(/[«»"()…]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
