// PAGE TRANSITION LOADER

const ENABLE_LOADER = false;

function loader() {
    const loaderElement = document.getElementById("loader");
    const main = document.getElementById("main");

    const gifDuration = 4000;
    const fadeDuration = 1000;

    // Reset states
    loaderElement.style.display = "none";
    loaderElement.classList.remove("fade-out");
    main.classList.remove("visible");

    // Loader disabled
    if (!ENABLE_LOADER) {
        main.classList.add("visible");
        return;
    }

    // Loader enabled
    loaderElement.style.display = "flex";

    setTimeout(() => {
        main.classList.add("visible");
    }, gifDuration / 2);

    setTimeout(() => {
        loaderElement.classList.add("fade-out");

        setTimeout(() => {
            loaderElement.style.display = "none";
        }, fadeDuration);
    }, gifDuration);
}