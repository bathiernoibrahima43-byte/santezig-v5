/**
 * Internationalisation : français (référence), anglais, wolof, joola, pulaar.
 * - Clé absente dans une langue → repli sur le français.
 * - Interpolation : t("waitAbout", { n: 15 }) → « Environ 15 min ».
 * - Pluriel : "un dossier||{n} dossiers" (forme singulière || plurielle).
 * Wolof : traduction complète (i18n-wo.js). Joola et pulaar : partielles.
 * Toutes doivent être relues par des locuteurs natifs avant tout déploiement.
 */

import { wo } from "./i18n-wo.js";

const fr = {
  skipLink: "Aller au contenu",
  appTagline: "Pré-enregistrement et triage des patients, région médicale de Ziguinchor",
  heroStart: "Commencer le pré-enregistrement", heroListen: "Écouter les consignes",
  errSummaryTitle: "Il y a un problème",
  footerAbout: "Plateforme de pré-enregistrement, de triage assisté et de gestion des files d'attente pour les structures de santé de la région médicale de Ziguinchor.",
  footerProjectTitle: "Le projet", footerProject: "Université Assane Seck de Ziguinchor, L3 Ingénierie informatique, groupe 8 (2025–2026).",
  footerStatus: "Prototype académique non officiel, présenté à titre de proposition.",
  footerLinksTitle: "Informations", footerAboutLink: "Accessibilité et données personnelles", footerDemoTitle: "Démonstration",
  aboutTitle: "Accessibilité et données personnelles",
  aboutDataTitle: "Données personnelles",
  aboutData: "Les dossiers sont enregistrés sur l'appareil utilisé et, si le serveur est activé, dans la base de la structure de santé. Ils ne sont transmis à aucun tiers. Avant tout déploiement réel, le traitement doit être déclaré à la Commission de protection des données personnelles (CDP), conformément à la loi n° 2008-12 du 25 janvier 2008. Le consentement du patient est recueilli à chaque pré-enregistrement.",
  aboutA11yTitle: "Accessibilité",
  aboutA11y: "L'interface vise le niveau AA des règles internationales d'accessibilité (WCAG 2.2) : contrastes vérifiés, navigation complète au clavier, compatibilité avec les lecteurs d'écran. Elle est disponible en français, wolof, joola, pulaar et anglais, avec pictogrammes, lecture à voix haute et dictée pour les personnes qui lisent peu.",
  aboutMedTitle: "Responsabilité médicale",
  aboutMed: "Le triage est une aide à l'orientation fondée sur des règles explicites. Il ne pose aucun diagnostic. Chaque niveau est confirmé ou corrigé par un soignant, et toute correction est tracée avec son motif.",
  aboutTechTitle: "Fonctionnement",
  aboutTech: "L'application fonctionne sans connexion et se synchronise au retour du réseau. Le code est ouvert, sans dépendance à un service payant, et peut être hébergé sur les serveurs de l'État.",

  navIntake: "Pré-enregistrement", navQueue: "File d'attente", navStats: "Statistiques", navDisplay: "Écran d'appel",
  regionName: "région médicale de Ziguinchor", navGroupWelcome: "Accueil des patients", navGroupCare: "Soins", navGroupSteer: "Pilotage",
  factWaiting: "Personnes en attente", factShortest: "Attente la plus courte", factNoWait: "aucune attente", factUrgent: "Urgences en cours",
  slaTarget: "Délai cible {n} min", slaOver: "Délai cible dépassé",
  navIntakeShort: "Accueil", navQueueShort: "File", navStatsShort: "Stats", navDisplayShort: "Écran",
  titleIntake: "Pré-enregistrement", titleQueue: "File d'attente", titleStats: "Statistiques et rapport", titleDisplay: "Écran salle d'attente",
  kioskOn: "Mode borne d'accueil", kioskOnHint: "Saisie assistée, navigation verrouillée",
  kioskExit: "Maintenir pour quitter la borne", kioskEntered: "Mode borne activé. Maintenez le bouton en haut à droite pour en sortir.", kioskLeft: "Mode borne désactivé.",
  searchAction: "Rechercher une action", language: "Langue", toggleTheme: "Changer de thème",
  online: "En ligne", offline: "Hors ligne",
  syncOk: "Tout est synchronisé", syncPending: "{n} dossier en attente d'envoi||{n} dossiers en attente d'envoi", syncOffline: "Hors ligne : enregistrement local",
  offlineOn: "Hors ligne : les dossiers sont gardés sur cet appareil et seront envoyés au retour du réseau.",
  syncedToast: "{n} dossier synchronisé||{n} dossiers synchronisés",
  syncFailed: "Envoi impossible pour l'instant. Nouvel essai automatique au retour du réseau.",

  heroTitle: "Moins d'attente au centre de santé, et les urgences vues en premier.",
  heroPhotoAlt: "Soignante souriante, stéthoscope autour du cou, dans une clinique",
  howPhotoAlt: "Une infirmière s'occupe d'un jeune patient sous le regard d'un parent",
  heroSubtitle: "Remplissez votre fiche avant de venir ou avec l'agent d'accueil. Le triage estime votre priorité ; un soignant la confirme à votre arrivée.",
  step1: "Identité", step2: "Symptômes", step3: "Constantes", step4: "Vérification",
  stepOf: "Étape {n} sur 4",
  formSec1: "Qui consulte ?", lblName: "Nom complet", dictateName: "Dicter le nom", lblAge: "Âge (années)",
  lblSex: "Sexe", sexF: "Femme", sexM: "Homme",
  lblCni: "N° de carte d'identité (CNI)", cniHint: "13 chiffres, au dos de la carte. Laisser vide pour un enfant sans carte.",
  lblPhone: "Téléphone pour le rappel SMS", lblCenter: "Où allez-vous consulter ?",
  centreLoad: "{n} personne en attente||{n} personnes en attente", centreLoad0: "Pas d'attente en ce moment",
  formSec2: "Qu'est-ce qui vous amène ?", formSec2Sub: "Touchez ce qui correspond, ou décrivez-le à voix haute.",
  voiceAssistTitle: "Vous préférez parler ?",
  voiceAssistDesc: "Appuyez sur le micro et décrivez ce que vous ressentez. Le motif se remplit et les symptômes reconnus sont cochés.",
  voiceStartBtn: "Parler maintenant", voiceStopBtn: "Arrêter l'écoute", voiceListening: "Je vous écoute…",
  voiceDetected: "Reconnu : {list}", voiceUnsupported: "La dictée vocale n'est pas disponible sur ce navigateur. Essayez Chrome ou Edge.",
  voiceDenied: "Le micro est bloqué. Autorisez-le dans les réglages du navigateur.",
  listenFormBtn: "Écouter les questions", listen: "Écouter",
  speakQuestionnaire: "Bienvenue sur SantéZig. Dites votre nom et votre âge, puis touchez ce qui vous concerne : douleur à la poitrine, difficulté à respirer, saignement important, malaise ou convulsions, fièvre, vomissements, grossesse, ou suivi d'une maladie chronique.",
  sym_chest: "Douleur à la poitrine", sym_breath: "Difficulté à respirer", sym_bleed: "Saignement important", sym_faint: "Malaise ou convulsions",
  sym_fever: "Fièvre", sym_vomit: "Vomissements ou diarrhée", sym_pregnant: "Grossesse", sym_chronic: "Maladie chronique (diabète, tension…)",
  symFlag: "Signe de gravité",
  formSec3: "Depuis quand, et vos constantes", formSec3Sub: "Les constantes sont facultatives : l'agent d'accueil peut les mesurer.",
  lblDuration: "Depuis combien de jours ?", lblTemp: "Température (°C)", lblPulse: "Pouls (battements/min)", lblSpo2: "Saturation O₂ (%)",
  lblDetails: "Motif de la consultation", dictateInlineBtn: "Dicter le motif",
  phDetails: "Maux de tête depuis hier, contrôle de tension, renouvellement d'ordonnance…",
  memoTitle: "Message vocal pour le médecin", memoDesc: "Une minute au plus. Il est joint à votre dossier et reste sur cet appareil.",
  memoStart: "Enregistrer", memoStop: "Arrêter", memoRedo: "Recommencer", memoDelete: "Supprimer",
  memoSaved: "Message vocal joint au dossier.", memoUnsupported: "L'enregistrement audio n'est pas disponible sur ce navigateur.",
  formSec4: "Vérifiez avant d'envoyer", edit: "Modifier", none: "Non renseigné", noSymptom: "Aucun symptôme coché",
  consentText: "J'accepte que mes données de santé soient traitées de façon confidentielle pour mon orientation médicale.",
  prev: "Retour", next: "Continuer", submitBtn: "Envoyer mon pré-enregistrement",

  errName: "Indiquez le nom complet (au moins 2 lettres).",
  errAge: "Indiquez un âge entre 0 et 120 ans.",
  errSex: "Choisissez le sexe.",
  errCni: "Le numéro CNI comporte 13 chiffres.",
  errCniRequired: "Le numéro CNI est obligatoire à partir de 15 ans.",
  errPhone: "Numéro sénégalais attendu : 9 chiffres commençant par 70, 75, 76, 77, 78 ou 33.",
  errTemp: "Température entre 30 et 45 °C.", errPulse: "Pouls entre 20 et 250.", errSpo2: "Saturation entre 50 et 100 %.",
  errConsent: "Votre accord est nécessaire pour envoyer le dossier.",
  errFixStep: "Corrigez les champs signalés pour continuer.",

  previewTitle: "Aperçu du triage", previewHint: "Se met à jour pendant la saisie", whyTitle: "Pourquoi ce niveau",
  lvl1: "Urgent", lvl2: "Prioritaire", lvl3: "Routine", levelN: "Niveau {n}",
  advice1: "Prise en charge immédiate. Présentez-vous directement au poste infirmier d'urgence.",
  advice2: "Passage prioritaire, dans les 20 à 35 minutes environ.",
  advice3: "Consultation standard. Un créneau vous est réservé pour éviter d'attendre dans la salle.",
  waitImmediate: "Immédiat", waitAbout: "Environ {n} min",
  reasonsNone: "Aucun signe de gravité ni facteur de priorité pour l'instant.",
  r_chest: "Douleur à la poitrine", r_breath: "Difficulté à respirer", r_bleed: "Saignement important", r_faint: "Malaise ou convulsions",
  r_tempVeryHigh: "Fièvre très élevée ({v} °C)", r_tempLow: "Température basse ({v} °C)",
  r_pulseCritical: "Pouls anormal ({v}/min)", r_spo2Low: "Oxygénation basse ({v} %)", r_infantFever: "Nourrisson de moins d'un an avec fièvre",
  r_fever: "Fièvre signalée", r_pregnant: "Grossesse", r_vomit: "Vomissements ou diarrhée (risque de déshydratation)", r_chronic: "Maladie chronique à suivre",
  r_tempHigh: "Fièvre ({v} °C)", r_youngChild: "Jeune enfant ({v} ans)", r_elderly: "Personne âgée ({v} ans)", r_longDuration: "Symptômes depuis {v} jours",
  r_pulseHigh: "Pouls rapide ({v}/min)", r_spo2Borderline: "Oxygénation à surveiller ({v} %)",

  howItWorksTitle: "Comment ça marche",
  step1Title: "Vous vous enregistrez", step1Desc: "Sur votre téléphone ou avec l'agent d'accueil.",
  step2Title: "Le triage estime la priorité", step2Desc: "Les signes de gravité passent en tête de file.",
  step3Title: "Un soignant confirme", step3Desc: "Rien n'est décidé sans validation humaine.",

  issuedLabel: "Votre ticket", issuedPosition: "Place dans la file", issuedWait: "Attente estimée", issuedCentre: "Structure", issuedTime: "Enregistré à",
  issuedNote: "Ce niveau est une estimation. Un soignant le confirme à votre arrivée.",
  issuedListen: "Écouter", issuedPrint: "Imprimer le ticket", issuedNew: "Nouveau pré-enregistrement",
  issuedCountdown: "Nouvel écran dans {n} s", positionNth: "{n}ᵉ", positionFirst: "1ʳᵉ",
  speakTicket: "Ticket {ticket}. {name}. Niveau : {level}. {advice}",
  toastRegistered: "Ticket {ticket} enregistré ({level}).",
  toastUrgent: "Urgence : {name} est orienté en priorité absolue.",

  // File d'attente
  callUrgentNow: "Appeler maintenant",
  urgentBanner: "{n} urgence attend une prise en charge : {names}.||{n} urgences attendent une prise en charge : {names}.",
  searchPatient: "Rechercher un patient", searchPatientPh: "Nom, CNI ou ticket",
  all: "Tous", centre: "Structure", allCentres: "Toutes les structures", status: "Statut",
  statusActive: "Dossiers actifs", statusWaiting: "En attente", statusCalled: "En consultation", statusDone: "Terminé", statusAll: "Tous les dossiers",
  callNext: "Appeler le suivant",
  kpiWaiting: "En attente", kpiUrgent: "Urgences en attente", kpiAvgWait: "Attente moyenne", kpiDone: "Consultations terminées",
  kpiAvgWaitNote: "avant appel en consultation", kpiUrgentNote: "à voir immédiatement", kpiWaitingNote: "toutes structures", kpiDoneNote: "aujourd'hui",
  minShort: "min", years: "{n} an||{n} ans", waitingFor: "attend depuis {t}", calledAgo: "appelé il y a {t}", doneAt: "terminé à {t}",
  actFile: "Dossier", actEscalate: "Passer en urgent", actCall: "Appeler", actRecall: "Rappeler", actDone: "Terminer",
  noCni: "Sans CNI", audioMemo: "Message vocal", chronicTag: "Chronique", offlineTag: "Non synchronisé", aiChanged: "Niveau corrigé",
  emptyQueueTitle: "Personne dans cette file", emptyQueueText: "Changez les filtres, ou enregistrez un patient depuis le pré-enregistrement.",
  queueEmptyToast: "Personne n'attend dans cette file.",
  callingNow: "Appel en cours", callingGo: "Présentez-vous en salle de consultation.",
  speakCall: "Ticket {ticket}. {name}, présentez-vous en salle de consultation, s'il vous plaît.",
  toastCalled: "Ticket {ticket} appelé.", toastDone: "Consultation de {name} terminée.", toastEscalated: "{name} passe en urgent (niveau 1).",
  undo: "Annuler", undone: "Action annulée.",

  // Dossier
  dlgClinical: "Dossier clinique", dlgArrived: "Arrivé à {t}", dlgVitals: "Constantes", dlgSymptoms: "Symptômes et motif",
  dlgAi: "Proposition du triage IA", dlgAiLevel: "Le triage a proposé : {level}",
  dlgDecision: "Décision du soignant", dlgDecisionHint: "Confirmez ou corrigez le niveau. Toute correction est tracée.",
  dlgReason: "Motif de la correction", dlgReasonPh: "Ex. : douleur thoracique atypique, constantes normales à l'accueil",
  dlgNote: "Observation et conduite à tenir", dlgNotePh: "Diagnostic retenu, orientation, prescription…",
  dlgHistory: "Historique", dlgSave: "Enregistrer", dlgFinish: "Terminer la consultation", dlgClose: "Fermer",
  dlgReasonRequired: "Indiquez le motif de la correction de niveau.",
  dlgSaved: "Dossier {ticket} mis à jour.",
  h_created: "Pré-enregistré, triage IA : {level}", h_called: "Appelé en consultation", h_reclassified: "Niveau {from} → {to} : {note}",
  h_done: "Consultation terminée", h_note: "Observation ajoutée", h_synced: "Synchronisé avec le serveur",
  vTemp: "Température", vPulse: "Pouls", vSpo2: "Saturation", vDays: "Durée", daysN: "{n} jour||{n} jours",

  // Statistiques
  statsLead: "Activité de la région médicale de Ziguinchor, calculée sur les dossiers de cet appareil.",
  exportCsv: "Exporter en CSV", printReport: "Imprimer le rapport",
  stTotal: "Patients enregistrés", stTotalNote: "depuis la mise en service", stRate: "Consultations terminées", stRateNote: "{n} sur {total}",
  stWait: "Attente moyenne", stWaitNote: "entre arrivée et appel", stChronic: "Suivis chroniques", stChronicNote: "rappels SMS à programmer",
  chLevels: "Répartition par niveau", chLevelsSub: "Niveau final, après validation des soignants",
  chCentres: "Affluence par structure", chCentresSub: "Nombre de dossiers, urgences entre parenthèses",
  chHours: "Arrivées par heure et prévision", chHoursSub: "Barres : arrivées enregistrées. Pointillés : affluence attendue selon le profil habituel.",
  chArrivals: "Arrivées", chForecast: "Prévision", chPeak: "Heure la plus chargée",
  insightPeak: "Pic attendu entre {from} et {to}. Prévoir un renfort à l'accueil et au tri.",
  reportTitle: "Rapport de synthèse : région médicale de Ziguinchor", reportSub: "Édité le {date}, à partir de {n} dossiers.",
  thCentre: "Structure", thTotal: "Total", thL1: "Urgent", thL2: "Prioritaire", thL3: "Routine", thChronic: "Chroniques", thDone: "Terminés", thTotalRow: "Total région",
  reportTeam: "Équipe projet, groupe 8 (2025–2026) : Thierno Ibrahima Ba, Mouhamed Ngom, Sokhna Diarra Bousso Fall, Arona Ndaw, Mame Faty Diop. UASZ, L3 Ingénierie informatique, cours Innovations technologiques en IA.",
  csvDone: "Export CSV téléchargé.", records: "dossiers",

  // Écran salle d'attente
  boardNow: "Appel en cours", boardIdle: "Merci de patienter. Vous serez appelé par votre numéro de ticket.",
  boardNext: "Prochains passages", boardNoNext: "Personne d'autre en attente.", boardFullscreen: "Plein écran",
  boardGo: "Présentez-vous en salle de consultation", boardCentre: "Toutes structures",

  // Divers
  footerDisclaimer: "Prototype académique. Les données sont simulées et restent sur cet appareil.",
  simulate: "Simuler 5 arrivées", downloadBrief: "Cahier des charges", resetDemo: "Réinitialiser la démo",
  simulated: "5 arrivées simulées et triées.", resetDone: "Données de démonstration réinitialisées.", resetConfirm: "Réinitialiser la démo ? Tous les dossiers de cet appareil seront remplacés.",
  briefDone: "Cahier des charges téléchargé.",
  palettePh: "Que voulez-vous faire ?", paletteEmpty: "Aucune action ne correspond à « {q} ».",
  pgNav: "Aller à", pgActions: "Actions", pgPatients: "Patients", pgSettings: "Réglages",
  cmdTheme: "Basculer le thème clair ou sombre", cmdNetwork: "Simuler une coupure réseau", cmdKiosk: "Activer le mode borne", cmdLang: "Langue : {lang}",
  cmdNewPatient: "Nouveau pré-enregistrement", cmdOpenPatient: "Ouvrir le dossier {ticket}, {name}",
  printFallback: "Utilisez la fonction Imprimer de votre navigateur.",
  updateReady: "Une nouvelle version est disponible.", updateReload: "Recharger",
  voiceEngineOn: "Wolof : voix et reconnaissance de la parole par des modèles d'IA wolof (serveur SantéZig).",
  voiceEngineOff: "Modèles d'IA wolof indisponibles : la voix et la dictée utilisent le français.",
  voiceTranscribing: "Transcription en cours…",
  voiceFallbackFr: "La voix wolof nécessite le serveur SantéZig : lecture en français.",
  voiceAsrError: "La transcription a échoué. Réessayez ou écrivez le motif.",
  // Version 5 : portail, parcours en questions, espace soignant
  logoRegion: "Région médicale de Ziguinchor", navMain: "Navigation principale", navMore: "Plus d'options",
  navHome: "Portail", navPatient: "Je consulte", navCare: "Soignants", navSteer: "Pilotage", navBoard: "Écran",
  titleHome: "Portail",
  homeTitle: "Être reçu plus vite, et les urgences toujours en premier.",
  homeLead: "SantéZig prépare votre venue au centre de santé. Vous répondez à quelques questions, le triage estime votre priorité, et un soignant la confirme à votre arrivée.",
  homeStart: "Je viens consulter",
  doorPatientTitle: "Je viens consulter",
  doorPatientText: "Huit questions simples, à l'écrit ou à voix haute. Vous repartez avec un ticket et une estimation de votre attente.",
  doorCareTitle: "Espace soignant", doorCareText: "La file triée par priorité : appeler un patient, confirmer ou corriger son niveau.",
  doorSteerTitle: "Pilotage régional", doorSteerText: "Affluence par structure, délais d'attente, prévision des heures chargées et rapport imprimable.",
  doorBoardTitle: "Écran de salle d'attente", doorBoardText: "À afficher sur un téléviseur : numéro appelé, annonce vocale, noms masqués.",
  doorUrgent: "{n} urgence en attente||{n} urgences en attente",
  liveTitle: "Les structures en ce moment", liveLead: "Attente estimée pour une consultation sans signe de gravité.",
  homeLiveWaiting: "personnes attendent dans la région", homeLiveBest: "Attente la plus courte : {centre}, environ {n} min",
  pledgesTitle: "Ce que SantéZig garantit",
  pledge1Title: "Les urgences d'abord", pledge1Text: "Une douleur à la poitrine ou une difficulté à respirer place le patient en tête de file, quelle que soit son heure d'arrivée.",
  pledge2Title: "Un soignant décide toujours", pledge2Text: "Le triage propose, le soignant confirme. Chaque correction est tracée avec son motif.",
  pledge3Title: "Dans votre langue", pledge3Text: "Français, wolof, joola, pulaar et anglais, avec des pictogrammes, la lecture à voix haute et la dictée.",
  pledge4Title: "Même sans réseau", pledge4Text: "Les dossiers restent sur l'appareil et partent au serveur dès que la connexion revient.",
  listenQuestion: "Écouter la question", flowCount: "Question {n} sur {total}",
  q1Title: "Comment vous appelez-vous ?", q1Help: "Prénom et nom, comme sur votre carte d'identité.",
  q2Title: "Quel âge avez-vous ?", q2Help: "Pour un enfant, indiquez son âge à lui. Un nourrisson de moins d'un an : 0.",
  less: "Moins", more: "Plus", yearsUnit: "ans", daysUnit: "jours", optional: "facultatif",
  q3Title: "Vos numéros, pour vous retrouver", q3Help: "La carte d'identité permet de retrouver votre dossier. Le téléphone sert à vous prévenir par SMS.",
  q4Title: "Où souhaitez-vous être reçu ?", q4Help: "Le nombre de personnes qui attendent est mis à jour en direct.",
  q5Help: "Touchez tout ce qui vous concerne. Rien ne correspond ? Continuez simplement.",
  q6Title: "Depuis quand, et que se passe-t-il ?", q6Help: "Quelques mots suffisent. Vous pouvez aussi laisser un message vocal au médecin.",
  q7Title: "Vos constantes, si elles ont été mesurées",
  q8Title: "Vérifions ensemble avant d'envoyer", q8Help: "Touchez « Modifier » pour corriger une réponse.",
  skip: "Passer", memoAttached: "Joint au dossier",
  issuedTitle: "Votre ticket est prêt",
  careTitle: "File des patients", levelFilterLabel: "Filtrer par niveau", laneDone: "Terminés aujourd'hui",
  laneEmpty_waiting: "Personne n'attend", laneEmpty_called: "Aucune consultation en cours", laneEmpty_done: "Aucune consultation terminée",
  steerTitle: "Pilotage de la région",
};

const en = {
  skipLink: "Skip to content",
  appTagline: "Patient pre-registration and triage, Ziguinchor medical region",
  heroStart: "Start pre-registration", heroListen: "Listen to the instructions",
  errSummaryTitle: "There is a problem",
  footerAbout: "Pre-registration, assisted triage and queue management platform for health facilities in the Ziguinchor medical region.",
  footerProjectTitle: "The project", footerProject: "Assane Seck University of Ziguinchor, BSc Computer Engineering, group 8 (2025–2026).",
  footerStatus: "Unofficial academic prototype, presented as a proposal.",
  footerLinksTitle: "Information", footerAboutLink: "Accessibility and personal data", footerDemoTitle: "Demo",
  aboutTitle: "Accessibility and personal data",
  aboutDataTitle: "Personal data",
  aboutData: "Records are stored on the device in use and, if the server is enabled, in the health facility's database. They are never shared with third parties. Before any real deployment, the processing must be declared to Senegal's personal data protection commission (CDP), under law no. 2008-12 of 25 January 2008. Patient consent is collected at every pre-registration.",
  aboutA11yTitle: "Accessibility",
  aboutA11y: "The interface targets level AA of the international accessibility guidelines (WCAG 2.2): checked contrast, full keyboard navigation, screen reader support. It is available in French, Wolof, Joola, Pulaar and English, with pictograms, read-aloud and dictation for people who read little.",
  aboutMedTitle: "Medical responsibility",
  aboutMed: "Triage is an orientation aid based on explicit rules. It makes no diagnosis. Every level is confirmed or corrected by a clinician, and every correction is logged with its reason.",
  aboutTechTitle: "How it works",
  aboutTech: "The application works offline and syncs when the network returns. The code is open, with no dependency on a paid service, and can be hosted on government servers.",

  navIntake: "Pre-registration", navQueue: "Queue", navStats: "Statistics", navDisplay: "Call screen",
  regionName: "Ziguinchor medical region", navGroupWelcome: "Patient intake", navGroupCare: "Care", navGroupSteer: "Oversight",
  factWaiting: "People waiting", factShortest: "Shortest wait", factNoWait: "no wait", factUrgent: "Emergencies now",
  slaTarget: "Target {n} min", slaOver: "Target exceeded",
  navIntakeShort: "Intake", navQueueShort: "Queue", navStatsShort: "Stats", navDisplayShort: "Screen",
  titleIntake: "Pre-registration", titleQueue: "Queue", titleStats: "Statistics and report", titleDisplay: "Waiting room screen",
  kioskOn: "Reception kiosk mode", kioskOnHint: "Assisted entry, navigation locked",
  kioskExit: "Hold to leave kiosk mode", kioskEntered: "Kiosk mode on. Hold the top-right button to leave.", kioskLeft: "Kiosk mode off.",
  searchAction: "Search actions", language: "Language", toggleTheme: "Toggle theme",
  online: "Online", offline: "Offline",
  syncOk: "Everything is synced", syncPending: "{n} record waiting to upload||{n} records waiting to upload", syncOffline: "Offline: saved locally",
  offlineOn: "Offline: records stay on this device and upload when the network returns.",
  syncedToast: "{n} record synced||{n} records synced",
  syncFailed: "Upload failed. It will retry when the network returns.",
  heroTitle: "Shorter waits at the health centre, with emergencies seen first.",
  heroPhotoAlt: "Smiling health worker with a stethoscope in a clinic",
  howPhotoAlt: "A nurse cares for a young patient while a parent looks on",
  heroSubtitle: "Fill in your form before you come or with the reception agent. Triage estimates your priority; a nurse confirms it when you arrive.",
  step1: "Identity", step2: "Symptoms", step3: "Vitals", step4: "Review", stepOf: "Step {n} of 4",
  formSec1: "Who is the patient?", lblName: "Full name", dictateName: "Dictate name", lblAge: "Age (years)",
  lblSex: "Sex", sexF: "Female", sexM: "Male",
  lblCni: "National ID number (CNI)", cniHint: "13 digits, on the back of the card. Leave empty for a child without a card.",
  lblPhone: "Phone for SMS reminder", lblCenter: "Where will you be seen?",
  centreLoad: "{n} person waiting||{n} people waiting", centreLoad0: "No wait right now",
  formSec2: "What brings you in?", formSec2Sub: "Tap what applies, or describe it out loud.",
  voiceAssistTitle: "Prefer to speak?", voiceAssistDesc: "Press the mic and describe how you feel. The reason is filled in and recognised symptoms are ticked.",
  voiceStartBtn: "Speak now", voiceStopBtn: "Stop listening", voiceListening: "Listening…",
  voiceDetected: "Recognised: {list}", voiceUnsupported: "Voice dictation isn't available in this browser. Try Chrome or Edge.",
  voiceDenied: "The microphone is blocked. Allow it in your browser settings.",
  listenFormBtn: "Listen to the questions", listen: "Listen",
  speakQuestionnaire: "Welcome to SantéZig. Say your name and age, then tap what applies to you: chest pain, difficulty breathing, heavy bleeding, fainting or seizures, fever, vomiting, pregnancy, or a chronic condition follow-up.",
  sym_chest: "Chest pain", sym_breath: "Difficulty breathing", sym_bleed: "Heavy bleeding", sym_faint: "Fainting or seizures",
  sym_fever: "Fever", sym_vomit: "Vomiting or diarrhoea", sym_pregnant: "Pregnancy", sym_chronic: "Chronic condition (diabetes, blood pressure…)",
  symFlag: "Warning sign",
  formSec3: "Since when, and your vitals", formSec3Sub: "Vitals are optional: the reception agent can measure them.",
  lblDuration: "For how many days?", lblTemp: "Temperature (°C)", lblPulse: "Pulse (beats/min)", lblSpo2: "O₂ saturation (%)",
  lblDetails: "Reason for visit", dictateInlineBtn: "Dictate reason", phDetails: "Headache since yesterday, blood pressure check, prescription renewal…",
  memoTitle: "Voice message for the doctor", memoDesc: "Up to one minute. It is attached to your record and stays on this device.",
  memoStart: "Record", memoStop: "Stop", memoRedo: "Record again", memoDelete: "Delete",
  memoSaved: "Voice message attached.", memoUnsupported: "Audio recording isn't available in this browser.",
  formSec4: "Check before sending", edit: "Edit", none: "Not provided", noSymptom: "No symptom ticked",
  consentText: "I agree that my health data is processed confidentially for my medical triage.",
  prev: "Back", next: "Continue", submitBtn: "Send my pre-registration",
  errName: "Enter the full name (at least 2 letters).", errAge: "Enter an age between 0 and 120.", errSex: "Choose the sex.",
  errCni: "The CNI number has 13 digits.", errCniRequired: "The CNI number is required from age 15.",
  errPhone: "Senegalese number expected: 9 digits starting with 70, 75, 76, 77, 78 or 33.",
  errTemp: "Temperature between 30 and 45 °C.", errPulse: "Pulse between 20 and 250.", errSpo2: "Saturation between 50 and 100%.",
  errConsent: "Your consent is needed to send the record.", errFixStep: "Fix the highlighted fields to continue.",
  previewTitle: "Triage preview", previewHint: "Updates as you type", whyTitle: "Why this level",
  lvl1: "Urgent", lvl2: "Priority", lvl3: "Routine", levelN: "Level {n}",
  advice1: "Immediate care. Go straight to the emergency nursing station.",
  advice2: "Priority visit, within about 20 to 35 minutes.",
  advice3: "Standard visit. A time slot is reserved so you don't wait in the room.",
  waitImmediate: "Immediate", waitAbout: "About {n} min",
  reasonsNone: "No warning sign or priority factor so far.",
  r_chest: "Chest pain", r_breath: "Difficulty breathing", r_bleed: "Heavy bleeding", r_faint: "Fainting or seizures",
  r_tempVeryHigh: "Very high fever ({v} °C)", r_tempLow: "Low temperature ({v} °C)", r_pulseCritical: "Abnormal pulse ({v}/min)",
  r_spo2Low: "Low oxygen ({v}%)", r_infantFever: "Infant under one year with fever",
  r_fever: "Fever reported", r_pregnant: "Pregnancy", r_vomit: "Vomiting or diarrhoea (dehydration risk)", r_chronic: "Chronic condition follow-up",
  r_tempHigh: "Fever ({v} °C)", r_youngChild: "Young child ({v} years)", r_elderly: "Older adult ({v} years)", r_longDuration: "Symptoms for {v} days",
  r_pulseHigh: "Fast pulse ({v}/min)", r_spo2Borderline: "Oxygen to monitor ({v}%)",
  howItWorksTitle: "How it works",
  step1Title: "You register", step1Desc: "On your phone or with the reception agent.",
  step2Title: "Triage estimates priority", step2Desc: "Warning signs go to the front of the queue.",
  step3Title: "A nurse confirms", step3Desc: "Nothing is decided without human validation.",
  issuedLabel: "Your ticket", issuedPosition: "Place in queue", issuedWait: "Estimated wait", issuedCentre: "Facility", issuedTime: "Registered at",
  issuedNote: "This level is an estimate. A nurse confirms it when you arrive.",
  issuedListen: "Listen", issuedPrint: "Print ticket", issuedNew: "New pre-registration", issuedCountdown: "New screen in {n} s",
  positionNth: "#{n}", positionFirst: "#1",
  speakTicket: "Ticket {ticket}. {name}. Level: {level}. {advice}",
  toastRegistered: "Ticket {ticket} registered ({level}).", toastUrgent: "Emergency: {name} is given top priority.",
  callUrgentNow: "Call now",
  urgentBanner: "{n} emergency is waiting for care: {names}.||{n} emergencies are waiting for care: {names}.",
  searchPatient: "Search patients", searchPatientPh: "Name, ID or ticket",
  all: "All", centre: "Facility", allCentres: "All facilities", status: "Status",
  statusActive: "Active records", statusWaiting: "Waiting", statusCalled: "In consultation", statusDone: "Done", statusAll: "All records",
  callNext: "Call next",
  kpiWaiting: "Waiting", kpiUrgent: "Emergencies waiting", kpiAvgWait: "Average wait", kpiDone: "Consultations done",
  kpiAvgWaitNote: "before being called", kpiUrgentNote: "to see now", kpiWaitingNote: "all facilities", kpiDoneNote: "today",
  minShort: "min", years: "{n} yr||{n} yrs", waitingFor: "waiting {t}", calledAgo: "called {t} ago", doneAt: "done at {t}",
  actFile: "Record", actEscalate: "Mark urgent", actCall: "Call", actRecall: "Call again", actDone: "Finish",
  noCni: "No ID", audioMemo: "Voice message", chronicTag: "Chronic", offlineTag: "Not synced", aiChanged: "Level corrected",
  emptyQueueTitle: "Nobody in this queue", emptyQueueText: "Change the filters, or register a patient from pre-registration.",
  queueEmptyToast: "Nobody is waiting in this queue.",
  callingNow: "Now calling", callingGo: "Please come to the consultation room.",
  speakCall: "Ticket {ticket}. {name}, please come to the consultation room.",
  toastCalled: "Ticket {ticket} called.", toastDone: "{name}'s consultation is finished.", toastEscalated: "{name} moved to urgent (level 1).",
  undo: "Undo", undone: "Action undone.",
  dlgClinical: "Clinical record", dlgArrived: "Arrived at {t}", dlgVitals: "Vitals", dlgSymptoms: "Symptoms and reason",
  dlgAi: "AI triage suggestion", dlgAiLevel: "Triage suggested: {level}",
  dlgDecision: "Clinician decision", dlgDecisionHint: "Confirm or correct the level. Every correction is logged.",
  dlgReason: "Reason for correction", dlgReasonPh: "E.g. atypical chest pain, normal vitals at reception",
  dlgNote: "Observation and plan", dlgNotePh: "Diagnosis, referral, prescription…",
  dlgHistory: "History", dlgSave: "Save", dlgFinish: "Finish consultation", dlgClose: "Close",
  dlgReasonRequired: "Enter the reason for the level correction.", dlgSaved: "Record {ticket} updated.",
  h_created: "Pre-registered, AI triage: {level}", h_called: "Called to consultation", h_reclassified: "Level {from} → {to}: {note}",
  h_done: "Consultation finished", h_note: "Observation added", h_synced: "Synced with server",
  vTemp: "Temperature", vPulse: "Pulse", vSpo2: "Saturation", vDays: "Duration", daysN: "{n} day||{n} days",
  statsLead: "Activity in the Ziguinchor medical region, computed from the records on this device.",
  exportCsv: "Export CSV", printReport: "Print report",
  stTotal: "Registered patients", stTotalNote: "since launch", stRate: "Consultations done", stRateNote: "{n} of {total}",
  stWait: "Average wait", stWaitNote: "from arrival to call", stChronic: "Chronic follow-ups", stChronicNote: "SMS reminders to schedule",
  chLevels: "Breakdown by level", chLevelsSub: "Final level, after clinician validation",
  chCentres: "Load by facility", chCentresSub: "Number of records, emergencies in brackets",
  chHours: "Arrivals per hour and forecast", chHoursSub: "Bars: recorded arrivals. Dashes: expected load from the usual profile.",
  chArrivals: "Arrivals", chForecast: "Forecast", chPeak: "Busiest hour",
  insightPeak: "Peak expected between {from} and {to}. Plan extra staff at reception and triage.",
  reportTitle: "Summary report: Ziguinchor medical region", reportSub: "Issued on {date}, from {n} records.",
  thCentre: "Facility", thTotal: "Total", thL1: "Urgent", thL2: "Priority", thL3: "Routine", thChronic: "Chronic", thDone: "Done", thTotalRow: "Region total",
  reportTeam: "Project team, group 8 (2025–2026): Thierno Ibrahima Ba, Mouhamed Ngom, Sokhna Diarra Bousso Fall, Arona Ndaw, Mame Faty Diop. UASZ, BSc Computer Engineering, AI Technological Innovations course.",
  csvDone: "CSV export downloaded.", records: "records",
  boardNow: "Now calling", boardIdle: "Please wait. You will be called by your ticket number.",
  boardNext: "Next up", boardNoNext: "Nobody else waiting.", boardFullscreen: "Full screen", boardGo: "Please come to the consultation room", boardCentre: "All facilities",
  footerDisclaimer: "Academic prototype. Data is simulated and stays on this device.",
  simulate: "Simulate 5 arrivals", downloadBrief: "Project brief", resetDemo: "Reset demo",
  simulated: "5 simulated arrivals triaged.", resetDone: "Demo data reset.", resetConfirm: "Reset the demo? All records on this device will be replaced.",
  briefDone: "Project brief downloaded.",
  palettePh: "What do you want to do?", paletteEmpty: "No action matches “{q}”.",
  pgNav: "Go to", pgActions: "Actions", pgPatients: "Patients", pgSettings: "Settings",
  cmdTheme: "Toggle light or dark theme", cmdNetwork: "Simulate a network outage", cmdKiosk: "Turn on kiosk mode", cmdLang: "Language: {lang}",
  cmdNewPatient: "New pre-registration", cmdOpenPatient: "Open record {ticket}, {name}",
  printFallback: "Use your browser's Print command.",
  updateReady: "A new version is available.", updateReload: "Reload",
  voiceEngineOn: "Wolof: voice and speech recognition by Wolof AI models (SantéZig server).",
  voiceEngineOff: "Wolof AI models unavailable: voice and dictation use French.",
  voiceTranscribing: "Transcribing…",
  voiceFallbackFr: "Wolof voice needs the SantéZig server: reading in French.",
  voiceAsrError: "Transcription failed. Try again or type the reason.",
  logoRegion: "Ziguinchor medical region", navMain: "Main navigation", navMore: "More options",
  navHome: "Home", navPatient: "I need care", navCare: "Clinicians", navSteer: "Oversight", navBoard: "Screen",
  titleHome: "Home",
  homeTitle: "Seen sooner, with emergencies always first.",
  homeLead: "SantéZig prepares your visit to the health centre. You answer a few questions, triage estimates your priority, and a clinician confirms it when you arrive.",
  homeStart: "I need care",
  doorPatientTitle: "I need care",
  doorPatientText: "Eight simple questions, typed or spoken. You leave with a ticket and an estimated wait.",
  doorCareTitle: "Clinician area", doorCareText: "The queue sorted by priority: call a patient, confirm or correct their level.",
  doorSteerTitle: "Regional oversight", doorSteerText: "Attendance per facility, waiting times, busy-hour forecast and a printable report.",
  doorBoardTitle: "Waiting room screen", doorBoardText: "Show it on a TV: called number, voice announcement, names hidden.",
  doorUrgent: "{n} emergency waiting||{n} emergencies waiting",
  liveTitle: "Facilities right now", liveLead: "Estimated wait for a visit without warning signs.",
  homeLiveWaiting: "people waiting in the region", homeLiveBest: "Shortest wait: {centre}, about {n} min",
  pledgesTitle: "What SantéZig guarantees",
  pledge1Title: "Emergencies first", pledge1Text: "Chest pain or difficulty breathing puts the patient at the front of the queue, whatever time they arrived.",
  pledge2Title: "A clinician always decides", pledge2Text: "Triage suggests, the clinician confirms. Every correction is logged with its reason.",
  pledge3Title: "In your language", pledge3Text: "French, Wolof, Joola, Pulaar and English, with pictograms, read-aloud and dictation.",
  pledge4Title: "Even without network", pledge4Text: "Records stay on the device and reach the server as soon as the connection is back.",
  listenQuestion: "Listen to the question", flowCount: "Question {n} of {total}",
  q1Title: "What is your name?", q1Help: "First and last name, as on your identity card.",
  q2Title: "How old are you?", q2Help: "For a child, give the child's age. A baby under one year: 0.",
  less: "Less", more: "More", yearsUnit: "years", daysUnit: "days", optional: "optional",
  q3Title: "Your numbers, so we can find you", q3Help: "The identity card lets us find your record. The phone is used to notify you by SMS.",
  q4Title: "Where would you like to be seen?", q4Help: "The number of people waiting is updated live.",
  q5Help: "Tap everything that applies. Nothing matches? Just continue.",
  q6Title: "Since when, and what is happening?", q6Help: "A few words are enough. You can also leave a voice message for the doctor.",
  q7Title: "Your vital signs, if they were measured",
  q8Title: "Let's check before sending", q8Help: "Tap “Edit” to correct an answer.",
  skip: "Skip", memoAttached: "Attached to the record",
  issuedTitle: "Your ticket is ready",
  careTitle: "Patient queue", levelFilterLabel: "Filter by level", laneDone: "Finished today",
  laneEmpty_waiting: "Nobody is waiting", laneEmpty_called: "No visit in progress", laneEmpty_done: "No visit finished yet",
  steerTitle: "Regional oversight",
};

/* Joola et pulaar : traductions partielles héritées du prototype (à faire relire). */
const dyo = {
  appTagline: "Triage IA ak lopital, Ziguinchor", online: "Internet", offline: "Bumun Internet",
  navIntake: "Kati patient", navQueue: "Kati doktoor", titleIntake: "Kati patient", titleQueue: "Kati doktoor",
  heroSubtitle: "Bindul sa bopp bala ngay dem lopital.", lblName: "Kaan", lblAge: "Fuken", lblCni: "Kart identite (CNI)",
  lblPhone: "Telefon", lblCenter: "Lopital Ziguinchor", sym_fever: "Kañen", sym_chest: "Efum", sym_breath: "Efoof jafe", sym_bleed: "Fisim",
  voiceStartBtn: "Kaan léegi", voiceStopBtn: "Taxawal", submitBtn: "Yónnee", actDone: "Faj",
};
const ff = {
  appTagline: "Triage IA e cellal, Ziguinchor", online: "E Internet", offline: "Alaa Internet",
  navIntake: "Nokku ñawɗo", navQueue: "Nokku safrooɓe", navStats: "Limto", titleIntake: "Nokku ñawɗo", titleQueue: "Nokku safrooɓe", titleStats: "Limto e ciimtol",
  heroTitle: "Ustude cabbitaare e cuuɗi safrirɗi Ziguinchor.", heroSubtitle: "Winndito hade maa yahde suudu safrirdu.",
  formSec1: "Innde e humpito ñawɗo", lblName: "Innde timmunde", lblAge: "Duuɓi", lblCni: "Limre kartal (CNI)", dictateName: "Haal innde maa",
  memoTitle: "Daande ngam doktoor", lblPhone: "Telefoŋ", lblCenter: "Suudu safrirdu Ziguinchor",
  formSec2: "Laamnde ñawu e ɓanndu", formSec2Sub: "Suɓo ko muusata maa walla haal.", listenFormBtn: "Heɗo laamnde",
  voiceAssistTitle: "Ballal daande (so a waawaa winndude)", voiceAssistDesc: "Ñoƴƴu mikro o haal ko muusata maa.",
  voiceStartBtn: "Haal jooni", voiceStopBtn: "Dartin", dictateInlineBtn: "Haal sabaabu",
  sym_fever: "Nguleeki ɓalli", sym_chest: "Naawoore becce", sym_breath: "Caɗeele foofaango", sym_bleed: "Ƴiiƴam keewɗam", sym_chronic: "Ñawu duumiingu (jabet, HTA…)",
  lblDuration: "Balɗe ñawu", lblTemp: "Nguleeki (°C)", lblPulse: "Ɓernde (bpm)", lblDetails: "Cimtol ñawu (winndu walla haal)",
  phDetails: "Yeru : muuseeki hoore, tansiyoŋ…", consentText: "Mi jaɓii kuutoragol kabaruuji am ngam safrude mi.", submitBtn: "Neldu binnditagol am",
  howItWorksTitle: "Hol no SantéZig gollortoo ?", step1Title: "Binnditagol", step1Desc: "E telefoŋ walla e jaɓɓorde.",
  step2Title: "Triage IA", step2Desc: "Anndude ñawuuji jaawɗi.", step3Title: "Waktu e noddaango", step3Desc: "Tintinde safrooɓe ɗoon e ɗoon.",
  footerDisclaimer: "Kabaruuji kollitooji.", actEscalate: "Jaawɗo !", actDone: "Safru", statusDone: "Safraama",
  callingGo: "E nodda e suudu safrirdu.",
};

export const DICTS = { fr, en, wo, dyo, ff };
export const LANG_NAMES = { fr: "Français", wo: "Wolof", dyo: "Joola (Diola)", ff: "Pulaar", en: "English" };

let current = "fr";
const listeners = new Set();

export const getLang = () => current;

export function t(key, params) {
  return tIn(current, key, params);
}

/** Traduction dans une langue précise (ex. repli en français pour la voix). */
export function tIn(lang, key, params) {
  let s = DICTS[lang]?.[key] ?? fr[key] ?? key;
  if (s.includes("||")) {
    const [one, many] = s.split("||");
    const n = Number(params?.n ?? 0);
    s = (lang === "en" ? n === 1 : n <= 1) ? one : many;
  }
  if (params) s = s.replace(/\{(\w+)\}/g, (_, k) => (params[k] ?? `{${k}}`));
  return s;
}

/** Libellé lisible d'une raison de triage. */
export const reasonText = (r) => t(`r_${r.key}`, r.params ? { ...r.params, v: formatNumber(r.params.v) } : undefined);
export const levelName = (level) => t(`lvl${level}`);

export function formatNumber(v) {
  if (typeof v !== "number") return v;
  return new Intl.NumberFormat(intlLocale()).format(v);
}

/** Locales Intl : le wolof, le joola et le pulaar ne sont pas couverts partout → français. */
export const intlLocale = () => (current === "en" ? "en-GB" : "fr-SN");

/** Langue de synthèse/reconnaissance vocale disponible dans les navigateurs. */
export const speechLocale = () => (current === "en" ? "en-GB" : "fr-FR");

export function setLang(lang) {
  current = DICTS[lang] ? lang : "fr";
  document.documentElement.lang = current;
  applyTranslations();
  listeners.forEach((fn) => fn(current));
}

export const onLangChange = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };

/** Applique data-i18n (texte) et data-i18n-attr="attr:clé;attr2:clé2". */
export function applyTranslations(root = document) {
  root.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
  root.querySelectorAll("[data-i18n-attr]").forEach((el) => {
    el.dataset.i18nAttr.split(";").forEach((pair) => {
      const [attr, key] = pair.split(":").map((s) => s.trim());
      if (attr && key) el.setAttribute(attr, t(key));
    });
  });
}

/** Date longue ; en wolof : « Dibéer 29 nowàmbar ». */
const WO_DAYS = ["Dibéer", "Altine", "Talaata", "Àllarba", "Alxames", "Àjjuma", "Gaawu"];
const WO_MONTHS = ["sanwiyee", "fewriyee", "mars", "awril", "me", "suwe", "sulet", "ut", "sattumbar", "oktoobar", "nowàmbar", "desàmbar"];
export function formatLongDate(d = new Date()) {
  if (current === "wo") return `${WO_DAYS[d.getDay()]} ${d.getDate()} ${WO_MONTHS[d.getMonth()]}`;
  const s = new Intl.DateTimeFormat(intlLocale(), { weekday: "long", day: "numeric", month: "long" }).format(d);
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function formatTime(ts) {
  return new Intl.DateTimeFormat(intlLocale(), { hour: "2-digit", minute: "2-digit" }).format(ts);
}

export function formatDuration(ms) {
  const min = Math.max(0, Math.round(ms / 60000));
  if (min < 60) return `${min} ${t("minShort")}`;
  const h = Math.floor(min / 60);
  return `${h} h ${String(min % 60).padStart(2, "0")}`;
}
