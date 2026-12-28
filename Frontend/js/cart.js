document.addEventListener("DOMContentLoaded", () => {

    // =====================================
    // CONFIGURATION
    // =====================================

    const CART_KEY = "kokobeadsCart";

    const cartItemsContainer = document.getElementById("cartItems");

    const cartSubtotal = document.getElementById("cartSubtotal");

    const cartTotal = document.getElementById("cartTotal");

    const cartItemCount = document.getElementById("cartItemCount");

    const cartCount = document.getElementById("cartCount");

    const checkoutButton = document.getElementById("checkoutButton");

    const deliveryFee = document.getElementById("deliveryFee");


    // Delivery will be calculated during checkout.
    const DELIVERY_FEE = null;


    // =====================================
    // FORMAT PRICE IN NAIRA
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
    // GET SHOPPING BAG
    // =====================================

    function getCart() {

        try {

            const cart = JSON.parse(

                localStorage.getItem(CART_KEY) || "[]"

            );

            if (!Array.isArray(cart)) {

                return [];

            }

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

            console.error("Unable to read shopping bag:", error);

            return [];

        }

    }


    // =====================================
    // SAVE SHOPPING BAG
    // =====================================

    function saveCart(cart) {

        localStorage.setItem(

            CART_KEY,

            JSON.stringify(cart)

        );

    }


    // =====================================
    // UPDATE BAG COUNTER
    // =====================================

    function updateCartCounter(cart) {

        const totalItems = cart.reduce(

            (sum, item) => sum + item.quantity,

            0

        );

        cartCount.textContent = totalItems;

    }


    // =====================================
    // DISPLAY EMPTY CART
    // =====================================

    function displayEmptyCart() {

        cartItemsContainer.innerHTML = `

            <div class="empty-cart">

                <div class="empty-cart-icon">
                    ♡
                </div>

                <h3>Your shopping bag is waiting.</h3>

                <p>
                    You haven't added any beautiful pieces yet.
                    Explore our collection and find something
                    special for yourself.
                </p>

                <a href="shop.html">
                    EXPLORE OUR COLLECTION
                </a>

            </div>

        `;

        cartSubtotal.textContent = formatPrice(0);

        cartTotal.textContent = formatPrice(0);

        deliveryFee.textContent = "Calculated at checkout";

        cartItemCount.textContent = "0 ITEMS";

        checkoutButton.disabled = true;

    }


    // =====================================
    // DISPLAY CART PRODUCTS
    // =====================================

    function displayCart(cart) {

        if (!cart.length) {

            displayEmptyCart();

            return;

        }

        cartItemsContainer.innerHTML = cart.map((item, index) => {

            const image = item.image || "";

            const options = [];

            if (item.color) {

                options.push(`Colour: ${escapeHTML(item.color)}`);

            }

            if (item.size) {

                options.push(`Size: ${escapeHTML(item.size)}`);

            }

            return `

                <article class="cart-item">

                    <img

                        class="cart-item-image"

                        src="${escapeHTML(image)}"

                        alt="${escapeHTML(item.name)}"

                        onerror="this.style.display='none'">

                    <div class="cart-item-details">

                        <div class="cart-item-category">
                            KOKOBEADS COLLECTION
                        </div>

                        <h3>
                            ${escapeHTML(item.name)}
                        </h3>

                        ${options.map(option => `

                            <p class="cart-item-option">
                                ${option}
                            </p>

                        `).join("")}

                        <p class="cart-item-price">
                            ${formatPrice(item.price)} each
                        </p>

                        <div class="cart-item-actions">

                            <div class="cart-quantity">

                                <button

                                    type="button"

                                    data-action="decrease"

                                    data-index="${index}"

                                    aria-label="Decrease quantity">

                                    −

                                </button>

                                <span>
                                    ${item.quantity}
                                </span>

                                <button

                                    type="button"

                                    data-action="increase"

                                    data-index="${index}"

                                    aria-label="Increase quantity">

                                    +

                                </button>

                            </div>

                            <button

                                type="button"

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

            `;

        }).join("");

    }


    // =====================================
    // CALCULATE CART TOTALS
    // =====================================

    function calculateTotals(cart) {

        const subtotal = cart.reduce(

            (sum, item) => {

                return sum + (item.price * item.quantity);

            },

            0

        );

        const total = subtotal + (DELIVERY_FEE || 0);

        cartSubtotal.textContent = formatPrice(subtotal);

        cartTotal.textContent = formatPrice(total);

        deliveryFee.textContent = DELIVERY_FEE === null

            ? "Calculated at checkout"

            : formatPrice(DELIVERY_FEE);


        const totalItems = cart.reduce(

            (sum, item) => sum + item.quantity,

            0

        );

        cartItemCount.textContent =

            `${totalItems} ${totalItems === 1 ? "ITEM" : "ITEMS"}`;


        checkoutButton.disabled = cart.length === 0;

    }


    // =====================================
    // RENDER SHOPPING BAG
    // =====================================

    function renderCart() {

        const cart = getCart();

        saveCart(cart);

        displayCart(cart);

        calculateTotals(cart);

        updateCartCounter(cart);

    }


    // =====================================
    // HANDLE CART ACTIONS
    // =====================================

    cartItemsContainer.addEventListener("click", event => {

        const button = event.target.closest("[data-action]");

        if (!button) return;

        const action = button.dataset.action;

        const index = Number(button.dataset.index);

        const cart = getCart();

        if (!Number.isInteger(index) || !cart[index]) {

            return;

        }


        // INCREASE QUANTITY

        if (action === "increase") {

            if (cart[index].quantity >= 99) {

                return;

            }

            cart[index].quantity += 1;

        }


        // DECREASE QUANTITY

        if (action === "decrease") {

            cart[index].quantity -= 1;

            if (cart[index].quantity <= 0) {

                cart.splice(index, 1);

            }

        }


        // REMOVE PRODUCT

        if (action === "remove") {

            cart.splice(index, 1);

        }


        saveCart(cart);

        renderCart();

    });


    // =====================================
    // CHECKOUT BUTTON
    // =====================================

    checkoutButton.addEventListener("click", () => {

        const cart = getCart();

        if (!cart.length) {

            return;

        }

        window.location.href = "checkout.html";

    });


    // =====================================
    // LISTEN FOR OTHER TAB UPDATES
    // =====================================

    window.addEventListener("storage", event => {

        if (event.key === CART_KEY) {

            renderCart();

        }

    });


    // =====================================
    // INITIALIZE SHOPPING BAG
    // =====================================

    const footerYear = document.getElementById("footerYear");

    if (footerYear) {

        footerYear.textContent = new Date().getFullYear();

    }

    renderCart();

});