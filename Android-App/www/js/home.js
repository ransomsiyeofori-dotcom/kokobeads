/* =====================================
   KOKOBEADS HOMEPAGE INTERACTIONS
===================================== */

document.addEventListener("DOMContentLoaded", () => {

    const cartCount = document.getElementById("homeCartCount");
    const wishlistCount = document.getElementById("homeWishlistCount");
    const searchForm = document.getElementById("homeSearch");
    const searchInput = document.getElementById("searchInput");
    const menuButton = document.getElementById("menuButton");

    function updateWishlistCount() {
        try {
            const items = JSON.parse(
                localStorage.getItem("kokobeadsWishlist") || "[]"
            );

            wishlistCount.textContent = Array.isArray(items)
                ? items.length
                : 0;
        } catch (error) {
            wishlistCount.textContent = "0";
        }
    }

    function updateCartCount() {
        try {
            const cart = JSON.parse(
                localStorage.getItem("kokobeadsCart") || "[]"
            );

            const count = Array.isArray(cart)
                ? cart.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0)
                : 0;

            cartCount.textContent = count;
        } catch (error) {
            cartCount.textContent = "0";
        }
    }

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

    window.addEventListener("storage", updateCartCount);

    window.addEventListener("kokobeads-cart-updated", updateCartCount);
    window.addEventListener("kokobeads-wishlist-updated", updateWishlistCount);

    updateCartCount();
    updateWishlistCount();

});
