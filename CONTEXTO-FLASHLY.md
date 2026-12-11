# Contexto Completo de Flashly (Estado Actualizado · Diciembre 2026)

> **Documento maestro de contexto del proyecto Flashly (`v0.4.0` · Edición INFOMATRIX 2026)**  
> **Autor:** José Jamin Garcia Garcia ([@JaminGarcia-Dev](https://github.com/JaminGarcia-Dev))  
> **Repositorio:** `https://github.com/JaminGarcia-Dev/Flashly` (rama activa: `develop`)  
> **PWA en producción (Cloudflare Pages):** `https://flashly-utsv.pages.dev` · Acceso directo a Modo Demo: `https://flashly-utsv.pages.dev/demo` · Respaldo Netlify: `https://flashly-utsv.netlify.app`

---

## 1. ¿Qué es Flashly?

**Flashly** es una plataforma móvil (Android/iOS con Expo) y **Web PWA instalable** de comunidad estudiantil y apoyo académico en tiempo real, construida con **Clean Architecture** y preparada como servicio **multi-institución** (piloto inicial configurado para la **Universidad Tecnológica del Sureste de Veracruz — UTSV**).

- **Lema:** *«Haz que tu campus pase.»*
- **Mecánica central:** Una vez al día, a una hora sorpresa, toda la comunidad recibe la misma alerta y dispone de una ventana de **2 minutos** para compartir lo que está haciendo con **cámara dual** (foto trasera + frontal en PiP, sin filtros; también admite publicación tardía marcada como *Tardío*). Para descubrir los momentos del día de los demás, primero compartes el tuyo (*regla verificada en el servidor*). Todo el contenido efímero deja de mostrarse y expira a las **24 horas**.
- **Propósito extendido:** Más allá del ritual diario del Flash, Flashly reúne en un espacio privado y verificado el **Chat Global del campus**, **Mensajes Directos 1 a 1**, **Apoyo Escolar por carrera**, **Avisos y Eventos oficiales**, **Convenios locales con QR privado** y **Perfil con rachas y personalización**.

---

## 2. Todo lo que se ha realizado hasta hoy (Resumen integral)

### 2.1 Arquitectura del cliente (`src/`)
La aplicación usa **Clean Architecture en 4 capas desacopladas** (`src/domain`, `src/application`, `src/infrastructure`, `src/components` + `src/app` con Expo Router, **30 rutas web estáticas exportadas**):

- **Raíz de composición única ([src/infrastructure/container.ts](src/infrastructure/container.ts)):** Conecta todos los puertos del dominio a implementaciones de **Nube** (Firebase + Cloudinary/Storage) o a implementaciones en **Modo Demo en memoria** ([src/infrastructure/demo-runtime.ts](src/infrastructure/demo-runtime.ts)) sin modificar ninguna pantalla.
- **Multi-institución configurable ([src/domain/institution.ts](src/domain/institution.ts)):** Parametriza dominios de correo permitidos (`@alumnos.utsv.edu.mx`, `@utsv.edu.mx`), zona horaria (`America/Mexico_City`), catálogo de carreras y lugares del plantel.
- **Modo Demo interactivo (`/demo`):** Permite probar la app completa con cuentas, momentos, chats, apoyo escolar, convenios y panel admin ficticios en memoria local, sin credenciales ni escrituras en la nube.

### 2.2 Módulos funcionales implementados
1. **Candado obligatorio de Privacidad y Acceso (`/privacy-gate`, `/login`, `/verify`, `/onboarding`):**
   - **Privacidad obligatoria al ingresar ([src/app/privacy-gate.tsx](src/app/privacy-gate.tsx) y [src/domain/privacy.ts](src/domain/privacy.ts)):** Bloquea todas las entradas (`/`, `/demo`, `/onboarding`, `/login` y `/(tabs)`) hasta activar el selector de consentimiento (`v1.0`).
   - **Login "a prueba de tontos" (KISS):** Validación con **Zod** ([src/domain/student.ts](src/domain/student.ts)), autocompletado directo de dominio `@alumnos.utsv.edu.mx` / `@utsv.edu.mx`, selector manual de carrera y cuatrimestre (`1°`–`10°`), checklist vivo, constancia de términos y subdocumento privado `/users/{uid}/private/config`.
2. **Hoy, Notificaciones inteligentes y Cámara Dual (`/(tabs)/today`, `/capture`, `/notifications`):**
   - Ventana diaria de 2 minutos ([src/domain/flash-window.ts](src/domain/flash-window.ts)), captura trasera + frontal en **3 pasos visibles** (`1. Entorno › 2. Selfie › 3. Publicar`) + selector de galería en Web, compresión en paralelo y expiración TTL a **24 h**.
   - **Ciclo de notificaciones ([src/domain/notification.ts](src/domain/notification.ts)):** Contenido efímero (momentos, historias y chat global) caduca en **24 h**, avisos/apoyo/respuestas en máx. **48 h**, y toda notificación se purga al instante si se elimina la publicación o se lee el chat.
3. **Notas efímeras e Historias 24 h (`src/components/stories/`):**
   - Notas cortas (≤ 60 caracteres) encima del avatar que se ocultan tras 24 h.
   - Historias independientes con foto o texto con fondo, visor interactivo con vistas, reacciones, bandeja de comentarios en vivo y botón de reporte.
4. **Descubrir y Radar sin GPS (`/(tabs)/discover`, `/find-friends`, `/place/[name]`):**
   - Directorio de compañeros con búsqueda por nombre/carrera/grupo y seguimiento ([src/application/directory-store.ts](src/application/directory-store.ts)).
   - **Lugares con movimiento (Radar privado):** Cuenta únicamente las etiquetas voluntarias de los momentos del día (*Biblioteca, Cafetería, Cancha, Laboratorios, Aulas, Auditorio, Estacionamiento*) **sin pedir permisos ni coordenadas GPS**.
5. **Chat Global y Mensajes Directos 1 a 1 (`/campus-chat`, `/messages`):**
   - **Chat del Campus:** Sala compartida para cuentas verificadas con texto, fotos, audios y *FlashStamps*, sincronizada vía `onSnapshot`.
   - **DMs 1 a 1 ([src/application/use-direct-chat.ts](src/application/use-direct-chat.ts) y [src/infrastructure/firebase/firestore-direct-message-repository.ts](src/infrastructure/firebase/firestore-direct-message-repository.ts)):** Estado optimista (`Enviando…`), identificador estable con reconciliación idempotente para reintentos, **escritura atómica en lote (`writeBatch`)** de mensaje + resumen, **solicitudes de mensaje** (`Aceptar / Rechazar`), **bloqueo bidireccional** reforzado en reglas de Firestore, escucha de los **150 mensajes más recientes** y paginación de historial anterior por cursor.
6. **Apoyo Escolar inclusivo por carrera (`/academic-support`):**
   - Publicación de dudas, proyectos e **Integradora** con botón visible **`+ Pedir ayuda`**, títulos rápidos de un toque, filtrado opcional por carrera y espacios inclusivos (`General`, `Mujeres`, `Hombres`, `LGBTQ+`) más pronombres voluntarios ([src/app/edit-profile.tsx](src/app/edit-profile.tsx)) **sin recolectar sexo biológico**.
   - Respaldo persistente de puntos de mentoría (`+50 pts Mentor UTSV`) vía `helperId` aunque expiren las notificaciones a las 48 h.
7. **Avisos, Eventos, Convenios QR, Buzón KISS y Panel Admin (`/event/[id]`, `/promotions`, `/feedback`, `/admin`):**
   - Avisos y eventos con segmentación opcional por **Carrera y Cuatrimestre (`1°–10°`)** al publicar y en *Descubrir* (`Todos` / `Para mí` / filtros), más banner automático para actualizar cuentas previas ([src/components/profile/academic-update-banner.tsx](src/components/profile/academic-update-banner.tsx)).
   - **Buzón de Quejas y Sugerencias KISS (`/feedback`):** Flujo en 2 toques (4 categorías + motivos listos, texto opcional) conectado a la pestaña **Buzón** en `/admin` para responder con 1 toque.
   - **Panel Admin multidispositivo (`/admin`):** Adaptado a PC (barra lateral fija), tablet y móvil para eventos/avisos, convenios QR, reportes, buzón y directorio.
8. **Accesibilidad Universal, Perfil, Rachas y Personalización (`/(tabs)/profile`, `/settings`, `/memberships`):**
   - **Accesibilidad ([src/domain/accessibility.ts](src/domain/accessibility.ts), [src/application/speak.ts](src/application/speak.ts)):** Lectura en voz alta (`Web Speech` con soporte iOS Safari PWA + `expo-speech`), 3 escalas de texto adaptables sin desbordes (`Normal`, `Grande`, `Extra`), 3 modos de daltonismo (Protanopía, Deuteranopía, Tritanopía) y Modo Calma.
   - Separación limpia entre datos compartidos y preferencias locales, descarga JSON de perfil, cálculo de racha y Service Worker `flashly-pwa-v12` ([public/sw.js](public/sw.js)).

### 2.3 Backend, seguridad y automatización (`firebase/`, `functions/`, `workers/`)
- **Reglas de Firestore ([firebase/firestore.rules](firebase/firestore.rules) — 426 líneas) y Storage ([firebase/storage.rules](firebase/storage.rules)):**
  - Exige cuenta institucional verificada (`isStudent()`), bloqueo de auto-escalación de `isAdmin`, aislamiento de `/users/{uid}/private/{docId}`, 1 momento por día, URLs `https://` obligatorias, lectura del feed condicionada a publicación (`publishedIn`), participantes inmutables, bloqueo bidireccional en DMs (`!exists(blocks)`), colección `/feedback` con acceso por autor/Admin, notificaciones `feedback_reply` restringidas a Admin y borrado limpio por receptor/emisor.
  - *Transparencia técnica:* la conexión usa **TLS en tránsito (HTTPS/gRPC)** y el acceso está restringido por reglas a los participantes, pero **v0.4.0 no implementa cifrado de extremo a extremo (E2EE)**.
- **Cloud Functions v2 (`functions/src/`):** Módulos separados para notificaciones push (`push.ts`), moderación con Cloud Vision SafeSearch y baja automática por ≥ 3 reportes (`moderation.ts`), purga y limpieza de archivos validando propiedad por carpeta `ownerUid` (`cleanup.ts`, `media-cleanup.ts`) y ventana diaria (`window.ts`).
- **Cloudflare Worker (`workers/media-cleanup/`):** Servicio auxiliar de borde para borrado autenticado de multimedia en Cloudinary y limpieza programada (configuración de plantilla en `workers/media-cleanup/wrangler.example.toml`).
- **Despliegue PWA en Cloudflare Pages (`flashly-utsv.pages.dev`) y respaldo en Netlify ([netlify.toml](netlify.toml)):** Compilación estática con `npm run export:web` → `dist/`, headers inmutables y SW `flashly-pwa-v12` para refresco automático en iOS/Android/PC.

### 2.4 Calidad, métricas medidas y pendientes honestos antes de producción masiva
- **Pruebas automatizadas:** **188 pruebas aprobadas en 37 suites con Jest** (`npm test`), `npm run typecheck` (`0` errores) y `npm run lint` (`0` errores), verificadas además en vivo sobre `https://flashly-utsv.pages.dev` en escritorio (`1280×800`) y móvil (`390×844`) con `0` errores de consola y `0` peticiones fallidas.
- **Optimización web verificada:**
  - Peso de primera visita: **19.64 MB → 9.77 MB (−50.3%)**.
  - Descarga inicial de fuentes: **11.61 MB (70 peticiones) → 1.72 MB (5 peticiones) (−85.2%)**.
  - LCP en muestra local móvil (390 px): **2.00 s → 1.28 s** · **0 errores JS y 0 respuestas 4xx** en `/demo`.
- **Pendientes conocidos antes de abrir producción a gran escala:**
  1. Cerrar lectura privada de adjuntos de DM por conversación en Storage/proveedor multimedia.
  2. Sincronizar preferencias de notificación (incluyendo ocultar vista previa) hacia `/private/config` para alinear avisos locales y push remotos.
  3. Ejecutar pruebas de reglas contra **Firebase Emulator Suite** en CI y confirmar estado de borrado remoto por activo.
  4. Habilitar Firebase App Check (Play Integrity) y pasarela de cobros real al activar membresías de pago.

### 2.5 Propuesta de negocio integrada (3 motores)
1. **B2C Estudiantes (Freemium en MXN — [src/domain/membership.ts](src/domain/membership.ts)):**
   - **Flashly Free (\$0):** experiencia central completa gratis (1 Flash dual diario, historias, chat, DMs 15 MB, Apoyo Escolar, Convenios, 1 congelador de racha/mes).
   - **Flashly Plus (\$29 MXN/mes · \$249/año):** insignia turquesa neón, adjuntos 50 MB, 2 congeladores/mes, 3 paletas exclusivas y beneficios extra.
   - **Flashly Pro Legend (\$59 MXN/mes · \$499/año):** avatar animado GIF, modo incógnito en historias, adjuntos **150 MB**, congeladores semanales y dudas escolares prioritarias *(cobros planificados tras piloto)*.
2. **B2B Escuelas y Universidades (Campus SaaS sobre `institution.ts`):**
   - **Piloto Campus (\$0 · 1 cuatrimestre, hasta 500 alumnos)** → **Campus Institucional (desde \$3,900 MXN/mes o ~\$15 MXN/alumno/año)** → **Red Multi-Plantel (a medida)**.
3. **B2B Negocios Locales (Ecosistema Convenios QR):**
   - **Comercio Aliado (\$0/mes a cambio de descuento estudiantil)** → **Comercio Destacado (\$499 MXN/mes)** → **Patrocinador de Campus y Eventos (\$1,490 MXN/mes)**.

### 2.6 Material de presentación, stand INFOMATRIX 2026 y video
- **Kit completo de stand INFOMATRIX 2026 (`stand-kit/`, `poster/`):**
  - **Cartel / Tríptico 120×120 cm** adaptado a evaluación oficial y guías de doblez: [poster/Flashly_Triptico_Infomatrix_120x120cm.pdf](poster/Flashly_Triptico_Infomatrix_120x120cm.pdf).
  - **Bitácora modelo libreta chica (`148×210 mm`, 20 págs. + extracto págs. 16–20):** [stand-kit/Flashly_Kit_Stand_Infomatrix_2026/07_Bitacora_Modelo_Libreta/Bitacora_Libreta_Flashly_Proyecto_41718.pdf](stand-kit/Flashly_Kit_Stand_Infomatrix_2026/07_Bitacora_Modelo_Libreta/Bitacora_Libreta_Flashly_Proyecto_41718.pdf).
  - **Material impreso adicional:** QR de mesa para `/demo`, tríptico folleto doble cara, tríptico visual de 6 pantallas, stickers del logo/stack y guía de defensa (12 preguntas del jurado) generados con [scripts/build-stand-kit.mjs](scripts/build-stand-kit.mjs) y [scripts/export-poster-infomatrix.mjs](scripts/export-poster-infomatrix.mjs).
- **Presentación ejecutiva/explainer interactiva (15 diapositivas · 16:9):**
  - HTML interactivo con atajos (`←`/`→`, `N` notas del presentador, `G` índice, `F` pantalla completa), 14 capturas reales 2x Retina de la app, propuesta de negocio completa y **QR escaneable**: [presentation/index.html](presentation/index.html) y [presentation/Flashly_Presentacion_Proyecto.pdf](presentation/Flashly_Presentacion_Proyecto.pdf).
- **Video explicativo animado «Flashly por dentro» (7m30s · 1920×1080 @ 30 fps):**
  - Proyecto en Remotion (`videos/comercial-16x9/src/explainer/`), 11 capítulos con locución neuronal en español (`edge-tts`), subtítulos por palabra, pista ambiental con *ducking* y efectos táctiles. *(La carpeta `videos/` se mantiene local en `.gitignore` por el límite de 100 MB de GitHub).*

---

## 3. Qué necesitas descargar e instalar para ejecutar TODO correctamente

### 3.1 Requisitos base (obligatorios para correr la app)

| Herramienta | Versión recomendada | Para qué se requiere | Descarga oficial |
|---|---|---|---|
| **Node.js (LTS)** | **22.x** (mínimo `20.19+`) | Ejecutar Expo, React Native, TypeScript, Jest, Functions y scripts | https://nodejs.org |
| **npm** | **10.x+** (viene con Node) | Instalar dependencias y ejecutar scripts | Incluido con Node.js |
| **Git** | Última estable | Clonar repositorio, ramas y subir cambios | https://git-scm.com |

> **Nota en Windows (PowerShell):** Si PowerShell bloquea `npm.ps1` por política de ejecución, usa `npm.cmd` y `npx.cmd` o habilita ejecución para el usuario actual con:
> ```powershell
> Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
> ```

### 3.2 Herramientas adicionales según lo que quieras ejecutar o desplegar

| Módulo / Uso | Qué descargar / instalar | Comando o fuente |
|---|---|---|
| **Probar en celular físico** | **Expo Go** (Android / iOS) | Google Play / App Store |
| **Emulador Android / APK local** | **Android Studio** + Android SDK + JDK 17 | https://developer.android.com/studio |
| **Compilar APK / AAB en la nube** | **EAS CLI** | `npm install -g eas-cli` |
| **Desplegar Firebase (Rules, Indexes, Functions, Emulador)** | **Firebase CLI** + **Java JDK 17+** (para Emulator Suite) | `npm install -g firebase-tools` |
| **Desplegar Worker de limpieza multimedia** | **Wrangler CLI** (Cloudflare) | `npm install -g wrangler` |
| **Desplegar Web PWA manualmente** | **Netlify CLI** (o Git continuous deploy) | `npm install -g netlify-cli` |
| **Regenerar capturas y PDF de la presentación** | **Google Chrome** + `puppeteer-core` | Chrome oficial + `npm install -D puppeteer-core` (si se corre fuera de la máquina original) |
| **Proyecto de video Remotion (local)** | **Python 3.10+** + `pip install edge-tts` + dependencias de `videos/comercial-16x9` | `pip install edge-tts` · Remotion descarga automáticamente Chrome Headless Shell y FFmpeg integrado |

---

## 4. Guía rápida de instalación y ejecución paso a paso

### Paso 1: Clonar e instalar dependencias principales
```bash
git clone https://github.com/JaminGarcia-Dev/Flashly.git
cd Flashly
git checkout develop
npm install
```

### Paso 2A: Ejecutar en Modo Demo (inmediato, sin cuentas ni `.env`)
```bash
# Arrancar servidor de desarrollo Expo (QR para Expo Go o tecla 'w' para web)
npm start

# O abrir directamente en navegador web:
npm run web
# Luego entra a http://localhost:8081/demo
```

### Paso 2B: Ejecutar conectado a la nube (Firebase + Cloudinary)
1. Copia `.env.example` como `.env` (nunca subas `.env` a Git):
   ```bash
   cp .env.example .env
   ```
2. Completa tus variables públicas de Firebase (`EXPO_PUBLIC_FIREBASE_*`) y opcionalmente Cloudinary (`EXPO_PUBLIC_CLOUDINARY_*`, `EXPO_PUBLIC_MEDIA_DELETE_URL`).
3. Despliega reglas e índices en tu proyecto Firebase:
   ```bash
   firebase login
   firebase deploy --only firestore:rules,firestore:indexes,storage
   ```

### Paso 3: Instalar y compilar Cloud Functions (`functions/`)
```bash
cd functions
npm install
npm run build
# Despliegue (requiere plan Blaze en Firebase):
# firebase deploy --only functions
cd ..
```

### Paso 4: Configurar el Cloudflare Worker opcional (`workers/media-cleanup/`)
```bash
cd workers/media-cleanup
cp wrangler.example.toml wrangler.toml
# Edita wrangler.toml con tu configuración local (está en .gitignore)
npx wrangler secret put CLOUDINARY_API_KEY
npx wrangler secret put CLOUDINARY_API_SECRET
npx wrangler deploy
cd ../..
```

### Paso 5: Verificación de calidad y compilación Web PWA
```bash
npm run typecheck      # Verificación estricta de TypeScript
npm run lint           # Auditoría estática ESLint / Expo
npm test               # Suite Jest (37 suites · 188 pruebas)
npm run export:web     # Genera la PWA estática en dist/ lista para Cloudflare Pages / Netlify
```

### Paso 6: Abrir o regenerar la Presentación de Proyecto (`presentation/`)
- **Para presentar al instante:** Abre [presentation/index.html](presentation/index.html) en Chrome/Edge (usa `←`/`→`, `N` para notas, `G` para índice, `F` para pantalla completa) o abre [presentation/Flashly_Presentacion_Proyecto.pdf](presentation/Flashly_Presentacion_Proyecto.pdf).
- **Para actualizar capturas y PDF** (requiere `npm run export:web` previo y Google Chrome):
  ```bash
  npm run export:web
  node scripts/capture-presentation-screens.mjs
  node scripts/verify-and-export-presentation.mjs
  ```

---

## 5. Mapa rápido de carpetas del repositorio

```text
flashly/
├── CONTEXTO-FLASHLY.md          # Este documento maestro de contexto y puesta en marcha
├── README.md                    # Resumen general y licencia
├── netlify.toml                 # Configuración de despliegue Web PWA en Netlify
├── firebase.json                # Configuración de Firestore Rules, Storage y Functions
├── .env.example                 # Plantilla de variables de entorno (sin secretos)
├── src/
│   ├── app/                     # 30 pantallas Expo Router (privacy-gate, today, discover, feedback, admin, demo, etc.)
│   ├── application/             # Casos de uso, stores Zustand, lector speak.ts y use-admin-data.ts
│   ├── domain/                  # Reglas puras, Zod, accessibility.ts, feedback.ts, privacy.ts, institution.ts
│   ├── infrastructure/          # Adaptadores Firebase, Cloudinary, Expo y demo-runtime.ts
│   ├── components/              # UI adaptativa, admin/, profile/accessibility-group, historias, eventos
│   └── constants/               # Tema, paleta Obsidian/Signal Volt, fuentes bajo demanda y textos
├── firebase/                    # firestore.rules (426 líneas), firestore.indexes.json, storage.rules
├── functions/                   # Cloud Functions v2 (push, moderation, cleanup, media-cleanup, window)
├── workers/media-cleanup/       # Cloudflare Worker auxiliar de borrado en Cloudinary
├── presentation/                # Presentación interactiva HTML (15 slides), capturas reales 2x, QR PWA y PDF
├── poster/                      # Tríptico INFOMATRIX 120×120 cm, logos oficiales y PDF de impresión
├── stand-kit/                   # Folletos, QR demo, stickers, bitácora modelo libreta y guía de defensa
├── scripts/                     # Scripts de captura, cartel INFOMATRIX y armado del stand-kit
├── docs/                        # Arquitectura, pruebas, hoja de ruta y políticas públicas
└── __tests__/                   # 37 suites Jest (188 pruebas automatizadas)
```

> **Archivos que se mantienen fuera de Git (`.gitignore`):** `.env`, `node_modules/`, `dist/`, `coverage/`, `tmp/`, `*/out-check/`, `stand-kit/Flashly_Kit_Stand_Infomatrix_2026.zip`, `backups/`, `videos/`, `audio/`, `files/`, `workers/media-cleanup/wrangler.toml` y reportes internos de auditoría, para proteger credenciales y respetar el límite de tamaño de GitHub.
