const cartItemsElement = document.getElementById("bagItems");
const favoriteGrid = document.getElementById("favoriteGrid");
let products = [];
let cart = readStore("maison-sillage-cart", []);
let favorites = readStore("maison-sillage-favorites", []);
let toastTimer;
const money = amount => `$${amount.toFixed(2)}`;

function readStore(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) || fallback; }
  catch { return fallback; }
}

function saveStore(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2400);
}

function renderBag() {
  const count = cart.reduce((total, item) => total + item.quantity, 0);
  const subtotal = cart.reduce((total, item) => total + item.price * item.quantity, 0);
  document.getElementById("bagCount").textContent = `(${count})`;
  document.getElementById("bagSubtotal").textContent = money(subtotal);
  cartItemsElement.innerHTML = cart.length ? cart.map(item => `
    <article class="bag-row">
      <img src="${item.image}" alt="${item.name}" loading="lazy">
      <div><h3>${item.name}</h3><p>${item.notes}</p><div class="bag-row-actions d-flex align-items-center justify-content-between"><div class="bag-quantity d-flex align-items-center"><button type="button" data-change="-1" data-id="${item.id}" aria-label="Remove one ${item.name}">−</button><span>${item.quantity}</span><button type="button" data-change="1" data-id="${item.id}" aria-label="Add one ${item.name}">+</button></div><button class="bag-remove" type="button" data-remove="${item.id}">Remove</button></div></div>
      <span class="bag-row-price">${money(item.price * item.quantity)}</span>
    </article>`).join("") : `<p class="empty-state">Your bag is waiting for its first favorite.</p>`;
  saveStore("maison-sillage-cart", cart);
}

function renderFavorites() {
  const savedProducts = products.filter(product => favorites.includes(product.id));
  document.getElementById("favoriteCount").textContent = `(${savedProducts.length})`;
  favoriteGrid.innerHTML = savedProducts.length ? savedProducts.map(product => `
    <article class="favorite-card col-6 col-lg-3"><img src="${product.image}" alt="${product.name} perfume" loading="lazy"><h3>${product.name}</h3><p>${product.notes} · ${money(product.price)}</p><div class="favorite-card-actions d-flex align-items-center justify-content-between"><button type="button" data-favorite-add="${product.id}">Add to bag</button><button type="button" data-favorite-remove="${product.id}" aria-label="Remove ${product.name} from favorites"><i class="icon icon-heart-off"></i> Remove</button></div></article>`).join("") : `<p class="favorite-empty col-12">You have not saved a scent yet. Use the heart on any fragrance to keep it here.</p>`;
}

cartItemsElement.addEventListener("click", event => {
  const changeButton = event.target.closest("[data-change]");
  const removeButton = event.target.closest("[data-remove]");
  if (changeButton) {
    const item = cart.find(entry => entry.id === Number(changeButton.dataset.id));
    item.quantity += Number(changeButton.dataset.change);
    if (item.quantity <= 0) cart = cart.filter(entry => entry.id !== item.id);
  }
  if (removeButton) cart = cart.filter(entry => entry.id !== Number(removeButton.dataset.remove));
  renderBag();
});

favoriteGrid.addEventListener("click", event => {
  const removeButton = event.target.closest("[data-favorite-remove]");
  const addButton = event.target.closest("[data-favorite-add]");
  if (removeButton) {
    favorites = favorites.filter(id => id !== Number(removeButton.dataset.favoriteRemove));
    saveStore("maison-sillage-favorites", favorites);
    renderFavorites();
  }
  if (addButton) {
    const product = products.find(item => item.id === Number(addButton.dataset.favoriteAdd));
    const existing = cart.find(item => item.id === product.id);
    if (existing) existing.quantity += 1;
    else cart.push({ ...product, quantity: 1 });
    renderBag();
    showToast(`${product.name} added to your bag.`);
  }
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
    renderBag();
    renderFavorites();
  })
  .catch(error => {
    cartItemsElement.innerHTML = `<p class="empty-state">${error.message} Start a local server to view your bag.</p>`;
    console.error(error);
  });
