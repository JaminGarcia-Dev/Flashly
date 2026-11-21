# Flashly · Políticas de Privacidad, Términos de Servicio y Normas del Campus

> **Última actualización:** Noviembre de 2026  
> **Comunidad:** Universidad Tecnológica del Sureste de Veracruz (UTSV)  
> **Versión del documento:** 1.0.0  
> **Lema de la plataforma:** *«Haz que tu campus pase.»*

---

## ⚡ Lectura Rápida (TL;DR en 60 Segundos)

Para que no te pierdas entre párrafos legales antes de tu primer flash, esto es lo esencial que debes saber:

| Pregunta clave | La respuesta sin rodeos |
|---|---|
| **¿Quién puede entrar?** | **Exclusivamente la comunidad UTSV** con correo institucional activo (`@alumnos.utsv.edu.mx` o `@utsv.edu.mx`). Cero extraños. |
| **¿Qué fotos subo?** | Capturas con **doble cámara (trasera y frontal)** que muestran lo que estás haciendo en el campus en ese instante. **Sin filtros ni poses.** |
| **¿Las fotos se quedan para siempre?** | **NO.** Tienen una vida efímera estricta de **24 horas**. Pasado ese tiempo, el sistema las borra de forma automática e irreversible. |
| **¿Venden mis datos o me rastrean?** | **JAMÁS.** No vendemos información, no hay anuncios dirigidos y no rastreamos tu ubicación por GPS fuera de los lugares que tú selecciones en el campus. |
| **¿Qué no se tolera?** | Acoso, bullying, fotos sin consentimiento (especialmente en zonas privadas como baños o vestidores), contenido explícito o agresiones. Quien viole esto pierde su cuenta y se reporta ante la UTSV. |
| **¿Si no publico, puedo ver?** | **No.** La regla de oro es comunitaria: *«Para ver el de todos, comparte el tuyo»*. |

---

## 🔒 Parte I: Política de Privacidad y Protección de Datos

En **Flashly**, la privacidad no es un menú secundario; es la arquitectura sobre la que fue construida la aplicación. Cumplimos con la **Ley Federal de Protección de Datos Personales en Posesión de los Particulares (LFPDPPP)** del Estado Mexicano y con los principios de privacidad desde el diseño (*Privacy by Design*).

### 1. Responsable del Tratamiento
El proyecto **Flashly UTSV** (desarrollado por y para la comunidad universitaria de la UTSV) es el responsable del tratamiento y resguardo de tus datos personales generados dentro de la plataforma móvil.

### 2. Datos que Recopilamos y Para Qué Sirven
Recopilamos únicamente la información técnica y comunitaria estrictamente necesaria para que la red funcione de forma segura:

1. **Datos de Identidad Institucional:**
   - **Correo electrónico universitario:** Obligatoriamente con terminación `@alumnos.utsv.edu.mx` o `@utsv.edu.mx`. Garantiza que únicamente estudiantes y docentes activos compartan la vida universitaria.
   - **Nombre completo y grupo / carrera:** (Ej. *TSU en Desarrollo de Software Multiplataforma*, *Ing. en Mantenimiento Industrial*). Permite identificarte ante tus compañeros de aula y ordenar los momentos por afinidad académica.
   - **Foto de perfil y biografía corta (opcionales):** Para tu tarjeta de presentación en la pestaña *Descubrir*.

2. **Contenido de Momentos (Flashes Diarios):**
   - **Captura fotográfica dual:** Imagen tomada con la cámara trasera (entorno) y cámara frontal (tu reacción), sincronizadas al momento del aviso sorpresa.
   - **Pie de foto (caption):** Texto opcional de máximo 80 caracteres.
   - **Lugar de campus (etiqueta contextual opcional):** Lugares predefinidos de la UTSV (Cafetería, Biblioteca, Canchas, Laboratorios, Aulas, Auditorio, Estacionamiento). **No recolectamos coordenadas GPS exactas en segundo plano ni rastreamos tus desplazamientos.**

3. **Interacciones y Moderación:**
   - Registro de reacciones (*me gusta*), publicaciones marcadas como *tarde* (fuera de la ventana de 2 minutos) y reportes de seguridad emitidos.

---

### 3. Almacenamiento Seguro y Tecnologías Utilizadas
Tus datos no se almacenan en servidores inseguros ni en hojas de cálculo compartidas. Implementamos infraestructura en la nube de estándar bancario e industrial:

```
┌────────────────────────────────────────────────────────────────────────┐
│                        ARQUITECTURA DE SEGURIDAD                       │
├────────────────────────────────────────────────────────────────────────┤
│  Dispositivo Estudiante                                                │
│    └─ Compresión optimizada local (Expo Image Manipulator)             │
│    └─ Envío cifrado mediante TLS 1.3 / HTTPS estricto                  │
│                                                                        │
│  Servicios Cloud                                                       │
│    ├─ Firebase Authentication: Validación de tokens institucionales    │
│    ├─ Cloud Firestore: Reglas de seguridad estrictas a nivel de campo  │
│    ├─ Cloudinary Media Engine: Almacenamiento temporal de imágenes     │
│    └─ Google Cloud Vision SafeSearch: Escaneo automático de seguridad  │
└────────────────────────────────────────────────────────────────────────┘
```

- **Firestore Security Rules:** Ningún usuario ajeno a la UTSV puede leer o escribir datos. El feed del día está protegido con la lógica de negocio a nivel de servidor: *si tu UID no tiene un momento registrado en la ventana activa, la base de datos niega la consulta del feed general*.
- **Cifrado en tránsito y reposo:** Todas las conexiones se realizan a través de HTTPS con certificados SSL/TLS actualizados.

---

### 4. Ciclo de Vida Efímero: El Borrado Irreversible a las 24 Horas
Flashly no acumula un historial perpetuo de tu vida universitaria. Creemos en la espontaneidad sin la ansiedad digital de dejar una huella imborrable:

1. **Vencimiento a las 24 horas (TTL):** Cada publicación tiene asignada una marca de tiempo (`createdAt`) y expira exactamente a las 24 horas (`MOMENT_TTL_MS = 86,400,000 ms`).
2. **Purgado automático dual:**
   - **Base de datos (Firestore):** El registro y sus referencias se eliminan de la colección activa.
   - **Almacenamiento multimedia (Cloudinary / Storage):** Las fotos duales se eliminan de los servidores en la nube mediante rutinas automatizadas.
3. **Cero copias ocultas:** Flashly no mantiene respaldos secundarios de las fotografías expiradas. Una vez cumplido el plazo de 24 horas, el momento desaparece para siempre de la plataforma.

---

### 5. Política de Cero Comercialización
Declaramos de manera explícita y vinculante:
- **No vendemos, no alquilamos y no transferimos** tus datos personales, listas de correos ni fotografías a empresas comerciales, anunciantes externos ni agencias de publicidad.
- Flashly carece de rastreadores publicitarios (*trackers* de terceros como Meta Pixel, Google AdSense o brokers de datos).
- El uso de la plataforma es estrictamente académico, social y universitario.

---

### 6. Derechos ARCO (Acceso, Rectificación, Cancelación y Oposición)
De conformidad con la legislación mexicana de protección de datos, tienes derecho a ejercer tus derechos ARCO en cualquier momento:

- **Acceso:** Puedes solicitar una copia de todos los datos personales asociados a tu cuenta.
- **Rectificación:** Puedes corregir o actualizar tu nombre, carrera, grupo o fotografía directamente desde la sección *Editar perfil* de la app.
- **Cancelación (Derecho al Olvido):** Puedes solicitar la eliminación total de tu cuenta y todos tus datos personales asociados.
- **Oposición:** Puedes oponerte al tratamiento de tus datos para funciones específicas no esenciales.

Para ejercer tus derechos ARCO o solicitar la baja inmediata de tu cuenta, puedes enviar una solicitud desde tu correo institucional a:  
📧 **privacidad.flashly@utsv.edu.mx** (Asunto: *Derechos ARCO - [Tu Matrícula]*), y procesaremos tu petición en un plazo no mayor a 5 días hábiles.

---

## 📜 Parte II: Términos y Condiciones de Uso y Convivencia en el Campus

El uso de **Flashly** implica la aceptación plena de este reglamento. Flashly es un espacio digital exclusivo para la comunidad de la **Universidad Tecnológica del Sureste de Veracruz**, diseñado para fomentar la camaradería, el orgullo universitario y la interacción real entre facultades.

---

### 1. Requisitos de Acceso y Cuenta Única
1. **Comunidad Activa:** Debes ser estudiante, docente o personal administrativo activo de la UTSV con acceso validado a tu buzón institucional.
2. **Verificación de Correo:** Para desbloquear el acceso a la cámara y al feed, debes verificar el enlace enviado a tu correo universitario.
3. **Una cuenta por persona:** Cada cuenta está vinculada unívocamente a tu matrícula o usuario de correo oficial. Está prohibido crear cuentas compartidas, suplantar identidades de compañeros o docentes, o crear perfiles ficticios.

---

### 2. Normas de Conducta Comunitaria (Código Halcón UTSV)
El respeto y la seguridad de cada estudiante en el campus son innegociables. Se aplican las siguientes reglas de tolerancia cero:

```
┌────────────────────────────────────────────────────────────────────────┐
│                   PROHIBICIONES ESTRICTAS EN FLASHLY                   │
├────────────────────────────────────────────────────────────────────────┤
│ 🚫 1. Fotos sin consentimiento en espacios privados o íntimos          │
│ 🚫 2. Ciberacoso, difamación, mofa pública o doxxing                   │
│ 🚫 3. Contenido sexual, erótico, desnudez o pornografía                │
│ 🚫 4. Violencia gráfica, peleas, armas, drogas o consumo de alcohol    │
│ 🚫 5. Discurso de odio, racismo, clasismo, machismo o discriminación   │
│ 🚫 6. Fotografiar exámenes, contraseñas o datos confidenciales         │
└────────────────────────────────────────────────────────────────────────┘
```

#### A. Consentimiento y Espacios Prohibidos
- **Queda estrictamente prohibido tomar o publicar fotografías dentro de sanitarios, baños, vestidores, áreas de atención médica o cualquier otro espacio donde exista una expectativa razonable de privacidad.**
- Si en tu foto aparece un compañero o docente en primer plano, asegúrate de que esté de acuerdo en formar parte de tu momento. No captures a personas en situaciones vulnerables, vergonzosas o accidentales con fines de burla.

#### B. Prevención de Acoso y Hostigamiento
- Flashly prohíbe cualquier forma de ciberacoso (*cyberbullying*), persecución digital, insinuaciones no deseadas o burlas recurrentes tanto en los pies de foto como en el *Chat del Campus*.
- No se permite utilizar la plataforma para exponer la vida personal de terceras personas ni para difamar a la comunidad universitaria.

---

### 3. Mecanismos de Moderación y Denuncias

1. **Moderación Automática (SafeSearch):**  
   Cada fotografía procesada en los servidores es examinada en milisegundos mediante inteligencia artificial de visión computacional para detectar contenido adulto, violencia explícita o situaciones de riesgo. Cualquier imagen que supere los umbrales de alerta es **eliminada al instante** antes de mostrarse en el feed.

2. **Botón de Reporte Comunitario:**  
   En cualquier momento o mensaje del chat, puedes tocar el menú `•••` y seleccionar **«Reportar»**:
   - Tu reporte es **100 % confidencial y anónimo**; la persona reportada nunca sabrá quién envió el aviso.
   - El contenido reportado ingresa a la cola de moderación del panel de administradores para su evaluación inmediata.

3. **Bloqueo Preventivo:**  
   Si una publicación acumula múltiples reportes legítimos de la comunidad, el sistema la ocultará automáticamente del feed de manera preventiva mientras el equipo administrador determina la sanción correspondiente.

---

### 4. Régimen de Sanciones y Derivación Universitaria
El incumplimiento de estos términos acarrea consecuencias proporcionales a la gravedad de la falta:

| Nivel de Falta | Ejemplo de Infracción | Consecuencia en Flashly | Consecuencia Institucional |
|---|---|---|---|
| **Leve** | Foto inapropiada sin mala intención, spam leve en chat. | Retiro del momento + Notificación de advertencia. | Sin reporte institucional si no es reincidente. |
| **Grave** | Captura sin consentimiento en el campus, comentarios despectivos, alteración de la paz universitaria. | **Suspensión de cuenta de 7 a 30 días** + Bloqueo de publicación. | Aviso a la Dirección de Carrera o Tutoría. |
| **Crítica** | Acoso sistemático, contenido de índole sexual o fotos no consentidas en áreas privadas, amenazas violentas. | **Baja definitiva e irreversible de Flashly** con baneo de matrícula. | **Denuncia formal ante el Comité de Ética y Disciplina de la UTSV** y, de corresponder, ante las autoridades ministeriales competentes. |

---

### 5. Propiedad Intelectual y Licencia Limitada
- **Tus fotos te pertenecen:** Eres el autor y titular de los derechos de autor de las imágenes que tomas con la app.
- **Licencia técnica concedida a Flashly:** Al publicar un momento en Flashly, otorgas a la aplicación una licencia no exclusiva, gratuita y de alcance temporal (máximo 24 horas) únicamente para transmitir, almacenar temporalmente y mostrar dicha imagen en los teléfonos de tus compañeros del campus UTSV según las configuraciones de privacidad aplicables.

---

## ❓ Parte III: Preguntas Frecuentes (FAQ Estudiantil)

#### 1. ¿Por qué el flash suena a horas diferentes cada día?
Porque esa es la esencia de Flashly: capturar la vida real de la UTSV tal como sucede. El algoritmo calcula una hora sorpresa aleatoria diaria entre las 9:00 a. m. y las 8:00 p. m. (tiempo del centro de México).

#### 2. ¿Qué pasa si estoy en examen o en el transporte cuando suena el flash?
¡No te preocupes! Si estás en examen o en clase donde no se permite el celular, tu desempeño académico siempre es primero. Tienes la opción de **«Publicar tarde»** cuando te desocupes. Tu momento aparecerá con la etiqueta *«Tarde»*, pero desbloqueará el feed para que no te pierdas lo que pasó en el campus.

#### 3. ¿Los profesores o directivos pueden ver mis fotos?
Solo si tienen cuenta verificada en Flashly y **únicamente si ellos mismos publicaron su momento del día**. En Flashly nadie puede ser un espectador silencioso (*lurker*): quien no publica, no ve el feed.

#### 4. ¿Puedo subir fotos desde mi galería de fotos tomadas hace semanas?
**No.** La cámara dual de Flashly captura en tiempo real la cámara trasera y frontal. No hay subida desde el carrete para los momentos diarios, evitando fotos editadas, filtros irreales o contenido planeado.

#### 5. ¿Cómo funciona el borrado de 24 horas? ¿Puedo recuperar un momento viejo?
Una vez que transcurren 24 horas desde que tomaste tu foto, el sistema la elimina para siempre tanto de la app como de los servidores en la nube. No hay papelera de reciclaje ni recuperación. Si una foto te gustó mucho, descárgala en tu teléfono antes de que expire.

#### 6. ¿Alguien puede tomar captura de pantalla de mi foto?
Aunque la app no permite guardar fotos ajenas de forma directa, recomendamos siempre mantener el criterio universitario: comparte aquello de lo que te sientas seguro y cómodo mostrando a tus compañeros de facultad.

---

## 🚀 Parte IV: Propuestas de Innovación y Gamificación para Flashly

Para llevar la experiencia de Flashly al siguiente nivel y consolidarla como el pulso social indiscutible de la UTSV, el equipo de Producto propone las siguientes implementaciones técnicas y funcionales:

### 1. Sistema de Rachas Universitarias («Flash Streaks») 🔥
- **Rachas a Tiempo:** Un contador visual de fuego en el perfil que premia a los estudiantes que publiquen dentro de los 2 minutos oficiales durante días consecutivos.
- **Racha de Grupo / Cuatrimestre:** Un indicador colaborativo por salón (ej. *«El grupo 4-B de Software lleva 12 días seguidos con el 80 % del salón participando en el flash»*). Promueve el espíritu de equipo y la pertenencia a la carrera.
- **Insignias coleccionables efímeras:** Reconocimientos virtuales como *«Madrugador del Campus»*, *«Fiel de Biblioteca»* o *«Orgullo Halcón»*.

### 2. Widgets de Pantalla de Inicio (iOS y Android) 📱
- **Widget «El Pulso de Hoy» (Mediano / Grande):**
  - Muestra la cuenta regresiva o estado de la ventana del día.
  - Al sonar el flash, el widget vibra y cambia a color ámbar vibrante `#FFC53D`.
  - Muestra un mosaico desenfocado (*blurred preview*) de los momentos publicados en tu carrera con el copy: *«34 compañeros ya publicaron. Toca para desbloquear.»*
- **Widget «Estado Rápido» (Pequeño):**
  - Muestra tu racha activa de días consecutivos y si ya cumpliste tu momento hoy.

### 3. Privacidad y Segmentación por Facultades / Carreras 🎓
Para respetar la comodidad de los estudiantes y evitar la sobreexposición en una comunidad grande, proponemos implementar un selector de audiencia al momento de capturar:

```
┌────────────────────────────────────────────────────────────────────────┐
│                   SELECTOR DE AUDIENCIA DEL MOMENTO                    │
├────────────────────────────────────────────────────────────────────────┤
│  🔘 [Todo el Campus UTSV]                                              │
│     Visible para toda la comunidad universitaria verificada.           │
│                                                                        │
│  🔘 [Solo mi Carrera / División]                                       │
│     Visible únicamente para alumnos de tu misma especialidad           │
│     (ej. DTI, Mantenimiento, Química Industrial, Administración).       │
│                                                                        │
│  🔘 [Solo mi Grupo / Cuatrimestre]                                     │
│     Círculo íntimo exclusivo para tus compañeros de salón de clases.   │
└────────────────────────────────────────────────────────────────────────┘
```

- **Salas de Chat por División:** Canales temáticos dentro de la pestaña *Descubrir* para intercambiar avisos académicos, asesorías de materias difíciles o torneos interfacultades.

---

## 📬 Contacto y Soporte

Si tienes dudas sobre estas políticas, detectaste una vulnerabilidad de seguridad o requieres reportar un caso urgente que afecte a la comunidad universitaria:

- **Canal de Soporte de Flashly:** Pestaña *Perfil* → *Ajustes* → *Aviso de privacidad y soporte*.
- **Correo Institucional del Proyecto:** `soporte.flashly@utsv.edu.mx`
- **Ubicación Física:** Universidad Tecnológica del Sureste de Veracruz (UTSV), Nanchital, Veracruz, México.

---

*«Flashly · La app que vuelve más social a tu campus. Haz que tu campus pase.»*
