/* =====================================
   KOKOBEADS ANDROID SHOPPING BAG
===================================== */

document.addEventListener("DOMContentLoaded", () => {

    const CART_KEY = "kokobeadsCart";

    const itemsContainer = document.getElementById("cartItems");
    const emptyState = document.getElementById("cartEmpty");
    const summary = document.getElementById("cartSummary");
    const subtotalElement = document.getElementById("cartSubtotal");
    const totalElement = document.getElementById("cartTotal");
    const countElement = document.getElementById("cartItemCount");
    const deliveryElement = document.getElementById("deliveryFee");
    const checkoutButton = document.getElementById("checkoutButton");

    function getCart() {
        try {
            const cart = JSON.parse(
                localStorage.getItem(CART_KEY) || "[]"
            );

            if (!Array.isArray(cart)) return [];

            return cart.filter(item =>
                item &&
                typeof item.productId === "string" &&
                typeof item.name === "string" &&
                Number.isFinite(item.price) &&
                item.price >= 0 &&
                Number.isInteger(item.quantity) &&
                item.quantity > 0
            );
        } catch (error) {
            console.error("Cart loading error:", error);
            return [];
        }
    }

    function saveCart(cart) {
        localStorage.setItem(CART_KEY, JSON.stringify(cart));

        window.dispatchEvent(
            new Event("kokobeads-cart-updated")
        );
    }

    function formatPrice(price) {
        return new Intl.NumberFormat("en-NG", {
            style: "currency",
            currency: "NGN",
            maximumFractionDigits: 2
        }).format(price);
    }

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[char]);
    }

    function renderCart() {
        const cart = getCart();

        const totalItems = cart.reduce(
            (sum, item) => sum + item.quantity,
            0
        );

        countElement.textContent =
            `${totalItems} ${totalItems === 1 ? "item" : "items"}`;

        emptyState.hidden = cart.length > 0;
        summary.hidden = cart.length === 0;

        if (!cart.length) {
            itemsContainer.innerHTML = "";
            subtotalElement.textContent = formatPrice(0);
            totalElement.textContent = formatPrice(0);
            deliveryElement.textContent = "Calculated at checkout";
            checkoutButton.disabled = true;
            return;
        }

        itemsContainer.innerHTML = cart.map((item, index) => `
            <article class="cart-item">

                <img
                    class="cart-item-image"
                    src="${escapeHTML(item.image || "")}"
                    alt="${escapeHTML(item.name)}"
                    onerror="this.style.display='none'"
                >

                <div class="cart-item-details">

                    <div class="cart-item-category">
                        KOKOBEADS COLLECTION
                    </div>

                    <h3>${escapeHTML(item.name)}</h3>

                    ${item.color ? `
                        <p class="cart-item-option">
                            Colour: ${escapeHTML(item.color)}
                        </p>
                    ` : ""}

                    ${item.size ? `
                        <p class="cart-item-option">
                            Size: ${escapeHTML(item.size)}
                        </p>
                    ` : ""}

                    <p class="cart-item-price">
                        ${formatPrice(item.price)} each
                    </p>

                    <div class="cart-item-actions">

                        <div class="cart-quantity">
                            <button data-action="decrease"
                                data-index="${index}">−</button>

                            <span>${item.quantity}</span>

                            <button data-action="increase"
                                data-index="${index}">+</button>
                        </div>

                        <button
                            class="remove-cart-item"
                            data-action="remove"
                            data-index="${index}">
                            Remove
                        </button>

                    </div>

                </div>

                <div class="cart-item-total">
                    ${formatPrice(item.price * item.quantity)}
                </div>

            </article>
        `).join("");

        const subtotal = cart.reduce(
            (sum, item) => sum + item.price * item.quantity,
            0
        );

        subtotalElement.textContent = formatPrice(subtotal);
        totalElement.textContent = formatPrice(subtotal);
        deliveryElement.textContent = "Calculated at checkout";

        checkoutButton.disabled = false;
    }

    itemsContainer.addEventListener("click", async event => {
        const button = event.target.closest("[data-action]");

        if (!button) return;

        const index = Number(button.dataset.index);
        const cart = getCart();

        if (!Number.isInteger(index) || !cart[index]) return;

        const action = button.dataset.action;

        if (action === "increase") {
            try {
                const response = await fetch(
                    `https://kokobeads-api-dkoq.onrender.com/api/products/${encodeURIComponent(cart[index].productId)}`
                );

                const data = await response.json();

                if (!response.ok || !data.success || !data.product) {
                    alert("Unable to verify product availability. Please try again.");
                    return;
                }

                if (cart[index].quantity >= data.product.stock) {
                    alert("Sorry, no more stock is available for this product.");
                    return;
                }

                cart[index].quantity++;
            } catch (error) {
                console.error("Stock verification error:", error);
                alert("Please check your internet connection and try again.");
                return;
            }
        }

        if (action === "decrease") {
            cart[index].quantity--;

            if (cart[index].quantity <= 0) {
                cart.splice(index, 1);
            }
        }

        if (action === "remove") {
            cart.splice(index, 1);
        }

        saveCart(cart);
        renderCart();
    });

    checkoutButton.addEventListener("click", () => {
        if (!getCart().length) return;

        window.location.href = "checkout.html";
    });

    window.addEventListener("storage", event => {
        if (event.key === CART_KEY) {
            renderCart();
        }
    });

    window.addEventListener("kokobeads-cart-updated", renderCart);

    renderCart();

});
