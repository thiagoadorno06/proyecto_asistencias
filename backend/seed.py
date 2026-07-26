from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from models import Base, Usuario, Carrera, Anio, Curso, Materia, Inscripcion, Clase, Asistencia
from dotenv import load_dotenv
from datetime import datetime, timedelta
import os

load_dotenv()

DATABASE_URL = f"postgresql://{os.getenv('DB_USER')}:{os.getenv('DB_PASSWORD')}@{os.getenv('DB_HOST')}:{os.getenv('DB_PORT')}/{os.getenv('DB_NAME')}"

engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(bind=engine)
db = SessionLocal()

# Limpiar datos anteriores
db.query(Asistencia).delete()
db.query(Inscripcion).delete()
db.query(Clase).delete()
db.query(Usuario).filter(Usuario.rol == "alumno").delete()
db.commit()

# Obtener datos existentes
carrera = db.query(Carrera).first()
anio3 = db.query(Anio).filter(Anio.nombre == "3er año").first()
cursoA = db.query(Curso).filter(Curso.nombre == "A").first()
cursoB = db.query(Curso).filter(Curso.nombre == "B").first()
materias = db.query(Materia).all()

# Crear alumnos
alumnos_data = [
    ("Juan Perez", "juan@facultad.com", "alumno123", cursoA),
    ("Maria Garcia", "maria@facultad.com", "alumno123", cursoA),
    ("Carlos Lopez", "carlos@facultad.com", "alumno123", cursoA),
    ("Ana Martinez", "ana@facultad.com", "alumno123", cursoB),
    ("Pedro Gomez", "pedro@facultad.com", "alumno123", cursoB),
]

alumnos = []
for nombre, correo, password, curso in alumnos_data:
    alumno = Usuario(nombre=nombre, correo=correo, password=password, rol="alumno")
    db.add(alumno)
    db.commit()
    db.refresh(alumno)

    # Inscribir en todas las materias
    for materia in materias:
        inscripcion = Inscripcion(
            usuario_id=alumno.id,
            curso_id=curso.id,
            materia_id=materia.id
        )
        db.add(inscripcion)
    db.commit()
    alumnos.append(alumno)

# Crear clases pasadas
clases_data = [
    (materias[0], cursoA, datetime.utcnow() - timedelta(days=20)),  # Taller de Desarrollo
    (materias[1], cursoA, datetime.utcnow() - timedelta(days=18)),  # Metodologías Ágiles
    (materias[2], cursoA, datetime.utcnow() - timedelta(days=15)),  # Finanzas
    (materias[3], cursoA, datetime.utcnow() - timedelta(days=12)),  # Ciberseguridad
    (materias[4], cursoA, datetime.utcnow() - timedelta(days=10)),  # QA Testing
    (materias[0], cursoA, datetime.utcnow() - timedelta(days=7)),   # Taller de Desarrollo
    (materias[1], cursoA, datetime.utcnow() - timedelta(days=5)),   # Metodologías Ágiles
    (materias[2], cursoB, datetime.utcnow() - timedelta(days=14)),  # Finanzas
    (materias[3], cursoB, datetime.utcnow() - timedelta(days=11)),  # Ciberseguridad
    (materias[5], cursoB, datetime.utcnow() - timedelta(days=8)),   # Derecho Informático
]

clases = []
for materia, curso, fecha in clases_data:
    clase = Clase(materia_id=materia.id, curso_id=curso.id, fecha=fecha, activa=False)
    db.add(clase)
    db.commit()
    db.refresh(clase)
    clases.append(clase)

# Registrar asistencias
asistencias_data = [
    # Juan Perez - asistió a casi todo
    (alumnos[0], clases[0]), (alumnos[0], clases[1]),
    (alumnos[0], clases[2]), (alumnos[0], clases[4]),
    (alumnos[0], clases[5]), (alumnos[0], clases[6]),

    # Maria Garcia - faltó a algunas
    (alumnos[1], clases[0]), (alumnos[1], clases[2]),
    (alumnos[1], clases[3]), (alumnos[1], clases[5]),

    # Carlos Lopez - faltó a muchas
    (alumnos[2], clases[1]), (alumnos[2], clases[4]),

    # Ana Martinez - curso B
    (alumnos[3], clases[7]), (alumnos[3], clases[8]),
    (alumnos[3], clases[9]),

    # Pedro Gomez - curso B
    (alumnos[4], clases[7]), (alumnos[4], clases[9]),
]

for alumno, clase in asistencias_data:
    asistencia = Asistencia(
        usuario_id=alumno.id,
        clase_id=clase.id,
        latitud=-27.36887,
        longitud=-55.89369,
        ip="192.168.0.1",
        sospechoso=False,
        fecha=clase.fecha + timedelta(minutes=5)
    )
    db.add(asistencia)

db.commit()
db.close()

print("✅ Datos de prueba cargados correctamente")
print("Alumnos creados:")
for nombre, correo, password, curso in alumnos_data:
    print(f"  - {nombre} ({correo}) / {password} — Curso {curso.nombre}")