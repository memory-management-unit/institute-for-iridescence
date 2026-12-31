const actions = {
  "btn-1": (button) => {
    const isActive = document.body.classList.toggle("dark-mode");
    button.setAttribute("aria-pressed", String(isActive));
    window.alert("Button 1 JavaScript is working.");
  },
  "btn-2": (button) => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    window.alert("Button 2 JavaScript is working.");
  },
  "btn-3": (button) => {
    window.alert("Button 3 JavaScript is working.");
  },
};

document.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;

  const button = event.target.closest(".button-group button[data-action]");
  if (!button) return;

  actions[button.dataset.action]?.(button);
});