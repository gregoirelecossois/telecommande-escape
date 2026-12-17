# Télécommande escape game

- `index.html` : la télécommande (téléphone) : chrono, décor, son, message, écran de victoire.
- `fin.js` : l'écran de victoire (« Bravo, vous avez réussi ! », temps en min et s, décor de Noël, Jingle Bells joué par le navigateur, sans fichier son).
- `fin.html` : aperçu de l'écran de victoire, pour l'essayer dans un navigateur.
- `noel.js` : le décor 3 « Noël, cheminée » (salon, feu qui crépite, sapin, chaussettes, guirlande, cadeaux) et son ambiance sonore : « Mon beau sapin » en accéléré, encore plus vite pendant les 10 dernières minutes. `noel.html` : son aperçu.
- `ecran/` : le code de l'appli Windows « Ecran Escape Game » (Electron) ; `ecran/dist/app.asar` est l'appli prête à installer.

Les commandes passent par le relais ntfy.sh, avec le code de salle affiché sur l'écran.

## Mettre à jour l'appli de l'écran

1. Fermer l'appli (Ctrl+Q).
2. Dans le dossier de l'appli, ouvrir `resources` et renommer `app.asar` en `app.asar.ancien` (pour pouvoir revenir en arrière).
3. Y copier le nouveau `ecran/dist/app.asar`.
4. Relancer `EcranEscapeGame.exe` : un fichier `config.json` contenant le code de la salle apparaît à côté du `.exe`.

## Deux salles, un seul chrono

Copier **tout le dossier de l'appli** (avec `config.json` et le dossier `media`) sur le PC de l'autre salle. Les deux écrans ont alors le même code : la télécommande les pilote ensemble, et la pastille indique « 2 écrans connectés ».

- Chaque commande (télécommande ou clavier d'un des PC) arrive sur les deux écrans : même chrono, même décor, même message, même écran de victoire.
- Un PC allumé ou redémarré en cours de partie reprend le chrono de l'autre en moins d'une seconde.
- Si un écran a raté une commande (coupure réseau), il se recale sur l'autre au prochain état publié. La télécommande signale un écart de plus de 2,5 s.

Si `config.json` n'apparaît pas (dossier protégé en écriture), le créer à la main sur les deux PC : `{ "code": "escape-…" }` avec le code affiché par l'écran (touche H).

## « Écran injoignable » sur la télécommande

La pastille dit pourquoi :

- **Relais ntfy.sh saturé, réessaie vers …** : le quota du relais est atteint pour l'adresse Internet (souvent celle de l'établissement). Passer le téléphone en 4G aide pour envoyer les commandes ; l'écran (touche H) affiche aussi « Limite du relais ntfy.sh atteinte » quand c'est lui qui est bloqué.
- **Écran injoignable : vérifie que le code de l'écran est …** : la commande est partie mais aucun écran n'a répondu. Comparer avec le code affiché sur l'écran (touche H) ; s'il diffère, toucher « changer » en bas de la télécommande.

L'écran ne dépend plus de l'heure du PC : avant, un PC en avance ou en retard de plus de 2 min ignorait toutes les commandes tout en affichant « Prêt : télécommande par Internet ».

## Écran de victoire

Bouton **Victoire !** de la télécommande (deux appuis) ou touche **V** sur le PC. Le chrono s'arrête et l'écran affiche « Bravo, vous avez réussi ! Votre temps est de 32 min 14 s » avec la musique. Le temps est le temps de jeu réel : les pauses ne comptent pas, ni les minutes ajoutées ou retirées. « Quitter l'écran de victoire » (ou V) revient au décor ; Démarrer ou Remettre à 45:00 le quittent aussi.

## Commandes (sujet `<code>-c`)

`start`, `pause`, `toggle`, `reset`, `add` (`sec`), `set` (`ms`), `room` (`room` : 1 « Pour quelques $ », 2 « Hiver, neige », 3 « Noël, cheminée »), `mute` (`on`), `volume` (`v`, `unmute`), `msg` (`text`), `msgclear`, `stopall`, `resume`, `ping`, `finish`, `unfinish`.

L'écran publie son état sur `<code>-s` : `remainingMs, durationMs, running, room, muted, volume, blackout, message, t, id, finished, elapsedMs, lastCmd`. Il ne publie qu'après une commande ou un `ping` (aucun signe de vie périodique) : ntfy.sh limite le nombre de messages par jour et par adresse IP, et les PC des salles partagent la même adresse. La télécommande ouverte envoie un `ping` après 4 min sans nouvelles. Les écrans écoutent aussi ce sujet pour se recaler : celui dont la dernière commande est la plus récente fait foi ; à égalité, celui qui a le plus petit `id`.

## Fabriquer `app.asar`

```bash
ecran/build.sh ecran/dist
```
