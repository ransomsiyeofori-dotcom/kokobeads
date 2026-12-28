document.addEventListener("DOMContentLoaded", () => {
    const API = "http://localhost:5001/api";
    const CART_KEY = "kokobeadsCart";

    const form = document.getElementById("checkoutForm");
    const message = document.getElementById("checkoutMessage");
    const submitButton = document.getElementById("placeOrderButton");

    const itemsContainer = document.getElementById("checkoutItems");
    const subtotalElement = document.getElementById("checkoutSubtotal");
    const totalElement = document.getElementById("checkoutTotal");

    const fields = {
        fullName: document.getElementById("fullName"),
        phone: document.getElementById("phone"),
        email: document.getElementById("email"),
        address: document.getElementById("address"),
        city: document.getElementById("city"),
        state: document.getElementById("state"),
        additionalInformation: document.getElementById("additionalInformation")
    };

    let customer = null;
    let cart = [];
    let submitting = false;

    function formatPrice(price) {
        return new Intl.NumberFormat("en-NG", {
            style: "currency",
            currency: "NGN",
            maximumFractionDigits: 2
        }).format(price);
    }

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[character]);
    }

    function showMessage(text, type = "error") {
        message.textContent = text;
        message.className = `checkout-message ${type}`;
    }

    function getCart() {
        try {
            const stored = JSON.parse(
                localStorage.getItem(CART_KEY) || "[]"
            );

            if (!Array.isArray(stored)) return [];

            return stored.filter(item =>
                item &&
                typeof item.productId === "string" &&
                typeof item.name === "string" &&
                Number.isFinite(Number(item.price)) &&
                Number(item.price) >= 0 &&
                Number.isInteger(item.quantity) &&
                item.quantity > 0 &&
                item.quantity <= 99
            );
        } catch {
            return [];
        }
    }

    async function apiRequest(endpoint, options = {}) {
        const response = await fetch(`${API}${endpoint}`, {
            credentials: "include",
            ...options,
            headers: {
                ...(options.body ? {
                    "Content-Type": "application/json"
                } : {}),
                ...(options.headers || {})
            }
        });

        const result = await response.json().catch(() => ({}));

        if (!response.ok) {
            const error = new Error(
                result.message || "Unable to complete your request."
            );

            error.status = response.status;
            throw error;
        }

        return result;
    }

    function renderOrderSummary() {
        const subtotal = cart.reduce((sum, item) => {
            return sum + Number(item.price) * item.quantity;
        }, 0);

        itemsContainer.innerHTML = cart.map(item => {
            const image = item.image || "";

            return `
                <article class="checkout-item">
                    <img
                        src="${escapeHTML(image)}"
                        alt="${escapeHTML(item.name)}"
                        onerror="this.style.display='none'">

                    <div class="checkout-item-details">
                        <h3>${escapeHTML(item.name)}</h3>
                        <p>Quantity: ${item.quantity}</p>
                        ${item.color ? `<p>Colour: ${escapeHTML(item.color)}</p>` : ""}
                        ${item.size ? `<p>Size: ${escapeHTML(item.size)}</p>` : ""}
                    </div>

                    <span class="checkout-item-price">
                        ${formatPrice(Number(item.price) * item.quantity)}
                    </span>
                </article>
            `;
        }).join("");

        subtotalElement.textContent = formatPrice(subtotal);
        totalElement.textContent = formatPrice(subtotal);
    }

    async function loadCustomer() {
        try {
            const result = await apiRequest("/customers/me");

            customer = result.customer;

            if (!customer) {
                throw new Error("Customer information could not be loaded.");
            }

            fields.fullName.value = customer.name || "";
            fields.email.value = customer.email || "";
            fields.phone.value = customer.phone || "";

        } catch (error) {
            if (error.status === 401) {
                window.location.replace(
                    `login.html?returnTo=${encodeURIComponent("checkout.html")}`
                );
                return false;
            }

            throw error;
        }

        return true;
    }

    function validateDeliveryInformation() {
        for (const [name, field] of Object.entries(fields)) {
            if (name === "additionalInformation") continue;

            if (!field.value.trim()) {
                field.focus();
                throw new Error("Please complete all required delivery fields.");
            }
        }

        if (fields.fullName.value.trim().length > 100) {
            throw new Error("Your name is too long.");
        }

        if (fields.phone.value.trim().length > 25) {
            throw new Error("Please enter a valid phone number.");
        }

        if (fields.email.value.trim().length > 150) {
            throw new Error("Your email address is too long.");
        }

        if (fields.address.value.trim().length > 300) {
            throw new Error("Your delivery address is too long.");
        }

        if (fields.city.value.trim().length > 100) {
            throw new Error("Your city or town is too long.");
        }

        if (fields.additionalInformation.value.trim().length > 500) {
            throw new Error("Additional delivery information is too long.");
        }

        if (!fields.email.checkValidity()) {
            fields.email.focus();
            throw new Error("Please enter a valid email address.");
        }
    }

    async function initializeCheckout() {
        cart = getCart();

        if (!cart.length) {
            window.location.replace("cart.html");
            return;
        }

        localStorage.setItem(CART_KEY, JSON.stringify(cart));

        renderOrderSummary();

        try {
            await loadCustomer();
        } catch (error) {
            showMessage(error.message);
        }
    }

    form.addEventListener("submit", async event => {
        event.preventDefault();

        if (submitting) return;

        message.className = "checkout-message";

        try {
            validateDeliveryInformation();

            cart = getCart();

            if (!cart.length) {
                window.location.replace("cart.html");
                return;
            }

            submitting = true;
            submitButton.disabled = true;
            submitButton.textContent = "SUBMITTING YOUR ORDER...";

            const orderData = {
                items: cart.map(item => ({
                    productId: item.productId,
                    quantity: item.quantity,
                    ...(item.color ? { color: item.color } : {}),
                    ...(item.size ? { size: item.size } : {})
                })),

                deliveryAddress: {
                    fullName: fields.fullName.value.trim(),
                    phone: fields.phone.value.trim(),
                    email: fields.email.value.trim(),
                    address: fields.address.value.trim(),
                    city: fields.city.value.trim(),
                    state: fields.state.value.trim(),
                    additionalInformation:
                        fields.additionalInformation.value.trim()
                }
            };

            const result = await apiRequest("/orders", {
                method: "POST",
                body: JSON.stringify(orderData)
            });

            if (!result.order || !result.order.id) {
                throw new Error("The order response was incomplete. Please contact support before trying again.");
            }

            sessionStorage.setItem(
                "kokobeadsRecentOrder",
                result.order.id
            );

            localStorage.removeItem(CART_KEY);

            showMessage(
                "Your order request has been submitted successfully.",
                "success"
            );

            window.location.replace(
                `order-confirmation.html?order=${encodeURIComponent(result.order.id)}`
            );

        } catch (error) {
            showMessage(error.message || "We could not submit your order.");

            submitting = false;
            submitButton.disabled = false;
            submitButton.innerHTML = 'PLACE ORDER REQUEST <span>→</span>';
        }
    });

    initializeCheckout();
});
