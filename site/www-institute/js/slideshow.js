
document.querySelector('.start').addEventListener('click', () => {
  window.location.href = 'home.html';
});


document.querySelectorAll('.slideshow').forEach(show => {
    const slides = show.querySelectorAll('.slide');
    const counter = show.querySelector('.counter');
    let current = 0;
    let timer;

    function go(index) {
        current = (index + slides.length) % slides.length;  // wraps around
        slides.forEach((slide, i) => slide.classList.toggle('active', i === current));
        counter.textContent = `${current + 1} / ${slides.length}`;

        clearTimeout(timer);  // a click restarts the countdown
        timer = setTimeout(() => go(current + 1), 8000);
    }

    show.querySelectorAll('[data-step]').forEach(button => {
        button.addEventListener('click', () => go(current + Number(button.dataset.step)));
    });

    go(0);

    const lcd = document.querySelector('.lcd-page');

window.addEventListener('pointermove', (e) => {
    const rect = lcd.getBoundingClientRect();
    lcd.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    lcd.style.setProperty('--my', `${e.clientY - rect.top}px`);
});
});
