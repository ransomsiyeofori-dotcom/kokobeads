document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("registerForm");
    const nameInput = document.getElementById("registerName");
    const emailInput = document.getElementById("registerEmail");
    const phoneInput = document.getElementById("registerPhone");
    const passwordInput = document.getElementById("registerPassword");
    const togglePassword = document.getElementById("togglePassword");
    const message = document.getElementById("registerMessage");
    const registerButton = document.getElementById("registerButton");

    togglePassword.addEventListener("click", () => {
        const isPassword = passwordInput.type === "password";
        passwordInput.type = isPassword ? "text" : "password";
        togglePassword.textContent = isPassword ? "HIDE" : "SHOW";
    });

    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        message.textContent = "";

        const customer = {
            name: nameInput.value.trim(),
            email: emailInput.value.trim().toLowerCase(),
            phone: phoneInput.value.trim(),
            password: passwordInput.value
        };

        if (!customer.name || !customer.email || !customer.password) {
            message.textContent = "Please complete all required fields.";
            return;
        }

        if (customer.password.length < 12) {
            message.textContent = "Your password must contain at least 12 characters.";
            return;
        }

        registerButton.disabled = true;
        registerButton.textContent = "CREATING ACCOUNT...";

        try {
            const result = await window.KokobeadsAuth.register(customer);

            if (!result.token) {
                throw new Error("Your account was created, but the login session could not be saved. Please sign in.");
            }

            window.location.href = "account.html";

        } catch (error) {
            message.textContent = error.message || "Unable to create your account.";

            registerButton.disabled = false;
            registerButton.innerHTML = 'CREATE ACCOUNT <span>→</span>';
        }
    });
});
