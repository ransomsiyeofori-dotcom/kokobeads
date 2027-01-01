const KOKOBEADS_API =
    "https://kokobeads-api-dkoq.onrender.com/api";

document.addEventListener("DOMContentLoaded", () => {
    const productGrid = document.querySelector(".shop-product-grid");
    const categoryButtons = document.querySelectorAll(".category-chip");
    const productTotal = document.querySelector(".product-total");
    const searchInput = document.getElementById("shopSearchInput");
    const clearSearchButton = document.getElementById("clearShopSearch");

    if (!productGrid || !productTotal) return;

    let products = [];

    const params = new URLSearchParams(window.location.search);
    const requestedCategory = params.get("category");
    const requestedSearch = params.get("search") || "";

    const validCategories = [
        "all",
        "bracelets",
        "necklaces",
        "anklets",
        "waist-beads"
    ];

    let selectedCategory = validCategories.includes(requestedCategory)
        ? requestedCategory
        : "all";

    if (searchInput) {
        searchInput.value = requestedSearch;
    }

    categoryButtons.forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.category === selectedCategory
        );
    });

    const formatPrice = price =>
        new Intl.NumberFormat("en-NG", {
            style: "currency",
            currency: "NGN",
            maximumFractionDigits: 0
        }).format(Number(price) || 0);

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[character]);
    }

    function renderProducts() {
        const query = searchInput
            ? searchInput.value.trim().toLowerCase()
            : "";

        const filteredProducts = products.filter(product => {
            const matchesCategory =
                selectedCategory === "all" ||
                product.category === selectedCategory;

            const searchableText = [
                product.name,
                product.description,
                product.category
            ].join(" ").toLowerCase();

            const matchesSearch =
                !query || searchableText.includes(query);

            return matchesCategory && matchesSearch;
        });

        productTotal.textContent =
            `${filteredProducts.length} ${
                filteredProducts.length === 1 ? "piece" : "pieces"
            }`;

        if (!filteredProducts.length) {
            productGrid.innerHTML = `
                <div class="shop-empty-state">
                    <h3>No matching pieces found</h3>
                    <p>
                        Try another search or select a different collection.
                    </p>
                </div>
            `;
            return;
        }

        productGrid.innerHTML = filteredProducts.map(product => {
            const image =
                product.images?.[0]?.url ||
                "assets/bracelets.jpg";

            return `
                <article class="shop-product-card"
                    data-category="${escapeHTML(product.category)}">

                    <a href="product.html?id=${encodeURIComponent(product._id)}">
                        <div class="shop-product-image">
                            <img
                                src="${escapeHTML(image)}"
                                alt="${escapeHTML(product.name)}"
                                loading="lazy"
                            >
                            <span class="product-label">
                                HANDCRAFTED
                            </span>
                        </div>

                        <div class="shop-product-info">
                            <h3>${escapeHTML(product.name)}</h3>
                            <p>${formatPrice(product.price)}</p>
                        </div>
                    </a>

                    <button class="quick-view-button"
                        data-product-id="${escapeHTML(product._id)}">
                        VIEW PIECE →
                    </button>
                </article>
            `;
        }).join("");
    }

    async function loadProducts() {
        productGrid.innerHTML = `
            <div class="shop-loading">
                Loading our beautiful collection...
            </div>
        `;

        try {
            const response = await fetch(`${KOKOBEADS_API}/products`);

            if (!response.ok) {
                throw new Error("Unable to retrieve products.");
            }

            const data = await response.json();

            if (!data.success || !Array.isArray(data.products)) {
                throw new Error("Invalid product response.");
            }

            products = data.products;
            renderProducts();

        } catch (error) {
            console.error("Shop loading error:", error);

            productGrid.innerHTML = `
                <div class="shop-empty-state">
                    <h3>Unable to load products</h3>
                    <p>Please check your connection and try again.</p>
                    <button class="quick-view-button" id="retryProducts">
                        TRY AGAIN
                    </button>
                </div>
            `;

            document.getElementById("retryProducts")
                .addEventListener("click", loadProducts);
        }
    }

    categoryButtons.forEach(button => {
        button.addEventListener("click", () => {
            selectedCategory = button.dataset.category;

            categoryButtons.forEach(item =>
                item.classList.remove("active")
            );

            button.classList.add("active");
            renderProducts();
        });
    });

    if (searchInput) {
        searchInput.addEventListener("input", () => {
            if (clearSearchButton) {
                clearSearchButton.hidden = !searchInput.value;
            }

            renderProducts();
        });
    }

    if (clearSearchButton && searchInput) {
        clearSearchButton.addEventListener("click", () => {
            searchInput.value = "";
            clearSearchButton.hidden = true;
            searchInput.focus();
            renderProducts();
        });
    }

    if (searchInput && clearSearchButton) {
        clearSearchButton.hidden = !searchInput.value;
    }

    productGrid.addEventListener("click", event => {
        const button = event.target.closest("[data-product-id]");

        if (!button) return;

        window.location.href =
            `product.html?id=${encodeURIComponent(button.dataset.productId)}`;
    });

    loadProducts();
});
