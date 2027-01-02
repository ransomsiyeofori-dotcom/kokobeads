/* =====================================
   KOKOBEADS ANDROID HOMEPAGE
===================================== */

const KOKOBEADS_API =
    "https://kokobeads-api-dkoq.onrender.com/api";

document.addEventListener("DOMContentLoaded", () => {
    const newArrivalsGrid = document.getElementById("newArrivalsGrid");
    const featuredGrid = document.getElementById("featuredProductsGrid");

    const cartCount = document.getElementById("homeCartCount");
    const wishlistCount = document.getElementById("homeWishlistCount");

    const searchForm = document.getElementById("homeSearch");
    const searchInput = document.getElementById("searchInput");
    const menuButton = document.getElementById("menuButton");

    let products = [];

    const escapeHTML = value => {
        return String(value ?? "").replace(/[&<>"']/g, character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[character]);
    };

    const formatPrice = price => {
        const amount = Number(price);

        if (!Number.isFinite(amount) || amount < 0) {
            return "Price unavailable";
        }

        return new Intl.NumberFormat("en-NG", {
            style: "currency",
            currency: "NGN",
            maximumFractionDigits: 0
        }).format(amount);
    };

    function updateCartCount() {
        try {
            const cart = JSON.parse(
                localStorage.getItem("kokobeadsCart") || "[]"
            );

            const count = Array.isArray(cart)
                ? cart.reduce(
                    (total, item) =>
                        total + (Number(item.quantity) || 0), 0
                )
                : 0;

            cartCount.textContent = count;
        } catch {
            cartCount.textContent = "0";
        }
    }

    function updateWishlistCount() {
        try {
            const items = JSON.parse(
                localStorage.getItem("kokobeadsWishlist") || "[]"
            );

            wishlistCount.textContent =
                Array.isArray(items) ? items.length : 0;
        } catch {
            wishlistCount.textContent = "0";
        }
    }

    function renderProducts(grid, items) {
        if (!items.length) {
            grid.innerHTML = `
                <p class="home-empty">
                    Beautiful new pieces are coming soon.
                </p>
            `;
            return;
        }

        grid.innerHTML = items.map(product => {
            const rawImage =
                product.images?.[0]?.url ||
                product.images?.[0] ||
                "";

            const image = escapeHTML(
                /^https:\/\//i.test(String(rawImage))
                    ? rawImage
                    : "assets/bracelets.jpg"
            );

            const productName = escapeHTML(
                product.name || "Kokobeads Creation"
            );

            const productId = escapeHTML(product._id);

            const wished = window.KokobeadsWishlist?.contains(
                product._id
            );

            const outOfStock = Number(product.stock) < 1;

            return `
                <article class="home-product-card"
                    data-product-id="${productId}">

                    <a class="home-product-link"
                       href="product.html?id=${encodeURIComponent(product._id)}">

                        <div class="home-product-image">

                            <img
                                src="${image}"
                                alt="${productName}"
                                loading="lazy"
                                onerror="this.src='assets/bracelets.jpg'"
                            >

                            <span class="home-product-tag">
                                ${outOfStock ? "SOLD OUT" : "HANDMADE"}
                            </span>

                        </div>

                        <h3>${productName}</h3>

                        <p class="home-product-price">
                            ${formatPrice(product.price)}
                        </p>

                    </a>

                    <div class="home-product-actions">

                        <button
                            type="button"
                            class="home-wishlist-button ${wished ? "is-active" : ""}"
                            data-action="wishlist"
                            data-id="${productId}"
                            aria-label="Add to wishlist">

                            <span class="material-symbols-outlined">
                                ${wished ? "favorite" : "favorite_border"}
                            </span>

                        </button>

                        <button
                            type="button"
                            class="home-add-button"
                            data-action="add"
                            data-id="${productId}"
                            ${outOfStock ? "disabled" : ""}>

                            ${outOfStock ? "Sold Out" : "ADD TO BAG"}

                        </button>

                    </div>

                </article>
            `;
        }).join("");
    }

    async function loadProducts() {
        try {
            const response = await fetch(
                `${KOKOBEADS_API}/products`
            );

            if (!response.ok) {
                throw new Error("Unable to load products.");
            }

            const data = await response.json();

            if (!data.success || !Array.isArray(data.products)) {
                throw new Error("Invalid product response.");
            }

            products = data.products.filter(product =>
                product &&
                product._id &&
                product.isActive !== false
            );

            products.sort((a, b) =>
                new Date(b.createdAt || 0) -
                new Date(a.createdAt || 0)
            );

            const newArrivals = products.slice(0, 4);

            const featured = products.filter(product =>
                product.isFeatured === true
            );

            const featuredProducts = featured.length
                ? featured.slice(0, 4)
                : products.slice(4, 8);

            renderProducts(newArrivalsGrid, newArrivals);
            renderProducts(featuredGrid, featuredProducts);

        } catch (error) {
            console.error("Homepage products error:", error);

            newArrivalsGrid.innerHTML = `
                <p class="home-error">
                    Unable to load products.
                    <button onclick="location.reload()">Try again</button>
                </p>
            `;

            featuredGrid.innerHTML = `
                <p class="home-error">
                    Please check your internet connection.
                </p>
            `;
        }
    }

    document.addEventListener("click", event => {
        const button = event.target.closest("[data-action]");

        if (!button) return;

        const product = products.find(item =>
            String(item._id) === String(button.dataset.id)
        );

        if (!product) return;

        if (button.dataset.action === "wishlist") {
            if (!window.KokobeadsWishlist) return;

            window.KokobeadsWishlist.toggle(product);

            updateWishlistCount();

            document.querySelectorAll(
                `[data-action="wishlist"][data-id="${product._id}"]`
            ).forEach(item => {
                const active = window.KokobeadsWishlist.contains(
                    product._id
                );

                item.classList.toggle("is-active", active);

                item.querySelector("span").textContent =
                    active ? "favorite" : "favorite_border";
            });
        }

        if (button.dataset.action === "add") {
            if (Number(product.stock) < 1) {
                alert("Sorry, this product is out of stock.");
                return;
            }

            let cart = [];

            try {
                cart = JSON.parse(
                    localStorage.getItem("kokobeadsCart") || "[]"
                );

                if (!Array.isArray(cart)) cart = [];
            } catch {
                cart = [];
            }

            const existingItem = cart.find(item =>
                String(item.productId) === String(product._id) &&
                !item.color &&
                !item.size
            );

            const currentQuantity = existingItem
                ? Number(existingItem.quantity) || 0
                : 0;

            if (currentQuantity + 1 > Number(product.stock)) {
                alert("The requested quantity exceeds available stock.");
                return;
            }

            if (existingItem) {
                existingItem.quantity++;
            } else {
                cart.push({
                    productId: String(product._id),
                    name: product.name,
                    price: Number(product.price),
                    quantity: 1,
                    image:
                        product.images?.[0]?.url ||
                        product.images?.[0] ||
                        "",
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

            updateCartCount();

            alert("Beautiful choice! Your piece has been added to your bag.");
        }
    });

    searchForm.addEventListener("submit", event => {
        event.preventDefault();

        const query = searchInput.value.trim();

        if (!query) return;

        window.location.href =
            `shop.html?search=${encodeURIComponent(query)}`;
    });

    menuButton.addEventListener("click", () => {
        window.location.href = "account.html";
    });

    window.addEventListener("storage", () => {
        updateCartCount();
        updateWishlistCount();
    });

    window.addEventListener(
        "kokobeads-cart-updated",
        updateCartCount
    );

    window.addEventListener(
        "kokobeads-wishlist-updated",
        updateWishlistCount
    );

    updateCartCount();
    updateWishlistCount();

    loadProducts();
});
