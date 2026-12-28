document.addEventListener("DOMContentLoaded", () => {

    const API_URL = "http://localhost:5001/api";

    // MOBILE NAVIGATION

    const menuToggle = document.getElementById("menuToggle");
    const navigation = document.getElementById("navigation");

    if (menuToggle && navigation) {
        menuToggle.addEventListener("click", () => {
            const isOpen = navigation.classList.toggle("active");

            menuToggle.setAttribute("aria-expanded", isOpen);
            menuToggle.setAttribute(
                "aria-label",
                isOpen ? "Close navigation" : "Open navigation"
            );

            menuToggle.textContent = isOpen ? "✕" : "☰";
        });
    }


    // AUTOMATIC FOOTER YEAR

    const currentYear = document.getElementById("currentYear");

    if (currentYear) {
        currentYear.textContent = new Date().getFullYear();
    }


    // NEWSLETTER FORM

    const newsletterForm = document.getElementById("newsletterForm");

    if (newsletterForm) {
        newsletterForm.addEventListener("submit", event => {
            event.preventDefault();

            const message = document.getElementById("newsletterMessage");

            if (message) {
                message.textContent =
                    "Thank you! Newsletter subscriptions will be available soon.";
            }
        });
    }


    // HTML ESCAPING

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[char]);
    }


    // PRICE FORMATTING

    function formatPrice(price) {
        return new Intl.NumberFormat("en-NG", {
            style: "currency",
            currency: "NGN",
            maximumFractionDigits: 0
        }).format(Number(price) || 0);
    }


    // CART COUNT

    function updateCartCount() {
        const cartCount = document.getElementById("cartCount");

        if (!cartCount) return;

        try {
            const cart = JSON.parse(
                localStorage.getItem("kokobeadsCart") || "[]"
            );

            const totalItems = cart.reduce(
                (total, item) => total + Number(item.quantity || 0),
                0
            );

            cartCount.textContent = totalItems;

        } catch (error) {
            console.error("Unable to load cart information:", error);
            cartCount.textContent = "0";
        }
    }

    updateCartCount();


    // HOMEPAGE FEATURED PRODUCTS

    async function loadHomepageProducts() {
        const productContainer =
            document.getElementById("homepageProducts");

        if (!productContainer) return;

        try {
            const response = await fetch(`${API_URL}/products`);

            if (!response.ok) {
                throw new Error("Unable to retrieve products.");
            }

            const result = await response.json();

            const products = Array.isArray(result)
                ? result
                : result.products || [];

            const activeProducts = products
                .filter(product =>
                    product.isActive !== false &&
                    product._id
                )
                .slice(0, 4);

            if (activeProducts.length === 0) {
                productContainer.innerHTML = `
                    <div class="homepage-products-empty">
                        <span>✦</span>
                        <p>Beautiful new pieces are coming soon.</p>
                    </div>
                `;
                return;
            }

            productContainer.innerHTML = activeProducts.map(product => {

                const image = product.images?.[0]?.url ||
                    product.images?.[0] ||
                    product.image || "";

                const category = String(product.category || "")
                    .replace(/-/g, " ");

                return `
                    <article class="homepage-product-card">

                        <a
                            href="product.html?id=${encodeURIComponent(product._id)}"
                            class="homepage-product-image"
                            aria-label="View ${escapeHTML(product.name)}"
                        >
                            ${image
                                ? `<img src="${escapeHTML(image)}"
                                    alt="${escapeHTML(product.name)}"
                                    loading="lazy">`
                                : `<span>✦</span>`
                            }
                        </a>

                        <div class="homepage-product-info">

                            <span class="homepage-product-category">
                                ${escapeHTML(category)}
                            </span>

                            <h3>
                                ${escapeHTML(product.name)}
                            </h3>

                            <p class="homepage-product-price">
                                ${formatPrice(product.price)}
                            </p>



                        </div>

                    </article>
                `;

            }).join("");




        } catch (error) {

            console.error("Homepage products error:", error);

            productContainer.innerHTML = `
                <div class="homepage-products-empty">
                    <span>✦</span>
                    <p>Our collection is temporarily unavailable.</p>
                    <a href="shop.html" class="text-link">
                        EXPLORE THE SHOP →
                    </a>
                </div>
            `;

        }
    }

    loadHomepageProducts();

});
