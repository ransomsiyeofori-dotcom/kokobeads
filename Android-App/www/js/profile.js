document.addEventListener("DOMContentLoaded", async () => {
    const form = document.getElementById("profileForm");
    const nameInput = document.getElementById("profileName");
    const emailInput = document.getElementById("profileEmail");
    const phoneInput = document.getElementById("profilePhone");
    const message = document.getElementById("profileMessage");
    const saveButton = document.getElementById("profileSaveButton");

    function showMessage(text, success = false) {
        message.textContent = text;
        message.style.color = success ? "#477b57" : "#a34444";
    }

    try {
        const token = await window.KokobeadsAuth.getToken();

        if (!token) {
            window.location.href = "login.html?returnTo=profile.html";
            return;
        }

        const result = await window.KokobeadsAuth.getProfile();
        const customer = result.customer;

        nameInput.value = customer.name || "";
        emailInput.value = customer.email || "";
        phoneInput.value = customer.phone || "";

    } catch (error) {
        await window.KokobeadsAuth.removeSession();
        window.location.href = "login.html?returnTo=profile.html";
        return;
    }

    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        message.textContent = "";

        const name = nameInput.value.trim();
        const phone = phoneInput.value.trim();

        if (name.length < 2 || name.length > 100) {
            showMessage("Your name must contain between 2 and 100 characters.");
            return;
        }

        if (phone.length > 25) {
            showMessage("Your phone number cannot exceed 25 characters.");
            return;
        }

        saveButton.disabled = true;
        saveButton.textContent = "SAVING CHANGES...";

        try {
            const result = await window.KokobeadsAuth.request("/customers/profile", {
                method: "PUT",
                body: JSON.stringify({ name, phone })
            });

            if (result.customer) {
                await window.KokobeadsAuth.saveSession(
                    await window.KokobeadsAuth.getToken(),
                    result.customer
                );
            }

            showMessage(result.message || "Your profile has been updated.", true);

        } catch (error) {
            showMessage(error.message || "Unable to update your profile.");
        } finally {
            saveButton.disabled = false;
            saveButton.innerHTML = 'SAVE CHANGES <span>→</span>';
        }
    });
});
