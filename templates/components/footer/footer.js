const actions = {
  "footer-button": (button) => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    window.alert("Scrolling to top.");
  }
};

document.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;

  const button = event.target.closest(".footer .footer-button[data-action]");
  if (!button) return;

  actions[button.dataset.action]?.(button);
});