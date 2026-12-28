const CONFIRMATION_API = "http://localhost:5001/api";

const messageElement = document.getElementById("confirmationMessage");
const detailsElement = document.getElementById("orderDetails");

function formatNaira(amount) {
    return new Intl.NumberFormat("en-NG", {
        style: "currency",
        currency: "NGN"
    }).format(Number(amount) || 0);
}

function displayMessage(message, isError = false) {
    messageElement.textContent = message;
    messageElement.classList.toggle("error", isError);
}

async function loadOrderConfirmation() {
    const orderId = new URLSearchParams(window.location.search).get("order");

    if (!orderId) {
        displayMessage("No order reference was provided. Please check your account for your orders.", true);
        return;
    }

    try {
        const response = await fetch(
            `${CONFIRMATION_API}/orders/my-orders/${encodeURIComponent(orderId)}`,
            {
                method: "GET",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json"
                }
            }
        );

        const result = await response.json();

        if (response.status === 401) {
            const returnTo = `order-confirmation.html?order=${encodeURIComponent(orderId)}`;
            window.location.replace(`login.html?returnTo=${encodeURIComponent(returnTo)}`);
            return;
        }

        if (!response.ok) {
            throw new Error(result.message || "Unable to retrieve this order.");
        }

        const order = result.order;

        if (!order) {
            throw new Error("The order details could not be found.");
        }

        document.getElementById("orderNumber").textContent = order.orderNumber || "Pending";
        document.getElementById("orderStatus").textContent = order.orderStatus || "Pending";
        document.getElementById("paymentStatus").textContent = order.paymentStatus || "Pending";

        document.getElementById("confirmationItems").replaceChildren();

        (order.items || []).forEach((item) => {
            const row = document.createElement("div");
            row.className = "confirmation-item";

            const image = document.createElement("img");
            image.src = item.image || "images/placeholder.png";
            image.alt = item.name || "KOKOBEADS product";
            image.loading = "lazy";
            image.onerror = () => {
                image.style.visibility = "hidden";
            };

            const information = document.createElement("div");

            const name = document.createElement("h3");
            name.textContent = item.name || "Product";

            const quantity = document.createElement("p");
            quantity.textContent = `Quantity: ${item.quantity}`;

            information.append(name, quantity);

            if (item.color || item.size) {
                const options = document.createElement("p");
                options.textContent = [
                    item.color ? `Colour: ${item.color}` : "",
                    item.size ? `Size: ${item.size}` : ""
                ].filter(Boolean).join(" · ");

                information.appendChild(options);
            }

            const price = document.createElement("strong");
            price.textContent = formatNaira(
                Number(item.price) * Number(item.quantity)
            );

            row.append(image, information, price);
            document.getElementById("confirmationItems").appendChild(row);
        });

        document.getElementById("confirmationSubtotal").textContent =
            formatNaira(order.subtotal);

        document.getElementById("confirmationDelivery").textContent =
            order.deliveryFee > 0 ? formatNaira(order.deliveryFee) : "To be confirmed";

        document.getElementById("confirmationTotal").textContent =
            formatNaira(order.total);

        const address = order.deliveryAddress || {};

        document.getElementById("confirmationAddress").textContent = [
            address.fullName,
            address.phone,
            address.email,
            address.address,
            address.city,
            address.state,
            address.additionalInformation
        ].filter(Boolean).join("\n");

        detailsElement.hidden = false;

        displayMessage(
            "Your order has been retrieved successfully. Payment has not yet been collected; delivery charges and payment instructions will be confirmed before payment."
        );

    } catch (error) {
        displayMessage(error.message || "Something went wrong while retrieving your order.", true);
    }
}

loadOrderConfirmation();
