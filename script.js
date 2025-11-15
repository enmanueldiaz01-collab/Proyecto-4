// Importamos jsPDF para usarlo en el navegador
const { jsPDF } = window.jspdf;

// DOM Elements
const productListContainer = document.getElementById('product-list');
const cartCountElement = document.getElementById('cart-count');
const cartItemsContainer = document.getElementById('cart-items-container');
const cartTotalElement = document.getElementById('cart-total');
const checkoutButton = document.getElementById('checkout-btn');
const emptyCartMessage = document.getElementById('empty-cart-message');
const paymentForm = document.getElementById('payment-form');

// Modals
const productDetailModal = new bootstrap.Modal(document.getElementById('productDetailModal'));
const cartModal = new bootstrap.Modal(document.getElementById('cartModal'));
const paymentModal = new bootstrap.Modal(document.getElementById('paymentModal'));

// Global variables
let products = []; // To store all fetched products
let cart = JSON.parse(localStorage.getItem('shopMasterCart')) || []; // Load cart from LocalStorage

// --- Functions ---

/**
 * Fetches products from the Fake Store API and displays them.
 */
async function fetchProducts() {
    try {
        const response = await fetch('https://fakestoreapi.com/products');
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        products = await response.json();
        displayProducts(products);
    } catch (error) {
        console.error('Error fetching products:', error);
        productListContainer.innerHTML = `<p class="text-danger text-center col-12">No se pudieron cargar los productos. Inténtalo de nuevo más tarde.</p>`;
    }
}

/**
 * Displays product cards in the UI.
 * @param {Array} productsToDisplay - Array of product objects.
 */
function displayProducts(productsToDisplay) {
    productListContainer.innerHTML = ''; // Clear placeholders
    productsToDisplay.forEach(product => {
        const productCard = `
            <div class="col">
                <div class="card h-100 shadow-sm">
                    <img src="${product.image}" class="card-img-top p-3" alt="${product.title}">
                    <div class="card-body d-flex flex-column">
                        <h5 class="card-title">${product.title}</h5>
                        <p class="card-text description">${product.description.substring(0, 90)}...</p>
                        <p class="card-text price mt-auto">$${product.price.toFixed(2)}</p>
                        <button class="btn btn-primary mt-2 view-detail-btn" data-id="${product.id}">
                            <i class="fas fa-eye me-2"></i> Ver más
                        </button>
                    </div>
                </div>
            </div>
        `;
        productListContainer.innerHTML += productCard;
    });

    // Add event listeners to "View more" buttons
    document.querySelectorAll('.view-detail-btn').forEach(button => {
        button.addEventListener('click', (event) => {
            const productId = event.target.dataset.id;
            showProductDetail(productId);
        });
    });
}

/**
 * Displays product details in a modal.
 * @param {string} productId - The ID of the product to display.
 */
function showProductDetail(productId) {
    const product = products.find(p => p.id == productId);
    if (product) {
        document.getElementById('modal-product-image').src = product.image;
        document.getElementById('modal-product-image').alt = product.title;
        document.getElementById('modal-product-title').textContent = product.title;
        document.getElementById('modal-product-category').textContent = product.category;
        document.getElementById('modal-product-description').textContent = product.description;
        document.getElementById('modal-product-price').textContent = product.price.toFixed(2);
        document.getElementById('product-quantity').value = 1; // Reset quantity

        // Set data-id for the add-to-cart button
        document.getElementById('add-to-cart-btn').dataset.id = product.id;

        productDetailModal.show();
    }
}

/**
 * Adds a product to the cart.
 * @param {object} product - The product object to add.
 * @param {number} quantity - The quantity to add.
 */
function addToCart(product, quantity) {
    const existingItemIndex = cart.findIndex(item => item.id === product.id);

    if (existingItemIndex > -1) {
        cart[existingItemIndex].quantity += quantity;
    } else {
        cart.push({ ...product, quantity });
    }
    saveCart();
    updateCartUI();
    showAlert('Producto añadido al carrito. 🛍️', 'success');
}

/**
 * Updates the quantity of a product in the cart.
 * @param {number} productId - The ID of the product.
 * @param {number} newQuantity - The new quantity.
 */
function updateCartQuantity(productId, newQuantity) {
    const item = cart.find(item => item.id === productId);
    if (item) {
        item.quantity = parseInt(newQuantity);
        if (item.quantity <= 0) {
            removeFromCart(productId);
        } else {
            saveCart();
            updateCartUI();
        }
    }
}

/**
 * Removes a product from the cart.
 * @param {number} productId - The ID of the product to remove.
 */
function removeFromCart(productId) {
    cart = cart.filter(item => item.id !== productId);
    saveCart();
    updateCartUI();
    showAlert('Producto eliminado del carrito. 🗑️', 'danger');
}

/**
 * Saves the current cart to LocalStorage.
 */
function saveCart() {
    localStorage.setItem('shopMasterCart', JSON.stringify(cart));
}

/**
 * Updates the cart UI (count, items list, total).
 */
function updateCartUI() {
    cartCountElement.textContent = cart.reduce((acc, item) => acc + item.quantity, 0);
    cartItemsContainer.innerHTML = '';
    let total = 0;

    if (cart.length === 0) {
        emptyCartMessage.style.display = 'block';
        checkoutButton.disabled = true;
    } else {
        emptyCartMessage.style.display = 'none';
        checkoutButton.disabled = false;
        cart.forEach(item => {
            const itemTotal = item.price * item.quantity;
            total += itemTotal;
            const cartItemHTML = `
                <div class="cart-item" data-id="${item.id}">
                    <img src="${item.image}" alt="${item.title}">
                    <div class="cart-item-details">
                        <h6>${item.title}</h6>
                        <small>$${item.price.toFixed(2)} c/u</small>
                    </div>
                    <div class="cart-item-actions">
                        <button class="btn btn-sm btn-outline-secondary decrease-quantity" data-id="${item.id}">-</button>
                        <input type="number" class="form-control form-control-sm text-center cart-item-quantity" value="${item.quantity}" min="1" data-id="${item.id}">
                        <button class="btn btn-sm btn-outline-secondary increase-quantity" data-id="${item.id}">+</button>
                        <button class="btn btn-danger btn-sm ms-3 remove-from-cart" data-id="${item.id}"><i class="fas fa-trash"></i></button>
                    </div>
                </div>
            `;
            cartItemsContainer.innerHTML += cartItemHTML;
        });
    }

    cartTotalElement.textContent = total.toFixed(2);
    attachCartItemListeners(); // Re-attach listeners after updating HTML
}

/**
 * Attaches event listeners to cart item buttons (increase, decrease, remove).
 */
function attachCartItemListeners() {
    document.querySelectorAll('.increase-quantity').forEach(button => {
        button.onclick = (e) => {
            const productId = parseInt(e.target.dataset.id);
            const quantityInput = document.querySelector(`.cart-item-quantity[data-id="${productId}"]`);
            quantityInput.value = parseInt(quantityInput.value) + 1;
            updateCartQuantity(productId, quantityInput.value);
        };
    });

    document.querySelectorAll('.decrease-quantity').forEach(button => {
        button.onclick = (e) => {
            const productId = parseInt(e.target.dataset.id);
            const quantityInput = document.querySelector(`.cart-item-quantity[data-id="${productId}"]`);
            quantityInput.value = parseInt(quantityInput.value) - 1;
            updateCartQuantity(productId, quantityInput.value);
        };
    });

    document.querySelectorAll('.cart-item-quantity').forEach(input => {
        input.onchange = (e) => {
            const productId = parseInt(e.target.dataset.id);
            const newQuantity = parseInt(e.target.value);
            updateCartQuantity(productId, newQuantity);
        };
    });

    document.querySelectorAll('.remove-from-cart').forEach(button => {
        button.onclick = (e) => {
            const productId = parseInt(e.target.dataset.id);
            removeFromCart(productId);
        };
    });
}

/**
 * Shows a Bootstrap alert message.
 * @param {string} message - The message to display.
 * @param {string} type - The alert type (e.g., 'success', 'danger', 'info').
 */
function showAlert(message, type) {
    const alertPlaceholder = document.getElementById('alertPlaceholder') || (() => {
        const div = document.createElement('div');
        div.id = 'alertPlaceholder';
        div.style.position = 'fixed';
        div.style.top = '70px'; // Below navbar
        div.style.right = '20px';
        div.style.zIndex = '1050'; // Above modals
        document.body.appendChild(div);
        return div;
    })();

    const alertWrapper = document.createElement('div');
    alertWrapper.innerHTML = `
        <div class="alert alert-${type} alert-dismissible fade show" role="alert" style="min-width: 250px;">
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
        </div>
    `;
    alertPlaceholder.append(alertWrapper);

    // Auto-dismiss after 3 seconds
    setTimeout(() => {
        bootstrap.Alert.getInstance(alertWrapper.querySelector('.alert'))?.close();
    }, 3000);
}

/**
 * Generates a PDF receipt.
 * @param {string} customerName - Name of the customer.
 */
function generateReceiptPDF(customerName) {
    const doc = new jsPDF({
        unit: 'mm',
        format: [80, 200] // Small receipt format (80mm width, 200mm height, height will auto-expand if needed)
    });

    const shopName = "ShopMaster";
    const date = new Date().toLocaleDateString('es-ES', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    const paymentId = Math.random().toString(36).substring(2, 10).toUpperCase(); // Simple random ID

    let y = 10;
    const margin = 5;
    const lineHeight = 5;

    doc.setFont('courier'); // Monospaced font
    doc.setFontSize(10);

    // Center function for text
    const centerText = (text, yPos) => {
        const textWidth = doc.getStringUnitWidth(text) * doc.getFontSize() / doc.internal.scaleFactor;
        const xOffset = (doc.internal.pageSize.getWidth() - textWidth) / 2;
        doc.text(text, xOffset, yPos);
    };

    centerText(`--- ${shopName} ---`, y);
    y += lineHeight * 2;

    centerText('¡Gracias por tu compra!', y);
    y += lineHeight * 2;

    doc.text(`Fecha: ${date}`, margin, y);
    y += lineHeight;
    doc.text(`Cliente: ${customerName}`, margin, y);
    y += lineHeight;
    doc.text(`ID Pago: ${paymentId}`, margin, y);
    y += lineHeight * 2;

    doc.text('----------------------------------------------------', margin, y);
    y += lineHeight;
    doc.text('Producto              Cant.     Precio     Total', margin, y);
    y += lineHeight;
    doc.text('----------------------------------------------------', margin, y);
    y += lineHeight;

    cart.forEach(item => {
        const itemTotal = item.price * item.quantity;
        const title = item.title.substring(0, 20).padEnd(20, ' '); // Truncate and pad
        const quantity = String(item.quantity).padEnd(8, ' ');
        const price = item.price.toFixed(2).padEnd(9, ' ');
        const total = itemTotal.toFixed(2);

        doc.text(`${title} ${quantity} ${price} ${total}`, margin, y);
        y += lineHeight;
    });

    y += lineHeight;
    doc.text('----------------------------------------------------', margin, y);
    y += lineHeight;

    const finalTotal = cart.reduce((acc, item) => acc + (item.price * item.quantity), 0).toFixed(2);
    doc.text(`Total Final: $${finalTotal}`, doc.internal.pageSize.getWidth() - margin - doc.getStringUnitWidth(`Total Final: $${finalTotal}`) * doc.getFontSize() / doc.internal.scaleFactor, y);
    y += lineHeight * 2;

    centerText('----------------------------------------------------', y);
    y += lineHeight;
    centerText('¡Vuelve pronto!', y);

    doc.save(`ShopMaster_Ticket_${paymentId}.pdf`);
}

/**
 * Clears the cart after a successful purchase.
 */
function clearCart() {
    cart = [];
    saveCart();
    updateCartUI();
}

// --- Event Listeners ---

// Add to cart button in product detail modal
document.getElementById('add-to-cart-btn').addEventListener('click', (event) => {
    const productId = event.target.dataset.id;
    const quantity = parseInt(document.getElementById('product-quantity').value);
    const product = products.find(p => p.id == productId);

    if (product && quantity > 0) {
        addToCart(product, quantity);
        productDetailModal.hide(); // Close product detail modal
        // Optionally, show cart modal: cartModal.show();
    } else if (quantity <= 0) {
        showAlert('La cantidad debe ser al menos 1.', 'warning');
    }
});

// Payment form submission
paymentForm.addEventListener('submit', (event) => {
    event.preventDefault(); // Prevent default form submission

    const fullName = document.getElementById('fullName').value.trim();
    const cardNumber = document.getElementById('cardNumber').value.trim();
    const expiryDate = document.getElementById('expiryDate').value.trim();
    const cvv = document.getElementById('cvv').value.trim();

    // Basic client-side validation
    if (!fullName || !cardNumber || !expiryDate || !cvv) {
        showAlert('Por favor, completa todos los campos del formulario de pago.', 'danger');
        return;
    }

    if (!/^[0-9]{16}$/.test(cardNumber)) {
        showAlert('Número de tarjeta inválido. Debe tener 16 dígitos.', 'danger');
        return;
    }

    if (!/^(0[1-9]|1[0-2])\/?([0-9]{2})$/.test(expiryDate)) {
        showAlert('Fecha de vencimiento inválida. Formato MM/AA.', 'danger');
        return;
    }

    const [month, year] = expiryDate.split('/').map(Number);
    const currentYear = new Date().getFullYear() % 100; // Last two digits of current year
    const currentMonth = new Date().getMonth() + 1; // Month is 0-indexed

    if (year < currentYear || (year === currentYear && month < currentMonth)) {
        showAlert('La tarjeta ha expirado.', 'danger');
        return;
    }

    if (!/^[0-9]{3,4}$/.test(cvv)) {
        showAlert('CVV inválido. Debe tener 3 o 4 dígitos.', 'danger');
        return;
    }

    // Simulate payment success
    showAlert('Pago realizado con éxito. ✅ Generando ticket...', 'success');
    paymentModal.hide();
    cartModal.hide(); // Hide cart modal after payment
    generateReceiptPDF(fullName);
    clearCart();
    paymentForm.reset(); // Clear form fields
});


// Initial load
document.addEventListener('DOMContentLoaded', () => {
    fetchProducts();
    updateCartUI();
});