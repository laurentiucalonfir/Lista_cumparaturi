# Specificație de securitate Firestore — Coșul Meu

## 1. Invarianți de date
1. Fiecare document din `/users/{userId}` și `/users/{userId}/items/{itemId}` aparține strict utilizatorului cu `request.auth.uid == userId` și `data.userId == request.auth.uid`.
2. Scrierile necesită un utilizator autentificat și verificat (`request.auth.token.email_verified == true`).
3. Nicio informație PII sensibilă (email, telefon, adresă) nu este stocată în documentele Firestore.
4. Câmpurile `userId` și `createdAt` sunt imutabile după creare.
5. `createdAt` și `updatedAt` trebuie să fie întotdeauna egale cu `request.time` (server timestamp).
6. Lungimile maxime din `firebase-blueprint.json` sunt impuse identic în reguli și în client (`name`: 1–120, `quantity`: 0–60, `displayName`: 0–120, `id`: 1–128 regex `^[a-zA-Z0-9_\-]+$`).
7. Nu sunt permise câmpuri umbră (shadow fields) nici la `create`, nici la `update`.
8. Interogările `list` pe `/users/{userId}/items` impun `resource.data.userId == request.auth.uid` și `request.auth.uid == userId`.

## 2. „Dirty Dozen” — 12 payload-uri ostile (trebuie respinse cu PERMISSION_DENIED)
1. **Identity Spoofing la creare**: `{ "userId": "alt_user", "name": "Lapte", "quantity": "1 L", "completed": false, "createdAt": "SERVER", "updatedAt": "SERVER" }` scris în `/users/uid_atacator/items/item1`.
2. **Acces cross-user la citire (`get`/`list`)**: `uid_atacator` încearcă `get` sau `list` pe `/users/uid_victima/items`.
3. **Shadow field la creare**: `{ "userId": "uid_ok", "name": "Pâine", "quantity": "1 buc", "completed": false, "isAdmin": true, "createdAt": "SERVER", "updatedAt": "SERVER" }`.
4. **Shadow field la update**: `{ "completed": true, "role": "owner", "updatedAt": "SERVER" }`.
5. **Email neverificat**: Utilizator cu `email_verified: false` încearcă să creeze un articol în propria listă.
6. **Mutare `userId` la update**: Schimbarea câmpului imutabil `userId` către un alt UID.
7. **Falsificare timestamp (`createdAt` / `updatedAt`)**: Trimiterea unui timestamp ales de client (ex. `2020-01-01T00:00:00Z`) în loc de `request.time`.
8. **Modificare `createdAt` la update**: Actualizarea câmpului imutabil `createdAt`.
9. **Resource Poisoning pe `name`**: `name` cu 121+ caractere (sau șir gol `""`).
10. **Resource Poisoning pe `quantity`**: `quantity` cu 61+ caractere.
11. **Value Poisoning pe `completed`**: Trimiterea `"true"` (string) în loc de `true` (boolean).
12. **ID Poisoning**: Crearea unui document la `/users/{uid}/items/{id_cu_caractere_invalide_sau_129_char}`.

## 3. Verificare
Toate regulile sunt testate static cu `@firebase/eslint-plugin-security-rules` și auditate față de cei 8 piloni (Master Gate, Validation Blueprints, Path Variable Hardening, Tiered Identity, Array Guarding, PII Isolation, Atomicity, Secure List Queries).
