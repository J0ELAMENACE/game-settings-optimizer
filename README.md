<p align="center"><img src="build/icon.png" width="128" alt="Logo"></p>

# Game Settings Optimizer

Application de bureau Windows qui recommande les réglages graphiques optimaux d'un jeu selon la configuration du PC, la résolution et les FPS visés.

![Interface HUD](design-proposals/B-hud-cyberpunk.png)

## Fonctionnalités

- **Détection automatique du matériel** (CPU, GPU, VRAM, RAM, écran) et gestion de plusieurs configs (fixe, portable).
- **Bibliothèque de 46 jeux** avec presets détaillés, dont les titres les plus exigeants (Cyberpunk 2077, Indiana Jones, Monster Hunter Wilds, Stalker 2…), covers Steam mises en cache localement.
- **Recherche exhaustive** via l'API IGDB (optionnelle, identifiants Twitch chiffrés localement).
- **Cible par jeu** : choix de la résolution et des FPS visés, recommandation recalculée en direct.
- **Recommandation par réglage** : textures, ombres, anticrénelage, effets, distance, upscaling DLSS/FSR/XeSS, ray tracing.
- **Alertes** : carte non compatible ray tracing, goulot CPU, cible hors de portée, FPS au-delà de la fréquence de l'écran.
- **Retours de session** (FPS mesurés, benchmark natif, avis) qui ajustent les recommandations suivantes.
- Historique des analyses, export/import JSON des configs, fonctionnement hors ligne.

## Installation (utilisateur)

Télécharger `Game Settings Optimizer Setup x.y.z.exe` depuis les [Releases](https://github.com/J0ELAMENACE/game-settings-optimizer/releases/latest) et l'exécuter.

> L'installateur n'est pas signé : Windows SmartScreen peut afficher un avertissement (« Informations complémentaires » → « Exécuter quand même »).

## Compiler depuis les sources

```powershell
git clone https://github.com/J0ELAMENACE/game-settings-optimizer.git
cd game-settings-optimizer
```

Prérequis : Windows 10/11 x64, [Node.js 22 LTS](https://nodejs.org) (Node 20 fonctionne, le script contourne la limite d'Electron).

```powershell
powershell -ExecutionPolicy Bypass -File scripts\build.ps1
```

Le script installe les dépendances (`npm ci`), télécharge Electron, lance la vérification des types et les tests, puis produit l'installateur dans `release\`. Option `-SkipTests` pour aller plus vite.

### Développement

```powershell
npm ci
npm run dev        # Vite + Electron avec rechargement
npm test           # tests unitaires (vitest)
npm run typecheck
```

## Stack

Electron 44 · React 18 · TypeScript · Vite 6 · Tailwind 3 · SQLite (better-sqlite3) · systeminformation · fuse.js · vitest · electron-builder (NSIS)

## Architecture

```
electron/   processus principal : fenêtre, IPC validé, base SQLite, cache des covers, client IGDB
shared/     logique commune : moteur de recommandation, seed des jeux, validation
src/        interface React (design system HUD dans src/ui/hud.tsx)
scripts/    build et scripts de vérification
```

Le moteur (`shared/engine.cjs`) calcule un score à partir des performances GPU, CPU et RAM, le corrige selon la résolution, les FPS visés et les retours de l'utilisateur, puis choisit le palier de réglages du jeu.

## Sécurité

`contextIsolation`, `sandbox`, pas de `nodeIntegration`, API IPC sur liste blanche avec contrôle d'origine, CSP stricte, fuses Electron durcies, secrets chiffrés via `safeStorage`, téléchargement des covers confiné à l'hôte Steam. Détails dans [SECURITY_REVIEW.md](SECURITY_REVIEW.md).

## Licence

[CC BY-NC 4.0](LICENSE) — usage non commercial, attribution à J0ELAMENACE.
