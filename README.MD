# KamIA 🚀

Plataforma para recopilar cámaras de seguridad y analizar videos con IA para obtener estadísticas de flujo de personas/autos.

Más sobre el proyecto: https://slides.com/stojangasicbrieva/kamia

## Requisitos
- Node.js >= 18 (CRA dev server es inestable en Node 24; usa build + serve)
- npm
- Proyecto de Firebase (Auth + Firestore + Storage)

## Arranque rápido
Comando de arranque (desde la raíz del proyecto `kamia-master/`):

```powershell
npm ci --legacy-peer-deps
Copy-Item .env.example .env
npm run build
npx serve -s build -l 3000
```

- **Comando de arranque:** `npx serve -s build -l 3000` (sirve el build estático con rewrites SPA)
- **Puerto:** `3000` → http://localhost:3000
- **Modo desarrollo:** `npm start` (CRA). No usar con Node 24; si se requiere, fijar Node 18/20.
- **Variables de entorno:** copia `.env.example` a `.env` y completa la configuración de tu proyecto Firebase; se leen en `src/config/config.js`.
  - `REACT_APP_FIREBASE_API_KEY`
  - `REACT_APP_FIREBASE_AUTH_DOMAIN`
  - `REACT_APP_FIREBASE_DATABASE_URL`
  - `REACT_APP_FIREBASE_PROJECT_ID`
  - `REACT_APP_FIREBASE_STORAGE_BUCKET`
  - `REACT_APP_FIREBASE_MESSAGING_SENDER_ID`
  - `REACT_APP_FIREBASE_APP_ID`
  - `REACT_APP_FIREBASE_MEASUREMENT_ID`

> CRA inyecta las variables `REACT_APP_*` en tiempo de build: tras cambiar `.env`, vuelve a ejecutar `npm run build`.

## Instalación
```powershell
npm ci --legacy-peer-deps
Copy-Item .env.example .env
# Completa .env con los datos de tu proyecto Firebase
npm run build
npx serve -s build -l 3000
```

## Scripts
- `npm start` — desarrollo (CRA; no funciona con Node 24)
- `npm run build` — build de producción
- `npm test` — tests (Jest del CRA)

## Seguridad
- Configura y revisa las reglas antes de desplegar:
```bash
firebase deploy --only firestore:rules,storage
```
- `firestore.rules`: cada usuario administra sus datos; las notificaciones de compartición requieren que exista la copia compartida correspondiente.
- `storage.rules`: lectura limitada al propietario; las subidas a perfiles y eventos tienen un máximo de 5 MB por archivo.
- Las contraseñas de cámaras se cifran en el navegador (AES-GCM), pero la clave se guarda en `localStorage` del mismo navegador. Esto no es una protección sólida frente a alguien con acceso a ese navegador; para una protección más fuerte hace falta gestionar las credenciales en un backend de confianza.

## Modelo de datos
- `users/{uid}` — perfil (documento único)
- `users/{uid}/camaras/{id}` — cámaras propias
- `users/{uid}/camarasCompartidas/{id}` — copias de cámaras que otros comparten contigo
- `users/{uid}/eventos/{id}` — detecciones de IA
- `users/{uid}/notificaciones/{id}` — notificaciones
- `users/{uid}/clips/{id}` — clips grabados (rutas en Storage)
- `emails/{email}` — índice para compartir por email

## Pendiente
- Backend Cloud Functions: proxy de streams HLS, ingest RTSP, worker de IA
- Migración CRA → Vite
- Tests automatizados y CI
