const API_BASE_URL = "http://localhost:5001/api";

const adminSidebar = document.getElementById("adminSidebar");
const sidebarToggle = document.getElementById("sidebarToggle");
const sidebarOverlay = document.getElementById("sidebarOverlay");
const logoutButton = document.getElementById("logoutButton");

function showDashboardSection(sectionName) {
    document.querySelectorAll(".admin-section").forEach(section => {
        section.classList.remove("active");
    });

    document.querySelectorAll(".admin-nav-link[data-section]").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.section === sectionName
        );
    });

    const selectedSection = document.getElementById(
        `${sectionName}Section`
    );

    if (!selectedSection) return;

    selectedSection.classList.add("active");

    const headings = {
        overview: "Overview",
        products: "Products",
        orders: "Orders"
    };

    document.getElementById("pageHeading").textContent =
        headings[sectionName] || "Dashboard";

    adminSidebar.classList.remove("open");
    sidebarOverlay.classList.remove("visible");
}

async function verifyAdminSession() {
    try {
        const response = await fetch(`${API_BASE_URL}/auth/me`, {
            method: "GET",
            credentials: "include"
        });

        if (!response.ok) {
            window.location.replace("login.html");
            return;
        }

        const data = await response.json();

        if (!data.success || !data.admin) {
            window.location.replace("login.html");
            return;
        }

        const adminName = data.admin.name || "Administrator";

        document.getElementById("adminName").textContent = adminName;
        document.getElementById("welcomeName").textContent =
            adminName.split(" ")[0];

    } catch (error) {
        document.body.innerHTML = `
            <main style="padding:40px;font-family:Arial,sans-serif">
                <h2>Unable to connect to KOKOBEADS.</h2>
                <p>Please ensure the backend server is running and refresh this page.</p>
                <button onclick="location.reload()">Try Again</button>
            </main>
        `;
    }
}

document.querySelectorAll("[data-section]").forEach(button => {
    button.addEventListener("click", () => {
        showDashboardSection(button.dataset.section);
    });
});

sidebarToggle.addEventListener("click", () => {
    adminSidebar.classList.toggle("open");
    sidebarOverlay.classList.toggle("visible");
});

sidebarOverlay.addEventListener("click", () => {
    adminSidebar.classList.remove("open");
    sidebarOverlay.classList.remove("visible");
});

logoutButton.addEventListener("click", async () => {
    logoutButton.disabled = true;
    logoutButton.textContent = "Signing out...";

    try {
        await fetch(`${API_BASE_URL}/auth/logout`, {
            method: "POST",
            credentials: "include"
        });
    } catch (error) {
        console.error("Logout request failed:", error);
    }

    window.location.replace("login.html");
});

verifyAdminSession();
