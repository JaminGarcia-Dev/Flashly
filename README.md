# Flashly

Plataforma móvil y PWA de comunidad estudiantil y apoyo académico en tiempo real, diseñada como arquitectura multi-institución (piloto inicial en la UTSV). Una vez al día, a una hora sorpresa, la comunidad recibe la misma alerta y tiene una ventana de 2 minutos para compartir su momento con cámara dual (trasera y frontal). Para descubrir los momentos del campus, primero compartes el tuyo; todo el contenido efímero expira automáticamente a las 24 horas.

**Autor:** José Jamin Garcia Garcia ([@JaminGarcia-Dev](https://github.com/JaminGarcia-Dev)) · `v0.4.0`

---

## Inicio rápido (modo demostración, sin credenciales)

```bash
npm install
npx expo start
```

Sin configurar variables de entorno, la app arranca en **modo demostración aislado en memoria**: cuentas, momentos, historias, mensajes directos, avisos y apoyo escolar funcionan al instante sin tocar ningún backend externo. En Web también puedes entrar directo a `/demo`.

---

## Arquitectura y capacidades principales

- **Clean Architecture en 4 capas:** `src/domain`, `src/application`, `src/infrastructure`, `src/components` y `src/app` (Expo Router).
- **Multi-institución configurable:** módulo [src/domain/institution.ts](src/domain/institution.ts) para parametrizar dominios de correo verificado, zona horaria, catálogo académico y lugares por plantel.
- **Seguridad y privacidad:** reglas estrictas en [firebase/firestore.rules](firebase/firestore.rules) y [firebase/storage.rules](firebase/storage.rules), subcolecciones privadas `/private` y `/blocks`, bloqueo bidireccional en DMs, preferencias de alertas con opción de ocultar vista previa, QR de convenios sin exposición de correo y limpieza autenticada de adjuntos.
- **Backend modular:** Cloud Functions separadas en `functions/src/` (`push.ts`, `cleanup.ts`, `media-cleanup.ts`, `moderation.ts`, `window.ts`) y Worker auxiliar de borde en `workers/media-cleanup/`.
- **Rendimiento y PWA:** carga diferida de familias tipográficas bajo demanda, Service Worker con caché versionada y soporte instalable en iOS/Android/Desktop.

---

## Configuración en la nube (opcional)

| Servicio | Función |
|---|---|
| Firebase Authentication | Registro con correo institucional y verificación |
| Cloud Firestore | Momentos, historias, chats, apoyo escolar, eventos y notificaciones en tiempo real |
| Cloudinary / Firebase Storage | Almacenamiento multimedia con limpieza automatizada |
| Cloudflare Worker (opcional) | Borrado autenticado en Cloudinary y cron horario de 24 h |

1. Crea tu archivo local `.env` a partir de [`.env.example`](.env.example) (`.env` está ignorado en Git; nunca subas claves reales al repositorio).
2. Para compilaciones nativas con EAS (`eas build`), configura las variables en **EAS Environment Variables / Secrets** en lugar de escribirlas dentro de `eas.json`.
3. Para el Worker de limpieza multimedia, copia `workers/media-cleanup/wrangler.example.toml` como `wrangler.toml` (ignorado en Git) y carga `CLOUDINARY_API_KEY` y `CLOUDINARY_API_SECRET` con `npx wrangler secret put`.
4. Despliega reglas e índices de Firestore:
   ```bash
   firebase deploy --only firestore
   ```

---

## Scripts y calidad

| Comando | Qué hace |
|---|---|
| `npm start` | Servidor de desarrollo (Expo) |
| `npm run export:web` | Compilación estática Web / PWA en `dist/` |
| `npm run typecheck` | Verificación estricta de TypeScript (`tsc --noEmit`) |
| `npm run lint` | Auditoría estática con ESLint / Expo |
| `npm test` | Suite automatizada con Jest (**33 suites · 163+ pruebas**) |
| `npm --prefix functions run build` | Compilación TypeScript de Cloud Functions |

---

## Documentación técnica

- [Contexto completo del proyecto y guía de instalación](CONTEXTO-FLASHLY.md)
- [Arquitectura, patrones y principios SOLID](docs/ARQUITECTURA.md)
- [Plan y esquema de pruebas](docs/PRUEBAS.md)
- [Hoja de ruta](docs/HOJA-DE-RUTA.md)
- [Políticas de privacidad y términos](docs/POLITICAS_Y_TERMINOS.md)

---

## Tecnologías

Expo SDK 57 · React Native 0.86 · React 19 · TypeScript · Expo Router · Zustand · Zod · Firebase JS SDK 12 · Cloud Functions v2 · Cloudflare Workers · Cloudinary · Reanimated 4 · Jest.

---

## Autoría y Licencia

© 2026 **José Jamin Garcia Garcia** ([@JaminGarcia-Dev](https://github.com/JaminGarcia-Dev)).

Este repositorio es **Source-Available** para revisión de portafolio, evaluación técnica y estudio personal. **No se autoriza** su uso comercial, redistribución, rebranding ni presentación como obra propia sin permiso escrito del autor. Consulta los términos completos en [LICENSE](LICENSE).
