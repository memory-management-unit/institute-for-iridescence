const helpButton = document.querySelector('#help-button');
const helpPopup = document.querySelector('#help-popup');
const closeHelp = document.querySelector('#close-help');
const pageDim = document.querySelector('#page-dim');

helpButton.addEventListener('click', () => {
    const isOpen = helpPopup.classList.toggle('visible');

    pageDim.classList.toggle('active', isOpen);
});