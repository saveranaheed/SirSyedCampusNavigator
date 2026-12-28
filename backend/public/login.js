
const loginForm = document.getElementById("loginForm");

loginForm.addEventListener("submit", async function (e) {
    e.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    try {
        const response = await fetch("/api/auth/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            credentials: "same-origin",
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (!response.ok) {
            alert(data.message || "Login failed");
            return;
        }

        // Verify saved session
        const check = await fetch("/api/auth/me", {
            credentials: "same-origin"
        });

        if (!check.ok) {
            alert("Session could not be verified. Please login again.");
            return;
        }

        alert("Login successful!");
        window.location.replace("/index.html");

    } catch (error) {
        console.error("Login Error:", error);
        alert("Unable to connect to server. Check backend.");
    }
});
