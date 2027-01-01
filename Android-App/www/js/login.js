document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("loginForm");
    const emailInput = document.getElementById("loginEmail");
    const passwordInput = document.getElementById("loginPassword");
    const togglePassword = document.getElementById("togglePassword");
    const message = document.getElementById("loginMessage");
    const loginButton = document.getElementById("loginButton");

    togglePassword.addEventListener("click", () => {
        const isPassword = passwordInput.type === "password";

        passwordInput.type = isPassword ? "text" : "password";
        togglePassword.textContent = isPassword ? "HIDE" : "SHOW";
    });

    form.addEventListener("submit", async (event) => {
        event.preventDefault();

        message.textContent = "";

        const email = emailInput.value.trim().toLowerCase();
        const password = passwordInput.value;

        if (!email || !password) {
            message.textContent = "Please enter your email and password.";
            return;
        }

        loginButton.disabled = true;
        loginButton.innerHTML = "SIGNING IN...";

        try {
            const result = await window.KokobeadsAuth.login(email, password);

            if (!result.token) {
                throw new Error("Authentication token was not returned. Please try again.");
            }

            const params = new URLSearchParams(window.location.search);
            const returnTo = params.get("returnTo");

            const allowedPages = [
                "checkout.html",
                "account.html",
                "cart.html"
            ];

            window.location.href = allowedPages.includes(returnTo)
                ? returnTo
                : "account.html";

        } catch (error) {
            message.textContent = error.message || "Unable to sign in. Please try again.";

            loginButton.disabled = false;
            loginButton.innerHTML = 'SIGN IN <span>→</span>';
        }
    });
});
