document.addEventListener("DOMContentLoaded", async () => {
    const ordersList = document.getElementById("ordersList");
    const ordersMessage = document.getElementById("ordersMessage");
    const emptyOrders = document.getElementById("emptyOrders");

    const formatPrice = amount => new Intl.NumberFormat("en-NG", {
        style: "currency",
        currency: "NGN",
        maximumFractionDigits: 2
    }).format(Number(amount) || 0);

    const formatDate = date => {
        const value = new Date(date);
        return Number.isNaN(value.getTime())
            ? "Date unavailable"
            : value.toLocaleDateString("en-NG", {
                day: "numeric",
                month: "short",
                year: "numeric"
            });
    };

    const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);

    function statusClass(status) {
        return String(status || "pending")
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-");
    }

    try {
        const token = await window.KokobeadsAuth.getToken();

        if (!token) {
            window.location.href = "login.html?returnTo=orders.html";
            return;
        }

        const result = await window.KokobeadsAuth.request("/orders/my-orders");

        if (!result.success || !Array.isArray(result.orders)) {
            throw new Error("Unable to load your orders.");
        }

        ordersMessage.hidden = true;

        if (result.orders.length === 0) {
            emptyOrders.hidden = false;
            return;
        }

        ordersList.innerHTML = result.orders.map(order => {
            const items = Array.isArray(order.items) ? order.items : [];

            const itemMarkup = items.map(item => `
                <div class="order-product">
                    ${item.image
                        ? `<img src="${escapeHTML(item.image)}" alt="${escapeHTML(item.name)}" loading="lazy">`
                        : `<div class="order-product-placeholder">K</div>`
                    }
                    <div class="order-product-info">
                        <strong>${escapeHTML(item.name)}</strong>
                        <small>Qty: ${Number(item.quantity) || 0}</small>
                        ${item.color ? `<small>Colour: ${escapeHTML(item.color)}</small>` : ""}
                        ${item.size ? `<small>Size: ${escapeHTML(item.size)}</small>` : ""}
                    </div>
                    <strong class="order-product-price">${formatPrice(item.price)}</strong>
                </div>
            `).join("");

            const orderStatus = order.orderStatus || "Pending";
            const paymentStatus = order.paymentStatus || "Pending";

            return `
                <article class="order-card">
                    <div class="order-card-header">
                        <div>
                            <small>ORDER NUMBER</small>
                            <h2>${escapeHTML(order.orderNumber || "Unavailable")}</h2>
                        </div>
                        <span class="order-status status-${statusClass(orderStatus)}">
                            ${escapeHTML(orderStatus)}
                        </span>
                    </div>

                    <div class="order-date">${formatDate(order.createdAt)}</div>

                    <div class="order-products">
                        ${itemMarkup}
                    </div>

                    <div class="order-card-footer">
                        <div>
                            <small>PAYMENT</small>
                            <strong>${escapeHTML(paymentStatus)}</strong>
                        </div>
                        <div class="order-total">
                            <small>TOTAL</small>
                            <strong>${formatPrice(order.total)}</strong>
                        </div>
                    </div>
                </article>
            `;
        }).join("");

    } catch (error) {
        console.error("Orders loading error:", error);
        ordersMessage.textContent = error.message || "Unable to load your orders. Please try again.";
        ordersMessage.hidden = false;
    }
});
