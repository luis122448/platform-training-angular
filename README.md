![Logo del Projecto](./resources/logo.png)

# Platform Training - Frontend

Aplicación web de **Platform Training**, una academia online: módulos, cursos, clases en video con
progreso y reanudación, comentarios y exámenes cronometrados con resultados al instante.

## Demo en Vivo

**https://platform-training.bbg.pe**

Acceso demo: empresa `0000000001`, usuario `TEST`, contraseña `1073741824` (la tarjeta *Demo access* del login rellena el formulario y el código de verificación).

## Características
- Angular 16, TailwindCSS y Angular Material; modo claro/oscuro que sigue al navegador.
- Login con verificación en dos pasos (2FA) y sesión con JWT (access + refresh) e interceptores.
- Reproductor propio `<platform-video-player>` (web component de `platform-training-react`, cargado desde
  `/player/platform-player.js`) en modo YouTube o HLS autoalojado (`/media-api`), con el tema claro/oscuro de la app.
- Progreso real por clase, curso y módulo calculado por el backend a partir de los rangos vistos
  (`POST /users-class/progress` cada ~10 s), reanudación en la última posición y aviso de siguiente clase.
- Comentarios con preguntas, aportes, respuestas y un voto por usuario.
- Exámenes con temporizador, revisión de respuestas e historial de intentos.
- Módulos con lazy loading, guards y formularios reactivos.
- Imagen Docker con Nginx: sirve la SPA y hace proxy de `/backend-api/` al backend (mismo origen).

## Repositorios Relacionados

### Repositorio Actual
- [platform-training-angular](https://github.com/luis122448/platform-training-angular)

### Repositorios Relacionados

- [platform-training-springboot](https://github.com/luis122448/platform-training-springboot) — Backend: API REST (Spring Boot 3.1 + Java 17).
- [platform-training-postgres](https://github.com/luis122448/platform-training-postgres) — Base de datos: PostgreSQL 17 con esquema, datos demo y banco de preguntas.
- [platform-training-bash](https://github.com/luis122448/platform-training-bash) — Despliegue: manifiestos de Kubernetes, GitLab CI y scripts.

Los repositorios se publican en GitHub y en el grupo **Platform Training** de GitLab (`git.bbg.pe/platform-training`), donde corren los pipelines.

## Configuración del Entorno

1. **Clonar el Repositorio**
    ```bash
    git clone https://github.com/luis122448/platform-training-angular.git
    cd platform-training-angular
    ```

2. **Instalar dependencias**
    ```bash
    npm ci
    ```

3. **Levantar en desarrollo** (requiere el backend en `http://localhost:8082/app-project`)
    ```bash
    npm start
    ```
    `proxy.conf.json` redirige `/backend-api` al backend local y `/player` y `/media-api` al sitio publicado.

## Despliegue en Producción

La imagen se construye con el `Dockerfile` (Node 20 → Nginx). En tiempo de ejecución recibe:

| Variable | Descripción |
|----------|-------------|
| `API_URL` | URL base del backend, p. ej. `http://springboot-service.platform-training.svc.cluster.local:8082/app-project` |
| `HEALTH_CHECK_URL` | Health check del backend que se espera antes de iniciar Nginx (opcional) |

En cada push a `main`, GitLab CI construye la imagen, la publica en `harbor.bbg.pe/platform-training`
y actualiza el Deployment `angular-deployment` del namespace `platform-training` (cluster local-ha).

Con Docker Compose:
```bash
API_URL=http://<backend>:8082/app-project docker compose up -d --build
```

## Contribuciones
Las contribuciones son bienvenidas. Siéntete libre de mejorar este proyecto, agregar nuevas características o corregir problemas identificados. Para contribuir, crea un Pull Request o abre un Issue.

## Licencia
Este proyecto está bajo la licencia MIT License.
