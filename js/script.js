(() => {
  'use strict';

  /* ---------------- Footer year ---------------- */
  document.getElementById('year').textContent = new Date().getFullYear();

  /* ---------------- Elements ---------------- */
  const BASE_PRICE = 14999;

  function money(n) {
    return '₹' + n.toLocaleString('en-IN');
  }

  const galleryMain   = document.getElementById('galleryMain');
  const thumbs         = document.querySelectorAll('.thumb');
  const views           = document.querySelectorAll('.product-view');

  const colorSwatches   = document.querySelectorAll('.swatch');
  const colorValueEl    = document.getElementById('colorValue');

  const bundleInputs    = document.querySelectorAll('input[name="bundle"]');

  const qtyInput         = document.getElementById('qtyInput');
  const qtyMinus         = document.getElementById('qtyMinus');
  const qtyPlus           = document.getElementById('qtyPlus');

  const addToCartBtn     = document.getElementById('addToCartBtn');
  const addToCartPrice   = document.getElementById('addToCartPrice');
  const buyNowBtn         = document.getElementById('buyNowBtn');

  const cartToggle       = document.getElementById('cartToggle');
  const cartClose         = document.getElementById('cartClose');
  const cartDrawer       = document.getElementById('cartDrawer');
  const drawerBackdrop   = document.getElementById('drawerBackdrop');
  const cartItemsEl       = document.getElementById('cartItems');
  const cartEmptyEl       = document.getElementById('cartEmpty');
  const cartFooterEl     = document.getElementById('cartFooter');
  const cartSubtotalEl   = document.getElementById('cartSubtotal');
  const cartCountEl       = document.getElementById('cartCount');
  const checkoutBtn       = document.getElementById('checkoutBtn');
  const cartContinueBtn   = document.getElementById('cartContinue');
  const cartEmptyContinueBtn = document.getElementById('cartEmptyContinue');

  const toastEl           = document.getElementById('toast');

  const relatedAddButtons = document.querySelectorAll('.related-add');

  /* ---------------- State ---------------- */
  let selectedColor  = 'graphite';
  let selectedColorLabel = 'Graphite';
  let selectedBundle = 0;

  // Cart lives in memory for this page visit (resets on reload).
  let cart = [];

  /* ---------------- Gallery ---------------- */
  thumbs.forEach(btn => {
    btn.addEventListener('click', () => {
      const view = btn.dataset.view;

      thumbs.forEach(t => { t.classList.remove('is-active'); t.setAttribute('aria-selected', 'false'); });
      btn.classList.add('is-active');
      btn.setAttribute('aria-selected', 'true');

      views.forEach(v => v.classList.toggle('is-active', v.dataset.view === view));
    });
  });

  /* ---------------- Color swatches ---------------- */
  colorSwatches.forEach(swatch => {
    swatch.addEventListener('click', () => {
      colorSwatches.forEach(s => { s.classList.remove('is-active'); s.setAttribute('aria-pressed', 'false'); });
      swatch.classList.add('is-active');
      swatch.setAttribute('aria-pressed', 'true');

      selectedColor = swatch.dataset.color;
      selectedColorLabel = swatch.dataset.label;

      galleryMain.dataset.color = selectedColor;
      colorValueEl.textContent = selectedColorLabel;
    });
  });

  /* ---------------- Bundle options ---------------- */
  bundleInputs.forEach(input => {
    input.addEventListener('change', () => {
      selectedBundle = Number(input.value);
      document.querySelectorAll('.bundle-option').forEach(label => {
        label.classList.toggle('is-active', label.contains(input) && input.checked);
      });
      updatePriceDisplays();
    });
  });

  /* ---------------- Quantity ---------------- */
  function clampQty(value) {
    let n = parseInt(value, 10);
    if (isNaN(n)) n = 1;
    return Math.min(10, Math.max(1, n));
  }

  qtyMinus.addEventListener('click', () => {
    qtyInput.value = clampQty(Number(qtyInput.value) - 1);
    updatePriceDisplays();
  });
  qtyPlus.addEventListener('click', () => {
    qtyInput.value = clampQty(Number(qtyInput.value) + 1);
    updatePriceDisplays();
  });
  qtyInput.addEventListener('change', () => {
    qtyInput.value = clampQty(qtyInput.value);
    updatePriceDisplays();
  });

  /* ---------------- Price display ---------------- */
  function currentUnitPrice() {
    return BASE_PRICE + selectedBundle;
  }

  function updatePriceDisplays() {
    const qty = clampQty(qtyInput.value);
    const total = currentUnitPrice() * qty;
    addToCartPrice.textContent = money(total);
  }

  updatePriceDisplays();

  /* ---------------- Add to cart ---------------- */
  function addHeadphonesToCart() {
    const qty = clampQty(qtyInput.value);
    const bundleLabel = document.querySelector('input[name="bundle"]:checked')
      .closest('.bundle-option').querySelector('.bundle-name').textContent.trim();

    const id = `wavelength-one__${selectedColor}__${selectedBundle}`;

    const existing = cart.find(item => item.id === id);
    if (existing) {
      existing.qty = Math.min(10, existing.qty + qty);
    } else {
      cart.push({
        id,
        name: 'Wavelength One',
        variant: `${selectedColorLabel} · ${bundleLabel}`,
        color: selectedColor,
        unitPrice: currentUnitPrice(),
        qty
      });
    }

    renderCart();
    showToast(`Added ${qty} × Wavelength One (${selectedColorLabel}) to cart`);
  }

  addToCartBtn.addEventListener('click', addHeadphonesToCart);

  buyNowBtn.addEventListener('click', () => {
    addHeadphonesToCart();
    openCart();
  });

  relatedAddButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const name = btn.dataset.name;
      const price = Number(btn.dataset.price);
      const id = `related__${name.toLowerCase().replace(/\s+/g, '-')}`;

      const existing = cart.find(item => item.id === id);
      if (existing) {
        existing.qty = Math.min(10, existing.qty + 1);
      } else {
        cart.push({ id, name, variant: 'Standard', color: 'sand', unitPrice: price, qty: 1 });
      }

      renderCart();
      showToast(`Added ${name} to cart`);
    });
  });

  /* ---------------- Cart rendering ---------------- */
  const cartThumbSvg = `<svg viewBox="0 0 100 100"><ellipse cx="26" cy="56" rx="14" ry="18" fill="currentColor"/><ellipse cx="74" cy="56" rx="14" ry="18" fill="currentColor"/><path d="M22 44 A28 28 0 0 1 78 44" fill="none" stroke="currentColor" stroke-width="5"/></svg>`;

  const colorHex = { graphite: '#3A3D42', sand: '#C9AE85', sage: '#7E9179' };

  function renderCart() {
    cartItemsEl.innerHTML = '';

    if (cart.length === 0) {
      cartEmptyEl.hidden = false;
      cartEmptyEl.style.display = 'flex';
      cartFooterEl.hidden = true;
      cartCountEl.hidden = true;
      cartCountEl.textContent = '0';
      return;
    }

    cartEmptyEl.hidden = true;
    cartEmptyEl.style.display = 'none';
    cartFooterEl.hidden = false;

    let subtotal = 0;
    let totalQty = 0;

    cart.forEach(item => {
      subtotal += item.unitPrice * item.qty;
      totalQty += item.qty;

      const row = document.createElement('div');
      row.className = 'cart-item';
      row.innerHTML = `
        <div class="cart-item-thumb" style="--thumb-color:${colorHex[item.color] || 'var(--pine)'}">${cartThumbSvg}</div>
        <div>
          <p class="cart-item-name">${item.name}</p>
          <p class="cart-item-variant">${item.variant}</p>
          <div class="cart-item-controls">
            <div class="cart-item-qty">
              <button type="button" data-action="dec" aria-label="Decrease quantity">−</button>
              <span>${item.qty}</span>
              <button type="button" data-action="inc" aria-label="Increase quantity">+</button>
            </div>
            <button type="button" class="cart-item-remove" data-action="remove">Remove</button>
          </div>
        </div>
        <div class="cart-item-price">${money(item.unitPrice * item.qty)}</div>
      `;

      row.querySelector('[data-action="dec"]').addEventListener('click', () => changeQty(item.id, -1));
      row.querySelector('[data-action="inc"]').addEventListener('click', () => changeQty(item.id, 1));
      row.querySelector('[data-action="remove"]').addEventListener('click', () => removeItem(item.id));

      cartItemsEl.appendChild(row);
    });

    cartSubtotalEl.textContent = money(subtotal);
    cartCountEl.hidden = false;
    cartCountEl.textContent = totalQty;
  }

  function changeQty(id, delta) {
    const item = cart.find(i => i.id === id);
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) {
      cart = cart.filter(i => i.id !== id);
    }
    renderCart();
  }

  function removeItem(id) {
    cart = cart.filter(i => i.id !== id);
    renderCart();
  }

  renderCart();

  /* ---------------- Cart drawer open/close ---------------- */
  function openCart() {
    cartDrawer.classList.add('is-open');
    drawerBackdrop.classList.add('is-open');
    cartDrawer.setAttribute('aria-hidden', 'false');
    cartToggle.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
    cartClose.focus();
  }

  function closeCart() {
    cartDrawer.classList.remove('is-open');
    drawerBackdrop.classList.remove('is-open');
    cartDrawer.setAttribute('aria-hidden', 'true');
    cartToggle.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
    cartToggle.focus();
  }

  cartToggle.addEventListener('click', openCart);
  cartClose.addEventListener('click', closeCart);
  drawerBackdrop.addEventListener('click', closeCart);
  cartContinueBtn.addEventListener('click', closeCart);
  cartEmptyContinueBtn.addEventListener('click', closeCart);

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && cartDrawer.classList.contains('is-open')) closeCart();
  });

  checkoutBtn.addEventListener('click', () => {
    showToast('This is a demo store — checkout isn\u2019t connected to real payment.');
  });

  /* ---------------- Toast ---------------- */
  let toastTimer;
  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), 2600);
  }

})();
