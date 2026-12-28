const CUSTOMER_ACCOUNT_API = "http://localhost:5001/api/customers";

const customerName = document.getElementById("customerName");
const accountFullName = document.getElementById("accountFullName");
const accountEmail = document.getElementById("accountEmail");
const accountPhone = document.getElementById("accountPhone");
const accountMessage = document.getElementById("accountMessage");
const logoutButton = document.getElementById("customerLogoutButton");

async function accountRequest(endpoint, method = "GET", data = null) {
    const response = await fetch(`${CUSTOMER_ACCOUNT_API}${endpoint}`, {
        method,
        credentials: "include",
        headers: {
            "Content-Type": "application/json"
        },
        ...(data ? { body: JSON.stringify(data) } : {})
    });

    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.message || "Unable to complete your request.");
    }

    return result;
}

async function loadCustomerAccount() {
    try {
        const result = await accountRequest("/me");

        const customer = result.customer;

        if (!customer) {
            throw new Error("Customer information could not be loaded.");
        }

        customerName.textContent = customer.name;
        accountFullName.textContent = customer.name;
        accountEmail.textContent = customer.email;
        accountPhone.textContent = customer.phone || "Not provided";

        if (googleLinkStatus && googleLinkButton) {
            if (customer.googleLinked) {
                googleLinkStatus.textContent = "Your Google account is connected.";
                googleLinkButton.innerHTML = "";
            } else {
                googleLinkStatus.textContent = "Your Google account is not connected.";
                initializeGoogleLink();
            }
        }

    } catch (error) {
        if (error.message.includes("authentication")) {
            window.location.replace("login.html");
            return;
        }

        accountMessage.textContent = error.message;
    }
}

if (logoutButton) {
    logoutButton.addEventListener("click", async () => {
        logoutButton.disabled = true;
        logoutButton.textContent = "PLEASE WAIT...";

        try {
            await accountRequest("/logout", "POST");
            window.location.replace("login.html");
        } catch (error) {
            accountMessage.textContent = error.message;
            logoutButton.disabled = false;
            logoutButton.textContent = "LOG OUT";
        }
    });
}

loadCustomerAccount();

// =====================================
// GOOGLE ACCOUNT LINKING
// =====================================

const googleLinkStatus = document.getElementById("googleLinkStatus");
const googleLinkButton = document.getElementById("linkGoogleButton");

async function handleGoogleLinkCredential(response) {
    if (!response || !response.credential) {
        googleLinkStatus.textContent = "Google authentication failed.";
        return;
    }

    googleLinkStatus.textContent = "Linking your Google account...";

    try {
        const result = await accountRequest("/link/google", "POST", {
            idToken: response.credential
        });

        googleLinkStatus.textContent =
            result.message || "Google account connected successfully.";

        googleLinkButton.innerHTML = "";
    } catch (error) {
        googleLinkStatus.textContent = error.message;
    }
}

async function initializeGoogleLink() {
    if (!googleLinkButton || !googleLinkStatus) return;

    const clientId = document.querySelector(
        'meta[name="google-client-id"]'
    )?.content;

    if (!clientId) {
        googleLinkStatus.textContent = "Google configuration is missing.";
        return;
    }

    let attempts = 0;

    while (
        (!window.google?.accounts?.id) &&
        attempts < 40
    ) {
        await new Promise(resolve => setTimeout(resolve, 250));
        attempts++;
    }

    if (!window.google?.accounts?.id) {
        googleLinkStatus.textContent =
            "Google sign-in could not load. Please refresh the page.";
        return;
    }

    window.google.accounts.id.initialize({
        client_id: clientId,
        callback: handleGoogleLinkCredential,
        ux_mode: "popup",
        auto_select: false
    });

    window.google.accounts.id.renderButton(googleLinkButton, {
        type: "standard",
        theme: "outline",
        size: "large",
        text: "continue_with",
        shape: "rectangular",
        width: 280
    });
}

