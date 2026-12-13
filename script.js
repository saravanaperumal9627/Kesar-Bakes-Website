// Kesar Bakes interactions: mobile navigation, menu filters, cart and enquiry validation.
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

const navToggle = $('.nav-toggle');
const navLinks = $('.nav-links');
navToggle.addEventListener('click', () => {
  const expanded = navToggle.getAttribute('aria-expanded') === 'true';
  navToggle.setAttribute('aria-expanded', String(!expanded));
  navLinks.classList.toggle('open', !expanded);
});
$$('.nav-links a').forEach(link => link.addEventListener('click', () => {
  navToggle.setAttribute('aria-expanded', 'false');
  navLinks.classList.remove('open');
}));

let activeFilter = 'all';
const searchInput = $('#menu-search');
function filterMenu() {
  const query = searchInput.value.trim().toLowerCase();
  let visible = 0;
  $$('.menu-card').forEach(card => {
    const matchesCategory = activeFilter === 'all' || card.dataset.category === activeFilter;
    const matchesSearch = card.dataset.name.includes(query);
    card.hidden = !(matchesCategory && matchesSearch);
    if (!card.hidden) visible++;
  });
  $('#no-results').hidden = visible !== 0;
}
$$('.filter-btn').forEach(button => button.addEventListener('click', () => {
  activeFilter = button.dataset.filter;
  $$('.filter-btn').forEach(item => {
    const selected = item === button;
    item.classList.toggle('active', selected);
    item.setAttribute('aria-pressed', String(selected));
  });
  filterMenu();
}));
searchInput.addEventListener('input', filterMenu);

const cart = new Map();
const formatINR = amount => new Intl.NumberFormat('en-IN', {style:'currency', currency:'INR', maximumFractionDigits:0}).format(amount);
const toast = $('#toast');
let toastTimer;
function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2300);
}
function renderCart() {
  const items = [...cart.values()];
  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  $('#cart-count').textContent = count;
  $('#cart-total').textContent = formatINR(total);
  $('#cart-items').innerHTML = '';
  if (!items.length) {
    $('#cart-items').innerHTML = '<p class="empty-cart">Your bag is waiting for something sweet. ♡</p>';
  } else {
    items.forEach(item => {
      const row = document.createElement('div');
      row.className = 'cart-item';
      const name = document.createElement('span');
      name.className = 'cart-item-name';
      name.textContent = item.name;
      const controls = document.createElement('div');
      controls.className = 'cart-item-controls';
      const minus = document.createElement('button');
      minus.type = 'button'; minus.textContent = '−'; minus.setAttribute('aria-label', `Remove one ${item.name}`);
      minus.addEventListener('click', () => changeQuantity(item.id, -1));
      const quantity = document.createElement('span'); quantity.textContent = item.quantity;
      const plus = document.createElement('button');
      plus.type = 'button'; plus.textContent = '+'; plus.setAttribute('aria-label', `Add one ${item.name}`);
      plus.addEventListener('click', () => changeQuantity(item.id, 1));
      controls.append(minus, quantity, plus);
      const price = document.createElement('span'); price.className = 'cart-item-price'; price.textContent = formatINR(item.price * item.quantity);
      row.append(name, controls, price);
      $('#cart-items').append(row);
    });
  }
  $('#delivery-note').textContent = total >= 800 ? 'Lovely! Your order qualifies for free delivery within 5 km.' : `Add ${formatINR(800-total)} more for free delivery within 5 km.`;
}
function changeQuantity(id, delta) {
  const item = cart.get(id);
  if (!item) return;
  item.quantity += delta;
  if (item.quantity <= 0) cart.delete(id);
  renderCart();
}
$$('.add-btn').forEach(button => button.addEventListener('click', () => {
  const {id, name, price} = button.dataset;
  if (cart.has(id)) cart.get(id).quantity++;
  else cart.set(id, {id, name, price:Number(price), quantity:1});
  renderCart();
  showToast(`${name} added to your bag`);
}));
renderCart();

$$('[data-copy]').forEach(button => button.addEventListener('click', async () => {
  const code = button.dataset.copy;
  try {
    await navigator.clipboard.writeText(code);
    showToast(`Code ${code} copied!`);
  } catch {
    showToast(`Use code ${code} at checkout.`);
  }
}));

const form = $('#enquiry-form');
const fields = {
  name: $('#customer-name'), phone: $('#customer-phone'),
  email: $('#customer-email'), product: $('#product-choice')
};
const errors = {
  name: $('#name-error'), phone: $('#phone-error'),
  email: $('#email-error'), product: $('#product-error')
};
function setError(key, message) {
  errors[key].textContent = message;
  fields[key].setAttribute('aria-invalid', message ? 'true' : 'false');
}
form.addEventListener('submit', event => {
  event.preventDefault();
  Object.keys(errors).forEach(key => setError(key, ''));
  $('#consent-error').textContent = '';
  let valid = true;
  if (fields.name.value.trim().length < 2) { setError('name', 'Please enter at least 2 characters.'); valid = false; }
  if (!/^[6-9]\d{9}$/.test(fields.phone.value.trim())) { setError('phone', 'Enter a valid 10-digit Indian mobile number.'); valid = false; }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email.value.trim())) { setError('email', 'Enter a valid email address, such as name@example.com.'); valid = false; }
  if (!fields.product.value) { setError('product', 'Please choose a treat so we know what you need.'); valid = false; }
  if (!$('#consent').checked) { $('#consent-error').textContent = 'Please agree to be contacted about this enquiry.'; valid = false; }
  if (!valid) {
    const firstInvalid = form.querySelector('[aria-invalid="true"], #consent:not(:checked)');
    if (firstInvalid) firstInvalid.focus();
    $('#form-status').textContent = 'Please check the highlighted fields and try again.';
    $('#form-status').style.color = '#a33c2c';
    return;
  }
  const date = $('#event-date').value ? `\nNeeded by: ${$('#event-date').value}` : '';
  const message = $('#customer-message').value.trim() ? `\nDetails: ${$('#customer-message').value.trim()}` : '';
  const cartText = [...cart.values()].map(item => `${item.name} x ${item.quantity}`).join(', ');
  const summary = `Enquiry preview for ${fields.name.value.trim()}:\n${fields.product.value}${date}${message}${cartText ? `\nBag: ${cartText}` : ''}`;
  $('#form-status').textContent = 'Thanks! Your enquiry details have been checked. This demo does not send or store your information.';
  $('#form-status').style.color = 'var(--leaf)';
  showToast('Enquiry details validated successfully');
  console.info(summary); // Demo only: no personal details are sent to a server.
  form.reset();
  Object.values(fields).forEach(field => field.removeAttribute('aria-invalid'));
});
Object.values(fields).forEach(field => field.addEventListener('input', () => {
  const key = Object.keys(fields).find(name => fields[name] === field);
  if (errors[key].textContent) setError(key, '');
}));
$('#year').textContent = new Date().getFullYear();
