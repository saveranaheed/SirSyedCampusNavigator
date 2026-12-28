
async function checkLogin() {
    try {
        const response = await fetch("/api/auth/me", {
            credentials: "same-origin"
        });

        if (response.status === 401) {
            window.location.replace("/login.html");
            return;
        }

        if (!response.ok) {
            console.error("Authentication error:", response.status);
            return;
        }

        const data = await response.json();

        if (!data.user) {
            window.location.replace("/login.html");
            return;
        }

        const user = data.user;

        // Display logged-in user's name
        const userName = document.getElementById("loggedInUser");

        if (userName) {
            userName.textContent = user.full_name;
        }

        // Admin dashboard visibility
        const adminDashboard = document.getElementById("adminDashboardCard");

        if (adminDashboard) {
            adminDashboard.hidden = user.role !== "admin";
        }

        // Save current role for frontend use
        window.currentUserRole = user.role;

    } catch (error) {
        console.error("Protection Error:", error);
    }
}

checkLogin();
