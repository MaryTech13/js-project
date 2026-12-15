const productGrid = document.getElementById("productGrid");
const searchInput = document.getElementById("searchInput");
const money = amount => `$${amount.toFixed(2)}`;
let products = [];
let activeFilter = "all";
let toastTimer;
let cart = readStore("maison-sillage-cart", []);
let favorites = readStore("maison-sillage-favorites", []);

function currentUser() {
  try { return JSON.parse(sessionStorage.getItem("maison-sillage-user")); }
  catch { return null; }
}

function requireLogin() {
  window.location.href = "login.html?next=loggedin.html";
}

if (document.body.dataset.requiresAuth === "true" && !currentUser()) {
  requireLogin();
}

function readStore(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) || fallback; }
  catch { return fallback; }
}

function saveStore(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); }
  catch { showToast("Your browser could not save this change."); }
}

function renderProducts() {
  const query = searchInput.value.trim().toLowerCase();
  const visible = products.filter(product => {
    const matchesFamily = activeFilter === "all" || product.family === activeFilter;
    const matchesSearch = `${product.name} ${product.notes} ${product.family}`.toLowerCase().includes(query);
    return matchesFamily && matchesSearch;
  });

  productGrid.innerHTML = visible.length ? visible.map((product, index) => {
    const inCart = cart.some(item => item.id === product.id);
    const isFavorite = favorites.includes(product.id);
    return `<article class="product-card col-6 col-lg-3" style="animation-delay:${index * 45}ms">
      <div class="product-image"><img src="${product.image}" alt="${product.name} perfume" loading="lazy"><span class="product-label">${product.label}</span>
        <button class="favorite ${isFavorite ? "active" : ""}" type="button" data-favorite="${product.id}" aria-label="${isFavorite ? "Remove" : "Add"} ${product.name} ${isFavorite ? "from" : "to"} favorites" aria-pressed="${isFavorite}"><i class="icon ${isFavorite ? "icon-heart-filled" : "icon-heart"}"></i></button>
      </div>
      <div class="product-info"><div class="product-topline d-flex justify-content-between"><h3 class="product-name">${product.name}</h3><span class="price">${money(product.price)}</span></div>
        <p class="product-notes">${product.notes}</p>
        <button class="add-button ${inCart ? "added" : ""}" type="button" data-add="${product.id}"><span>${inCart ? "Added to your bag" : "Add to bag"}</span><i class="icon ${inCart ? "icon-check" : "icon-plus"}"></i></button>
      </div>
    </article>`;
  }).join("") : `<p class="no-results col-12">No scents found. Try another note.</p>`;
}

function updateCart() {
  const count = cart.reduce((total, item) => total + item.quantity, 0);
  document.getElementById("cartCount").textContent = count;
  document.getElementById("cartHeadingCount").textContent = `(${count})`;
  document.getElementById("cartSubtotal").textContent = money(cart.reduce((total, item) => total + item.price * item.quantity, 0));
  document.getElementById("cartItems").innerHTML = cart.length ? cart.map(item => `
    <div class="cart-row"><img src="${item.image}" alt="${item.name}" loading="lazy"><div><h3>${item.name}</h3><p>${money(item.price)}</p><div class="quantity d-flex align-items-center"><button type="button" data-quantity="-1" data-id="${item.id}" aria-label="Remove one ${item.name}">−</button><span>${item.quantity}</span><button type="button" data-quantity="1" data-id="${item.id}" aria-label="Add one ${item.name}">+</button></div></div><button class="remove-item" type="button" data-remove="${item.id}" aria-label="Remove ${item.name}"><i class="icon icon-trash-2"></i></button></div>`).join("") : `<p class="empty-cart">Your bag is waiting for a favorite.</p>`;
  saveStore("maison-sillage-cart", cart);
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2400);
}

function setCartOpen(open) {
  document.getElementById("cartPanel").classList.toggle("open", open);
  document.getElementById("cartPanel").setAttribute("aria-hidden", String(!open));
  document.getElementById("scrim").classList.toggle("open", open);
  document.body.style.overflow = open ? "hidden" : "";
  if (open) document.getElementById("cartClose").focus();
}

productGrid.addEventListener("click", event => {
  const favoriteButton = event.target.closest("[data-favorite]");
  const addButton = event.target.closest("[data-add]");
  if ((favoriteButton || addButton) && !currentUser()) {
    requireLogin();
    return;
  }
  if (favoriteButton) {
    const id = Number(favoriteButton.dataset.favorite);
    favorites = favorites.includes(id) ? favorites.filter(favorite => favorite !== id) : [...favorites, id];
    saveStore("maison-sillage-favorites", favorites);
    renderProducts();
    showToast(favorites.includes(id) ? "Saved to your favorites." : "Removed from your favorites.");
  }
  if (addButton) {
    const product = products.find(item => item.id === Number(addButton.dataset.add));
    const existing = cart.find(item => item.id === product.id);
    if (existing) existing.quantity += 1;
    else cart.push({ ...product, quantity: 1 });
    updateCart();
    renderProducts();
    showToast(`${product.name} added to your bag.`);
  }
});

document.getElementById("cartItems").addEventListener("click", event => {
  const quantityButton = event.target.closest("[data-quantity]");
  const removeButton = event.target.closest("[data-remove]");
  if (quantityButton) {
    const item = cart.find(entry => entry.id === Number(quantityButton.dataset.id));
    item.quantity += Number(quantityButton.dataset.quantity);
    if (item.quantity <= 0) cart = cart.filter(entry => entry.id !== item.id);
  }
  if (removeButton) cart = cart.filter(entry => entry.id !== Number(removeButton.dataset.remove));
  updateCart();
  renderProducts();
});

document.querySelectorAll("[data-filter]").forEach(button => button.addEventListener("click", () => {
  activeFilter = button.dataset.filter;
  document.querySelectorAll(".filter-button").forEach(filter => {
    const selected = filter === button;
    filter.classList.toggle("active", selected);
    filter.setAttribute("aria-pressed", String(selected));
  });
  renderProducts();
}));

document.querySelectorAll("[data-nav-filter]").forEach(link => link.addEventListener("click", () => {
  activeFilter = link.dataset.navFilter;
  document.querySelector(`[data-filter="${activeFilter}"]`).click();
}));

document.querySelectorAll("#mainNav a").forEach(link => link.addEventListener("click", () => {
  const menuToggle = document.getElementById("menuToggle");
  document.getElementById("mainNav").classList.remove("open");
  menuToggle.setAttribute("aria-expanded", "false");
  menuToggle.setAttribute("aria-label", "Open menu");
  menuToggle.innerHTML = '<i class="icon icon-menu"></i>';
}));

searchInput.addEventListener("input", renderProducts);
document.getElementById("searchFocus").addEventListener("click", () => {
  document.getElementById("collection").scrollIntoView({ behavior: "smooth" });
  setTimeout(() => searchInput.focus(), 350);
});
document.getElementById("cartOpen").addEventListener("click", () => {
  if (!currentUser()) {
    requireLogin();
    return;
  }
  setCartOpen(true);
});
document.getElementById("cartClose").addEventListener("click", () => setCartOpen(false));
document.getElementById("scrim").addEventListener("click", () => setCartOpen(false));
document.addEventListener("keydown", event => { if (event.key === "Escape") setCartOpen(false); });
document.getElementById("menuToggle").addEventListener("click", event => {
  const open = document.getElementById("mainNav").classList.toggle("open");
  event.currentTarget.setAttribute("aria-expanded", String(open));
  event.currentTarget.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  event.currentTarget.innerHTML = `<i class="icon ${open ? "icon-x" : "icon-menu"}"></i>`;
});
document.getElementById("newsletterForm").addEventListener("submit", event => {
  event.preventDefault();
  event.currentTarget.reset();
  showToast("You are on the list. Watch your inbox.");
});
document.getElementById("checkoutButton").addEventListener("click", () => {
  showToast(cart.length ? "Checkout is a demo for this storefront." : "Add a scent to your bag first.");
});

fetch("json/products.json")
  .then(response => {
    if (!response.ok) throw new Error("Could not load product data.");
    return response.json();
  })
  .then(data => {
    products = data;
    renderProducts();
    updateCart();
  })
  .catch(error => {
    productGrid.innerHTML = `<p class="no-results">${error.message} Start a local server to view the shop.</p>`;
    console.error(error);
  });
