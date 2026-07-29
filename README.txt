README

Sistema web para el marcado de asistencias universitarias con detección de fraude por IP, temporizador dinámico de 15 minutos y un Chatbot RAG (n8n + Groq + PostgreSQL) para consultas de faltas en lenguaje natural.


 Tecnologías Utilizadas
Frontend: Nginx + HTML/JS/CSS
Backend: FastAPI (Python 3.10)
Base de Datos: PostgreSQL 15
IA / RAG: n8n + Groq LLM
20


 Guía para iniciar

# Clonar el repositorio

```bash
git clone https://github.com/thiagoadorno06/proyecto_asistencias.git
cd proyecto_asistencias
```

# Configuración

> **Importante:** Este proyecto fue configurado para ejecutarse en mi servidor, por lo que el archivo `docker-compose.yml` utiliza rutas absolutas:

```yaml
build: /root/proyecto-asistencia/backend
build: /root/proyecto-asistencia/frontend
```

Importante: Antes de ejecutar docker compose up --build -d, edite el archivo docker-compose.yml y reemplace las rutas:

/root/proyecto-asistencia/backend
/root/proyecto-asistencia/frontend

por la ubicación donde clonó el repositorio en su computadora.

# Levantar los servicios

```bash
docker compose up --build -d
```

