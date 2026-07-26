from sqlalchemy import Column, Integer, String, Float, Boolean, ForeignKey, DateTime
from sqlalchemy.ext.declarative import declarative_base
from datetime import datetime

Base = declarative_base()

class Usuario(Base):
    __tablename__ = "usuarios"
    id = Column(Integer, primary_key=True, index=True)
    nombre = Column(String, nullable=False)
    correo = Column(String, unique=True, nullable=False)
    password = Column(String, nullable=False)
    rol = Column(String, nullable=False)  # "admin" o "alumno"

class Carrera(Base):
    __tablename__ = "carreras"
    id = Column(Integer, primary_key=True, index=True)
    nombre = Column(String, nullable=False)

class Anio(Base):
    __tablename__ = "anios"
    id = Column(Integer, primary_key=True, index=True)
    nombre = Column(String, nullable=False)  # "1er año", "2do año", "3er año"
    carrera_id = Column(Integer, ForeignKey("carreras.id"))

class Curso(Base):
    __tablename__ = "cursos"
    id = Column(Integer, primary_key=True, index=True)
    nombre = Column(String, nullable=False)  # "A", "B"
    anio_id = Column(Integer, ForeignKey("anios.id"))

class Materia(Base):
    __tablename__ = "materias"
    id = Column(Integer, primary_key=True, index=True)
    nombre = Column(String, nullable=False)
    anio_id = Column(Integer, ForeignKey("anios.id"))

class Inscripcion(Base):
    __tablename__ = "inscripciones"
    id = Column(Integer, primary_key=True, index=True)
    usuario_id = Column(Integer, ForeignKey("usuarios.id"))
    curso_id = Column(Integer, ForeignKey("cursos.id"))
    materia_id = Column(Integer, ForeignKey("materias.id"))

class Clase(Base):
    __tablename__ = "clases"
    id = Column(Integer, primary_key=True, index=True)
    materia_id = Column(Integer, ForeignKey("materias.id"))
    curso_id = Column(Integer, ForeignKey("cursos.id"))
    fecha = Column(DateTime, default=datetime.utcnow)
    activa = Column(Boolean, default=True)

class Asistencia(Base):
    __tablename__ = "asistencias"
    id = Column(Integer, primary_key=True, index=True)
    usuario_id = Column(Integer, ForeignKey("usuarios.id"))
    clase_id = Column(Integer, ForeignKey("clases.id"))
    fecha = Column(DateTime, default=datetime.utcnow)
    latitud = Column(Float)
    longitud = Column(Float)
    ip = Column(String)
    sospechoso = Column(Boolean, default=False)