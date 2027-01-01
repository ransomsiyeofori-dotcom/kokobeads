document.addEventListener("DOMContentLoaded", async () => {
    const list = document.getElementById("addressesList");
    const message = document.getElementById("addressesMessage");
    const empty = document.getElementById("emptyAddresses");
    const formSection = document.getElementById("addressFormSection");
    const form = document.getElementById("addressForm");
    const saveButton = document.getElementById("saveAddressButton");

    let addresses = [];
    let editingId = null;

    const fields = {
        fullName: document.getElementById("addressFullName"),
        phone: document.getElementById("addressPhone"),
        address: document.getElementById("addressStreet"),
        city: document.getElementById("addressCity"),
        state: document.getElementById("addressState"),
        additionalInformation: document.getElementById("addressInformation")
    };

    const defaultCheckbox = document.getElementById("addressDefault");

    const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);

    function showMessage(text, success = false) {
        message.textContent = text;
        message.style.color = success ? "#477b57" : "#a34444";
    }

    function showForm(address = null) {
        editingId = address?._id || null;

        document.getElementById("addressFormTitle").textContent =
            editingId ? "Edit address" : "Add a new address";

        Object.keys(fields).forEach(key => {
            fields[key].value = address?.[key] || "";
        });

        defaultCheckbox.checked = Boolean(address?.isDefault);
        document.getElementById("addressFormMessage").textContent = "";

        formSection.hidden = false;
        formSection.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    function hideForm() {
        formSection.hidden = true;
        form.reset();
        editingId = null;
    }

    async function loadAddresses() {
        const result = await window.KokobeadsAuth.request("/customers/addresses");

        if (!result.success || !Array.isArray(result.addresses)) {
            throw new Error("Unable to load your saved addresses.");
        }

        addresses = result.addresses;
        renderAddresses();
    }

    function renderAddresses() {
        empty.hidden = addresses.length !== 0;

        list.innerHTML = addresses.map(address => `
            <article class="saved-address-card">
                <div class="saved-address-header">
                    <div>
                        <h2>${escapeHTML(address.fullName)}</h2>
                        <span>${escapeHTML(address.phone)}</span>
                    </div>
                    ${address.isDefault ? '<span class="default-address-badge">DEFAULT</span>' : ""}
                </div>

                <p>${escapeHTML(address.address)}</p>
                <p>${escapeHTML(address.city)}, ${escapeHTML(address.state)}</p>

                ${address.additionalInformation
                    ? `<small>${escapeHTML(address.additionalInformation)}</small>`
                    : ""}

                <div class="saved-address-actions">
                    <button type="button" data-action="edit" data-id="${escapeHTML(address._id)}">EDIT</button>
                    ${!address.isDefault
                        ? `<button type="button" data-action="default" data-id="${escapeHTML(address._id)}">SET DEFAULT</button>`
                        : ""}
                    <button type="button" data-action="delete" data-id="${escapeHTML(address._id)}" class="delete-address">DELETE</button>
                </div>
            </article>
        `).join("");
    }

    try {
        const token = await window.KokobeadsAuth.getToken();

        if (!token) {
            window.location.href = "login.html?returnTo=addresses.html";
            return;
        }

        await loadAddresses();
        message.hidden = true;

    } catch (error) {
        showMessage(error.message || "Unable to load your addresses.");
    }

    document.getElementById("addAddressButton").addEventListener("click", () => {
        if (addresses.length >= 10) {
            showMessage("You can save a maximum of 10 addresses.");
            return;
        }

        showForm();
    });

    document.getElementById("closeAddressForm").addEventListener("click", hideForm);

    form.addEventListener("submit", async event => {
        event.preventDefault();

        const payload = {};

        Object.keys(fields).forEach(key => {
            payload[key] = fields[key].value.trim();
        });

        payload.isDefault = defaultCheckbox.checked;

        if (Object.values(fields).slice(0, 5).some(field => !field.value.trim())) {
            document.getElementById("addressFormMessage").textContent =
                "Please complete all required fields.";
            return;
        }

        saveButton.disabled = true;
        saveButton.textContent = "SAVING...";

        try {
            const endpoint = editingId
                ? `/customers/addresses/${encodeURIComponent(editingId)}`
                : "/customers/addresses";

            const result = await window.KokobeadsAuth.request(endpoint, {
                method: editingId ? "PUT" : "POST",
                body: JSON.stringify(payload)
            });

            addresses = result.addresses || addresses;

            renderAddresses();
            hideForm();
            showMessage(result.message || "Address saved successfully.", true);

        } catch (error) {
            document.getElementById("addressFormMessage").textContent =
                error.message || "Unable to save your address.";
        } finally {
            saveButton.disabled = false;
            saveButton.textContent = "SAVE ADDRESS →";
        }
    });

    list.addEventListener("click", async event => {
        const button = event.target.closest("button[data-action]");
        if (!button) return;

        const id = button.dataset.id;
        const action = button.dataset.action;
        const address = addresses.find(item => item._id === id);

        if (!address) return;

        if (action === "edit") {
            showForm(address);
            return;
        }

        if (action === "delete" &&
            !window.confirm("Are you sure you want to delete this address?")) {
            return;
        }

        button.disabled = true;

        try {
            let endpoint = `/customers/addresses/${encodeURIComponent(id)}`;
            let method = "DELETE";

            if (action === "default") {
                endpoint += "/default";
                method = "PATCH";
            }

            const result = await window.KokobeadsAuth.request(endpoint, {
                method
            });

            addresses = result.addresses || [];
            renderAddresses();
            showMessage(result.message || "Address updated successfully.", true);

        } catch (error) {
            showMessage(error.message || "Unable to update this address.");
            button.disabled = false;
        }
    });
});
