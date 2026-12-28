
const logoutBtn = document.getElementById("logoutBtn");

if (logoutBtn) {
    logoutBtn.addEventListener("click", async () => {
        try {
            const response = await fetch(
                "http://localhost:3000/api/auth/logout",
                {
                    method: "POST",
                    credentials: "include"
                }
            );

            if (response.ok) {
                window.location.href = "login.html";
            } else {
                alert("Logout failed. Please try again.");
            }

        } catch (error) {
            alert("Cannot connect to server.");
        }
    });
}
