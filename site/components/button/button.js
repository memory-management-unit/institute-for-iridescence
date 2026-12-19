const actions = {
  "button": (button) => {
	
    window.alert("Button is working.");
  },
};

document.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;

  const button = event.target.closest("button.button[data-action]");
  if (!button) return;

  actions[button.dataset.action]?.(button);
});