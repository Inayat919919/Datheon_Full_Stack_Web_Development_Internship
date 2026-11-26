const API_URL = 'https://fakestoreapi.com/products';
const STORAGE_KEY = 'maison-market-cart-v1';
const TAX_RATE = 0.08;
const SHIPPING_COST = 6.95;
const FREE_SHIPPING_THRESHOLD = 75;

const state = {
  products: [],
  category: 'All',
  query: '',
  sort: 'featured',
  cart: loadCart(),
  previousFocus: null,
  toastTimer: null,
};

const el = {
  grid: document.querySelector('#product-grid'),
  results: document.querySelector('#results-count'),
  search: document.querySelector('#product-search'),
  sort: document.querySelector('#sort-products'),
  cartCount: document.querySelector('#cart-count'),
  cartOpen: document.querySelector('#cart-open'),
  cartDrawer: document.querySelector('#cart-drawer'),
  cartItems: document.querySelector('#cart-items'),
  cartFooter: document.querySelector('#cart-footer'),
  drawerCount: document.querySelector('#drawer-item-count'),
  shipping: document.querySelector('#shipping-progress'),
  drawerScrim: document.querySelector('#drawer-scrim'),
  modalScrim: document.querySelector('#modal-scrim'),
  checkoutModal: document.querySelector('#checkout-modal'),
  toast: document.querySelector('#toast'),
};

function loadCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    return Object.fromEntries(Object.entries(saved).filter(([, quantity]) => Number.isInteger(quantity) && quantity > 0));
  } catch {
    return {};
  }
}

function saveCart() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state.cart)); } catch { showToast('Your cart could not be saved on this device.'); }
}

function money(amount) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
}

function escapeHTML(value = '') {
  return String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

function slugCategory(category) {
  if (category === "men's clothing" || category === "women's clothing") return 'Clothing';
  if (category === 'jewelery' || category === 'jewelry') return 'Jewelry';
  return 'Electronics';
}

function categoryLabel(category) {
  if (category === 'jewelery' || category === 'jewelry') return 'Jewelry';
  if (category === "men's clothing") return "Men's clothing";
  if (category === "women's clothing") return "Women's clothing";
  if (category === 'electronics') return 'Electronics';
  return category;
}

function productBadge(product) {
  if (product.rating?.rate >= 4.5) return 'A customer favorite';
  if (product.rating?.count >= 300) return 'Loved by many';
  if (product.price < 20) return 'A little treat';
  return '';
}

async function fetchProducts() {
  el.grid.setAttribute('aria-busy', 'true');
  try {
    const response = await fetch(API_URL);
    if (!response.ok) throw new Error(`Catalog returned ${response.status}`);
    const products = await response.json();
    if (!Array.isArray(products)) throw new Error('Catalog data was not a list');
    state.products = products;
    const productIds = new Set(products.map((product) => String(product.id)));
    state.cart = Object.fromEntries(Object.entries(state.cart).filter(([id]) => productIds.has(id)));
    saveCart();
    renderProducts();
    updateCategoryCounts();
    renderCart();
  } catch {
    el.results.textContent = 'The collection is taking a little break.';
    el.grid.innerHTML = `<div class="state-card"><span class="state-icon" aria-hidden="true">❧</span><h3>We couldn’t load the collection</h3><p>Check your connection and give it another try.</p><button class="button button-dark" id="retry-products">Try again</button></div>`;
    document.querySelector('#retry-products').addEventListener('click', fetchProducts);
  } finally {
    el.grid.setAttribute('aria-busy', 'false');
  }
}

function visibleProducts() {
  let products = [...state.products];
  if (state.category !== 'All') products = products.filter((product) => slugCategory(product.category) === state.category);
  const query = state.query.trim().toLowerCase();
  if (query) products = products.filter((product) => `${product.title} ${product.category} ${product.description}`.toLowerCase().includes(query));
  if (state.sort === 'price-asc') products.sort((a, b) => a.price - b.price);
  if (state.sort === 'price-desc') products.sort((a, b) => b.price - a.price);
  if (state.sort === 'rating') products.sort((a, b) => (b.rating?.rate || 0) - (a.rating?.rate || 0));
  return products;
}

function renderProducts() {
  const products = visibleProducts();
  el.results.textContent = `${products.length} ${products.length === 1 ? 'good find' : 'good finds'}`;
  if (!products.length) {
    el.grid.innerHTML = `<div class="state-card"><span class="state-icon">⌕</span><h3>No finds just yet</h3><p>Try a different search or category and see what turns up.</p><button class="text-button" id="clear-filters">Clear filters <span aria-hidden="true">↗</span></button></div>`;
    document.querySelector('#clear-filters').addEventListener('click', () => {
      state.category = 'All'; state.query = ''; el.search.value = '';
      document.querySelectorAll('.filter-button').forEach((button) => button.classList.toggle('active', button.dataset.category === 'All'));
      renderProducts();
    });
    return;
  }
  el.grid.innerHTML = products.map((product, index) => {
    const badge = productBadge(product);
    const inCart = Number(state.cart[product.id] || 0);
    return `<article class="product-card" style="--card-index:${index % 8}">
      <div class="product-image-wrap">
        <span class="product-category">${escapeHTML(slugCategory(product.category))}</span>
        ${badge ? `<span class="product-badge">${escapeHTML(badge)}</span>` : ''}
        <img class="product-image" src="${escapeHTML(product.image)}" alt="${escapeHTML(product.title)}" loading="lazy" />
        <button class="quick-add" data-add="${product.id}" aria-label="Add ${escapeHTML(product.title)} to bag">${inCart ? `In your bag · ${inCart}` : 'Add to bag'} <span aria-hidden="true">+</span></button>
      </div>
      <div class="product-info"><div class="product-copy"><h3>${escapeHTML(product.title)}</h3><p>${escapeHTML(categoryLabel(product.category))}</p></div>
        <div class="product-price">${money(product.price)}</div></div>
      <div class="product-meta"><span class="rating"><span aria-hidden="true">★</span> ${Number(product.rating?.rate || 0).toFixed(1)} <span class="rating-count">(${Number(product.rating?.count || 0)})</span></span><span class="product-note">A good one</span></div>
    </article>`;
  }).join('');
  el.grid.querySelectorAll('[data-add]').forEach((button) => button.addEventListener('click', () => addToCart(Number(button.dataset.add))));
}

function updateCategoryCounts() {
  const counts = { All: state.products.length, Electronics: 0, Jewelry: 0, Clothing: 0 };
  state.products.forEach((product) => counts[slugCategory(product.category)]++);
  Object.entries(counts).forEach(([category, count]) => {
    const target = document.querySelector(`#count-${category}`);
    if (target) target.textContent = count;
  });
}

function cartEntries() {
  return Object.entries(state.cart).map(([id, quantity]) => ({ product: state.products.find((product) => product.id === Number(id)), quantity })).filter((entry) => entry.product);
}

function calculateTotal() {
  const subtotal = Math.round(cartEntries().reduce((sum, { product, quantity }) => sum + product.price * 100 * quantity, 0)) / 100;
  const shipping = subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_COST;
  const tax = Math.round(subtotal * TAX_RATE * 100) / 100;
  return { subtotal, shipping, tax, total: subtotal + shipping + tax };
}

function addToCart(productId) {
  if (!state.products.some((product) => product.id === productId)) return;
  state.cart[productId] = Number(state.cart[productId] || 0) + 1;
  saveCart(); renderCart(); renderProducts();
  const product = state.products.find((item) => item.id === productId);
  showToast(`${product.title} added to your bag`);
}

function removeFromCart(productId) {
  delete state.cart[productId];
  saveCart(); renderCart(); renderProducts();
}

function updateQuantity(productId, quantity) {
  if (quantity <= 0) { removeFromCart(productId); return; }
  state.cart[productId] = quantity;
  saveCart(); renderCart(); renderProducts();
}

function renderCart() {
  const count = Object.values(state.cart).reduce((sum, quantity) => sum + quantity, 0);
  el.cartCount.textContent = count;
  el.cartOpen.setAttribute('aria-label', `Open shopping bag, ${count} ${count === 1 ? 'item' : 'items'}`);
  el.drawerCount.textContent = `(${count})`;
  const entries = cartEntries();
  const { subtotal, shipping, tax, total } = calculateTotal();
  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  el.shipping.innerHTML = subtotal === 0
    ? `<p>Add a little something to unlock <strong>free shipping</strong> over ${money(FREE_SHIPPING_THRESHOLD)}.</p><div class="progress-track"><span style="width:0%"></span></div>`
    : `<p>${remaining > 0 ? `You’re ${money(remaining)} away from` : 'You unlocked'} <strong>free shipping</strong>${remaining > 0 ? '!' : ' ❧'}</p><div class="progress-track"><span style="width:${Math.min(100, subtotal / FREE_SHIPPING_THRESHOLD * 100)}%"></span></div>`;

  if (!entries.length) {
    el.cartItems.innerHTML = `<div class="empty-cart"><span class="empty-cart-art" aria-hidden="true">❧</span><h3>Room for a good find.</h3><p>Your bag is waiting for something lovely.</p><button class="button button-dark" id="keep-browsing">Keep browsing <span aria-hidden="true">↗</span></button></div>`;
    el.cartFooter.innerHTML = '';
    document.querySelector('#keep-browsing').addEventListener('click', closeCart);
    return;
  }

  el.cartItems.innerHTML = entries.map(({ product, quantity }) => `<article class="cart-item">
    <div class="cart-thumb"><img src="${escapeHTML(product.image)}" alt="" loading="lazy" /></div>
    <div class="cart-item-details"><span class="cart-item-category">${escapeHTML(slugCategory(product.category))}</span><h3>${escapeHTML(product.title)}</h3>
      <div class="cart-item-bottom"><div class="quantity-control" aria-label="Quantity for ${escapeHTML(product.title)}"><button data-quantity="${product.id}" data-delta="-1" aria-label="Decrease quantity">−</button><span>${quantity}</span><button data-quantity="${product.id}" data-delta="1" aria-label="Increase quantity">+</button></div><strong>${money(product.price * quantity)}</strong></div>
      <button class="remove-item" data-remove="${product.id}">Remove</button>
    </div>
  </article>`).join('');
  el.cartItems.querySelectorAll('[data-quantity]').forEach((button) => button.addEventListener('click', () => updateQuantity(Number(button.dataset.quantity), Number(state.cart[button.dataset.quantity]) + Number(button.dataset.delta))));
  el.cartItems.querySelectorAll('[data-remove]').forEach((button) => button.addEventListener('click', () => removeFromCart(Number(button.dataset.remove))));

  el.cartFooter.innerHTML = `<div class="cart-summary">
    <div><span>Subtotal</span><span>${money(subtotal)}</span></div>
    <div><span>Shipping</span><span>${shipping === 0 ? 'On us' : money(shipping)}</span></div>
    <div><span>Estimated tax <small>(8%)</small></span><span>${money(tax)}</span></div>
    <div class="summary-total"><span>Total</span><strong>${money(total)}</strong></div>
  </div><p class="checkout-note">Taxes are estimated. Final shipping is confirmed at checkout.</p><button class="button button-dark checkout-button" id="checkout-start">A little closer <span aria-hidden="true">↗</span></button><p class="secure-note">♡ &nbsp; A feel-good, no-pressure checkout</p>`;
  document.querySelector('#checkout-start').addEventListener('click', openCheckout);
}

function openCart() {
  state.previousFocus = document.activeElement;
  el.drawerScrim.hidden = false;
  el.cartDrawer.removeAttribute('inert');
  el.cartDrawer.setAttribute('aria-hidden', 'false');
  document.body.classList.add('drawer-open');
  document.querySelector('#cart-close').focus();
}

function closeCart() {
  el.drawerScrim.hidden = true;
  el.cartDrawer.setAttribute('inert', '');
  el.cartDrawer.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('drawer-open');
  if (state.previousFocus?.isConnected) state.previousFocus.focus();
}

function openCheckout() {
  const totals = calculateTotal();
  el.checkoutModal.innerHTML = `<button class="close-button modal-close" id="checkout-close" aria-label="Close checkout">×</button>
    <p class="eyebrow">JUST ONE MORE LITTLE THING</p><h2 id="checkout-title">Make it yours<span>.</span></h2><p class="modal-intro">This is a demo checkout, so no payment details are needed.</p>
    <form id="checkout-form" class="checkout-form"><label>Your name<input name="name" autocomplete="name" placeholder="Alex Morgan" required maxlength="80" /></label><label>Email address<input name="email" type="email" autocomplete="email" placeholder="alex@example.com" required maxlength="120" /></label>
      <div class="checkout-total"><span>Order total</span><strong>${money(totals.total)}</strong></div><button class="button button-dark" type="submit">Place demo order <span aria-hidden="true">↗</span></button><p class="demo-note">Demo only · no payment is processed</p></form>`;
  el.modalScrim.hidden = false;
  document.querySelector('#checkout-close').addEventListener('click', closeCheckout);
  el.modalScrim.addEventListener('click', handleModalBackdrop);
  document.querySelector('#checkout-form').addEventListener('submit', submitCheckout);
  document.querySelector('#checkout-form input').focus();
}

function handleModalBackdrop(event) { if (event.target === el.modalScrim) closeCheckout(); }

function closeCheckout() {
  el.modalScrim.hidden = true;
  el.modalScrim.removeEventListener('click', handleModalBackdrop);
}

function submitCheckout(event) {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const firstName = String(form.get('name')).trim().split(/\s+/)[0] || 'friend';
  const orderNumber = Math.random().toString(36).slice(2, 8).toUpperCase();
  el.checkoutModal.innerHTML = `<div class="confirmation-mark" aria-hidden="true">❧</div><p class="eyebrow">A LITTLE JOY IS ON ITS WAY</p><h2 id="checkout-title">It’s a good day, ${escapeHTML(firstName)}.</h2><p class="modal-intro">Your demo order <strong>#${orderNumber}</strong> is all wrapped up. Thanks for finding something good with us.</p><button class="button button-dark" id="done-shopping">Back to the good stuff <span aria-hidden="true">↗</span></button>`;
  state.cart = {};
  saveCart(); renderCart(); renderProducts();
  document.querySelector('#done-shopping').addEventListener('click', () => { closeCheckout(); closeCart(); });
  document.querySelector('#done-shopping').focus();
}

function showToast(message) {
  el.toast.textContent = message;
  el.toast.classList.add('visible');
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => el.toast.classList.remove('visible'), 2600);
}

document.querySelectorAll('.filter-button').forEach((button) => button.addEventListener('click', () => {
  state.category = button.dataset.category;
  document.querySelectorAll('.filter-button').forEach((item) => item.classList.toggle('active', item === button));
  renderProducts();
}));

document.querySelectorAll('[data-nav-category]').forEach((link) => link.addEventListener('click', () => {
  state.category = link.dataset.navCategory;
  document.querySelectorAll('.filter-button').forEach((button) => button.classList.toggle('active', button.dataset.category === state.category));
  renderProducts();
}));

el.search.addEventListener('input', () => { state.query = el.search.value; renderProducts(); });
el.sort.addEventListener('change', () => { state.sort = el.sort.value; renderProducts(); });
document.querySelector('#search-toggle').addEventListener('click', () => { document.querySelector('#shop').scrollIntoView({ behavior: 'smooth' }); el.search.focus({ preventScroll: true }); });
el.cartOpen.addEventListener('click', openCart);
document.querySelector('#cart-close').addEventListener('click', closeCart);
el.drawerScrim.addEventListener('click', closeCart);
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    if (!el.modalScrim.hidden) closeCheckout();
    else if (!el.drawerScrim.hidden) closeCart();
  }
  if (event.key === 'Tab' && !el.modalScrim.hidden) {
    const controls = [...el.checkoutModal.querySelectorAll('button, input')].filter((item) => !item.disabled);
    const first = controls[0]; const last = controls.at(-1);
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  }
  if (event.key === 'Tab' && el.modalScrim.hidden && !el.drawerScrim.hidden) {
    const controls = [...el.cartDrawer.querySelectorAll('button:not([disabled]), a[href], input:not([disabled])')].filter((item) => item.getClientRects().length);
    const first = controls[0]; const last = controls.at(-1);
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  }
});

renderCart();
fetchProducts();
