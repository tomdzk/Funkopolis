const SHIPPING_THRESHOLD = 20000; // Envío gratis sobre este monto
const SHIPPING_COST = 1500;

// --- Inicialización ---
document.addEventListener("DOMContentLoaded", () => {
  renderCart();
  updateCartCount();

  document.getElementById("btn-checkout").addEventListener("click", checkout);
  document.getElementById("btn-clear").addEventListener("click", confirmClearCart);
});

// ============================================================
//  Operaciones sobre localStorage
// ============================================================

function getCart() {
  return JSON.parse(localStorage.getItem("funko_cart")) || [];
}

function saveCart(cart) {
  localStorage.setItem("funko_cart", JSON.stringify(cart));
}

// ---- Actualiza el badge de ítems en el header ----
function updateCartCount() {
  const cart = getCart();
  const total = cart.reduce((sum, item) => sum + item.qty, 0);
  const countEl = document.getElementById("cart-count");
  if (countEl) countEl.textContent = total;
}

// ============================================================
//  Renderizado del carrito
// ============================================================

function renderCart() {
  const cart = getCart();
  const container = document.getElementById("cart-items-container");
  container.innerHTML = "";

  if (cart.length === 0) {
    container.innerHTML = `
      <div class="cart-empty">
        <div style="font-size:3.5rem">🛒</div>
        <p>Tu carrito está vacío.</p>
        <a href="index.html">Ir al catálogo</a>
      </div>`;
    updateSummary(0);
    toggleCheckoutBtn(false);
    return;
  }

  cart.forEach((item) => {
    const el = createCartItemElement(item);
    container.appendChild(el);
  });

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  updateSummary(subtotal);
  toggleCheckoutBtn(true);
}

// ---- Construye un elemento DOM para un ítem del carrito ----
function createCartItemElement(item) {
  const div = document.createElement("div");
  div.className = "cart-item";
  div.dataset.id = item.id;

  div.innerHTML = `
    <img src="${item.image}" alt="${item.name}" />
    <div class="cart-item-info">
      <div class="cart-item-name">${item.name}</div>
      <div class="cart-item-universe">${item.universe}</div>
      <div class="cart-item-price">$${(item.price * item.qty).toLocaleString("es-AR")}</div>
    </div>
    <div class="qty-controls">
      <button class="qty-btn" data-action="decrease" data-id="${item.id}">−</button>
      <span class="qty-display">${item.qty}</span>
      <button class="qty-btn" data-action="increase" data-id="${item.id}">+</button>
    </div>
    <button class="btn-remove" data-id="${item.id}" title="Eliminar">✕</button>`;

  div.querySelector("[data-action='decrease']").addEventListener("click", () =>
    changeQty(item.id, -1)
  );
  div.querySelector("[data-action='increase']").addEventListener("click", () =>
    changeQty(item.id, 1)
  );
  div.querySelector(".btn-remove").addEventListener("click", () =>
    removeItem(item.id, item.name)
  );

  return div;
}

// ============================================================
//  Acciones sobre el carrito
// ============================================================

// ---- Aumenta o disminuye la cantidad de un ítem ----
function changeQty(productId, delta) {
  const cart = getCart();
  const item = cart.find((i) => i.id === productId);
  if (!item) return;

  // Al incrementar, respetar el stock disponible
  if (delta > 0 && item.qty >= item.stock) {
    Swal.fire({
      toast: true,
      position: "bottom-end",
      icon: "warning",
      title: `Stock máximo: ${item.stock} unidades`,
      showConfirmButton: false,
      timer: 1800,
      background: "#1a1a2e",
      color: "#eaeaea",
    });
    return;
  }

  item.qty += delta;

  // Si llega a 0, eliminarlo directamente
  if (item.qty <= 0) {
    removeItem(productId, item.name);
    return;
  }

  saveCart(cart);
  renderCart();
  updateCartCount();
}

// ---- Elimina un ítem puntual del carrito ----
function removeItem(productId, productName) {
  Swal.fire({
    title: `¿Eliminar "${productName}"?`,
    icon: "question",
    showCancelButton: true,
    confirmButtonText: "Sí, eliminar",
    cancelButtonText: "Cancelar",
    confirmButtonColor: "#e94560",
    cancelButtonColor: "#444",
    background: "#1a1a2e",
    color: "#eaeaea",
  }).then((result) => {
    if (!result.isConfirmed) return;

    const cart = getCart().filter((i) => i.id !== productId);
    saveCart(cart);
    renderCart();
    updateCartCount();

    Swal.fire({
      toast: true,
      position: "bottom-end",
      icon: "info",
      title: "Producto eliminado",
      showConfirmButton: false,
      timer: 1500,
      background: "#1a1a2e",
      color: "#eaeaea",
    });
  });
}

// ---- Vacía todo el carrito con confirmación ----
function confirmClearCart() {
  const cart = getCart();
  if (cart.length === 0) return;

  Swal.fire({
    title: "¿Vaciar el carrito?",
    text: "Se eliminarán todos los productos.",
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: "Sí, vaciar",
    cancelButtonText: "Cancelar",
    confirmButtonColor: "#e94560",
    cancelButtonColor: "#444",
    background: "#1a1a2e",
    color: "#eaeaea",
  }).then((result) => {
    if (!result.isConfirmed) return;
    saveCart([]);
    renderCart();
    updateCartCount();
  });
}

// ============================================================
//  Resumen de precios
// ============================================================

function updateSummary(subtotal) {
  const shipping = subtotal > 0 && subtotal < SHIPPING_THRESHOLD ? SHIPPING_COST : 0;
  const total = subtotal + shipping;

  document.getElementById("summary-subtotal").textContent =
    `$${subtotal.toLocaleString("es-AR")}`;
  document.getElementById("summary-shipping").textContent =
    shipping === 0 && subtotal > 0
      ? "✅ Gratis"
      : `$${shipping.toLocaleString("es-AR")}`;
  document.getElementById("summary-total").textContent =
    `$${total.toLocaleString("es-AR")}`;
}

function toggleCheckoutBtn(enabled) {
  document.getElementById("btn-checkout").disabled = !enabled;
}

// ============================================================
//  Checkout simulado
// ============================================================

function checkout() {
  const cart = getCart();
  if (cart.length === 0) return;

  const itemsList = cart
    .map((i) => `• ${i.name} x${i.qty} — $${(i.price * i.qty).toLocaleString("es-AR")}`)
    .join("\n");

  const subtotal = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
  const shipping = subtotal < SHIPPING_THRESHOLD ? SHIPPING_COST : 0;
  const total = subtotal + shipping;

  Swal.fire({
    title: "🎉 ¡Compra realizada!",
    html: `
      <div style="text-align:left; font-size:0.9rem; color:#ccc; white-space:pre-line">${itemsList}</div>
      <hr style="border-color:#ffffff20; margin:1rem 0"/>
      <div style="font-size:1.1rem; font-weight:800; color:#e94560">
        Total pagado: $${total.toLocaleString("es-AR")}
      </div>
      <div style="font-size:0.8rem; color:#888; margin-top:0.4rem">
        Recibirás un e-mail de confirmación en breve.
      </div>`,
    icon: "success",
    confirmButtonText: "Seguir comprando",
    confirmButtonColor: "#e94560",
    background: "#1a1a2e",
    color: "#eaeaea",
  }).then(() => {
    saveCart([]);
    window.location.href = "index.html";
  });
}
