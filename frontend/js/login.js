async function login() {
    const correo = document.getElementById("correo").value;
    const password = document.getElementById("password").value;

    const response = await fetch(`http://${window.location.hostname}:8000/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ correo, password })
    });

    const data = await response.json();

    if (response.ok) {
        localStorage.setItem("usuario", JSON.stringify(data));
        if (data.rol === "admin") {
            window.location.href = "admin.html";
        } else {
            window.location.href = "alumno.html";
        }
    } else {
        document.getElementById("error").textContent = data.detail;
    }
}