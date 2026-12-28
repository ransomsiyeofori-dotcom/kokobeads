document.addEventListener("DOMContentLoaded", () => {

    const API_URL = "http://localhost:5001/api";

    const productGrid = document.getElementById("productGrid");
    const productSearch = document.getElementById("productSearch");
    const sortProducts = document.getElementById("sortProducts");
    const productCount = document.getElementById("productCount");

    let products = [];
    let activeCategory = "all";


    // FORMAT NAIRA

    function formatPrice(price) {

        return new Intl.NumberFormat("en-NG", {
            style: "currency",
            currency: "NGN",
            maximumFractionDigits: 2
        }).format(price);

    }


    // DISPLAY PRODUCTS

    function displayProducts() {

        const search = productSearch.value.trim().toLowerCase();

        let filtered = products.filter(product => {

            const matchesCategory =
                activeCategory === "all" ||
                product.category === activeCategory;

            const matchesSearch =
                product.name.toLowerCase().includes(search) ||
                (product.description || "").toLowerCase().includes(search);

            return matchesCategory && matchesSearch;

        });


        // SORT PRODUCTS

        switch (sortProducts.value) {

            case "price-low":
                filtered.sort((a, b) => a.price - b.price);
                break;

            case "price-high":
                filtered.sort((a, b) => b.price - a.price);
                break;

            case "name":
                filtered.sort((a, b) =>
                    a.name.localeCompare(b.name)
                );
                break;

            default:
                filtered.sort((a, b) =>
                    new Date(b.createdAt) - new Date(a.createdAt)
                );

        }


        productCount.textContent =
            `${filtered.length} product${filtered.length === 1 ? "" : "s"} found`;


        if (!filtered.length) {

            productGrid.innerHTML = `
                <div class="shop-empty">
                    <span>✦</span>
                    <h3>No Products Found</h3>
                    <p>
                        Our collection will appear here as products
                        become available.
                    </p>
                </div>
            `;

            return;

        }


        productGrid.innerHTML = filtered.map(product => {

            const image = product.images?.[0]?.url ||
                          product.images?.[0] ||
                          product.image ||
                          "";

            return `
                <article class="product-card">

                    <a href="product.html?id=${encodeURIComponent(product._id)}">

                        <div class="product-image">

                            <img
                                src="${escapeHTML(image)}"
                                alt="${escapeHTML(product.name)}"
                                loading="lazy">

                        </div>

                    </a>

                    <div class="product-details">

                        <button
                            type="button"
                            class="wishlist-button"
                            data-wishlist-id="${escapeHTML(product._id)}"
                            aria-label="Add ${escapeHTML(product.name)} to wishlist">
                            ${window.KokobeadsWishlist?.contains(product._id) ? "♥" : "♡"}
                        </button>

                        <span class="product-category">
                            ${escapeHTML(product.category)}
                        </span>

                        <h3>${escapeHTML(product.name)}</h3>

                        <div class="product-price">
                            ${formatPrice(product.price)}
                        </div>

                        <p class="product-description">
                            ${escapeHTML(product.description || "")}
                        </p>

                        <button
                            class="add-cart-button"
                            data-product-id="${escapeHTML(product._id)}">

                            ADD TO BAG

                        </button>

                    </div>

                </article>
            `;

        }).join("");

    }


    // ESCAPE HTML

    function escapeHTML(value) {

        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[char]);

    }


    // CATEGORY FILTERS

    document.querySelectorAll(".category-pill").forEach(button => {

        button.addEventListener("click", () => {

            activeCategory = button.dataset.category;

            document.querySelectorAll(".category-pill").forEach(item => {
                item.classList.remove("active");
            });

            button.classList.add("active");

            displayProducts();

        });

    });


    // SEARCH

    productSearch.addEventListener("input", displayProducts);


    // SORT

    sortProducts.addEventListener("change", displayProducts);


    // ADD TO CART

    productGrid.addEventListener("click", event => {

        const wishlistButton = event.target.closest(".wishlist-button");

        if (wishlistButton) {
            const product = products.find(item =>
                String(item._id) === String(wishlistButton.dataset.wishlistId)
            );

            if (!product || !window.KokobeadsWishlist) return;

            const saved = window.KokobeadsWishlist.toggle(product);

            wishlistButton.textContent = saved ? "♥" : "♡";
            wishlistButton.classList.toggle("is-saved", saved);

            wishlistButton.setAttribute(
                "aria-label",
                saved ? "Remove from wishlist" : "Add to wishlist"
            );

            return;
        }

        const button = event.target.closest(".add-cart-button");

        if (!button) return;

        const product = products.find(item =>
            item._id === button.dataset.productId
        );

        if (!product) return;

        try {

            const cart = JSON.parse(
                localStorage.getItem("kokobeadsCart") || "[]"
            );

            const existing = cart.find(item =>
                item.productId === product._id
            );

            if (existing) {
                existing.quantity += 1;
            } else {
                cart.push({
                    productId: product._id,
                    name: product.name,
                    price: product.price,
                    image: product.images?.[0]?.url ||
                           product.images?.[0] ||
                           product.image || "",
                    quantity: 1
                });
            }

            localStorage.setItem(
                "kokobeadsCart",
                JSON.stringify(cart)
            );

            button.textContent = "ADDED TO BAG ✓";

            document.getElementById("cartCount").textContent =
                cart.reduce((total, item) => total + item.quantity, 0);

        } catch (error) {

            console.error("Cart error:", error);

            alert("Unable to add this product to your bag.");

        }

    });


    // READ CATEGORY FROM URL

    const params = new URLSearchParams(window.location.search);

    const requestedCategory = params.get("category");

    const validCategories = [
        "bracelets",
        "necklaces",
        "anklets",
        "waist-beads"
    ];

    if (validCategories.includes(requestedCategory)) {

        activeCategory = requestedCategory;

        document.querySelectorAll(".category-pill").forEach(button => {

            button.classList.toggle(
                "active",
                button.dataset.category === activeCategory
            );

        });

    }


    // FETCH PRODUCTS FROM BACKEND

    async function loadProducts() {

        try {

            const response = await fetch(
                `${API_URL}/products`
            );

            if (!response.ok) {
                throw new Error("Unable to retrieve products.");
            }

            const result = await response.json();

            products = Array.isArray(result)
                ? result
                : result.products || [];

            displayProducts();

        } catch (error) {

            console.error("Product loading error:", error);

            productGrid.innerHTML = `
                <div class="shop-empty">
                    <span>✦</span>
                    <h3>Our Collection Is Coming Soon</h3>
                    <p>
                        Beautiful Kokobeads creations will appear here
                        once our store is connected.
                    </p>
                </div>
            `;

            productCount.textContent = "Discover our upcoming collection.";

        }

    }


    loadProducts();

});