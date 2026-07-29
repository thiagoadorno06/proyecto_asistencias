const usuario = JSON.parse(localStorage.getItem("usuario"));
if (!usuario || usuario.rol !== "admin") window.location.href = "login.html";

document.getElementById("nombre-usuario").textContent = usuario.nombre;
document.getElementById("avatar-inicial").textContent = usuario.nombre.charAt(0).toUpperCase();

let anioSeleccionado = null;
let cursoSeleccionado = null;
let materiaSeleccionada = null;
let intervalTimer = null;

function cerrarSesion() {
    localStorage.removeItem("usuario");
    window.location.href = "login.html";
}

function mostrarTab(tab, el) {
    document.querySelectorAll(".tab-content").forEach(t => t.classList.remove("active"));
    document.querySelectorAll(".nav-item").forEach(n => n.classList.remove("active"));
    document.getElementById(`tab-${tab}`).classList.add("active");
    el.classList.add("active");
    document.getElementById("titulo-seccion").textContent = tab === "clases" ? "Clases" : "Alumnos";
    if (tab === "alumnos") cargarAlumnos();
}

// ── CLASES ──────────────────────────────────────────

async function cargarCarreras() {
    const res = await fetch(`http://${window.location.hostname}:8000/carreras`);
    const carreras = await res.json();
    const sel = document.getElementById("select-carrera");
    carreras.forEach(c => sel.innerHTML += `<option value="${c.id}">${c.nombre}</option>`);

    const selA = document.getElementById("alumno-carrera");
    carreras.forEach(c => selA.innerHTML += `<option value="${c.id}">${c.nombre}</option>`);
}

async function cargarAnios() {
    const carreraId = document.getElementById("select-carrera").value;
    if (!carreraId) return;
    const res = await fetch(`http://${window.location.hostname}:8000/anios/${carreraId}`);
    const anios = await res.json();
    const sel = document.getElementById("select-anio");
    sel.innerHTML = '<option value="">Año</option>';
    anios.forEach(a => sel.innerHTML += `<option value="${a.id}">${a.nombre}</option>`);
    sel.disabled = false;
    document.getElementById("select-curso").disabled = true;
    document.getElementById("select-materia").disabled = true;
    document.getElementById("btn-iniciar").disabled = true;
}

async function cargarCursos() {
    anioSeleccionado = document.getElementById("select-anio").value;
    if (!anioSeleccionado) return;
    const res = await fetch(`http://${window.location.hostname}:8000/cursos/${anioSeleccionado}`);
    const cursos = await res.json();
    const sel = document.getElementById("select-curso");
    sel.innerHTML = '<option value="">Curso</option>';
    cursos.forEach(c => sel.innerHTML += `<option value="${c.id}">${c.nombre}</option>`);
    sel.disabled = false;
    document.getElementById("select-materia").disabled = true;
    document.getElementById("btn-iniciar").disabled = true;
}

async function cargarMaterias() {
    cursoSeleccionado = document.getElementById("select-curso").value;
    if (!cursoSeleccionado) return;
    const res = await fetch(`http://${window.location.hostname}:8000/materias/${anioSeleccionado}`);
    const materias = await res.json();
    const sel = document.getElementById("select-materia");
    sel.innerHTML = '<option value="">Materia</option>';
    materias.forEach(m => sel.innerHTML += `<option value="${m.id}">${m.nombre}</option>`);
    sel.disabled = false;
    document.getElementById("btn-iniciar").disabled = true;
}

function habilitarBoton() {
    materiaSeleccionada = document.getElementById("select-materia").value;
    document.getElementById("btn-iniciar").disabled = !materiaSeleccionada;
}

async function iniciarClase() {
    const res = await fetch(`http://${window.location.hostname}:8000/iniciar-clase?materia_id=${materiaSeleccionada}&curso_id=${cursoSeleccionado}`, {
        method: "POST"
    });
    const data = await res.json();
    if (res.ok) {
        cargarClasesActivas();
    } else {
        alert("❌ " + data.detail);
    }
}

async function cerrarClase(claseId) {
    await fetch(`http://${window.location.hostname}:8000/cerrar-clase/${claseId}`, { method: "POST" });
    cargarClasesActivas();
}

async function verAsistencias(claseId, nombreMateria) {
    const res = await fetch(`http://${window.location.hostname}:8000/asistencias/${claseId}`);
    const asistencias = await res.json();
    const container = document.getElementById("asistencias-container");

    if (asistencias.length === 0) {
        container.innerHTML = `
            <div class="card">
                <div class="card-title">Asistencias: ${nombreMateria}</div>
                <p class="empty-state">No hay asistencias registradas aún.</p>
            </div>`;
        return;
    }

    container.innerHTML = `
        <div class="card">
            <div class="card-title">Asistencias: ${nombreMateria}</div>
            <table>
                <thead>
                    <tr>
                        <th>Nombre</th>
                        <th>Correo</th>
                        <th>Hora</th>
                        <th>Estado</th>
                    </tr>
                </thead>
                <tbody>
                    ${asistencias.map(a => `
                        <tr class="${a.sospechoso ? 'sospechoso' : ''}">
                            <td>${a.nombre}</td>
                            <td>${a.correo}</td>
                            <td>${new Date(a.fecha).toLocaleTimeString()}</td>
                            <td>${a.sospechoso
                                ? '<span class="badge badge-red">⚠️ Sospechoso</span>'
                                : '<span class="badge badge-green">✅ OK</span>'}</td>
                        </tr>
                    `).join("")}
                </tbody>
            </table>
        </div>`;
}

async function cargarClasesActivas() {
    const res = await fetch(`http://${window.location.hostname}:8000/clases-activas`);
    const clases = await res.json();
    const container = document.getElementById("clases-activas");

    if (clases.length === 0) {
        container.innerHTML = "<p class='empty-state'>No hay clases activas.</p>";
        return;
    }

    container.innerHTML = clases.map(clase => {
        const fechaClase = new Date(clase.fecha);
        const fin = new Date(fechaClase.getTime() + 15 * 60000);
        const ahora = new Date();
        const restantes = Math.max(0, Math.floor((fin - ahora) / 1000));
        const mins = Math.floor(restantes / 60).toString().padStart(2, "0");
        const segs = (restantes % 60).toString().padStart(2, "0");

        return `
            <div class="clase-item" id="clase-${clase.id}">
                <div class="clase-info">
                    <h4>${clase.materia}</h4>
                    <p>${clase.curso ? 'Curso ' + clase.curso : ''}</p>
                </div>
                <div class="clase-actions">
                    <span class="timer" id="timer-${clase.id}">⏱ ${mins}:${segs}</span>
                    <span class="badge badge-blue">Activa</span>
                    <button class="btn-sm btn-info" onclick="verAsistencias(${clase.id}, '${clase.materia}')">Ver</button>
                    <button class="btn-sm btn-danger" onclick="cerrarClase(${clase.id})">Cerrar</button>
                </div>
            </div>`;
    }).join("");

    iniciarTimers(clases);
}

function iniciarTimers(clases) {
    if (intervalTimer) clearInterval(intervalTimer);
    intervalTimer = setInterval(() => {
        clases.forEach(clase => {
            const el = document.getElementById(`timer-${clase.id}`);
            if (!el) return;
            const fechaClase = new Date(clase.fecha);
            const fin = new Date(fechaClase.getTime() + 15 * 60000);
            const restantes = Math.max(0, Math.floor((fin - new Date()) / 1000));
            const mins = Math.floor(restantes / 60).toString().padStart(2, "0");
            const segs = (restantes % 60).toString().padStart(2, "0");
            el.textContent = `⏱ ${mins}:${segs}`;
            if (restantes === 0) {
                clearInterval(intervalTimer);
                cargarClasesActivas();
            }
        });
    }, 1000);
}

// ── ALUMNOS ──────────────────────────────────────────

async function cargarAniosAlumno() {
    const carreraId = document.getElementById("alumno-carrera").value;
    if (!carreraId) return;
    const res = await fetch(`http://${window.location.hostname}:8000/anios/${carreraId}`);
    const anios = await res.json();
    const sel = document.getElementById("alumno-anio");
    sel.innerHTML = '<option value="">Seleccioná un año</option>';
    anios.forEach(a => sel.innerHTML += `<option value="${a.id}">${a.nombre}</option>`);
    sel.disabled = false;
    document.getElementById("alumno-curso").disabled = true;
    document.getElementById("materias-alumno-container").style.display = "none";
}

async function cargarCursosAlumno() {
    const anioId = document.getElementById("alumno-anio").value;
    if (!anioId) return;
    const res = await fetch(`http://${window.location.hostname}:8000/cursos/${anioId}`);
    const cursos = await res.json();
    const sel = document.getElementById("alumno-curso");
    sel.innerHTML = '<option value="">Seleccioná un curso</option>';
    cursos.forEach(c => sel.innerHTML += `<option value="${c.id}">${c.nombre}</option>`);
    sel.disabled = false;
    document.getElementById("materias-alumno-container").style.display = "none";
}

async function cargarMateriasAlumno() {
    const anioId = document.getElementById("alumno-anio").value;
    if (!anioId) return;
    const res = await fetch(`http://${window.location.hostname}:8000/materias/${anioId}`);
    const materias = await res.json();
    const container = document.getElementById("materias-checkboxes");
    container.innerHTML = materias.map(m => `
        <label style="display:flex; align-items:center; gap:8px; font-size:14px; color:#1e293b; cursor:pointer;">
            <input type="checkbox" value="${m.id}" style="width:16px; height:16px; accent-color:#1e40af;"> ${m.nombre}
        </label>
    `).join("");
    document.getElementById("materias-alumno-container").style.display = "block";
}

async function registrarAlumno() {
    const nombre = document.getElementById("alumno-nombre").value;
    const correo = document.getElementById("alumno-correo").value;
    const password = document.getElementById("alumno-password").value;
    const cursoId = document.getElementById("alumno-curso").value;
    const msg = document.getElementById("msg-alumno");

    if (!nombre || !correo || !password || !cursoId) {
        msg.textContent = "❌ Completá todos los campos.";
        msg.style.color = "red";
        return;
    }

    const materiasSeleccionadas = [...document.querySelectorAll("#materias-checkboxes input:checked")].map(i => parseInt(i.value));

    if (materiasSeleccionadas.length === 0) {
        msg.textContent = "❌ Seleccioná al menos una materia.";
        msg.style.color = "red";
        return;
    }

    const res = await fetch(`http://${window.location.hostname}:8000/registrar-alumno`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nombre, correo, password, curso_id: parseInt(cursoId), materias: materiasSeleccionadas })
    });

    const data = await res.json();

    if (res.ok) {
        msg.textContent = "✅ Alumno registrado correctamente.";
        msg.style.color = "green";
        document.getElementById("alumno-nombre").value = "";
        document.getElementById("alumno-correo").value = "";
        document.getElementById("alumno-password").value = "";
        cargarAlumnos();
    } else {
        msg.textContent = "❌ " + data.detail;
        msg.style.color = "red";
    }
}

async function cargarAlumnos() {
    const res = await fetch(`http://${window.location.hostname}:8000/alumnos`);
    const alumnos = await res.json();
    const container = document.getElementById("lista-alumnos");

    if (alumnos.length === 0) {
        container.innerHTML = "<p class='empty-state'>No hay alumnos registrados.</p>";
        return;
    }

    container.innerHTML = `
        <table>
            <thead>
                <tr>
                    <th>Nombre</th>
                    <th>Correo</th>
                    <th>Curso</th>
                    <th>Acciones</th>
                </tr>
            </thead>
            <tbody>
                ${alumnos.map(a => `
                    <tr>
                        <td>${a.nombre}</td>
                        <td>${a.correo}</td>
                        <td>${a.curso || '-'}</td>
                        <td>
                            <button class="btn-sm btn-danger" onclick="eliminarAlumno(${a.id})">Eliminar</button>
                        </td>
                    </tr>
                `).join("")}
            </tbody>
        </table>`;
}

async function eliminarAlumno(id) {
    if (!confirm("¿Seguro que querés eliminar este alumno?")) return;
    await fetch(`http://${window.location.hostname}:8000/eliminar-alumno/${id}`, { method: "DELETE" });
    cargarAlumnos();
}

cargarCarreras();
cargarClasesActivas();
