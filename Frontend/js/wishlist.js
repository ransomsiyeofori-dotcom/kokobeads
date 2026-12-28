/* =====================================
   KOKOBEADS WISHLIST
===================================== */

window.KokobeadsWishlist = (() => {

    const STORAGE_KEY = "kokobeadsWishlist";

    function getItems() {
        try {
            const items = JSON.parse(
                localStorage.getItem(STORAGE_KEY) || "[]"
            );

            return Array.isArray(items) ? items : [];
        } catch (error) {
            console.error("Wishlist loading error:", error);
            return [];
        }
    }

    function saveItems(items) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(items));

        window.dispatchEvent(
            new Event("kokobeads-wishlist-updated")
        );
    }

    function contains(productId) {
        return getItems().some(
            item => String(item.productId) === String(productId)
        );
    }

    function add(product) {
        if (!product || !product._id) return false;

        const items = getItems();

        if (items.some(
            item => String(item.productId) === String(product._id)
        )) {
            return false;
        }

        const image =
            product.images?.[0]?.url ||
            product.images?.[0] ||
            product.image ||
            "";

        items.push({
            productId: String(product._id),
            name: product.name || "Kokobeads Creation",
            price: Number(product.price) || 0,
            image,
            category: product.category || "",
            description: product.description || "",
            colors: Array.isArray(product.colors) ? product.colors : [],
            sizes: Array.isArray(product.sizes) ? product.sizes : [],
            stock: Number(product.stock) || 0,
            isActive: product.isActive !== false
        });

        saveItems(items);
        return true;
    }

    function remove(productId) {
        const items = getItems().filter(
            item => String(item.productId) !== String(productId)
        );

        saveItems(items);
    }

    function toggle(product) {
        if (!product || !product._id) return false;

        if (contains(product._id)) {
            remove(product._id);
            return false;
        }

        add(product);
        return true;
    }

    return {
        getItems,
        contains,
        add,
        remove,
        toggle
    };

})();
