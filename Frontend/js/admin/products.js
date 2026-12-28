const PRODUCT_API = "http://localhost:5001/api";

const productModal = document.getElementById("productModal");
const productForm = document.getElementById("productForm");
const productsTableBody = document.getElementById("productsTableBody");
const productCount = document.getElementById("productCount");

let products = [];
let editingProductId = null;

const getProductElement = id => document.getElementById(id);

function escapeProductHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

function formatProductPrice(price) {
    return new Intl.NumberFormat("en-NG", {
        style: "currency",
        currency: "NGN",
        maximumFractionDigits: 2
    }).format(Number(price) || 0);
}

function showProductMessage(message, type = "error") {
    const element = getProductElement("productFormMessage");

    element.textContent = message;
    element.className = `product-form-message ${type}`;
}

function clearProductMessage() {
    const element = getProductElement("productFormMessage");

    element.textContent = "";
    element.className = "product-form-message";
}

function openProductModal(product = null) {
    editingProductId = product?._id || null;
    selectedProductFiles = [];

    productForm.reset();
    clearProductMessage();

    getProductElement("productModalTitle").textContent =
        product ? "Edit Product" : "Add New Product";

    getProductElement("saveProductButton").textContent =
        product ? "Update Product" : "Save Product";

    const preview = getProductElement("productImagePreview");
    preview.innerHTML = "";

    if (product) {
        getProductElement("productName").value = product.name || "";
        getProductElement("productDescription").value = product.description || "";
        getProductElement("productCategory").value = product.category || "";
        getProductElement("productPrice").value = product.price ?? "";
        getProductElement("productStock").value = product.stock ?? 0;
        getProductElement("productColors").value =
            (product.colors || []).join(", ");
        getProductElement("productSizes").value =
            (product.sizes || []).join(", ");
        getProductElement("productIsActive").checked = Boolean(product.isActive);

        (product.images || []).forEach(image => {
            if (!image.url) return;

            const thumbnail = document.createElement("img");
            thumbnail.src = image.url;
            thumbnail.alt = image.alt || product.name || "Product image";
            thumbnail.loading = "lazy";
            preview.appendChild(thumbnail);
        });
    }

    productModal.classList.add("active");
    productModal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";

    getProductElement("productName").focus();
}

function closeProductModal() {
    productModal.classList.remove("active");
    productModal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";

    editingProductId = null;
    productForm.reset();
    clearProductMessage();
    getProductElement("productImagePreview").innerHTML = "";
    selectedProductFiles = [];
    renderSelectedProductImages();
}

async function loadAdminProducts() {
    productsTableBody.innerHTML = `
        <tr>
            <td colspan="6" class="empty-state">Loading products...</td>
        </tr>
    `;

    try {
        const response = await fetch(`${PRODUCT_API}/products/admin`, {
            credentials: "include"
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to load products.");
        }

        products = data.products || [];
        renderProducts(products);

    } catch (error) {
        productsTableBody.innerHTML = `
            <tr>
                <td colspan="6" class="empty-state">
                    ${escapeProductHTML(error.message)}
                </td>
            </tr>
        `;

        productCount.textContent = "Unable to load products";
    }
}

function renderProducts(items) {
    productCount.textContent =
        `${items.length} product${items.length === 1 ? "" : "s"} found`;

    if (!items.length) {
        productsTableBody.innerHTML = `
            <tr>
                <td colspan="6" class="empty-state">
                    No products found. Add your first jewellery product.
                </td>
            </tr>
        `;
        return;
    }

    productsTableBody.innerHTML = items.map(product => {
        const image = product.images?.[0]?.url || "";

        return `
            <tr>
                <td>
                    <div class="product-table-info">
                        ${
                            image
                                ? `<img src="${escapeProductHTML(image)}"
                                     alt="${escapeProductHTML(product.name)}"
                                     loading="lazy">`
                                : `<div class="product-table-placeholder">K</div>`
                        }
                        <span>${escapeProductHTML(product.name)}</span>
                    </div>
                </td>

                <td>${escapeProductHTML(product.category)}</td>

                <td>${formatProductPrice(product.price)}</td>

                <td>${Number(product.stock) || 0}</td>

                <td>
                    <span class="product-status ${product.isActive ? "published" : "draft"}">
                        ${product.isActive ? "Published" : "Draft"}
                    </span>
                </td>

                <td>
                    <div class="product-table-actions">
                        <button type="button"
                            class="product-action-button"
                            data-action="edit"
                            data-id="${escapeProductHTML(product._id)}">
                            Edit
                        </button>

                        <button type="button"
                            class="product-action-button"
                            data-action="toggle"
                            data-id="${escapeProductHTML(product._id)}">
                            ${product.isActive ? "Unpublish" : "Publish"}
                        </button>

                        <button type="button"
                            class="product-action-button delete"
                            data-action="delete"
                            data-id="${escapeProductHTML(product._id)}">
                            Delete
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join("");
}

async function saveProduct(event) {
    event.preventDefault();

    const saveButton = getProductElement("saveProductButton");
    const imageFiles = getProductElement("productImages").files;

    const formData = new FormData();

    formData.append("name", getProductElement("productName").value.trim());
    formData.append("description", getProductElement("productDescription").value.trim());
    formData.append("category", getProductElement("productCategory").value);
    formData.append("price", getProductElement("productPrice").value);
    formData.append("stock", getProductElement("productStock").value);
    formData.append("colors", getProductElement("productColors").value);
    formData.append("sizes", getProductElement("productSizes").value);
    formData.append(
        "isActive",
        String(getProductElement("productIsActive").checked)
    );

    if (imageFiles.length > 5) {
        showProductMessage("You can upload a maximum of five images.");
        return;
    }

    if (imageFiles.length > 0 && imageFiles.length !== 5) {
        showProductMessage("Please select exactly five images when uploading or replacing product images.");
        return;
    }

    for (const file of imageFiles) {
        formData.append("images", file);
    }

    saveButton.disabled = true;
    saveButton.textContent = "Saving...";

    try {
        const url = editingProductId
            ? `${PRODUCT_API}/products/admin/${editingProductId}`
            : `${PRODUCT_API}/products/admin`;

        const response = await fetch(url, {
            method: editingProductId ? "PUT" : "POST",
            credentials: "include",
            body: formData
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to save product.");
        }

        showProductMessage(
            editingProductId
                ? "Product updated successfully."
                : "Product created successfully.",
            "success"
        );

        await loadAdminProducts();

        setTimeout(closeProductModal, 900);

    } catch (error) {
        showProductMessage(error.message);
    } finally {
        saveButton.disabled = false;
        saveButton.textContent = editingProductId
            ? "Update Product"
            : "Save Product";
    }
}

async function changeProductStatus(id, isActive) {
    const action = isActive ? "publish" : "unpublish";

    if (!confirm(`Are you sure you want to ${action} this product?`)) {
        return;
    }

    try {
        const response = await fetch(
            `${PRODUCT_API}/products/admin/${id}/status`,
            {
                method: "PATCH",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ isActive })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || `Unable to ${action} product.`);
        }

        await loadAdminProducts();

    } catch (error) {
        alert(error.message);
    }
}

async function deleteProduct(id) {
    const product = products.find(item => item._id === id);

    if (!product) return;

    if (!confirm(`Permanently delete "${product.name}"? This action cannot be undone.`)) {
        return;
    }

    try {
        const response = await fetch(
            `${PRODUCT_API}/products/admin/${id}`,
            {
                method: "DELETE",
                credentials: "include"
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to delete product.");
        }

        await loadAdminProducts();

    } catch (error) {
        alert(error.message);
    }
}

getProductElement("addProductButton").addEventListener("click", () => {
    openProductModal();
});

getProductElement("closeProductModal").addEventListener("click", closeProductModal);
getProductElement("cancelProductForm").addEventListener("click", closeProductModal);
getProductElement("productModalOverlay").addEventListener("click", closeProductModal);

productForm.addEventListener("submit", saveProduct);

let selectedProductFiles = [];

function renderSelectedProductImages() {
    const preview = getProductElement("productImagePreview");
    const count = getProductElement("productImageCount");

    preview.innerHTML = "";
    count.textContent = `${selectedProductFiles.length} of 5 images selected`;

    selectedProductFiles.forEach(file => {
        const imageURL = URL.createObjectURL(file);
        const thumbnail = document.createElement("img");

        thumbnail.src = imageURL;
        thumbnail.alt = file.name;
        thumbnail.title = file.name;

        thumbnail.onload = () => URL.revokeObjectURL(imageURL);

        preview.appendChild(thumbnail);
    });
}

getProductElement("productImages").addEventListener("change", event => {
    const incomingFiles = Array.from(event.target.files);
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    for (const file of incomingFiles) {
        if (!allowedTypes.includes(file.type)) {
            showProductMessage("Only JPG, PNG and WebP images are allowed.");
            event.target.value = "";
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            showProductMessage("Each image must be 5 MB or smaller.");
            event.target.value = "";
            return;
        }
    }

    if (selectedProductFiles.length + incomingFiles.length > 5) {
        showProductMessage("You can select a maximum of five images.");
        event.target.value = "";
        return;
    }

    selectedProductFiles = [...selectedProductFiles, ...incomingFiles];

    const transfer = new DataTransfer();

    selectedProductFiles.forEach(file => transfer.items.add(file));

    event.target.files = transfer.files;

    clearProductMessage();
    renderSelectedProductImages();
});

getProductElement("productSearch").addEventListener("input", event => {
    const query = event.target.value.toLowerCase().trim();

    const filtered = products.filter(product =>
        product.name.toLowerCase().includes(query) ||
        product.category.toLowerCase().includes(query)
    );

    renderProducts(filtered);
});

productsTableBody.addEventListener("click", event => {
    const button = event.target.closest("[data-action]");

    if (!button) return;

    const { action, id } = button.dataset;

    const product = products.find(item => item._id === id);

    if (action === "edit" && product) {
        openProductModal(product);
    }

    if (action === "toggle" && product) {
        changeProductStatus(id, !product.isActive);
    }

    if (action === "delete") {
        deleteProduct(id);
    }
});

document.addEventListener("keydown", event => {
    if (event.key === "Escape" && productModal.classList.contains("active")) {
        closeProductModal();
    }
});

loadAdminProducts();
