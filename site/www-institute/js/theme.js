// THEME BUTTONS

const themeButtons = document.querySelectorAll("[data-theme-option]");
const themeStatus = document.querySelector("#theme-status");
const colorValues = document.querySelectorAll("[data-color-value]");
function updateColorValues() {
	const styles = getComputedStyle(document.documentElement);
	colorValues.forEach((value) => {
		value.textContent = styles.getPropertyValue(value.dataset.colorValue).trim();
	});
}

themeButtons.forEach((button) => {
	button.addEventListener("click", () => {
		const theme = button.dataset.themeOption;
		document.documentElement.dataset.theme = theme;
		themeButtons.forEach((option) => {
			option.classList.toggle("is-active", option === button);
		});
		themeStatus.textContent = `Current theme: ${theme}`;
		updateColorValues();
	});
});

updateColorValues();

// Terminal Blockquote

document.querySelectorAll(".terminal-prompt").forEach((prompt) => {
	const output = prompt.nextElementSibling;
	if (!output || !output.classList.contains("terminal-output")) {
		return;
	}
	const fullText = output.textContent.trim();
	let timeoutId;
	output.textContent = "";
	const typeText = () => {
		window.clearTimeout(timeoutId);
		if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
			output.textContent = fullText;
			return;
		}
		output.textContent = "";
		let index = 0;
		const typeNextCharacter = () => {
			index += 1;
			output.textContent = fullText.slice(0, index);
			if (index < fullText.length) {
				timeoutId = window.setTimeout(typeNextCharacter, 35);
			}
		};
		typeNextCharacter();
	};
	prompt.addEventListener("mouseenter", typeText);
	prompt.addEventListener("focus", typeText);
});