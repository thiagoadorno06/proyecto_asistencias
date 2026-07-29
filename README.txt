README

Sistema web para el marcado de asistencias universitarias con detección de fraude por IP, temporizador dinámico de 15 minutos y un Chatbot RAG (n8n + Groq + PostgreSQL) para consultas de faltas en lenguaje natural.


 Tecnologías Utilizadas
Frontend: Nginx + HTML/JS/CSS
Backend: FastAPI (Python 3.10)
Base de Datos: PostgreSQL 15
IA / RAG: n8n + Groq LLM
20


 Guía para iniciar

 1. Clonar e Iniciar
```bash
git clone https://github.com/thiagoadorno06/proyecto_asistencias.git
cd https://github.com/thiagoadorno06/proyecto_asistencias.git

# Levantar todos los microservicios
docker compose up --build -d