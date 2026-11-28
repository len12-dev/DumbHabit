# Bugs connus

## Ouverts

- **Chip Pomodoro bloqué dans la barre d'état** : après avoir lancé le Pomodoro, la barre d'état (à gauche de l'heure) affiche une icône ✓ et « 25:00 » fixe, alors que le minuteur ne tourne pas. Probablement une notification live Pomodoro restée active après l'arrêt, ou un texte court non mis à jour. À vérifier : état de `PomodoroEngine` et `renderLive` quand on met en pause, réinitialise ou que la phase se termine.

## Notes de publication

- Codes de version : téléphone = numéro de run × 10, montre = numéro de run × 10 + 1. Un code déjà envoyé à la Play Console (230 pour le téléphone) ne peut pas être réutilisé : il faut un build plus récent.
