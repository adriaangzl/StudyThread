# StudyThread

Aplicación web de acompañamiento al estudio: ayuda a preparar una sesión, avisa cuando el estudiante se distrae, propone estrategias cuando se bloquea y permite parar y retomar sin perder el hilo.

Trabajo de Fin de Grado de Adrián González Sánchez.

## Tecnologías

- **Frontend:** Angular 19
- **Backend:** Node.js y Express 5 (API REST)
- **Base de datos:** MongoDB Atlas

## Cómo ejecutarla en local

Requisitos: Node.js (versión LTS) y una base de datos de MongoDB Atlas.

### 1. Backend

```bash
cd backend
npm install
```

Copia `.env.example` como `.env` y rellena los valores (`MONGODB_URI`, `JWT_SECRET`, etc.). Después:

```bash
npm start
```

La API queda en `http://localhost:3000`.

### 2. Frontend

En otra terminal:

```bash
cd frontend
npm install
npm start
```

La aplicación queda en `http://localhost:4200`. Las peticiones a `/api` se redirigen al backend mediante `proxy.conf.json`.

## Cómo probar el aviso de comprobación

El aviso «¿Sigues con este paso?» aparece cada cierto intervalo configurable. Para verlo sin esperar minutos:

1. Crea una cuenta e inicia sesión.
2. Ve a **Ajustes** y, en «Comprobación durante la sesión», elige **Cada 30 segundos (para probar el aviso)**.
3. Pulsa **Guardar ajustes**, empieza una sesión y espera 30 segundos.
