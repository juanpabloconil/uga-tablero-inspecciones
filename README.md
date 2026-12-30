# UGA — Tablero de Gestión de Inspecciones

**Ministerio de Energía y Ambiente · Provincia de Mendoza**  
Subsecretaría de Energía y Minería · Unidad de Gestión Ambiental (UGA)

---

## Descripción

Aplicación web para la **planificación, seguimiento y gestión de inspecciones ambientales y mineras** de la UGA. Permite organizar el trabajo de campo del equipo técnico mediante múltiples vistas, control de acceso por roles y asistencia de inteligencia artificial.

Forma parte del **Portal Web de Fiscalización y Transparencia** del Ministerio de Energía y Ambiente de Mendoza, cubriendo los módulos:
- **M1** — Planificación de Inspecciones por Sector
- **M2** — Calendario de Inspecciones Programadas

> Se utiliza en conjunto con [uga-generador-actas](https://github.com/juanpabloconil/uga-generador-actas) para completar el flujo de inspección → generación de acta.

---

## Funcionalidades

- **Vista Kanban** — gestión visual de inspecciones por estado
- **Vista Gantt** — planificación temporal y cronograma
- **Vista Calendario** — agenda mensual de inspecciones programadas
- **Vista Tabla** — listado filtrable con exportación
- **Control de acceso** — autenticación y roles por proyecto (Firebase)
- **Asistencia IA** — integración con Gemini para soporte en la gestión
- **Gestión de proyectos** — creación, edición y eliminación de proyectos de inspección

---

## Stack Tecnológico

| Tecnología | Uso |
|---|---|
| React 19 + TypeScript | Frontend |
| Vite 6 | Build tool |
| Firebase | Autenticación y almacenamiento |
| Gemini AI (`@google/genai`) | Asistencia inteligente |
| Lucide React | Iconografía |

---

## Instalación y uso local

**Requisitos:** Node.js 18+

```bash
# 1. Instalar dependencias
npm install

# 2. Configurar variables de entorno
cp .env.local.example .env.local
# Completar GEMINI_API_KEY y credenciales de Firebase

# 3. Iniciar en modo desarrollo
npm run dev
```

---

## Variables de entorno

```env
GEMINI_API_KEY=tu_clave_gemini
# + credenciales de Firebase (ver .env.local.example)
```

> ⚠️ El archivo `.env.local` está excluido del repositorio por `.gitignore`. Nunca lo commitees.

---

## Seguridad

Los permisos se aplican en Firebase con `firestore.rules` y `storage.rules`. Se publican desde la consola (pestaña **Reglas** de Firestore y de Storage) o con `firebase deploy --only firestore:rules,storage`.

- Todo usuario nuevo entra como lector pendiente, hasta que un administrador lo aprueba.
- Editores y lectores acceden solo a los proyectos donde son miembros.
- En una instalación nueva, el primer administrador se define a mano: después de su primer ingreso, cambiar en su ficha de `users` los campos `role` a `OWNER` y `status` a `APPROVED`.

---

## Contexto institucional

Este tablero es parte del esfuerzo de la **Subsecretaría de Ambiente** de transformar la fiscalización ambiental y minera de Mendoza mediante herramientas digitales. La información gestionada por esta app alimenta el registro público de inspecciones del Portal de Fiscalización y Transparencia.

**Sectores cubiertos:** Minería · Hidrocarburos · Energía · Hidráulica · Parques Provinciales · Ambiente

---

## Proyectos relacionados

- [uga-generador-actas](https://github.com/juanpabloconil/uga-generador-actas) — Generación de actas oficiales de inspección en PDF

---

*Unidad de Gestión Ambiental (UGA) — Dirección de Minería — Mendoza, 2026*
