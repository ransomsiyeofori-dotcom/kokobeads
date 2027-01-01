document.addEventListener("DOMContentLoaded", async () => {
    const API = "https://kokobeads-api-dkoq.onrender.com/api";
    const params = new URLSearchParams(window.location.search);
    const productId = params.get("id");

    const imageElement = document.getElementById("productImage");
    const categoryElement = document.getElementById("productCategory");
    const nameElement = document.getElementById("productName");
    const priceElement = document.getElementById("productPrice");
    const descriptionElement = document.getElementById("productDescription");
    const quantityElement = document.getElementById("quantityValue");
    const addButton = document.getElementById("addToBagButton");
    const wishlistButton = document.getElementById("saveProductButton");

    let product = null;
    let quantity = 1;
    let selectedColour = "";
    let selectedSize = "";

    const formatPrice = price =>
        new Intl.NumberFormat("en-NG", {
            style: "currency",
            currency: "NGN",
            maximumFractionDigits: 0
        }).format(price);

    function showError(message) {
        nameElement.textContent = "Product unavailable";
        descriptionElement.textContent = message;
        priceElement.textContent = "";
        addButton.disabled = true;
        wishlistButton.disabled = true;
    }

    function renderOptions(container, values, type) {
        container.innerHTML = "";

        values.forEach((value, index) => {
            const button = document.createElement("button");
            button.type = "button";
            button.className =
                type === "colour" ? "colour-chip" : "size-chip";
            button.textContent = value;
            button.dataset[type] = value;

            if (index === 0) {
                button.classList.add("active");

                if (type === "colour") selectedColour = value;
                if (type === "size") selectedSize = value;
            }

            button.addEventListener("click", () => {
                container.querySelectorAll("button").forEach(item =>
                    item.classList.remove("active")
                );

                button.classList.add("active");

                if (type === "colour") selectedColour = value;
                if (type === "size") selectedSize = value;
            });

            container.appendChild(button);
        });

        container.closest(".product-option").hidden = values.length === 0;
    }

    function updateQuantity() {
        quantityElement.textContent = quantity;
        document.getElementById("decreaseQuantity").disabled = quantity <= 1;
        document.getElementById("increaseQuantity").disabled =
            quantity >= product.stock;
    }

    async function loadProduct() {
        if (!productId) {
            showError("No product was selected. Please return to the shop.");
            return;
        }

        try {
            const response = await fetch(
                `${API}/products/${encodeURIComponent(productId)}`
            );

            const data = await response.json();

            if (!response.ok || !data.success || !data.product) {
                throw new Error(data.message || "Product could not be found.");
            }

            product = data.product;

            document.title = `${product.name} | KOKOBEADS`;
            nameElement.textContent = product.name;
            categoryElement.textContent =
                product.category.replace(/-/g, " ").toUpperCase();
            priceElement.textContent = formatPrice(product.price);
            descriptionElement.textContent = product.description;

            const images = (product.images || []).filter(image => image.url);
            const thumbnails = document.getElementById("productThumbnails");

            if (images.length) {
                let activeImage = 0;

                function showImage(index) {
                    activeImage = (index + images.length) % images.length;
                    imageElement.src = images[activeImage].url;
                    imageElement.alt = images[activeImage].alt || product.name;

                    thumbnails.querySelectorAll("button").forEach((button, i) => {
                        button.classList.toggle("active", i === activeImage);
                    });
                }

                thumbnails.innerHTML = "";

                images.forEach((image, index) => {
                    const button = document.createElement("button");
                    button.type = "button";
                    button.className = "product-thumbnail";
                    button.setAttribute("aria-label", "View product image " + (index + 1));

                    const thumbnail = document.createElement("img");
                    thumbnail.src = image.url;
                    thumbnail.alt = image.alt || product.name;
                    thumbnail.loading = "lazy";

                    button.appendChild(thumbnail);
                    button.addEventListener("click", () => showImage(index));
                    thumbnails.appendChild(button);
                });

                showImage(0);

                let touchStartX = 0;

                imageElement.addEventListener("touchstart", event => {
                    touchStartX = event.changedTouches[0].screenX;
                }, { passive: true });

                imageElement.addEventListener("touchend", event => {
                    const difference = event.changedTouches[0].screenX - touchStartX;

                    if (Math.abs(difference) > 45) {
                        showImage(activeImage + (difference < 0 ? 1 : -1));
                    }
                }, { passive: true });
            } else {
                thumbnails.innerHTML = "";
            }

            renderOptions(
                document.querySelector(".colour-options"),
                product.colors || [],
                "colour"
            );

            renderOptions(
                document.querySelector(".size-options"),
                product.sizes || [],
                "size"
            );

            if (product.stock < 1) {
                addButton.textContent = "OUT OF STOCK";
                addButton.disabled = true;
            } else {
                updateQuantity();
            }

            wishlistButton.disabled = false;
            wishlistButton.textContent =
                window.KokobeadsWishlist?.contains(product._id)
                    ? "♥ SAVED TO WISHLIST"
                    : "♡ SAVE TO WISHLIST";

        } catch (error) {
            console.error("Product loading error:", error);
            showError(error.message || "Please try again later.");
        }
    }

    document.getElementById("decreaseQuantity").addEventListener("click", () => {
        if (quantity > 1) {
            quantity--;
            updateQuantity();
        }
    });

    document.getElementById("increaseQuantity").addEventListener("click", () => {
        if (product && quantity < product.stock) {
            quantity++;
            updateQuantity();
        }
    });

    addButton.addEventListener("click", () => {
        if (!product || product.stock < 1) return;

        let cart = [];

        try {
            cart = JSON.parse(localStorage.getItem("kokobeadsCart") || "[]");
            if (!Array.isArray(cart)) cart = [];
        } catch {
            cart = [];
        }

        const existingItem = cart.find(item =>
            String(item.productId) === String(product._id) &&
            (item.color || "") === selectedColour &&
            (item.size || "") === selectedSize
        );

        const currentQuantity = existingItem
            ? existingItem.quantity
            : 0;

        if (currentQuantity + quantity > product.stock) {
            alert("The requested quantity exceeds available stock.");
            return;
        }

        if (existingItem) {
            existingItem.quantity += quantity;
        } else {
            cart.push({
                productId: String(product._id),
                name: product.name,
                price: Number(product.price),
                quantity,
                image: product.images?.[0]?.url || "",
                color: selectedColour,
                size: selectedSize
            });
        }

        localStorage.setItem("kokobeadsCart", JSON.stringify(cart));
        window.dispatchEvent(new Event("kokobeads-cart-updated"));

        alert("Beautiful choice! Your piece has been added to your bag.");
    });

    wishlistButton.addEventListener("click", () => {
        if (!product || !window.KokobeadsWishlist) return;

        const saved = window.KokobeadsWishlist.toggle(product);

        wishlistButton.textContent = saved
            ? "♥ SAVED TO WISHLIST"
            : "♡ SAVE TO WISHLIST";
    });

    await loadProduct();
});
