const CUSTOMER_API = "http://localhost:5001/api/customers";

const loginForm = document.getElementById("customerLoginForm");
const registerForm = document.getElementById("customerRegisterForm");

const authMessage = document.getElementById("authMessage");

function showAuthMessage(message, type = "error") {
    if (!authMessage) return;

    authMessage.textContent = message;
    authMessage.className = `auth-message ${type}`;
}

function setButtonLoading(button, loading, originalText) {
    if (!button) return;

    button.disabled = loading;
    button.textContent = loading ? "PLEASE WAIT..." : originalText;
}

async function customerRequest(endpoint, data = null) {
    const options = {
        method: data ? "POST" : "GET",
        credentials: "include",
        headers: {}
    };

    if (data) {
        options.headers["Content-Type"] = "application/json";
        options.body = JSON.stringify(data);
    }

    const response = await fetch(`${CUSTOMER_API}${endpoint}`, options);

    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.message || "Something went wrong.");
    }

    return result;
}

// SAFE CUSTOMER RETURN DESTINATION
function getCustomerReturnDestination() {
    const params = new URLSearchParams(window.location.search);
    const requested = params.get("returnTo");

    if (!requested) return "account.html";

    const allowedPages = [
        "account.html",
        "checkout.html",
        "shop.html",
        "cart.html"
    ];

    try {
        const destination = new URL(requested, window.location.href);

        if (destination.origin !== window.location.origin) {
            return "account.html";
        }

        const filename = destination.pathname.split("/").pop();

        if (
            filename === "order-confirmation.html" &&
            destination.searchParams.has("order")
        ) {
            return filename + destination.search;
        }

        if (allowedPages.includes(filename)) {
            return filename;
        }
    } catch (error) {
        return "account.html";
    }

    return "account.html";
}

// CHECK EXISTING CUSTOMER SESSION
async function checkCustomerSession() {
    if (!loginForm && !registerForm) return;

    try {
        await customerRequest("/me");
        window.location.replace(getCustomerReturnDestination());
    } catch (error) {
        // No active customer session.
    }
}

// CUSTOMER LOGIN
if (loginForm) {
    loginForm.addEventListener("submit", async event => {
        event.preventDefault();

        const button = document.getElementById("loginButton");

        const email = document.getElementById("customerEmail").value.trim();
        const password = document.getElementById("customerPassword").value;

        showAuthMessage("");
        authMessage.className = "auth-message";

        setButtonLoading(button, true, "SIGN IN");

        try {
            const result = await customerRequest("/login", {
                email,
                password
            });

            showAuthMessage(result.message, "success");

            window.location.replace(new URL(getCustomerReturnDestination(), window.location.href).href);

        } catch (error) {
            showAuthMessage(error.message);
        } finally {
            setButtonLoading(button, false, "SIGN IN");
        }
    });
}

// CUSTOMER REGISTRATION
if (registerForm) {
    registerForm.addEventListener("submit", async event => {
        event.preventDefault();

        const button = document.getElementById("registerButton");

        const name = document.getElementById("customerName").value.trim();
        const email = document.getElementById("customerEmail").value.trim();
        const phone = document.getElementById("customerPhone").value.trim();

        const password = document.getElementById("customerPassword").value;
        const confirmPassword = document.getElementById("confirmPassword").value;

        authMessage.className = "auth-message";

        if (password.length < 12) {
            showAuthMessage("Your password must contain at least 12 characters.");
            return;
        }

        if (password !== confirmPassword) {
            showAuthMessage("Your passwords do not match.");
            return;
        }

        setButtonLoading(button, true, "CREATE MY ACCOUNT");

        try {
            const result = await customerRequest("/register", {
                name,
                email,
                phone,
                password
            });

            showAuthMessage(result.message, "success");

            window.location.replace(new URL(getCustomerReturnDestination(), window.location.href).href);

        } catch (error) {
            showAuthMessage(error.message);
        } finally {
            setButtonLoading(button, false, "CREATE MY ACCOUNT");
        }
    });
}

checkCustomerSession();

// ==========================================
// GOOGLE CUSTOMER SIGN-IN
// ==========================================

async function handleGoogleCredential(response) {
    if (!response || !response.credential) {
        showAuthMessage("Google sign-in could not be completed.");
        return;
    }

    const googleButton = document.getElementById("googleSignInButton");

    if (googleButton) {
        googleButton.style.pointerEvents = "none";
        googleButton.style.opacity = "0.6";
    }

    showAuthMessage("Signing in with Google...", "success");

    try {
        const result = await customerRequest("/google", {
            idToken: response.credential
        });

        showAuthMessage(result.message || "Google sign-in successful.", "success");

        window.location.replace(
            new URL(
                getCustomerReturnDestination(),
                window.location.href
            ).href
        );

    } catch (error) {
        showAuthMessage(error.message);

        if (googleButton) {
            googleButton.style.pointerEvents = "";
            googleButton.style.opacity = "";
        }
    }
}

function initializeGoogleSignIn(attempt = 0) {
    const buttonContainer = document.getElementById("googleSignInButton");

    if (!buttonContainer) return;

    const clientId = document.querySelector(
        'meta[name="google-client-id"]'
    )?.content;

    if (!clientId) {
        showAuthMessage("Google sign-in configuration is missing.");
        return;
    }

    if (!window.google || !window.google.accounts || !window.google.accounts.id) {
        if (attempt < 60) {
            setTimeout(() => initializeGoogleSignIn(attempt + 1), 500);
        } else {
            showAuthMessage("Google sign-in could not load. Please refresh the page.");
        }

        return;
    }

    window.google.accounts.id.initialize({
        client_id: clientId,
        callback: handleGoogleCredential,
        ux_mode: "popup",
        auto_select: false
    });

    window.google.accounts.id.renderButton(buttonContainer, {
        type: "standard",
        theme: "outline",
        size: "large",
        text: "continue_with",
        shape: "rectangular",
        width: 300,
        logo_alignment: "left"
    });
}

initializeGoogleSignIn();
