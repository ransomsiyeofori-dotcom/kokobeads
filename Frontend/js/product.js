document.addEventListener("DOMContentLoaded", () => {

    const API_URL = "http://localhost:5001/api";

    const productLoading = document.getElementById("productLoading");
    const productError = document.getElementById("productError");
    const productContent = document.getElementById("productContent");

    const mainImage = document.getElementById("mainProductImage");
    const thumbnails = document.getElementById("productThumbnails");

    const quantityInput = document.getElementById("productQuantity");

    const addButton = document.getElementById("addToCartButton");
    const wishlistButton = document.getElementById("addToWishlistButton");
    const message = document.getElementById("productMessage");

    let currentProduct = null;

    if (wishlistButton) {
        wishlistButton.addEventListener("click", () => {
            if (!currentProduct || !window.KokobeadsWishlist) return;

            const saved = window.KokobeadsWishlist.toggle(currentProduct);

            wishlistButton.textContent = saved
                ? "♥ SAVED TO WISHLIST"
                : "♡ SAVE TO WISHLIST";

            wishlistButton.classList.toggle("is-saved", saved);
        });
    }


    // =====================================
    // FORMAT PRICE IN NIGERIAN NAIRA
    // =====================================

    function formatPrice(price) {

        return new Intl.NumberFormat("en-NG", {
            style: "currency",
            currency: "NGN",
            maximumFractionDigits: 2
        }).format(price);

    }


    // =====================================
    // ESCAPE HTML
    // =====================================

    function escapeHTML(value) {

        return String(value ?? "").replace(/[&<>"']/g, char => ({

            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"

        })[char]);

    }


    // =====================================
    // SHOW ERROR
    // =====================================

    function showError() {

        productLoading.hidden = true;
        productContent.hidden = true;
        productError.hidden = false;

    }


    // =====================================
    // NORMALIZE PRODUCT IMAGES
    // =====================================

    function getProductImages(product) {

        let images = [];

        if (Array.isArray(product.images)) {

            images = product.images.map(image => {

                return typeof image === "string"
                    ? image
                    : image?.url;

            });

        }

        if (!images.length && product.image) {

            images = [product.image];

        }

        return images.filter(image =>
            typeof image === "string" && image.trim()
        );

    }


    // =====================================
    // LOAD PRODUCT IMAGES
    // =====================================

    function loadImages(images) {

        if (!images.length) {

            mainImage.removeAttribute("src");

            mainImage.alt = "Product image unavailable";

            thumbnails.innerHTML = "";

            return;

        }

        mainImage.src = images[0];

        mainImage.alt = currentProduct.name;

        thumbnails.innerHTML = images.map((image, index) => `

            <img

                src="${escapeHTML(image)}"

                class="product-thumbnail ${index === 0 ? "active" : ""}"

                data-image="${escapeHTML(image)}"

                alt="${escapeHTML(currentProduct.name)} image ${index + 1}"

                loading="lazy">

        `).join("");

    }


    // =====================================
    // CHANGE PRODUCT IMAGE
    // =====================================

    thumbnails.addEventListener("click", event => {

        const thumbnail = event.target.closest(".product-thumbnail");

        if (!thumbnail) return;

        mainImage.src = thumbnail.dataset.image;

        thumbnails.querySelectorAll(".product-thumbnail")
            .forEach(image => {

                image.classList.remove("active");

            });

        thumbnail.classList.add("active");

    });


    // =====================================
    // LOAD PRODUCT OPTIONS
    // =====================================

    function loadOptions(product) {

        const colorOption = document.getElementById("colorOption");

        const sizeOption = document.getElementById("sizeOption");

        const colorSelect = document.getElementById("productColor");

        const sizeSelect = document.getElementById("productSize");

        const colors = product.colors || [];

        const sizes = product.sizes || [];


        // COLOURS

        if (colors.length) {

            colorOption.hidden = false;

            colorSelect.innerHTML = `

                <option value="">Choose a colour</option>

                ${colors.map(color => `

                    <option value="${escapeHTML(color)}">

                        ${escapeHTML(color)}

                    </option>

                `).join("")}

            `;

        }


        // SIZES

        if (sizes.length) {

            sizeOption.hidden = false;

            sizeSelect.innerHTML = `

                <option value="">Choose a size</option>

                ${sizes.map(size => `

                    <option value="${escapeHTML(size)}">

                        ${escapeHTML(size)}

                    </option>

                `).join("")}

            `;

        }

    }


    // =====================================
    // DISPLAY PRODUCT
    // =====================================

    function displayProduct(product) {

        currentProduct = product;

        document.getElementById("productName").textContent =
            product.name || "Product";

        document.getElementById("productCategory").textContent =
            product.category || "Kokobeads Collection";

        document.getElementById("productPrice").textContent =
            formatPrice(product.price);

        document.getElementById("productDescription").textContent =
            product.description ||
            "Discover this beautiful Kokobeads creation.";


        // PRODUCT IMAGES

        const images = getProductImages(product);

        loadImages(images);


        // PRODUCT OPTIONS

        loadOptions(product);


        // STOCK STATUS

        const available =
            product.isActive !== false &&
            Number.isInteger(product.stock) &&
            product.stock > 0;

        const stockStatus = document.getElementById("productStockStatus");

        stockStatus.hidden = false;

        if (!available) {
            stockStatus.textContent = "● Out of Stock";
            stockStatus.className = "product-stock-status out-of-stock";
        } else if (product.stock <= 5) {
            stockStatus.textContent = `● Only ${product.stock} left in stock`;
            stockStatus.className = "product-stock-status low-stock";
        } else {
            stockStatus.textContent = "● In Stock";
            stockStatus.className = "product-stock-status in-stock";
        }

        addButton.disabled = !available;

        addButton.textContent = available
            ? "ADD TO SHOPPING BAG"
            : "CURRENTLY UNAVAILABLE";


        // SHOW CONTENT

        productLoading.hidden = true;

        productError.hidden = true;

        productContent.hidden = false;


        // UPDATE PAGE TITLE

        document.title = `${product.name} | KOKOBEADS`;

        loadRelatedProducts(product);

    }


    // =====================================
    // LOAD RELATED PRODUCTS
    // =====================================

    async function loadRelatedProducts(product) {

        const section = document.getElementById("relatedProductsSection");
        const container = document.getElementById("relatedProducts");

        if (!section || !container) return;

        try {
            const response = await fetch(`${API_URL}/products`);

            if (!response.ok) {
                throw new Error("Unable to load related products.");
            }

            const result = await response.json();

            const products = Array.isArray(result)
                ? result
                : result.products || [];

            const related = products
                .filter(item =>
                    item._id &&
                    String(item._id) !== String(product._id) &&
                    item.isActive !== false
                )
                .sort((a, b) => {
                    const aSame = a.category === product.category ? 1 : 0;
                    const bSame = b.category === product.category ? 1 : 0;
                    return bSame - aSame;
                })
                .slice(0, 4);

            if (!related.length) {
                section.hidden = true;
                return;
            }

            container.innerHTML = related.map(item => {

                const image = getProductImages(item)[0] || "";
                const category = String(item.category || "")
                    .replace(/-/g, " ");

                return `
                    <article class="homepage-product-card">

                        <a
                            href="product.html?id=${encodeURIComponent(item._id)}"
                            class="homepage-product-image"
                            aria-label="View ${escapeHTML(item.name)}"
                        >
                            ${image
                                ? `<img src="${escapeHTML(image)}"
                                    alt="${escapeHTML(item.name)}"
                                    loading="lazy">`
                                : `<span>✦</span>`
                            }
                        </a>

                        <div class="homepage-product-info">

                            <span class="homepage-product-category">
                                ${escapeHTML(category)}
                            </span>

                            <h3>${escapeHTML(item.name || "Kokobeads Creation")}</h3>

                            <p class="homepage-product-price">
                                ${formatPrice(item.price)}
                            </p>

                        </div>

                    </article>
                `;

            }).join("");

            section.hidden = false;

        } catch (error) {
            console.error("Related products error:", error);
            section.hidden = true;
        }
    }

    // =====================================
    // QUANTITY CONTROLS
    // =====================================

    document.getElementById("increaseQuantity")
        .addEventListener("click", () => {

            if (!currentProduct) return;

            const maximum = Math.min(currentProduct.stock, 99);

            const current = Number(quantityInput.value) || 1;

            quantityInput.value = Math.min(
                current + 1,
                maximum
            );

        });


    document.getElementById("decreaseQuantity")
        .addEventListener("click", () => {

            const current = Number(quantityInput.value) || 1;

            quantityInput.value = Math.max(
                1,
                current - 1
            );

        });


    quantityInput.addEventListener("change", () => {

        const maximum = Math.min(
            currentProduct?.stock || 99,
            99
        );

        quantityInput.value = Math.max(

            1,

            Math.min(
                maximum,
                Math.floor(Number(quantityInput.value) || 1)
            )

        );

    });


    // =====================================
    // ADD PRODUCT TO SHOPPING BAG
    // =====================================

    addButton.addEventListener("click", () => {

        if (!currentProduct) return;

        const color =
            document.getElementById("productColor").value;

        const size =
            document.getElementById("productSize").value;

        const quantity = Number(quantityInput.value);


        // VALIDATE COLOUR

        if (
            currentProduct.colors?.length &&
            !color
        ) {

            message.textContent = "Please select a colour.";

            return;

        }


        // VALIDATE SIZE

        if (
            currentProduct.sizes?.length &&
            !size
        ) {

            message.textContent = "Please select a size.";

            return;

        }


        // VALIDATE QUANTITY

        if (

            !Number.isInteger(quantity) ||

            quantity < 1 ||

            quantity > currentProduct.stock

        ) {

            message.textContent =
                "Please select a valid quantity.";

            return;

        }


        try {

            const cart = JSON.parse(

                localStorage.getItem("kokobeadsCart") || "[]"

            );


            // FIND EXISTING PRODUCT VARIANT

            const existing = cart.find(item =>

                item.productId === currentProduct._id &&

                item.color === color &&

                item.size === size

            );


            if (existing) {

                if (
                    existing.quantity + quantity >
                    currentProduct.stock
                ) {

                    message.textContent =
                        "Requested quantity exceeds available stock.";

                    return;

                }

                existing.quantity += quantity;

            } else {

                cart.push({

                    productId: currentProduct._id,

                    name: currentProduct.name,

                    price: currentProduct.price,

                    image: getProductImages(currentProduct)[0] || "",

                    color,

                    size,

                    quantity

                });

            }


            // SAVE CART

            localStorage.setItem(

                "kokobeadsCart",

                JSON.stringify(cart)

            );


            // UPDATE CART COUNT

            const total = cart.reduce(

                (sum, item) => sum + item.quantity,

                0

            );

            document.getElementById("cartCount").textContent =
                total;


            // SUCCESS MESSAGE

            message.textContent =
                "Beautiful choice! Added to your shopping bag.";

            addButton.textContent = "ADDED TO BAG ✓";


        } catch (error) {

            console.error("Shopping bag error:", error);

            message.textContent =
                "Unable to add this product to your bag.";

        }

    });


    // =====================================
    // UPDATE SHOPPING BAG COUNTER
    // =====================================

    function updateCartCount() {

        try {

            const cart = JSON.parse(

                localStorage.getItem("kokobeadsCart") || "[]"

            );

            const total = cart.reduce(

                (sum, item) => sum + item.quantity,

                0

            );

            document.getElementById("cartCount").textContent =
                total;

        } catch (error) {

            console.error("Cart loading error:", error);

        }

    }


    // =====================================
    // FETCH PRODUCT FROM BACKEND
    // =====================================

    async function loadProduct() {

        const params = new URLSearchParams(
            window.location.search
        );

        const productId = params.get("id");


        if (!productId) {

            showError();

            return;

        }


        try {

            const response = await fetch(

                `${API_URL}/products/${encodeURIComponent(productId)}`

            );


            if (!response.ok) {

                throw new Error("Product not found.");

            }


            const result = await response.json();

            const product = result.product || result;


            if (

                !product ||

                !product._id ||

                typeof product.price !== "number" ||

                product.price < 0

            ) {

                throw new Error("Invalid product response.");

            }


            displayProduct(product);


        } catch (error) {

            console.error("Product loading error:", error);

            showError();

        }

    }


    // =====================================
    // INITIALIZE PAGE
    // =====================================

    updateCartCount();

    loadProduct();

});