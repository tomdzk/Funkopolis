let allProducts = [];
let activeCategory = "Todos";
let searchQuery = "";

// --- Inicialización ---
document.addEventListener("DOMContentLoaded", () => {
  loadProducts();
  updateCartCount();

  document.getElementById("search-input").addEventListener("input", (e) => {
    searchQuery = e.target.value.trim().toLowerCase();
    renderProducts();
  });
});

// ---- Carga del JSON mediante Fetch ----
function loadProducts() {
  fetch("products.json")
    .then((res) => {
      if (!res.ok) throw new Error("No se pudo cargar el catálogo.");
      return res.json();
    })
    .then((data) => {
      allProducts = data;
      buildCategoryFilters();
      renderProducts();
    })
    .catch(() => {
      Swal.fire({
        icon: "error",
        title: "Error al cargar",
        text: "No se pudo obtener el catálogo de productos. Revisá que products.json esté en la misma carpeta.",
        background: "#1a1a2e",
        color: "#eaeaea",
        confirmButtonColor: "#e94560",
      });
    });
}

// ---- Construye los botones de filtro dinámicamente ----
function buildCategoryFilters() {
  const categories = ["Todos", ...new Set(allProducts.map((p) => p.category))];
  const container = document.getElementById("filters-container");
  container.innerHTML = "";

  categories.forEach((cat) => {
    const btn = document.createElement("button");
    btn.className = "filter-btn" + (cat === activeCategory ? " active" : "");
    btn.textContent = cat;
    btn.addEventListener("click", () => setCategory(cat));
    container.appendChild(btn);
  });
}

// ---- Cambia la categoría activa y re-renderiza ----
function setCategory(category) {
  activeCategory = category;
  document.querySelectorAll(".filter-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.textContent === category);
  });
  renderProducts();
}

// ---- Filtra y renderiza las tarjetas de producto ----
function renderProducts() {
  const grid = document.getElementById("products-grid");
  grid.innerHTML = "";

  const filtered = allProducts.filter((p) => {
    const matchCategory =
      activeCategory === "Todos" || p.category === activeCategory;
    const matchSearch =
      p.name.toLowerCase().includes(searchQuery) ||
      p.universe.toLowerCase().includes(searchQuery);
    return matchCategory && matchSearch;
  });

  document.getElementById("products-count").textContent = filtered.length;

  if (filtered.length === 0) {
    grid.innerHTML = `
      <div class="empty-state">
        <div style="font-size:3rem">🔍</div>
        <p>No encontramos Funkos con esa búsqueda.</p>
      </div>`;
    return;
  }

  filtered.forEach((product, index) => {
    const card = createProductCard(product, index);
    grid.appendChild(card);
  });
}

// ---- Crea una tarjeta de producto en el DOM ----
function createProductCard(product, index) {
  const card = document.createElement("div");
  card.className = "product-card";
  card.style.animationDelay = `${index * 0.05}s`;

  const stockLabel =
    product.stock === 0
      ? "Sin stock"
      : product.stock <= 3
      ? `⚠️ Solo ${product.stock} disponibles`
      : `✔ ${product.stock} en stock`;

  const stockClass = product.stock <= 3 && product.stock > 0 ? "low" : "";

  card.innerHTML = `
    <img src="${product.image}" alt="${product.name}" loading="lazy" />
    <div class="card-body">
      <span class="card-category">${product.category}</span>
      <span class="card-name">${product.name}</span>
      <span class="card-universe">${product.universe}</span>
      <span class="card-price">$${product.price.toLocaleString("es-AR")}</span>
      <span class="card-stock ${stockClass}">${stockLabel}</span>
      <button
        class="btn-add"
        ${product.stock === 0 ? "disabled" : ""}
        data-id="${product.id}"
      >
        ${product.stock === 0 ? "Sin stock" : "Agregar al carrito 🛒"}
      </button>
    </div>`;

  card.querySelector(".btn-add").addEventListener("click", () =>
    addToCart(product)
  );

  return card;
}

// ============================================================
//  Lógica del carrito (operaciones sobre localStorage)
// ============================================================

function getCart() {
  return JSON.parse(localStorage.getItem("funko_cart")) || [];
}

function saveCart(cart) {
  localStorage.setItem("funko_cart", JSON.stringify(cart));
}

// ---- Agrega un producto al carrito ----
function addToCart(product) {
  const cart = getCart();
  const existing = cart.find((item) => item.id === product.id);

  if (existing) {
    if (existing.qty >= product.stock) {
      Swal.fire({
        icon: "warning",
        title: "Stock agotado",
        text: `Solo hay ${product.stock} unidades disponibles de "${product.name}".`,
        background: "#1a1a2e",
        color: "#eaeaea",
        confirmButtonColor: "#e94560",
      });
      return;
    }
    existing.qty += 1;
  } else {
    cart.push({ ...product, qty: 1 });
  }

  saveCart(cart);
  updateCartCount();

  // Notificación con SweetAlert2 (toast)
  Swal.fire({
    toast: true,
    position: "bottom-end",
    icon: "success",
    title: `"${product.name}" agregado al carrito`,
    showConfirmButton: false,
    timer: 1800,
    timerProgressBar: true,
    background: "#1a1a2e",
    color: "#eaeaea",
  });
}

// ---- Actualiza el contador de ítems en el header ----
function updateCartCount() {
  const cart = getCart();
  const total = cart.reduce((sum, item) => sum + item.qty, 0);
  const countEl = document.getElementById("cart-count");
  if (countEl) countEl.textContent = total;
}
