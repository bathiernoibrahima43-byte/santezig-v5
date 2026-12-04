# SantéZig — Pré-enregistrement, triage assisté et gestion des flux de santé

**Projet académique — L3 Ingénierie informatique (2025–2026)**
**Université Assane Seck de Ziguinchor (UASZ)** — cours *Innovations technologiques en IA*
**Groupe 8** : Thierno Ibrahima Ba, Mouhamed Ngom, Sokhna Diarra Bousso Fall, Arona Ndaw, Mame Faty Diop

---

## 1. Problématique

Les structures de santé de la région de Ziguinchor sont engorgées chaque jour par les consultations de routine, sans tri structuré à l'accueil. Les urgences attendent parfois au milieu de la file.

SantéZig propose :

- **un pré-enregistrement** sur téléphone ou sur une borne d'accueil, avec identification par CNI (NIN) ;
- **un triage explicable** en 3 niveaux (1 Urgent, 2 Prioritaire, 3 Routine) : chaque niveau affiche les règles qui l'ont déclenché ;
- **une décision humaine obligatoire** : le soignant confirme ou corrige le niveau, toute correction est justifiée et tracée ;
- **l'accessibilité** pour les personnes qui lisent peu ou pas : pictogrammes, lecture à voix haute, dictée, message vocal pour le médecin, 5 langues ;
- **le fonctionnement hors ligne**, adapté à la connectivité locale ;
- **le pilotage régional** : indicateurs, prévision des heures de pointe, rapport imprimable, export CSV.

## 2. Démarrer

| Usage | Commande | Adresse |
|---|---|---|
| Démo sans rien installer | ouvrir `dist/santezig-autonome.html` d'un double-clic | — |
| Application complète + API | `pip install -r backend/requirements.txt` puis `python backend/app.py` | http://localhost:5000 |
| Front-end seul (GitHub Pages, etc.) | `python -m http.server 8080` | http://localhost:8080 |

Quand l'application est servie par le backend Flask, elle détecte l'API automatiquement et y synchronise les dossiers. Servie seule, elle fonctionne en mode 100 % local (données dans le navigateur).

> Les modules JavaScript (`type="module"`) ne se chargent pas en `file://`. Pour ouvrir l'application d'un double-clic, utilisez la version autonome de `dist/`, régénérée par `npm install && npm run build`.

### Voix wolof (IA)

Les navigateurs ne proposent ni voix ni dictée en wolof. SantéZig s'appuie donc sur deux modèles d'IA ouverts, affinés sur le wolof et exécutés par le serveur :

| Rôle | Modèle | Licence |
|---|---|---|
| Lecture à voix haute (synthèse) | [`bilalfaye/speecht5_tts-wolof`](https://huggingface.co/bilalfaye/speecht5_tts-wolof) + vocodeur `microsoft/speecht5_hifigan` | MIT |
| Compréhension de la parole (reconnaissance) | [`M9and2M/whisper-small-wolof`](https://huggingface.co/M9and2M/whisper-small-wolof) | MIT |

```bash
pip install -r backend/requirements.txt -r backend/requirements-voice.txt
python backend/voice.py --prefetch      # une fois, avec Internet (≈ 1,5 Go)
python backend/app.py                   # puis choisir « Wolof » dans l'application
```

Ensuite, tout fonctionne hors ligne, sur un processeur ordinaire (une carte graphique accélère). En wolof :
- les consignes, les noms des symptômes et les appels en salle sont lus par la voix d'IA wolof ; les chiffres sont écrits en mots wolof avant la lecture (« tike aas ñett », « ñaar fukk ak juróom simili ») ;
- la dictée enregistre le patient, le modèle transcrit, et les symptômes cités en wolof sont cochés automatiquement (« sama dënn dafay metti » → douleur thoracique) ;
- les phrases déjà prononcées sont gardées en cache sur le serveur : les annonces répétées sont instantanées.

Sans le serveur vocal, l'application l'indique dans la carte « Bëgg ngaa wax ? » et lit les consignes en français.

Essais rapides : `python backend/voice.py --say "Dalal ak jàmm ci SantéZig." --out essai.wav` et `python backend/voice.py --transcribe enregistrement.wav`. Chaque modèle se remplace par variable d'environnement (`SANTEZIG_WO_TTS_MODEL`, `SANTEZIG_WO_ASR_MODEL`), par exemple pour tester un modèle plus récent de GalsenAI ou d'AI Hub Senegal.

**Aller plus loin : entraîner sur votre vocabulaire.** Ces modèles ont appris un wolof général. Pour reconnaître parfaitement le vocabulaire médical de Ziguinchor (noms de maladies, accents locaux), il faut les affiner sur des enregistrements réels de patients et de soignants, transcrits et consentis. C'est la prochaine étape naturelle du projet.

### Tests

```bash
npm test                                          # triage, wolof, audio (34 tests)
python -m unittest discover -s backend/tests      # API, voix wolof, parité Python/JS (16 tests)
```

Les deux moteurs de triage (JavaScript et Python) sont vérifiés avec **les mêmes cas** : `tests/triage-cases.json`.

## 3. Organisation du dépôt

```text
santezig-platform/
├── index.html                  # Coquille de l'application (accessible, sémantique)
├── manifest.webmanifest        # Application installable (PWA)
├── sw.js                       # Service worker : fonctionnement hors ligne
├── assets/
│   ├── css/main.css            # Design system complet (@layer, tokens, thèmes, impression)
│   ├── fonts/                  # Figtree (auto-hébergée)
│   ├── icons/                  # Icônes de l'application
│   └── js/
│       ├── app.js              # Démarrage, routeur, thème, raccourcis, mode borne
│       ├── config.js           # URL de l'API, durée moyenne de consultation
│       ├── core/
│       │   ├── triage.js       # Moteur de triage pur (testé)
│       │   ├── store.js        # État, persistance, migration, synchronisation entre onglets
│       │   ├── i18n.js         # 5 langues, pluriels, formats de date
│       │   ├── i18n-wo.js      # Traduction wolof complète
│       │   ├── wolof.js        # Nombres et texte wolof pour la voix
│       │   ├── voice-server.js # Client des modèles d'IA wolof
│       │   ├── wav.js          # Encodage audio pour la reconnaissance
│       │   ├── voice.js        # Dictée, synthèse vocale, enregistrement avec onde, carillon
│       │   ├── sync.js         # Réseau réel/simulé, envoi vers l'API
│       │   ├── audio-db.js     # Messages vocaux dans IndexedDB
│       │   ├── data.js         # Structures, symptômes, données de démonstration
│       │   └── dom.js          # Rendu sécurisé (anti-XSS), FLIP, View Transitions
│       ├── ui/                 # Notifications, graphiques SVG, palette de commandes
│       └── views/              # Portail, parcours patient, espace soignant, pilotage, écran TV
├── backend/
│   ├── app.py                  # API REST Flask + SQLite
│   ├── triage.py               # Même moteur de triage, côté serveur
│   ├── voice.py                # Voix wolof : synthèse et reconnaissance par IA
│   ├── requirements-voice.txt  # Dépendances d'IA (facultatives)
│   └── tests/test_api.py
├── tests/                      # Tests JS + cas partagés
├── scripts/build.mjs           # Génère dist/santezig-autonome.html
└── dist/santezig-autonome.html
```

## 4. Règles de triage

Le niveau retenu est le plus grave parmi les règles déclenchées.

| Niveau | Déclencheurs |
|---|---|
| **1 Urgent** | douleur thoracique, difficulté respiratoire, saignement important, malaise ou convulsions ; température ≥ 39,8 °C ou < 35 °C ; pouls ≥ 130 ou ≤ 45 ; SpO₂ < 92 % ; nourrisson de moins d'un an avec fièvre |
| **2 Prioritaire** | fièvre (ou 38,5 à 39,7 °C), grossesse, vomissements ou diarrhée, maladie chronique ; enfant de 6 ans ou moins ; 65 ans ou plus ; symptômes depuis 4 jours ou plus ; pouls 110 à 129 ; SpO₂ 92 à 94 % |
| **3 Routine** | aucune des règles ci-dessus |

Les constantes aberrantes (ex. 380 °C) sont ignorées. Le serveur **recalcule** toujours la proposition de l'IA : un client modifié ne peut pas la falsifier.

> ⚠️ SantéZig est un outil d'aide à l'orientation, **pas un dispositif médical**. Les seuils s'inspirent des échelles de tri d'accueil et doivent être validés par l'équipe médicale de la région avant tout usage réel.

## 5. Fonctionnalités par écran

**Portail** — page d'accueil avec quatre portes d'entrée (patient, soignant, pilotage, écran de salle), attente estimée en direct pour chaque structure, et les engagements du service (urgences d'abord, décision humaine, langues, fonctionnement sans réseau).

**Parcours patient** — huit questions, une par écran, en très grand : nom, âge et sexe, CNI et téléphone, structure (avec l'attente actuelle), symptômes illustrés avec bouton « écouter », durée et motif (dictée vocale, message vocal pour le médecin), constantes facultatives, vérification et consentement. Validation (CNI à 13 chiffres obligatoire dès 15 ans, téléphone sénégalais) avec récapitulatif des erreurs. Une échelle horizontale Routine, Prioritaire, Urgent montre l'estimation du triage en direct, avec l'attente prévue et les raisons. Ticket final imprimable et lu à voix haute.

**Mode borne d'accueil** — interface agrandie, navigation masquée, consentement pré-coché par l'agent, retour automatique à un parcours vide après chaque ticket, sortie par appui long de 1,6 s.

**Espace soignant** — chiffres du jour, bandeau d'urgence, recherche (`/`), filtres par niveau et par structure, tableau en trois colonnes (En attente triés par priorité, En consultation, Terminés aujourd'hui), barre de délai cible par niveau, appel du suivant (`N`) avec carillon et annonce vocale, passage en urgent, fin de consultation avec **Annuler**. Le dossier s'ouvre dans un volet latéral : constantes signalées, raisons de l'IA, message vocal, décision du soignant avec motif obligatoire, historique horodaté.

**Écran salle d'attente** — à afficher sur une télévision : ticket appelé en très grand, prénom et initiale seulement, bande des prochains tickets, horloge, plein écran. Mise à jour en direct quand un soignant appelle depuis un autre onglet.

**Pilotage** — mosaïque d'indicateurs, arrivées par heure avec courbe de prévision, répartition par niveau, affluence par structure, rapport de synthèse imprimable (A4), export CSV compatible Excel.

**Partout** — palette de commandes (`Ctrl K`), raccourcis `Alt 1` à `Alt 5`, 5 langues, simulation de coupure réseau. Design clair : un seul bleu, surfaces teintées, police Figtree auto-hébergée, navigation en capsule flottante (en bas de l'écran sur téléphone), couleurs de triage réservées au triage, contrastes AA et focus clavier visible. SantéZig garde sa propre identité : ni armoiries ni charte officielle de l'État.

## 6. API REST

| Méthode | Route | Rôle |
|---|---|---|
| GET | `/api/health` | état du service |
| GET | `/api/patients?centre=&status=&level=` | liste triée par priorité |
| GET | `/api/patients/<id>` | un dossier |
| POST | `/api/patients` | créer (triage recalculé côté serveur) |
| POST | `/api/patients/bulk` | synchronisation des dossiers saisis hors ligne |
| PATCH | `/api/patients/<id>` | `level` + `reason` (obligatoire si le niveau change), `status`, `doctorNote` |
| POST | `/api/triage` | calculer un triage sans enregistrer |
| GET | `/api/stats` | indicateurs, dont le taux de correction de l'IA par les soignants |
| GET | `/api/voice/status` | état des modèles d'IA wolof |
| POST | `/api/voice/tts` | `{ "text": "…", "lang": "wo" }` → audio WAV |
| POST | `/api/voice/asr?lang=wo` | audio WAV 16 kHz → `{ "text": "…" }` |

Variables d'environnement : `PORT`, `HOST`, `SANTEZIG_DB` (chemin de la base), `SANTEZIG_CORS` (origines autorisées, séparées par des virgules).

## 7. Sécurité et données

- Rendu HTML systématiquement échappé (protection XSS) ; export CSV protégé contre l'injection de formules.
- Validation des entrées côté client **et** côté serveur ; en-têtes de sécurité ; réponses API jamais mises en cache.
- Police auto-hébergée Public Sans (licence libre OFL, conçue pour les services publics numériques) : aucune requête vers des services de polices tiers.
- Photos : [Carmel Nsenga](https://www.pexels.com/photo/a-laughing-woman-in-a-doctors-gown-18844981/) et [Speak Media Uganda](https://www.pexels.com/photo/nurse-caring-for-child-in-hospital-setting-34185202/) sur Pexels (licence Pexels, usage libre). Elles sont chargées depuis images.pexels.com puis gardées en cache par l'application pour le mode hors ligne ; sans réseau au premier lancement, un fond neutre les remplace. Pour un déploiement réel, remplacez-les par des photos des structures de Ziguinchor, prises avec l'accord des personnes.
- Les messages vocaux restent sur l'appareil (IndexedDB).
- Avant un déploiement réel : authentification des soignants, HTTPS, chiffrement de la base, journal d'accès, conformité à la loi sénégalaise n° 2008-12 sur les données personnelles (déclaration à la CDP).

## 8. Limites connues

- La traduction wolof est complète (`assets/js/core/i18n-wo.js`, 320 textes) mais **doit être relue par des locuteurs natifs**, idéalement des soignants : une consigne médicale mal comprise peut avoir des conséquences. Les traductions joola et pulaar restent partielles (repli en français).
- La voix et la dictée wolof demandent le serveur vocal (voir plus haut). La qualité dépend des modèles publics utilisés : elle doit être évaluée avec de vrais patients avant tout usage réel. En joola et en pulaar, il n'existe pas encore de modèle intégré : la voix passe en français.
- Le profil horaire de prévision est illustratif ; il doit être recalibré avec les registres des structures.
