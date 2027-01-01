/* =====================================
   KOKOBEADS ANDROID WISHLIST DISPLAY
===================================== */

document.addEventListener("DOMContentLoaded", () => {

    const grid = document.getElementById("wishlistGrid");
    const emptyState = document.getElementById("wishlistEmpty");
    const countElement = document.getElementById("wishlistCount");

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[char]);
    }

    function formatPrice(price) {
        return new Intl.NumberFormat("en-NG", {
            style: "currency",
            currency: "NGN",
            maximumFractionDigits: 2
        }).format(price);
    }

    function renderWishlist() {
        const items = window.KokobeadsWishlist.getItems();

        countElement.textContent =
            `${items.length} ${items.length === 1 ? "item" : "items"}`;

        emptyState.hidden = items.length > 0;

        if (!items.length) {
            grid.innerHTML = "";
            return;
        }

        grid.innerHTML = items.map(item => `
            <article class="wishlist-card">

                <a href="product.html?id=${encodeURIComponent(item.productId)}">
                    <img
                        src="${escapeHTML(item.image)}"
                        alt="${escapeHTML(item.name)}"
                        onerror="this.style.display='none'"
                    >
                </a>

                <div class="wishlist-card-details">
                    <h3>${escapeHTML(item.name)}</h3>

                    <p>${item.price > 0
                        ? formatPrice(item.price)
                        : "Price available soon"}
                    </p>

                    <div class="wishlist-card-actions">
                        <button
                            data-action="add"
                            data-id="${escapeHTML(item.productId)}">
                            ADD TO BAG
                        </button>

                        <button
                            data-action="remove"
                            data-id="${escapeHTML(item.productId)}">
                            REMOVE
                        </button>
                    </div>
                </div>

            </article>
        `).join("");
    }

    grid.addEventListener("click", event => {
        const button = event.target.closest("[data-action]");

        if (!button) return;

        const productId = button.dataset.id;
        const action = button.dataset.action;

        const items = window.KokobeadsWishlist.getItems();

        const product = items.find(
            item => String(item.productId) === String(productId)
        );

        if (!product) return;

        if (action === "remove") {
            window.KokobeadsWishlist.remove(productId);
            renderWishlist();
            return;
        }

        if (action === "add") {
            let cart = [];

            try {
                cart = JSON.parse(
                    localStorage.getItem("kokobeadsCart") || "[]"
                );

                if (!Array.isArray(cart)) cart = [];
            } catch {
                cart = [];
            }

            const existing = cart.find(item =>
                String(item.productId) === String(product.productId) &&
                !item.color &&
                !item.size
            );

            if (existing) {
                existing.quantity = Math.min(existing.quantity + 1, 99);
            } else {
                cart.push({
                    productId: String(product.productId),
                    name: product.name,
                    price: Number(product.price),
                    image: product.image || "",
                    quantity: 1,
                    color: "",
                    size: ""
                });
            }

            localStorage.setItem(
                "kokobeadsCart",
                JSON.stringify(cart)
            );

            window.dispatchEvent(
                new Event("kokobeads-cart-updated")
            );

            alert("Added to your shopping bag.");
        }
    });

    window.addEventListener(
        "kokobeads-wishlist-updated",
        renderWishlist
    );

    renderWishlist();

});
