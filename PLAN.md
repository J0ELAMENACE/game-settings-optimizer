# Game Settings Optimizer — Plan de dev V1

Stack : Electron + React + TypeScript + Vite + Tailwind + SQLite (better-sqlite3) + systeminformation + fuse.js.
Dark mode par défaut, covers de jeux bien visibles.

Règles sécu Electron dès le départ : `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, preload avec `contextBridge` exposant une API IPC minimale, validation de tous les arguments IPC côté main, requêtes SQL paramétrées uniquement, CSP stricte, clé API stockée via `safeStorage`, pas de `shell.openExternal` sur URL non validée.

Chaque tâche : implémenter → vérifier (`npm run typecheck`, `npm test`, build) → cocher.

## Phase 1 — Fondations
- [x] Init projet (package.json, Vite, TS, Tailwind, Electron main/preload sécurisés), `npm install`, `npm run dev` démarre
- [x] Schéma SQLite + migrations : `configs`, `games`, `game_presets`, `recommendations`, `feedback`, `settings`
- [x] Détection hardware auto (`systeminformation`) via IPC + écran "Mes configs" (détection, édition, multi-configs portable/fixe)

## Phase 2 — Base de jeux exhaustive + moteur
- [x] Recherche de jeux exhaustive via API IGDB (identifiants Twitch saisis dans Paramètres, chiffrés `safeStorage`), cache SQLite, covers affichées ; fallback recherche locale fuse.js sur le seed hors-ligne
- [x] Seed ~20 jeux populaires avec presets détaillés (exigences min/reco/ultra + réglages par palier)
- [x] Moteur heuristique : scores GPU (table tiers + VRAM), CPU (threads/fréquence), RAM, résolution/refresh → palier ; pour jeux sans preset : estimation par année de sortie + genre ; tests unitaires (vitest)

## Phase 3 — Recommandation
- [x] Associer config ↔ jeu, calculer et afficher la reco par catégorie (textures, ombres, AA, upscaling DLSS/FSR, etc.), historique des recos

## Phase 4 — Feedback
- [x] Formulaire post-session (FPS observé, benchmark natif, réglages testés, avis) + pondération du score par les feedbacks ; tests

## Phase 5 — Polish
- [x] Cohérence UI dark, états vides/erreurs, export/import JSON des configs (validation du schéma à l'import)
- [x] Build packagé Windows (`npm run dist:win`)

## Phase finale
- [x] Revue de sécurité complète (agent security-reviewer + `npm audit`), corriger CRITICAL/HIGH, rapport `SECURITY_REVIEW.md`
- [x] Lancer `/graphify` sur le dossier game-settings-optimizer (graphe de connaissances du code)

---

# V1.1 — Catalogue élargi, covers, nouvelle interface

Direction d'interface retenue : **B — HUD cyberpunk** (maquette `design-proposals/B-hud-cyberpunk.html`).

Covers : **Steam + cache local**. Le processus principal télécharge une seule fois la cover 600×900 depuis le CDN Steam (`shared.cloudflare.steamstatic.com`, sans clé API) et la garde dans `userData/covers/<appid>.jpg` ; l'app fonctionne ensuite hors ligne. Le moteur de rendu n'accède jamais au réseau pour les images : il les lit via un protocole interne `gso-cover://steam/<appid>` (appid entier validé, chemin confiné au dossier du cache). Téléchargement durci : hôte fixe, HTTPS, `redirect: 'error'`, timeout, type `image/jpeg` ou `image/png` exigé, taille max 2 Mo, écriture atomique. Jeux absents de Steam (Valorant, LoL, Fortnite, Minecraft, Alan Wake 2) : cover IGDB si configuré, sinon visuel généré. Aucune image embarquée dans l'installateur.

## Phase 6 — Catalogue
- [x] Ajouter `steam_appid` aux jeux (migration + seed) et vérifier chaque appid via l'API publique Steam (`appdetails`) et chaque cover (HTTP 200) — script `scripts/check-covers.cjs`
- [x] Cache local des covers : téléchargement durci côté main, protocole `gso-cover://`, CSP `img-src 'self' data: gso-cover: https://images.igdb.com`, repli visuel généré ; tests (validation appid, refus mauvais type/taille, confinement du chemin)
- [x] Ajouter ~26 jeux gourmands avec presets : Indiana Jones et le Cercle Ancien, Star Wars Outlaws, Avatar: Frontiers of Pandora, Dragon's Dogma 2, Monster Hunter Wilds, Assassin's Creed Shadows, S.T.A.L.K.E.R. 2, Silent Hill 2, Final Fantasy XVI, Final Fantasy VII Rebirth, Kingdom Come: Deliverance II, Doom: The Dark Ages, Battlefield 6, Ghost of Tsushima, Horizon Forbidden West, Marvel's Spider-Man 2, The Last of Us Part I, Dead Space, Resident Evil 4, A Plague Tale: Requiem, Hellblade II, Dying Light 2, Metro Exodus Enhanced, Ratchet & Clank: Rift Apart, Clair Obscur: Expedition 33, Borderlands 4 (→ 46 jeux)
- [x] Moteur : drapeaux `rtRequired` (jeux exigeant une carte ray tracing : Indiana Jones, Doom TDA, Metro EE…) et `cpuHeavy` (Dragon's Dogma 2, MSFS, Stalker 2) → avertissement « carte non compatible » / goulot CPU renforcé ; tests

## Phase 7 — Nouvelle interface (direction choisie)
- [x] Design system : tokens couleurs/typo/espacements de la direction choisie, composants de base (bouton, carte, chip, jauge, panneau)
- [x] Bibliothèque : grille de covers, filtres (Très exigeants, Ray tracing, Compétitif, Récents), recherche, palier recommandé sur chaque cover pour la config active
- [x] Panneau / vue de recommandation : visuel du jeu, palier, jauges GPU/CPU/RAM, réglages, goulot, retours
- [x] Refonte des écrans Configs, Historique, Paramètres + sélecteur de config active global
- [x] Vérification visuelle (captures Electron de chaque écran) et accessibilité de base (focus clavier, contrastes)

## Phase finale V1.1
- [x] Revue de sécurité complète des changements (agent security-reviewer + `npm audit`), mise à jour de `SECURITY_REVIEW.md`
- [x] Rebuild installateur Windows + `/graphify --update`

---

# V1.2 — Cible résolution + FPS par jeu

- [x] Moteur : cible optionnelle `{ width, height, fps }` → facteur résolution + facteur FPS `(60/fps)^0.6`, avertissements (cible hors de portée, FPS > fréquence écran) ; tests
- [x] IPC `reco:compute` / `reco:create` avec cible validée (`validateTarget` : résolution bornée, FPS ∈ 30/60/90/120/144/165/240/360)
- [x] UI : sélecteurs Résolution / FPS visés dans le panneau d'analyse (`TargetPicker`), recalcul immédiat, cible enregistrée avec l'analyse
- [x] Vérif : typecheck, 176 tests, build, `check-reco` (cible), capture Electron
