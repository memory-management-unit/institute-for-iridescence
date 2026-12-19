const actions = {
  "btn-1": (button) => {
    // Define the first button's behavior here.
  },
  "btn-2": (button) => {
    // Define the second button's behavior here.
  },
  "btn-3": (button) => {
    // Define the third button's behavior here.
  },
};

document.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;

  const button = event.target.closest(".button-group button[data-action]");
  if (!button) return;

  actions[button.dataset.action]?.(button);
});