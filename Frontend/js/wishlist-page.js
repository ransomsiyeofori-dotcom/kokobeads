/* =====================================
   KOKOBEADS WISHLIST PAGE
===================================== */

document.addEventListener("DOMContentLoaded", () => {

    const wishlistContainer = document.getElementById("wishlistItems");
    const wishlistCount = document.getElementById("wishlistCount");

    if (!wishlistContainer || !wishlistCount) return;

    const STORAGE_KEY = "kokobeadsWishlist";
    const CART_KEY = "kokobeadsCart";

    const formatPrice = price => {
        return new Intl.NumberFormat("en-NG", {
            style: "currency",
            currency: "NGN"
        }).format(Number(price) || 0);
    };

    const escapeHTML = value => {
        return String(value ?? "").replace(/[&<>"']/g, character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[character]);
    };

    function getWishlist() {
        return window.KokobeadsWishlist.getItems();
    }

    function renderWishlist() {

        const items = getWishlist();

        wishlistCount.textContent =
            `${items.length} ${items.length === 1 ? "ITEM" : "ITEMS"}`;

        if (!items.length) {

            wishlistContainer.innerHTML = `
                <div class="wishlist-empty">

                    <h3>Your Wishlist Is Waiting</h3>

                    <p>
                        You haven't saved any pieces yet.
                        Explore our handcrafted collection and save
                        the designs that make you smile.
                    </p>

                    <a href="shop.html">DISCOVER THE COLLECTION</a>

                </div>
            `;

            return;
        }

        wishlistContainer.innerHTML = items.map(item => {

            const productId = escapeHTML(item.productId);
            const image = escapeHTML(item.image || "");
            const name = escapeHTML(item.name);
            const category = escapeHTML(item.category || "Handcrafted Jewellery");

            const hasOptions =
                item.colors?.length > 0 ||
                item.sizes?.length > 0;

            const unavailable =
                item.isActive === false ||
                Number(item.stock) <= 0;

            let actionButton = "";

            if (unavailable) {

                actionButton = `
                    <p class="wishlist-unavailable">
                        Currently unavailable
                    </p>
                `;

            } else if (hasOptions) {

                actionButton = `
                    <a
                        class="wishlist-options-button"
                        href="product.html?id=${encodeURIComponent(item.productId)}">
                        CHOOSE OPTIONS
                    </a>
                `;

            } else {

                actionButton = `
                    <button
                        type="button"
                        class="wishlist-add-button"
                        data-action="add"
                        data-product-id="${productId}">
                        ADD TO SHOPPING BAG
                    </button>
                `;

            }

            return `
                <article class="wishlist-card">

                    <a
                        class="wishlist-card-image"
                        href="product.html?id=${encodeURIComponent(item.productId)}">

                        ${image
                            ? `<img src="${image}" alt="${name}" loading="lazy">`
                            : `<div class="wishlist-no-image">KOKOBEADS</div>`
                        }

                    </a>

                    <div class="wishlist-card-details">

                        <span class="wishlist-card-category">
                            ${category}
                        </span>

                        <h3>${name}</h3>

                        <p class="wishlist-card-price">
                            ${formatPrice(item.price)}
                        </p>

                        <div class="wishlist-card-actions">

                            ${actionButton}

                            <button
                                type="button"
                                class="wishlist-remove-button"
                                data-action="remove"
                                data-product-id="${productId}">
                                REMOVE FROM WISHLIST
                            </button>

                        </div>

                    </div>

                </article>
            `;

        }).join("");

    }


    wishlistContainer.addEventListener("click", event => {

        const button = event.target.closest("[data-action]");

        if (!button) return;

        const action = button.dataset.action;
        const productId = button.dataset.productId;

        if (action === "remove") {

            window.KokobeadsWishlist.remove(productId);

            renderWishlist();

            return;
        }

        if (action === "add") {

            const item = getWishlist().find(
                product => String(product.productId) === String(productId)
            );

            if (!item) return;

            if (
                item.isActive === false ||
                Number(item.stock) <= 0
            ) {
                alert("This product is currently unavailable.");
                return;
            }

            try {

                const cart = JSON.parse(
                    localStorage.getItem(CART_KEY) || "[]"
                );

                if (!Array.isArray(cart)) {
                    throw new Error("Invalid shopping bag data.");
                }

                const existing = cart.find(cartItem =>
                    String(cartItem.productId) === String(item.productId) &&
                    !cartItem.color &&
                    !cartItem.size
                );

                if (existing) {

                    if (
                        existing.quantity + 1 > Number(item.stock)
                    ) {
                        alert("You have reached the available stock limit.");
                        return;
                    }

                    existing.quantity += 1;

                } else {

                    cart.push({
                        productId: String(item.productId),
                        name: item.name,
                        price: Number(item.price),
                        image: item.image || "",
                        color: "",
                        size: "",
                        quantity: 1
                    });

                }

                localStorage.setItem(
                    CART_KEY,
                    JSON.stringify(cart)
                );

                window.dispatchEvent(
                    new Event("kokobeads-cart-updated")
                );

                window.KokobeadsWishlist.remove(productId);

                renderWishlist();

                alert("Product added to your shopping bag.");

            } catch (error) {

                console.error("Wishlist cart error:", error);

                alert("Unable to add this product. Please try again.");

            }

        }

    });


    window.addEventListener("kokobeads-wishlist-updated", renderWishlist);

    window.addEventListener("storage", event => {

        if (event.key === STORAGE_KEY) {
            renderWishlist();
        }

    });

    renderWishlist();

});
