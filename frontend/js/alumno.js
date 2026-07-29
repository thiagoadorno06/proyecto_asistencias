const usuario = JSON.parse(localStorage.getItem("usuario"));

// Verificación segura de rol
if (!usuario || !usuario.rol || usuario.rol.toLowerCase() !== "alumno") {
    window.location.href = "login.html";
}

// Carga segura de nombre y avatar sin romper si cambia el ID
document.addEventListener("DOMContentLoaded", () => {
    const elNombre = document.getElementById("user-name") || document.getElementById("nombre-usuario");
    if (elNombre) elNombre.textContent = usuario.nombre;

    const elAvatar = document.getElementById("user-avatar") || document.getElementById("avatar-inicial");
    if (elAvatar) elAvatar.textContent = usuario.nombre ? usuario.nombre.charAt(0).toUpperCase() : "A";
});

let intervalTimer = null;

async function cargarClases() {
    try {
        const res = await fetch(`http://${window.location.hostname}:8000/clases-activas-alumno/${usuario.id}`);
        const clases = await res.json();
        const container = document.getElementById("clases-container");

        if (!clases || clases.length === 0) {
            container.innerHTML = `<div class="empty-state">No hay clases activas en este momento.<br>Esperá a que la secretaria inicie una clase.</div>`;
            return;
        }

        container.innerHTML = clases.map(clase => {
            // Si el backend manda segundos_restantes lo usa, si no, usa 900 de fallback
            const restantes = typeof clase.segundos_restantes === "number" ? clase.segundos_restantes : 900;
            const mins = Math.floor(restantes / 60).toString().padStart(2, "0");
            const segs = (restantes % 60).toString().padStart(2, "0");

            return `
                <div class="clase-card" id="clase-${clase.id}">
                    <div class="clase-info">
                        <h3>${clase.materia}</h3>
                        <p>Curso ${clase.curso}</p>
                    </div>
                    <div class="clase-actions">
                        <span class="timer" id="timer-${clase.id}" data-segundos="${restantes}">⏱ ${mins}:${segs}</span>
                        <button class="btn-registrar" id="btn-${clase.id}" onclick="confirmarAsistencia(${clase.id})">
                            Registrar asistencia
                        </button>
                    </div>
                </div>`;
        }).join("");

        iniciarTimers();
    } catch (err) {
        console.error("Error al cargar clases:", err);
    }
}

function iniciarTimers() {
    if (intervalTimer) clearInterval(intervalTimer);
    
    intervalTimer = setInterval(() => {
        const timers = document.querySelectorAll(".timer");
        
        timers.forEach(el => {
            let segundos = parseInt(el.getAttribute("data-segundos"), 10);
            if (isNaN(segundos)) segundos = 900;

            if (segundos > 0) {
                segundos--;
                el.setAttribute("data-segundos", segundos);
                
                const mins = Math.floor(segundos / 60).toString().padStart(2, "0");
                const segs = (segundos % 60).toString().padStart(2, "0");
                el.textContent = `⏱ ${mins}:${segs}`;
            } else {
                clearInterval(intervalTimer);
                cargarClases();
            }
        });
    }, 1000);
}

async function confirmarAsistencia(claseId) {
    const btn = document.getElementById(`btn-${claseId}`);
    btn.disabled = true;
    btn.textContent = "Registrando...";

    const msgContainer = document.getElementById("mensaje-container");

    try {
        const res = await fetch(`http://${window.location.hostname}:8000/registrar-asistencia`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                usuario_id: usuario.id,
                clase_id: claseId,
                latitud: 0.0,
                longitud: 0.0
            })
        });

        const data = await res.json();

        if (res.ok) {
            btn.textContent = "✅ Registrado";
            btn.style.background = "#166534";
            if (msgContainer) msgContainer.innerHTML = `<div class="msg-exito">✅ ${data.mensaje}</div>`;
        } else {
            btn.disabled = false;
            btn.textContent = "Registrar asistencia";
            if (msgContainer) msgContainer.innerHTML = `<div class="msg-error">❌ ${data.detail}</div>`;
        }
    } catch (error) {
        btn.disabled = false;
        btn.textContent = "Registrar asistencia";
        if (msgContainer) msgContainer.innerHTML = `<div class="msg-error">❌ Error de conexión con el servidor.</div>`;
    }
}

function logout() {
    localStorage.removeItem("usuario");
    window.location.href = "login.html";
}

cargarClases();