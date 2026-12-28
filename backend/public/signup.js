
const signupForm = document.getElementById("signupForm");
const message = document.getElementById("message");

signupForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const full_name = document.getElementById("full_name").value.trim();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    message.textContent = "Creating account...";
    message.style.color = "blue";

    try {
        const response = await fetch("/api/auth/signup", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            credentials: "same-origin",
            body: JSON.stringify({
                full_name,
                email,
                password
            })
        });

        const data = await response.json();

        if (response.ok) {
            message.textContent = "Account created! Please login.";
            message.style.color = "green";

            signupForm.reset();

            setTimeout(() => {
                window.location.href = "/login.html";
            }, 1500);
        } else {
            message.textContent = data.message || "Signup failed";
            message.style.color = "red";
        }

    } catch (error) {
        console.error("Signup Error:", error);
        message.textContent = "Cannot connect to server. Check backend.";
        message.style.color = "red";
    }
});
