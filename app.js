const API_BASE = "https://fakestoreapi.com/products";

const state = {
  products: [],
  filteredProducts: [],
  categories: [],
  activeCategory: "all",
  cart: [],
  trending: [],
  modalProduct: null,
};

// DOM references
const elements = {
  productGrid: document.getElementById("product-grid"),
  trendingGrid: document.getElementById("trending-grid"),
  categoryBar: document.getElementById("category-bar"),
  loader: document.getElementById("loader"),
  productCountLabel: document.getElementById("product-count-label"),
  viewTrendingBtn: document.getElementById("view-trending-btn"),
  navLinks: document.querySelector(".nav-links"),
  navToggle: document.getElementById("nav-toggle"),
  cartBtn: document.getElementById("cart-btn"),
  cartCount: document.getElementById("cart-count"),
  cartDrawer: document.getElementById("cart-drawer"),
  cartOverlay: document.getElementById("cart-overlay"),
  cartClose: document.getElementById("cart-close"),
  cartItems: document.getElementById("cart-items"),
  cartTotal: document.getElementById("cart-total"),
  // Modal
  modalBackdrop: document.getElementById("modal-backdrop"),
  modalClose: document.getElementById("modal-close"),
  modalImage: document.getElementById("modal-image"),
  modalTitle: document.getElementById("modal-title"),
  modalCategory: document.getElementById("modal-category"),
  modalDescription: document.getElementById("modal-description"),
  modalPrice: document.getElementById("modal-price"),
  modalRating: document.getElementById("modal-rating"),
  modalAddToCart: document.getElementById("modal-add-to-cart"),
  modalBuyNow: document.getElementById("modal-buy-now"),
};

// Helpers

const formatCurrency = (value) => `$${value.toFixed(2)}`;

const createRatingMarkup = (rating) => {
  const value = rating?.rate ?? 0;
  const count = rating?.count ?? 0;
  return `
    <div class="rating" aria-label="Rated ${value.toFixed(1)} out of 5">
      ★ <span>${value.toFixed(1)} (${count})</span>
    </div>
  `;
};

const truncate = (text, max = 52) =>
  text.length > max ? `${text.slice(0, max - 1)}…` : text;

const toggleLoader = (show) => {
  if (!elements.loader) return;
  elements.loader.style.display = show ? "flex" : "none";
};

// Fetching

async function fetchJSON(url) {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to fetch: ${res.status}`);
  }
  return res.json();
}

async function loadInitialData() {
  try {
    toggleLoader(true);
    const [products, categories] = await Promise.all([
      fetchJSON(API_BASE),
      fetchJSON(`${API_BASE}/categories`),
    ]);

    state.products = products;
    state.filteredProducts = products;
    state.categories = categories;
    state.trending = [...products]
      .sort((a, b) => b.rating.rate - a.rating.rate)
      .slice(0, 3);

    renderCategories();
    renderProducts();
    renderTrending();
  } catch (error) {
    console.error(error);
    if (elements.productGrid) {
      elements.productGrid.innerHTML =
        '<p style="color:#fecaca;font-size:0.9rem;">Could not load products. Please try again.</p>';
    }
  } finally {
    toggleLoader(false);
  }
}

async function loadProductsByCategory(category) {
  if (category === "all") {
    state.filteredProducts = state.products;
    renderProducts();
    return;
  }
  try {
    toggleLoader(true);
    const data = await fetchJSON(`${API_BASE}/category/${encodeURIComponent(category)}`);
    state.filteredProducts = data;
    renderProducts();
  } catch (error) {
    console.error(error);
  } finally {
    toggleLoader(false);
  }
}

// Rendering

function renderCategories() {
  if (!elements.categoryBar) return;
  const baseBtn = (value, label, isActive = false) => `
    <button
      class="category-btn ${isActive ? "active" : ""}"
      data-category="${value}"
      type="button"
    >
      ${label}
    </button>
  `;

  const categoryButtons = [
    baseBtn("all", "All", state.activeCategory === "all"),
    ...state.categories.map((c) =>
      baseBtn(c, c.charAt(0).toUpperCase() + c.slice(1), state.activeCategory === c)
    ),
  ];

  elements.categoryBar.innerHTML = categoryButtons.join("");
}

function renderProducts() {
  if (!elements.productGrid) return;

  const items = state.filteredProducts;
  if (elements.productCountLabel) {
    elements.productCountLabel.textContent = `${items.length} product${
      items.length !== 1 ? "s" : ""
    } found`;
  }

  if (!items.length) {
    elements.productGrid.innerHTML =
      '<p style="color:#9ca3af;font-size:0.9rem;">No products found for this category.</p>';
    return;
  }

  const markup = items
    .map(
      (product) => `
        <article class="product-card" data-id="${product.id}">
          <div class="product-image-wrapper">
            <span class="badge product-category">
              ${product.category}
            </span>
            <img src="${product.image}" alt="${product.title}" loading="lazy" />
          </div>
          <div class="product-body">
            <h3 class="product-title">${truncate(product.title, 60)}</h3>
            <p class="product-description">${product.description}</p>
            <div class="product-meta">
              <span class="product-price">${formatCurrency(product.price)}</span>
              ${createRatingMarkup(product.rating)}
            </div>
            <div class="product-actions">
              <button class="btn btn-details" data-role="details" type="button">
                Details
              </button>
              <button class="btn btn-add" data-role="add-to-cart" type="button">
                Add to Cart
              </button>
            </div>
          </div>
        </article>
      `
    )
    .join("");

  elements.productGrid.innerHTML = markup;
}

function renderTrending() {
  if (!elements.trendingGrid) return;

  const markup = state.trending
    .map(
      (product) => `
      <article class="trending-card">
        <img src="${product.image}" alt="${product.title}" loading="lazy" />
        <div class="trending-info">
          <span class="badge">${product.category}</span>
          <h4>${truncate(product.title, 55)}</h4>
          <p>${truncate(product.description, 90)}</p>
          <div style="display:flex;justify-content:space-between;align-items:center;font-size:0.8rem;margin-top:0.35rem;">
            <span>${formatCurrency(product.price)}</span>
            ${createRatingMarkup(product.rating)}
          </div>
        </div>
      </article>
    `
    )
    .join("");
  elements.trendingGrid.innerHTML = markup;
}

// Modal

function openModal(product) {
  state.modalProduct = product;
  elements.modalImage.src = product.image;
  elements.modalImage.alt = product.title;
  elements.modalTitle.textContent = product.title;
  elements.modalCategory.textContent = product.category;
  elements.modalDescription.textContent = product.description;
  elements.modalPrice.textContent = formatCurrency(product.price);
  elements.modalRating.innerHTML = createRatingMarkup(product.rating);
  elements.modalBackdrop.classList.add("active");
}

function closeModal() {
  state.modalProduct = null;
  elements.modalBackdrop.classList.remove("active");
}

// Cart

function persistCart() {
  try {
    localStorage.setItem("swiftcart:cart", JSON.stringify(state.cart));
  } catch (e) {
    // ignore storage issues
  }
}

function restoreCart() {
  try {
    const raw = localStorage.getItem("swiftcart:cart");
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      state.cart = parsed;
      updateCartUI();
    }
  } catch {
    // ignore
  }
}

function addToCart(product) {
  const existing = state.cart.find((item) => item.id === product.id);
  if (existing) {
    existing.quantity += 1;
  } else {
    state.cart.push({
      id: product.id,
      title: product.title,
      price: product.price,
      image: product.image,
      quantity: 1,
    });
  }
  updateCartUI();
  persistCart();
}

function removeFromCart(id) {
  state.cart = state.cart.filter((item) => item.id !== id);
  updateCartUI();
  persistCart();
}

function updateCartUI() {
  const count = state.cart.reduce((sum, item) => sum + item.quantity, 0);
  elements.cartCount.textContent = count;

  if (!state.cart.length) {
    elements.cartItems.innerHTML =
      '<p class="cart-empty">Your cart is empty. Start adding some favourites!</p>';
    elements.cartTotal.textContent = "$0.00";
    return;
  }

  const markup = state.cart
    .map(
      (item) => `
      <div class="cart-item">
        <img src="${item.image}" alt="${item.title}" />
        <div>
          <p class="cart-item-title">${truncate(item.title, 55)}</p>
          <p class="cart-item-meta">
            ${item.quantity} × ${formatCurrency(item.price)} =
            <strong>${formatCurrency(item.quantity * item.price)}</strong>
          </p>
        </div>
        <button
          class="cart-item-remove"
          data-remove-id="${item.id}"
          type="button"
          aria-label="Remove ${item.title} from cart"
        >
          ×
        </button>
      </div>
    `
    )
    .join("");

  elements.cartItems.innerHTML = markup;

  const total = state.cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  elements.cartTotal.textContent = formatCurrency(total);
}

function openCart() {
  elements.cartDrawer.classList.add("active");
  elements.cartOverlay.classList.add("active");
}

function closeCart() {
  elements.cartDrawer.classList.remove("active");
  elements.cartOverlay.classList.remove("active");
}

// Event binding

function handleCategoryClick(e) {
  const btn = e.target.closest(".category-btn");
  if (!btn) return;
  const category = btn.dataset.category;
  if (!category || category === state.activeCategory) return;
  state.activeCategory = category;
  document
    .querySelectorAll(".category-btn")
    .forEach((el) => el.classList.toggle("active", el.dataset.category === category));
  loadProductsByCategory(category);
}

function handleProductGridClick(e) {
  const detailsBtn = e.target.closest("[data-role='details']");
  const addBtn = e.target.closest("[data-role='add-to-cart']");
  if (!detailsBtn && !addBtn) return;

  const card = e.target.closest(".product-card");
  if (!card) return;
  const id = Number(card.dataset.id);
  const product =
    state.products.find((p) => p.id === id) ??
    state.filteredProducts.find((p) => p.id === id);
  if (!product) return;

  if (detailsBtn) {
    openModal(product);
  }
  if (addBtn) {
    addToCart(product);
  }
}

function handleCartItemsClick(e) {
  const btn = e.target.closest("[data-remove-id]");
  if (!btn) return;
  const id = Number(btn.dataset.removeId);
  removeFromCart(id);
}

function setupNavToggle() {
  if (!elements.navToggle) return;
  elements.navToggle.addEventListener("click", () => {
    elements.navLinks.classList.toggle("open");
  });

  elements.navLinks.addEventListener("click", (e) => {
    if (e.target.matches(".nav-link")) {
      elements.navLinks.classList.remove("open");
    }
  });
}

function setupModalEvents() {
  elements.modalClose.addEventListener("click", closeModal);
  elements.modalBackdrop.addEventListener("click", (e) => {
    if (e.target === elements.modalBackdrop) closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeModal();
      closeCart();
    }
  });

  elements.modalAddToCart.addEventListener("click", () => {
    if (!state.modalProduct) return;
    addToCart(state.modalProduct);
  });

  elements.modalBuyNow.addEventListener("click", () => {
    if (!state.modalProduct) return;
    addToCart(state.modalProduct);
    openCart();
  });
}

function setupCartEvents() {
  elements.cartBtn.addEventListener("click", openCart);
  elements.cartClose.addEventListener("click", closeCart);
  elements.cartOverlay.addEventListener("click", closeCart);
}

function setupHeroEvents() {
  if (!elements.viewTrendingBtn) return;
  elements.viewTrendingBtn.addEventListener("click", () => {
    const trendingSection = document.querySelector(".trending");
    if (trendingSection) {
      trendingSection.scrollIntoView({ behavior: "smooth" });
    }
  });
}

function setupCategoryEvents() {
  if (!elements.categoryBar) return;
  elements.categoryBar.addEventListener("click", handleCategoryClick);
}

function setupProductGridEvents() {
  if (!elements.productGrid) return;
  elements.productGrid.addEventListener("click", handleProductGridClick);
}

function setupCartItemsEvents() {
  if (!elements.cartItems) return;
  elements.cartItems.addEventListener("click", handleCartItemsClick);
}

function init() {
  setupNavToggle();
  setupHeroEvents();
  setupModalEvents();
  setupCartEvents();
  setupCategoryEvents();
  setupProductGridEvents();
  setupCartItemsEvents();
  restoreCart();
  loadInitialData();
}

document.addEventListener("DOMContentLoaded", init);

