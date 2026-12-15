# Télécommande escape game

Page de télécommande (téléphone) pour l'écran d'escape game : chrono, décor, son, message, écran de victoire.
Les commandes passent par le relais ntfy.sh ; il faut le code de salle affiché sur l'écran.

- `index.html` : la télécommande.
- `fin.js` : l'écran de victoire (« Bravo, vous avez réussi ! », temps en min et s, décor de Noël, Jingle Bells joué par le navigateur, sans fichier son). À inclure dans la page de l'écran.
- `fin.html` : aperçu de l'écran de victoire, pour l'essayer sur le PC.

## Deux salles, un seul chrono

Les deux PC (Salle 1 et Salle 2) ouvrent l'écran avec **le même code de salle**. La télécommande envoie chaque commande une fois ; les deux écrans la reçoivent et l'appliquent, et affichent donc le même chrono, le même décor et le même message.

Ce que l'écran doit faire :

| Sujet | Règle |
|---|---|
| Commandes | Écouter `<code>-c`, publier son état sur `<code>-s`. |
| Identité | Chaque écran tire un `id` au hasard au démarrage et le met dans chaque état publié. |
| Arrivée tardive | Un écran qui démarre (ou se recharge) envoie `{"cmd":"ping"}` et adopte l'état publié par un autre écran (temps restant, marche/pause, décor, son, message, victoire). Sans réponse, il reprend le dernier état gardé par ntfy (`<code>-s/json?poll=1&since=30m`). |
| Recalage | Tous les écrans publient leur état toutes les 30 s ; si l'écart avec l'écran d'`id` le plus petit dépasse 1 s, l'autre se recale sur lui. |

État publié par l'écran (champs ajoutés en gras) : `remainingMs, running, durationMs, room, muted, volume, message, blackout`, **`id`, `finished`, `elapsedMs`**.

## Commandes

| Commande | Effet sur l'écran |
|---|---|
| `start`, `pause`, `reset`, `add` (`sec`) | Chrono. `reset` quitte aussi l'écran de victoire. |
| `room` (`room`: 1 ou 2) | Décor. |
| `mute` (`on`), `volume` (`v`, `unmute`) | Son (et `EscapeFin.setVolume`). |
| `msg` (`text`), `msgclear` | Message à l'écran. |
| `stopall`, `resume` | Écran noir. |
| `ping` | Republier l'état. |
| **`finish`** | Mettre le chrono en pause, couper le son du décor, `finished: true`, `EscapeFin.show(elapsedMs)`. |
| **`unfinish`** | `finished: false`, `EscapeFin.hide()`, retour à l'écran normal (chrono toujours en pause). |

`elapsedMs` est le temps de jeu réel : le temps pendant lequel le chrono a tourné, sans compter les pauses ni les minutes ajoutées ou retirées.
