from fastapi import FastAPI, HTTPException, Request
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from models import Base, Usuario, Carrera, Anio, Curso, Materia, Inscripcion, Clase, Asistencia
from dotenv import load_dotenv
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware
from math import radians, sin, cos, sqrt, atan2
from datetime import datetime, timedelta
import os

load_dotenv()

DATABASE_URL = f"postgresql://{os.getenv('DB_USER')}:{os.getenv('DB_PASSWORD')}@{os.getenv('DB_HOST')}:{os.getenv('DB_PORT')}/{os.getenv('DB_NAME')}"

engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://192.168.0.100:3000",],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

FACULTAD_LAT = -27.36887216129363
FACULTAD_LON = -55.89369013557705

def calcular_distancia(lat1, lon1, lat2, lon2):
    R = 6371000
    lat1, lon1, lat2, lon2 = map(radians, [lat1, lon1, lat2, lon2])
    dlat = lat2 - lat1
    dlon = lon2 - lon1
    a = sin(dlat/2)**2 + cos(lat1) * cos(lat2) * sin(dlon/2)**2
    c = 2 * atan2(sqrt(a), sqrt(1-a))
    return R * c

@app.on_event("startup")
def startup():
    Base.metadata.create_all(bind=engine)
    print("✅ Tablas creadas correctamente")

# --- MODELOS PYDANTIC ---
class LoginData(BaseModel):
    correo: str
    password: str

class AsistenciaData(BaseModel):
    usuario_id: int
    clase_id: int
    latitud: float
    longitud: float

class InscripcionData(BaseModel):
    usuario_id: int
    curso_id: int
    materia_id: int

# --- AUTH ---
@app.get("/")
def root():
    return {"mensaje": "API de asistencias funcionando"}

@app.post("/login")
def login(datos: LoginData):
    db = SessionLocal()
    usuario = db.query(Usuario).filter(
        Usuario.correo == datos.correo,
        Usuario.password == datos.password
    ).first()
    db.close()
    if not usuario:
        raise HTTPException(status_code=401, detail="Correo o contraseña incorrectos")
    return {"mensaje": "Login exitoso", "rol": usuario.rol, "nombre": usuario.nombre, "id": usuario.id}

# --- CARRERAS / AÑOS / CURSOS / MATERIAS ---
@app.get("/carreras")
def get_carreras():
    db = SessionLocal()
    carreras = db.query(Carrera).all()
    db.close()
    return [{"id": c.id, "nombre": c.nombre} for c in carreras]

@app.get("/anios/{carrera_id}")
def get_anios(carrera_id: int):
    db = SessionLocal()
    anios = db.query(Anio).filter(Anio.carrera_id == carrera_id).all()
    db.close()
    return [{"id": a.id, "nombre": a.nombre} for a in anios]

@app.get("/cursos/{anio_id}")
def get_cursos(anio_id: int):
    db = SessionLocal()
    cursos = db.query(Curso).filter(Curso.anio_id == anio_id).all()
    db.close()
    return [{"id": c.id, "nombre": c.nombre} for c in cursos]

@app.get("/materias/{anio_id}")
def get_materias(anio_id: int):
    db = SessionLocal()
    materias = db.query(Materia).filter(Materia.anio_id == anio_id).all()
    db.close()
    return [{"id": m.id, "nombre": m.nombre} for m in materias]

# --- CLASES ---
@app.post("/iniciar-clase")
def iniciar_clase(materia_id: int, curso_id: int):
    db = SessionLocal()

    # Verificar si ya hay una clase activa para este curso
    clase_activa = db.query(Clase).filter(
        Clase.curso_id == curso_id,
        Clase.activa == True
    ).first()

    if clase_activa:
        db.close()
        raise HTTPException(status_code=400, detail="Ya hay una clase activa para este curso")

    nueva_clase = Clase(materia_id=materia_id, curso_id=curso_id, activa=True)
    db.add(nueva_clase)
    db.commit()
    db.refresh(nueva_clase)
    db.close()
    return {"mensaje": "Clase iniciada", "clase_id": nueva_clase.id}

@app.post("/cerrar-clase/{clase_id}")
def cerrar_clase(clase_id: int):
    db = SessionLocal()
    clase = db.query(Clase).filter(Clase.id == clase_id).first()
    if not clase:
        db.close()
        raise HTTPException(status_code=404, detail="Clase no encontrada")
    clase.activa = False
    db.commit()
    db.close()
    return {"mensaje": "Clase cerrada correctamente"}

@app.get("/clases-activas")
def clases_activas():
    db = SessionLocal()

    # Cerrar automáticamente clases de más de 15 minutos
    limite = datetime.utcnow() - timedelta(minutes=15)
    clases_vencidas = db.query(Clase).filter(
        Clase.activa == True,
        Clase.fecha < limite
    ).all()
    for clase in clases_vencidas:
        clase.activa = False
    db.commit()

    clases = db.query(Clase, Materia, Curso).join(
        Materia, Clase.materia_id == Materia.id
    ).join(
        Curso, Clase.curso_id == Curso.id
    ).filter(Clase.activa == True).all()
    db.close()

    return [{
        "id": c.id,
        "materia": m.nombre,
        "curso": cu.nombre,
        "fecha": c.fecha
    } for c, m, cu in clases]

# --- ASISTENCIAS ---
@app.post("/registrar-asistencia")
def registrar_asistencia(datos: AsistenciaData, request: Request):
    db = SessionLocal()
    ip = request.client.host

    # Verificar IP duplicada
    registro_existente = db.query(Asistencia).filter(
        Asistencia.clase_id == datos.clase_id,
        Asistencia.ip == ip
    ).first()
    sospechoso = True if registro_existente else False

    # Verificar si el alumno ya registró asistencia
    ya_registro = db.query(Asistencia).filter(
        Asistencia.clase_id == datos.clase_id,
        Asistencia.usuario_id == datos.usuario_id
    ).first()
    if ya_registro:
        db.close()
        raise HTTPException(status_code=400, detail="Ya registraste asistencia para esta clase")

    # Validar distancia
    distancia = calcular_distancia(FACULTAD_LAT, FACULTAD_LON, datos.latitud, datos.longitud)
    if distancia > 50000:
        db.close()
        raise HTTPException(status_code=400, detail=f"Estás demasiado lejos de la facultad ({int(distancia)} metros)")

    asistencia = Asistencia(
        usuario_id=datos.usuario_id,
        clase_id=datos.clase_id,
        latitud=datos.latitud,
        longitud=datos.longitud,
        ip=ip,
        sospechoso=sospechoso
    )
    db.add(asistencia)
    db.commit()
    db.close()

    if sospechoso:
        return {"mensaje": "Asistencia registrada pero marcada como sospechosa (IP duplicada)"}
    return {"mensaje": "Asistencia registrada correctamente"}

@app.get("/asistencias/{clase_id}")
def ver_asistencias(clase_id: int):
    db = SessionLocal()
    asistencias = db.query(Asistencia, Usuario).join(
        Usuario, Asistencia.usuario_id == Usuario.id
    ).filter(Asistencia.clase_id == clase_id).all()
    db.close()
    return [{
        "nombre": u.nombre,
        "correo": u.correo,
        "fecha": a.fecha,
        "sospechoso": a.sospechoso
    } for a, u in asistencias]

# --- INSCRIPCIONES ---
@app.post("/inscribir-alumno")
def inscribir_alumno(datos: InscripcionData):
    db = SessionLocal()
    inscripcion = Inscripcion(
        usuario_id=datos.usuario_id,
        curso_id=datos.curso_id,
        materia_id=datos.materia_id
    )
    db.add(inscripcion)
    db.commit()
    db.close()
    return {"mensaje": "Alumno inscripto correctamente"}

class AlumnoData(BaseModel):
    nombre: str
    correo: str
    password: str
    curso_id: int
    materias: list[int]

@app.post("/registrar-alumno")
def registrar_alumno(datos: AlumnoData):
    db = SessionLocal()

    # Verificar si el correo ya existe
    existente = db.query(Usuario).filter(Usuario.correo == datos.correo).first()
    if existente:
        db.close()
        raise HTTPException(status_code=400, detail="El correo ya está registrado")

    # Crear usuario
    nuevo = Usuario(
        nombre=datos.nombre,
        correo=datos.correo,
        password=datos.password,
        rol="alumno"
    )
    db.add(nuevo)
    db.commit()
    db.refresh(nuevo)

    # Inscribir en materias
    for materia_id in datos.materias:
        inscripcion = Inscripcion(
            usuario_id=nuevo.id,
            curso_id=datos.curso_id,
            materia_id=materia_id
        )
        db.add(inscripcion)
    db.commit()
    db.close()

    return {"mensaje": "Alumno registrado correctamente"}

@app.get("/alumnos")
def get_alumnos():
    db = SessionLocal()
    alumnos = db.query(Usuario).filter(Usuario.rol == "alumno").all()
    
    resultado = []
    for a in alumnos:
        inscripcion = db.query(Inscripcion, Curso).join(
            Curso, Inscripcion.curso_id == Curso.id
        ).filter(Inscripcion.usuario_id == a.id).first()
        
        curso_nombre = inscripcion[1].nombre if inscripcion else None
        resultado.append({
            "id": a.id,
            "nombre": a.nombre,
            "correo": a.correo,
            "curso": curso_nombre
        })
    
    db.close()
    return resultado

@app.delete("/eliminar-alumno/{usuario_id}")
def eliminar_alumno(usuario_id: int):
    db = SessionLocal()
    
    # Borrar inscripciones
    db.query(Inscripcion).filter(Inscripcion.usuario_id == usuario_id).delete()
    # Borrar asistencias
    db.query(Asistencia).filter(Asistencia.usuario_id == usuario_id).delete()
    # Borrar usuario
    db.query(Usuario).filter(Usuario.id == usuario_id).delete()
    
    db.commit()
    db.close()
    return {"mensaje": "Alumno eliminado correctamente"}

@app.get("/clases-activas-alumno/{usuario_id}")
def clases_activas_alumno(usuario_id: int):
    db = SessionLocal()

    # Cerrar clases vencidas
    limite = datetime.utcnow() - timedelta(minutes=15)
    clases_vencidas = db.query(Clase).filter(
        Clase.activa == True,
        Clase.fecha < limite
    ).all()
    for clase in clases_vencidas:
        clase.activa = False
    db.commit()

    # Obtener materias del alumno
    inscripciones = db.query(Inscripcion).filter(
        Inscripcion.usuario_id == usuario_id
    ).all()
    materia_ids = [i.materia_id for i in inscripciones]

    # Obtener clases activas de esas materias
    clases = db.query(Clase, Materia, Curso).join(
        Materia, Clase.materia_id == Materia.id
    ).join(
        Curso, Clase.curso_id == Curso.id
    ).filter(
        Clase.activa == True,
        Clase.materia_id.in_(materia_ids)
    ).all()
    db.close()

    return [{
        "id": c.id,
        "materia": m.nombre,
        "curso": cu.nombre,
        "fecha": c.fecha
    } for c, m, cu in clases]