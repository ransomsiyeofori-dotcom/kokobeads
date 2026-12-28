const API_BASE_URL = "http://localhost:5001/api";

const loginForm = document.getElementById("adminLoginForm");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const loginButton = document.getElementById("loginButton");
const loginButtonText = document.getElementById("loginButtonText");
const loginMessage = document.getElementById("loginMessage");
const togglePassword = document.getElementById("togglePassword");

document.getElementById("currentYear").textContent =
    new Date().getFullYear();

function showMessage(message, type) {
    loginMessage.textContent = message;
    loginMessage.className = `login-message ${type}`;
}

togglePassword.addEventListener("click", () => {
    const isPassword = passwordInput.type === "password";

    passwordInput.type = isPassword ? "text" : "password";
    togglePassword.textContent = isPassword ? "HIDE" : "SHOW";
    togglePassword.setAttribute(
        "aria-label",
        isPassword ? "Hide password" : "Show password"
    );
});

async function checkExistingSession() {
    try {
        const response = await fetch(`${API_BASE_URL}/auth/me`, {
            credentials: "include"
        });

        if (response.ok) {
            window.location.href = "dashboard.html";
        }
    } catch (error) {
        console.error("Session check failed:", error.message);
    }
}

loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    if (!email || !password) {
        showMessage("Please enter your email and password.", "error");
        return;
    }

    loginButton.disabled = true;
    loginButtonText.textContent = "AUTHENTICATING...";
    loginMessage.className = "login-message";

    try {
        const response = await fetch(`${API_BASE_URL}/auth/login`, {
            method: "POST",
            credentials: "include",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Unable to sign in.");
        }

        showMessage("Login successful. Opening your dashboard...", "success");

        passwordInput.value = "";

        window.location.href = "dashboard.html";

    } catch (error) {
        showMessage(
            error.message || "A connection error occurred. Please try again.",
            "error"
        );

        loginButton.disabled = false;
        loginButtonText.textContent = "SIGN IN TO DASHBOARD";
    }
});

checkExistingSession();
