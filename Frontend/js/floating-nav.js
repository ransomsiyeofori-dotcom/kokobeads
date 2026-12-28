document.addEventListener("DOMContentLoaded", () => {
    const currentPage = window.location.pathname.split("/").pop() || "index.html";

    const items = [
        { label: "Home", icon: "⌂", href: "index.html", pages: ["index.html"] },
        { label: "Shop", icon: "◇", href: "shop.html", pages: ["shop.html", "product.html"] },
        { label: "Wishlist", icon: "♡", href: "wishlist.html", pages: ["wishlist.html"] },
        { label: "Bag", icon: "▢", href: "cart.html", pages: ["cart.html", "checkout.html", "order-confirmation.html"] },
        { label: "Account", icon: "♙", href: "account.html", pages: ["account.html", "login.html", "register.html"] }
    ];

    const nav = document.createElement("nav");
    nav.className = "floating-nav";
    nav.setAttribute("aria-label", "Main navigation");

    nav.innerHTML = items.map(item => {
        const active = item.pages.includes(currentPage);

        return `
            <a href="${item.href}" class="${active ? "active" : ""}"
               ${active ? 'aria-current="page"' : ""}>
                <span class="nav-icon" aria-hidden="true">${item.icon}</span>
                <span>${item.label}</span>
                ${item.label === "Bag" ? '<span class="nav-bag-count" id="floatingBagCount" hidden>0</span>' : ""}
                ${item.label === "Wishlist" ? '<span class="nav-wishlist-count" id="floatingWishlistCount" hidden>0</span>' : ""}
            </a>
        `;
    }).join("");

    document.body.appendChild(nav);
    document.body.classList.add("has-floating-nav");

    function updateBagCount() {
        const badge = document.getElementById("floatingBagCount");
        if (!badge) return;

        try {
            const cart = JSON.parse(localStorage.getItem("kokobeadsCart") || "[]");
            const count = cart.reduce(
                (total, item) => total + Math.max(0, Number(item.quantity) || 0),
                0
            );

            badge.textContent = count > 99 ? "99+" : count;
            badge.hidden = count === 0;
        } catch (error) {
            badge.textContent = "0";
            badge.hidden = true;
        }
    }

    function updateWishlistCount() {
        const badge = document.getElementById("floatingWishlistCount");
        if (!badge) return;

        try {
            const wishlist = JSON.parse(
                localStorage.getItem("kokobeadsWishlist") || "[]"
            );

            const count = Array.isArray(wishlist) ? wishlist.length : 0;

            badge.textContent = count > 99 ? "99+" : count;
            badge.hidden = count === 0;

        } catch (error) {
            badge.textContent = "0";
            badge.hidden = true;
        }
    }

    updateBagCount();
    updateWishlistCount();

    window.addEventListener("storage", event => {
        if (event.key === "kokobeadsCart") updateBagCount();
        if (event.key === "kokobeadsWishlist") updateWishlistCount();
    });

    window.addEventListener("kokobeads-wishlist-updated", updateWishlistCount);

    document.addEventListener("visibilitychange", () => {
        if (!document.hidden) { updateBagCount(); updateWishlistCount(); }
    });

    window.addEventListener("kokobeads-cart-updated", updateBagCount);
});
