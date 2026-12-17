async function initApp() {
  const languages = document.querySelector(".language-switcher");
  if (languages) document.querySelector(".cart-header")?.after(languages.cloneNode(true));
  cachedProducts = await getProducts();
  applyTranslations();
  renderCatalog(cachedProducts);
  renderCart();
  renderYoutubePreview();
  await renderSocialLinks();

  document.querySelectorAll("[data-lang]").forEach((button) => {
    button.addEventListener("click", (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      setLanguage(button.dataset.lang);
    });
  });

  document.querySelectorAll("[data-filter]").forEach((button) => {
    button.addEventListener("click", () => {
      activeFilter = button.dataset.filter;
      document.querySelectorAll("[data-filter]").forEach((item) => item.classList.toggle("active", item === button));
      renderCatalog(cachedProducts);
    });
  });

  document.querySelectorAll("[data-catalog-section]").forEach((button) => {
    button.addEventListener("click", () => {
      activeCatalogSection = button.dataset.catalogSection;
      document.querySelectorAll("[data-catalog-section]").forEach((item) => item.classList.toggle("active", item === button));
      renderCatalog(cachedProducts);
    });
  });

  document.addEventListener("click", (event) => {
    const addButton = event.target.closest("[data-add-cart]");
    if (addButton) addToCart(addButton.dataset.addCart);

    const removeButton = event.target.closest("[data-cart-remove]");
    if (removeButton) removeFromCart(removeButton.dataset.cartRemove);
  });

  document.addEventListener("change", (event) => {
    const input = event.target.closest("[data-cart-qty]");
    if (input) updateCartQuantity(input.dataset.cartQty, input.value);
  });

  document.querySelector("[data-cart-open]")?.addEventListener("click", () => {
    document.querySelector(".site-toast")?.classList.remove("show");
    document.querySelector(".cart-panel").scrollTop = 0;
    document.querySelector("[data-cart-drawer]")?.classList.add("open");
    document.querySelector("[data-cart-close]").focus({ preventScroll: true });
  });

  document.querySelector("[data-cart-close]")?.addEventListener("click", () => {
    document.querySelector("[data-cart-drawer]")?.classList.remove("open");
    document.querySelector("[data-cart-open]").focus({ preventScroll: true });
  });

  document.querySelector("[data-cart-clear]")?.addEventListener("click", clearCart);
  document.querySelector("[data-cart-request]")?.addEventListener("click", () => {
    document.querySelector("[data-cart-drawer]")?.classList.remove("open");
    document.querySelector("#contacts")?.scrollIntoView({ behavior: "smooth" });
  });
  document.querySelector("[data-youtube-open]")?.addEventListener("click", openYoutubeChannel);
  document.querySelector("[data-order-modal-ok]")?.addEventListener("click", closeOrderSuccess);

  document.querySelector("[data-order-form]")?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (form.dataset.submitting === "true") return;

    const submitButton = form.querySelector("[type='submit']");
    const formData = Object.fromEntries(new FormData(form).entries());
    form.dataset.submitting = "true";
    if (submitButton) submitButton.disabled = true;

    try {
      const items = getCart();
      const result = await sendOrder({ customer: formData, items, products: cachedProducts });
      if (result?.ok && result.leadId && !result.responseUnreadable && !result.sheetError) {
        window.dispatchEvent(new CustomEvent("cupge:lead", { detail: items }));
      }
      clearCart();
      form.reset();
      const message = getOrderSuccessMessage(result);
      showOrderSuccess(message);
    } catch (error) {
      console.error("CupGe order submit failed", error);
      if (getCart().length) {
        showCartToast(t("form.error"));
        return;
      }
      form.reset();
      showOrderSuccess(getOrderSuccessMessage({}));
    } finally {
      delete form.dataset.submitting;
      if (submitButton) submitButton.disabled = false;
    }
  });

  window.addEventListener("cupge:language-changed", () => {
    renderCatalog(cachedProducts);
    renderCart();
  });
}

initApp();

function showOrderSuccess(message) {
  const modal = document.querySelector("[data-order-modal]");
  const messageNode = document.querySelector("[data-order-modal-message]");
  const okButton = document.querySelector("[data-order-modal-ok]");
  if (!modal || !messageNode || !okButton) {
    showCartToast(message);
    return;
  }
  messageNode.textContent = message;
  modal.hidden = false;
  modal.classList.add("open");
  okButton.focus();
}

function getOrderSuccessMessage(result) {
  if (result.leadId) {
    return t("form.sent").replace("{id}", result.leadId);
  }

  return t("form.sentNoId");
}

function closeOrderSuccess() {
  const modal = document.querySelector("[data-order-modal]");
  if (!modal) return;
  modal.classList.remove("open");
  modal.hidden = true;
}
