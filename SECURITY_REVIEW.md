# Revue de sécurité — Game Settings Optimizer v0.1.0

Date : 2026-11-16
Périmètre : tout le code (`electron/`, `shared/`, `src/`, `index.html`, `package.json`), les dépendances et l'exécutable packagé Windows.
Méthode : revue manuelle, revue indépendante par un agent `security-reviewer`, `npm audit`, puis vérifications dynamiques sur le binaire packagé.

Contexte de menace : application de bureau locale, mono-utilisateur, sans serveur. Les seules entrées externes sont l'API IGDB/Twitch, un fichier JSON importé par l'utilisateur, et un éventuel contenu malveillant qui atteindrait le moteur de rendu (Chromium).

## Résultat

| Sévérité | Trouvées | Corrigées | Restantes |
|---|---|---|---|
| CRITICAL | 0 | — | 0 |
| HIGH | 1 (dépendance) | 1 | 0 |
| MEDIUM | 3 | 2 | 1 (accepté, hors cible) |
| LOW | 6 | 4 | 2 (acceptés) |

`npm audit --omit=dev` : **0 vulnérabilité** dans ce qui est livré.

## Constats et corrections

### HIGH — Runtime Electron vulnérable (corrigé)
- **Constat** : Electron 33 est en fin de vie. La première montée en version, vers la 41, restait dans la plage vulnérable (≤ 42.11.15). Avis concernés : héritage du sandbox par les popups, lectures cross-origin via les handlers `file:`, attribution de permissions…
- **Correction** : passage à **Electron 44.11.3**, une branche maintenue hors de la plage vulnérable, avec better-sqlite3 13.2.0.
- **Vérification** : `process.versions.electron = 44.11.3`. Les 4 scripts de vérification de la base passent, et l'exécutable packagé démarre et ouvre sa base.

### MEDIUM — Exécutable packagé non durci (corrigé)
- **Constat** : avec les « fuses » Electron par défaut, `ELECTRON_RUN_AS_NODE`, `NODE_OPTIONS` et `--inspect` restaient actifs. Le code de l'app (sous `resources/`) pouvait aussi être remplacé dans un dossier d'installation accessible en écriture.
- **Correction** : `scripts/after-pack.cjs` (`@electron/fuses`) désactive `RunAsNode`, `EnableNodeOptionsEnvironmentVariable` et `EnableNodeCliInspectArguments`. Il active `EnableEmbeddedAsarIntegrityValidation`, `OnlyLoadAppFromAsar` et `EnableCookieEncryption`. L'archive asar est activée.
- **Vérification** : `npx @electron/fuses read` confirme chaque fuse. Lancé avec `ELECTRON_RUN_AS_NODE=1`, le binaire n'exécute pas le script et ouvre l'interface normale.

### MEDIUM — Origine IPC acceptée trop largement (corrigé ; classé LOW par l'agent, remonté ici)
- **Constat** :
  - N'importe quelle page `file://` pouvait appeler l'IPC, et `will-navigate` autorisait tout `file://`. Électron ouvre par défaut un fichier `.html` glissé dans la fenêtre : cette page aurait hérité de `window.api` et pu supprimer des configs ou les identifiants IGDB sans confirmation.
  - Le contrôle en mode dev par `startsWith` acceptait `localhost:51730` ou `localhost:5173.evil.com`.
- **Correction** : `electron/app-url.cjs` compare à l'URL exacte de `dist/index.html`, ou à l'origine exacte du serveur de dev. Le wrapper `handle()` exige en plus que l'expéditeur soit la frame principale. Le même contrôle s'applique à `will-navigate` et `will-redirect`.

### MEDIUM — Dépendance du chiffrement des secrets à l'OS (accepté)
- `safeStorage` refuse d'écrire si le chiffrement est indisponible : aucun repli en clair.
- Sous Windows (seule cible), DPAPI protège contre les autres comptes, mais pas contre un processus du même utilisateur. C'est inhérent au modèle.
- **À faire si une cible Linux est ajoutée** : refuser le backend `basic_text` (`safeStorage.getSelectedStorageBackend()`).

### LOW — corrigés
- **CSP de production** : `ws://localhost:5173` était livré dans `connect-src`. Un plugin Vite le retire au build ; la CSP de `dist/index.html` vérifiée est `connect-src 'self'`.
- **Durcissement complémentaire** : `webviewTag: false`, refus de `will-attach-webview` sur tous les `webContents`, `setPermissionCheckHandler(() => false)` en plus du handler de requêtes, et DevTools désactivés dans l'app packagée.
- **Taille des entrées** : `games:search` refuse les termes de plus de 200 caractères avant tout traitement.
- **Observabilité** : les erreurs inattendues sont consignées côté processus principal (`console.error`). Le moteur de rendu ne reçoit toujours que `Erreur interne`.

### LOW — acceptés
- **`style-src 'unsafe-inline'`** : nécessaire pour les styles en ligne de React. Il n'existe aucun point d'injection HTML (pas de `dangerouslySetInnerHTML` ; React échappe tout le texte), et `script-src 'self'` reste strict.
- **Écart entre stat et lecture à l'import** : la limite de 1 Mo est revérifiée après lecture (`parseConfigExport`), donc ce n'est pas exploitable.

## Contrôles vérifiés sans problème
- **webPreferences** : `contextIsolation`, `sandbox`, `webSecurity` actifs, `nodeIntegration` désactivé.
- **Preload** : il n'expose que `invoke` avec une liste blanche de 19 canaux, sans fuite d'`ipcRenderer`.
- **Validation IPC** : les 19 handlers passent par `handle()` et valident leurs entrées.
  - Configs et retours : listes blanches de champs, contrôle des types, bornes, rejet de NaN/Infinity. Aucune affectation de masse possible.
  - Identifiants : entiers strictement positifs.
- **SQL** : 100 % de requêtes préparées ; les seules interpolations sont des constantes.
- **Requête IGDB (Apicalypse)** : le terme est nettoyé (suppression de `" \ ; { }` et des caractères de contrôle, 80 caractères maximum) puis placé dans une chaîne entre guillemets. Les tests montrent qu'on ne peut pas sortir de la chaîne.
- **Secrets IGDB** : chiffrés, jamais renvoyés au moteur de rendu (le statut ne renvoie que des booléens), format validé, envoyés dans le corps POST et non dans l'URL, jeton gardé en mémoire uniquement.
- **Réseau** : hôtes HTTPS codés en dur, `redirect: 'error'`, timeout de 8 s, réponses vérifiées par type (`mapGame`). Les URL de covers sont construites localement à partir d'un `image_id` validé par regex.
- **Import JSON** : 1 Mo maximum, 100 configs maximum, format et version vérifiés, chaque config validée et copiée champ par champ. La pollution de prototype est couverte par un test.
- **Moteur de rendu** : aucun `innerHTML`, `eval` ni lien externe ; `referrerPolicy="no-referrer"` sur les images.
- **Contenu packagé** : uniquement `dist`, `electron` et `shared` ; aucun script, plan ou secret embarqué.

## Risques résiduels et recommandations
1. **Node 20.18 sur le poste** : les paquets `electron` ≥ 44 exigent Node ≥ 22 pour s'installer, et le binaire SQLite ne peut pas être recompilé sans Visual Studio. Un `npm ci` neuf échouera tant que Node n'est pas passé à **22 LTS**. Recommandation : mettre Node à jour (décision laissée à l'utilisateur, car elle modifie le poste).
2. **Outillage de build** (`npm audit`, dev uniquement) : 6 alertes moyennes dans electron-builder (`minimatch` ReDoS via `@electron/universal`), non livrées. À revoir lors de la prochaine version d'electron-builder.
3. **Installateur non signé** : SmartScreen avertira, et l'intégrité de l'installateur n'est pas garantie hors canal sûr. Une signature de code est à prévoir pour toute diffusion publique.
4. **Rester à jour sur Electron** : la branche 44 est maintenue aujourd'hui. Suivre les versions de sécurité (une branche dure environ 6 mois).

---

# Revue V1.1 — catalogue élargi, cache de covers, nouvelle interface

Date : 2026-11-28
Méthode : revue indépendante (agent `security-reviewer`) ciblée sur les nouveautés, `npm audit`, tests dédiés (`scripts/check-cover-cache.cjs`, `shared/covers.test.ts`).

## Nouvelle surface d'attaque
- **Cache de covers** (`electron/cover-cache.cjs`, `shared/covers.cjs`) : le processus principal interroge l'API publique Steam `IStoreBrowseService/GetItems` pour obtenir le chemin de la vraie cover, la télécharge depuis `shared.steamstatic.com`, puis la sert au moteur de rendu via le protocole interne `gso-cover://steam/<appid>`.
- **Nouveaux canaux IPC** : `reco:preview` et `reco:compute`, calculs sans enregistrement.
- **Config active** : son identifiant est mémorisé dans le `localStorage` du moteur de rendu.
- **Migrations 4 à 6** : nouvelles colonnes avec contraintes `CHECK`.

## Résultat
| Sévérité | Trouvées | Corrigées | Restantes |
|---|---|---|---|
| CRITICAL / HIGH / MEDIUM | 0 | — | 0 |
| LOW | 4 | 2 | 2 (acceptés) |

`npm audit --omit=dev` : **0 vulnérabilité**. Electron mis à jour en **44.11.6**, dernier correctif de la branche 44.

## Constats
### LOW — cache de covers sans limite ni mémoire des échecs (corrigé)
- **Constat** : un code compromis dans le moteur de rendu pouvait parcourir `gso-cover://steam/1…99999999`. Chaque réponse valide écrivait jusqu'à 2 Mo, et chaque échec relançait deux ou trois requêtes vers Steam.
- **Correction** : seuls les appids présents dans la table `games` sont servis (requête préparée). Le cache est plafonné à 2000 fichiers, et un échec est mémorisé 10 minutes.
- **Vérification** : appid inconnu sans aucun appel réseau, plafond respecté, échec mémorisé puis réessayé après 10 minutes. Ce dernier test a aussi révélé et fait corriger une condition qui traitait un horodatage de 0 comme absent.

### LOW — variable `VITE_DEV_SERVER_URL` honorée dans l'app installée (corrigé)
- **Constat** : lancée avec cette variable, l'app packagée aurait chargé et approuvé une origine choisie par l'appelant.
- **Correction** : la variable n'est lue que si `!app.isPackaged`.

### LOW — `reco:preview` synchrone dans le processus principal (accepté)
Le coût est borné : 500 jeux au maximum, environ 4 presets par jeu. Il n'est déclenchable que par la page de l'app, dont l'origine est vérifiée.

### LOW — croissance de la table `games` via le cache IGDB (accepté)
Au plus 20 lignes par recherche IGDB. Les aperçus sont bornés par `LIMIT 500`, ce qui garde les jeux intégrés en tête.

## Contrôles vérifiés sans problème
- **Validation des entrées réseau** :
  - Appid : `^[1-9]\d{0,7}$`.
  - Chemin de la cover : `^[0-9a-f]{40}/library_capsule(_2x)?\.jpg$`, rattaché au bon appid.
  - Hôtes : codés en dur et revérifiés (`https` et hôte exact), `redirect: 'error'`, délai de 10 s, réponse de l'API plafonnée à 256 Ko.
- **Contenu des images** : type JPEG ou PNG exigé et confirmé par la signature binaire. Taille comprise entre 8 Ko et 2 Mo, contrôlée pendant le flux. Écriture atomique (fichier temporaire `wx` puis renommage) confinée au dossier du cache.
- **Protocole interne** : hôte `steam` seul, chemin `/<chiffres>`, aucun paramètre accepté. Il ne lit aucun autre fichier. Réponses avec `nosniff` et un type tiré de la signature binaire.
- **Privilèges du schéma** : `standard` et `secure` seulement. Ni `bypassCSP`, ni `supportFetchAPI`, ni `corsEnabled` : un `fetch` depuis la page est bloqué. La navigation vers ce schéma est refusée.
- **CSP** : `img-src 'self' data: gso-cover: https://images.igdb.com`. Le `ws://localhost:5173` du mode développement est retiré au build.
- **Nouveaux canaux IPC** : passent par `handle()` (frame principale et URL exacte de l'app), `validateId`, requêtes préparées, rien n'est enregistré et aucun secret n'est renvoyé.
- **Moteur de rendu** :
  - Une URL de cover n'est construite qu'après un contrôle « entier > 0 ».
  - `steam_appid` ne provient que du seed. `cover_url` ne provient que de `mapGame`, avec un `image_id` validé par regex.
  - Le `localStorage` ne contient qu'un identifiant revalidé et rapproché de la liste chargée.
- **Migrations** : SQL constant, contraintes `CHECK` correctes, seed en requêtes préparées.
- **Packaging** : `scripts/` n'est pas embarqué.

## Remarque
Le `fetch` du processus principal (undici) ignore le proxy système et le magasin de certificats Windows. Ça peut empêcher le téléchargement des covers derrière un proxy d'entreprise ; ce n'est pas un problème de sécurité.
