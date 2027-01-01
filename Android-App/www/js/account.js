/* =====================================
   KOKOBEADS ANDROID ACCOUNT
===================================== */

document.addEventListener("DOMContentLoaded", async () => {
    const accountName = document.getElementById("accountName");
    const accountEmail = document.getElementById("accountEmail");
    const accountAction = document.getElementById("accountAction");

    function showSignedOut() {
        accountName.textContent = "Welcome, Beautiful";
        accountEmail.textContent = "Sign in to access your account.";
        accountAction.textContent = "SIGN IN →";
        accountAction.href = "login.html";
    }

    async function loadAccount() {
        try {
            const token = await window.KokobeadsAuth.getToken();

            if (!token) {
                showSignedOut();
                return;
            }

            const result = await window.KokobeadsAuth.getProfile();
            const user = result.customer;

            if (!user || !user.email) {
                throw new Error("Invalid customer profile.");
            }

            accountName.textContent = user.name || "Welcome, Beautiful";
            accountEmail.textContent = user.email;

            accountAction.textContent = "VIEW ACCOUNT →";
            accountAction.href = "profile.html";

        } catch (error) {
            console.error("Account verification failed:", error);

            await window.KokobeadsAuth.removeSession();
            showSignedOut();
        }
    }

    loadAccount();
});
