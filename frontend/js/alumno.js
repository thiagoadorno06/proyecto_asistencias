const usuario = JSON.parse(localStorage.getItem("usuario"));
if (!usuario || usuario.rol !== "alumno") window.location.href = "login.html";

document.getElementById("nombre-usuario").textContent = usuario.nombre;
document.getElementById("avatar-inicial").textContent = usuario.nombre.charAt(0).toUpperCase();

let intervalTimer = null;

function cerrarSesion() {
    localStorage.removeItem("usuario");
    window.location.href = "login.html";
}

async function cargarClases() {
    const res = await fetch(`http://192.168.0.100:8000/clases-activas-alumno/${usuario.id}`);
    const clases = await res.json();
    const container = document.getElementById("clases-container");

    if (clases.length === 0) {
        container.innerHTML = `<div class="empty-state">No hay clases activas en este momento.<br>Esperá a que la secretaria inicie una clase.</div>`;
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
            <div class="clase-card" id="clase-${clase.id}">
                <div class="clase-info">
                    <h3>${clase.materia}</h3>
                    <p>Curso ${clase.curso}</p>
                </div>
                <div class="clase-actions">
                    <span class="timer" id="timer-${clase.id}">⏱ ${mins}:${segs}</span>
                    <button class="btn-registrar" id="btn-${clase.id}" onclick="confirmarAsistencia(${clase.id})">
                        Registrar asistencia
                    </button>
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
                cargarClases();
            }
        });
    }, 1000);
}

async function confirmarAsistencia(claseId) {
    const btn = document.getElementById(`btn-${claseId}`);
    btn.disabled = true;
    btn.textContent = "Obteniendo ubicación...";

    navigator.geolocation.getCurrentPosition(async (pos) => {
        const latitud = pos.coords.latitude;
        const longitud = pos.coords.longitude;

        btn.textContent = "Registrando...";

        const res = await fetch("http://192.168.0.100:8000/registrar-asistencia", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                usuario_id: usuario.id,
                clase_id: claseId,
                latitud,
                longitud
            })
        });

        const data = await res.json();
        const msgContainer = document.getElementById("mensaje-container");

        if (res.ok) {
            btn.textContent = "✅ Registrado";
            btn.style.background = "#166534";
            msgContainer.innerHTML = `<div class="msg-exito">✅ ${data.mensaje}</div>`;
        } else {
            btn.disabled = false;
            btn.textContent = "Registrar asistencia";
            msgContainer.innerHTML = `<div class="msg-error">❌ ${data.detail}</div>`;
        }

    }, () => {
        btn.disabled = false;
        btn.textContent = "Registrar asistencia";
        document.getElementById("mensaje-container").innerHTML = `
            <div class="msg-error">❌ No se pudo obtener tu ubicación. Activá el GPS.</div>`;
    });
}

cargarClases();

