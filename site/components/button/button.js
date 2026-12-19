const actions = {
  "button": (button) => {
    const isActive = document.body.classList.toggle("dark-mode");
    button.setAttribute("aria-pressed", String(isActive));
    window.alert("Button 1 JavaScript is working.");
  },
};

document.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;

  const button = event.target.closest("button.button[data-action]");
  if (!button) return;

  actions[button.dataset.action]?.(button);
});