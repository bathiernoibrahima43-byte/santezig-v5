/** Référentiels : structures de santé, symptômes, jeux de démonstration. */

export const CENTRES = [
  { id: "hrz", code: "H", name: "Hôpital Régional de Ziguinchor", short: "Hôpital Régional" },
  { id: "silence", code: "S", name: "Centre de Santé de Ziguinchor (Silence)", short: "CS Silence" },
  { id: "tilene", code: "T", name: "Poste de Santé de Tilène", short: "PS Tilène" },
  { id: "kande", code: "K", name: "Poste de Santé de Kandé", short: "PS Kandé" },
];
export const centreById = (id) => CENTRES.find((c) => c.id === id) || CENTRES[0];

/**
 * Symptômes du questionnaire. `words` sert à la reconnaissance vocale :
 * mots-clés français, anglais et wolof/pulaar courants (sans accents).
 */
export const SYMPTOMS = [
  // Français, anglais, puis wolof (sans accents : « dënn » → « denn ») et quelques mots pulaar.
  { id: "chest", icon: "s-chest", redFlag: true, words: ["poitrine", "thorax", "thoracique", "coeur", "chest", "denn~", "dennam", "sama denn", "xol buy metti", "becce"] },
  { id: "breath", icon: "s-breath", redFlag: true, words: ["respir", "souffle", "etouff", "essouffl", "breath", "noyyi", "dafay xeex", "foof"] },
  { id: "bleed", icon: "s-bleed", redFlag: true, words: ["sang~", "saign", "hemorrag", "bleed", "deret", "yiiyam"] },
  { id: "faint", icon: "s-faint", redFlag: true, words: ["evanoui", "connaissance", "convuls", "crise", "faint", "seizure", "unconscious", "daanu", "xel mu dem", "xelam dem", "yengu yengu", "dafa yengu"] },
  { id: "fever", icon: "s-fever", words: ["fievre", "chaud", "temperature", "fever", "tang~", "tangaay", "yaram wu tang", "sibbiru", "nguleeki", "paludisme", "palu~"] },
  { id: "vomit", icon: "s-vomit", words: ["vomi", "diarrh", "nausee", "vomit", "diarrhea", "waccu", "biir buy daw", "biir bu daw", "biiram di daw"] },
  { id: "pregnant", icon: "s-pregnant", words: ["enceinte", "grossesse", "pregnan", "emb~", "dama emb", "mu ngi emb"], sex: "F" },
  { id: "chronic", icon: "s-chronic", words: ["diabet", "tension", "hypertension", "chronique", "asthme", "drepanocyt", "chronic", "sukkar", "tansiyon", "tasiyon", "feebar bu yagg"] },
];

const MIN = 60 * 1000;

/** Patients de démonstration, horodatés relativement à « maintenant ». */
export function seedPatients(now = Date.now()) {
  return [
    {
      nom: "Mamadou Lamine Diémé", age: 62, sexe: "M", cni: "1 784 1964 00412", telephone: "77 412 89 10",
      centre: "hrz", symptoms: ["chest", "breath", "chronic"], days: 1, vitals: { temp: null, pulse: 118, spo2: 93 },
      details: "Oppression thoracique depuis ce matin, hypertendu connu.", createdAt: now - 41 * MIN,
    },
    {
      nom: "Awa Seydi", age: 6, sexe: "F", cni: "2 912 2020 01108", telephone: "78 210 44 19",
      centre: "silence", symptoms: ["fever"], days: 3, vitals: { temp: 39.1, pulse: null, spo2: null },
      details: "Forte fièvre persistante, mange peu.", createdAt: now - 33 * MIN,
    },
    {
      nom: "Ibrahima Bâ", age: 34, sexe: "M", cni: "1 553 1992 00874", telephone: "76 890 12 33",
      centre: "tilene", symptoms: [], days: 2, vitals: {},
      details: "Consultation générale et renouvellement d'ordonnance.", createdAt: now - 26 * MIN,
    },
    {
      nom: "Khady Diatta", age: 27, sexe: "F", cni: "2 688 1998 00231", telephone: "77 300 18 52",
      centre: "silence", symptoms: ["pregnant", "vomit"], days: 2, vitals: { temp: 37.4 },
      details: "Enceinte de 5 mois, vomissements répétés.", createdAt: now - 18 * MIN,
    },
    {
      nom: "Pape Malick Goudiaby", age: 45, sexe: "M", cni: "1 402 1980 00655", telephone: "70 221 64 09",
      centre: "hrz", symptoms: [], days: 1, vitals: {},
      details: "Contrôle de cicatrice après suture.", createdAt: now - 9 * MIN,
    },
  ];
}

/** Arrivées simulées (bouton « Simuler 5 arrivées »). */
export const SIMULATED_ARRIVALS = [
  { nom: "Ousmane Mané", age: 54, sexe: "M", cni: "1 642 1972 00319", telephone: "77 510 22 11", centre: "hrz", symptoms: ["chest"], days: 1, vitals: { pulse: 134 }, details: "Douleur aiguë à la poitrine en marchant." },
  { nom: "Mariama Coly", age: 31, sexe: "F", cni: "2 811 1995 00912", telephone: "78 334 19 08", centre: "silence", symptoms: ["fever"], days: 3, vitals: { temp: 38.9 }, details: "Fièvre et frissons depuis 3 jours." },
  { nom: "Cheikh Sadibou Diallo", age: 68, sexe: "M", cni: "1 412 1958 00104", telephone: "76 601 45 77", centre: "kande", symptoms: ["chronic"], days: 5, vitals: {}, details: "Suivi du diabète et contrôle de la glycémie." },
  { nom: "Fatoumata Binta Camara", age: 24, sexe: "F", cni: "2 730 2002 01540", telephone: "77 892 31 04", centre: "tilene", symptoms: [], days: 1, vitals: {}, details: "Certificat médical." },
  { nom: "Lamine Badji", age: 40, sexe: "M", cni: "1 519 1986 00741", telephone: "70 415 88 90", centre: "silence", symptoms: ["breath"], days: 1, vitals: { spo2: 90 }, details: "Essoufflement soudain." },
  { nom: "Aïssatou Sagna", age: 0, sexe: "F", cni: "", telephone: "77 640 11 82", centre: "hrz", symptoms: ["fever"], days: 1, vitals: { temp: 38.6 }, details: "Nourrisson de 7 mois, fièvre depuis la nuit." },
  { nom: "Bakary Sambou", age: 19, sexe: "M", cni: "1 900 2007 00418", telephone: "78 900 12 12", centre: "kande", symptoms: ["bleed"], days: 1, vitals: {}, details: "Plaie profonde à la main (machette)." },
  { nom: "Ndèye Fatou Sarr", age: 72, sexe: "F", cni: "2 104 1954 00087", telephone: "76 455 30 30", centre: "tilene", symptoms: [], days: 6, vitals: {}, details: "Douleurs articulaires." },
];

/**
 * Profil horaire d'affluence (part des arrivées de la journée, en %) utilisé
 * comme prévision de base. Valeurs illustratives à recalibrer avec les
 * données réelles des registres des structures.
 */
export const HOURLY_PROFILE = { 7: 3, 8: 9, 9: 15, 10: 17, 11: 15, 12: 10, 13: 6, 14: 8, 15: 7, 16: 6, 17: 3, 18: 1 };
