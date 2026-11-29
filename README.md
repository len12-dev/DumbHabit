# DumbHabit

Application de messagerie mobile (Android / iOS) inspirée de Beeper, avec son serveur.

- `server.js` : serveur Node sans dépendance (API JSON, données dans `data/db.json`)
- `mobile/` : application React Native (Expo SDK 58)

## Lancer

1. Serveur (sur votre ordinateur) :
   ```sh
   npm start            # écoute sur le port 3000
   ```
2. Application :
   ```sh
   cd mobile
   npm install
   EXPO_PUBLIC_API_URL=http://<IP-de-votre-PC>:3000 npx expo start
   ```
   Scannez le QR code avec **Expo Go** sur votre téléphone (même Wi-Fi que le PC).
   L'adresse du serveur peut aussi être changée dans l'app : Réglages → Server.

## Compiler un APK installable

```sh
cd mobile
npx eas-cli build -p android --profile preview
```

## API

| Méthode | Route | Rôle |
|---|---|---|
| GET | `/api/state` | réglages + liste des conversations |
| GET | `/api/conversations/:id` | conversation avec ses messages |
| PATCH | `/api/conversations/:id` | `archived`, `pinned`, `muted`, `read` |
| POST | `/api/conversations/:id/messages` | envoyer `{ text }` |
| PATCH | `/api/settings` | modifier thème / préférences |
| POST | `/api/settings/reset` | réinitialiser les réglages |
