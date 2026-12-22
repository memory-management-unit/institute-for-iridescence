/*          ,            __ \/ __
     /\^/`\          /o \{}/ o\   https://iridescence.institute
    | \/   |         \   ()   /     Hailey Guzik
    | |    |          `> /\ <`   ,,,     2026-ongoing
    \ \    /  @@@@    (o/\/\o)  {{{}}                 _ _
     '\\//'  @@()@@  _ )    (    ~Y~       @@@@     _{ ' }_
       ||     @@@@ _(_)_   wWWWw .oOOo.   @@()@@   { `.!.` }
       ||     ,/  (_)@(_)  (___) OO()OO    @@@@  _ ',_/Y\_,'
       ||  ,\ | /)  (_)\     Y   'OOOO',,,(\|/ _(_)_ {_,_}
   |\  ||  |\\|// vVVVv`|/@@@@    _ \/{{}}}\| (_)@(_)  |  ,,,
   | | ||  | |;,,,(___) |@@()@@ _(_)_| ~Y~ wWWWw(_)\ (\| {{{}}
   | | || / / {{}}} Y  \| @@@@ (_)#(_) \|  (___)   |  \| /~Y~
    \ \||/ /\\|~Y~ \|/  | \ \/  /(_) |/ |/   Y    \|/  |//\|/
jgs\ `\\//`,.\|/|//.|/\\|/\\|,\|/ //\|/\|.\\\| // \|\\ |/,\|/
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^ */
// 
// To Dos:
// 		- move items into discrete functions instead of everything remaining top level


// THEME SWITCHER -------------------------------------------------------------------------

const themes = new Set(["clinical", "ethereal", "archive", "skin"]);
const themeOrder = Array.from(themes);
const themeRoot = document.documentElement;
const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
const themeCycleInterval = 35 * 1000;
let themeIndex = Math.max(0, themeOrder.indexOf(themeRoot.dataset.theme));
let themeTimer;

// Set the theme
function setTheme(theme) {
    if (!themes.has(theme)) {
        return;
    }

    themeRoot.dataset.theme = theme;
    themeIndex = themeOrder.indexOf(theme);
}

// Theme auto-cycle
function scheduleThemeChange() {
    window.clearTimeout(themeTimer);
    if (motionPreference.matches) {
        return;
    }

    themeTimer = window.setTimeout(() => {
        setTheme(themeOrder[(themeIndex + 1) % themeOrder.length]);
        scheduleThemeChange();
    }, themeCycleInterval);
}

document.querySelectorAll(".theme-switch").forEach((button) => {
    button.addEventListener("click", () => {
        const theme = button.dataset.action;
        if (themes.has(theme)) {
            setTheme(theme);
            scheduleThemeChange();
        }
    });
});

motionPreference.addEventListener("change", scheduleThemeChange);
scheduleThemeChange();

// CONSTRUCT SITE NAV ---------------------------------------------------------------------
// To do: Nav constructs automatically based on the site's top-lvl structure



// CONSTRUCT PAGE PATH --------------------------------------------------------------------

const pagePath = document.querySelector(".page-path");

if (pagePath) {
    const pathSegments = window.location.pathname
        .split("/")
        .filter(Boolean)
        .map(decodeURIComponent);
    const rootIndex = pathSegments.lastIndexOf("www-institute");
    const relativeSegments = rootIndex === -1
        ? pathSegments
        : pathSegments.slice(rootIndex + 1);
    const isDirectoryPath = window.location.pathname.endsWith("/");
    const pageSegment = isDirectoryPath ? "" : relativeSegments.pop();
    const pageName = (pageSegment || "Home")
        .replace(/\.[^.]+$/, "")
        .replace(/[-_]+/g, " ")
        .replace(/\b\w/g, (letter) => letter.toUpperCase());
    const folderNames = relativeSegments.map((segment) =>
        segment
            .replace(/[-_]+/g, " ")
            .replace(/\b\w/g, (letter) => letter.toUpperCase())
    );

    pagePath.textContent = ["Root", ...folderNames, pageName].join(" / ");
}

// CONSTRUCT PAGE SIDEBAR -----------------------------------------------------------------

const sidebarLinks = document.querySelector(".page-sidebar-links");

if (sidebarLinks) {
    const headings = document.querySelectorAll(
        ".page-main h2, .page-main h3, .page-main h4, .page-main h5, .page-main h6"
    );
    const usedIds = new Set(
        Array.from(document.querySelectorAll("[id]"), (element) => element.id)
    );
    const links = document.createDocumentFragment();

    headings.forEach((heading, index) => {
        const label = heading.textContent.replace(/\s+/g, " ").trim();
        if (!label) {
            return;
        }

        if (!heading.id) {
            const baseId = label
                .normalize("NFD")
                .replace(/[\u0300-\u036f]/g, "")
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, "-")
                .replace(/^-|-$/g, "") || `section-${index + 1}`;
            let id = baseId;
            let suffix = 2;
            while (usedIds.has(id)) {
                id = `${baseId}-${suffix}`;
                suffix += 1;
            }
            heading.id = id;
            usedIds.add(id);
        }

        const item = document.createElement("li");
        const link = document.createElement("a");
        link.href = `#${heading.id}`;
        link.textContent = label;
        item.appendChild(link);
        links.appendChild(item);
    });

    sidebarLinks.replaceChildren(links);
}

// SOUND + FADE IN ON START + MARQUEE POP UP
const arrivalSound = document.querySelector("#arrival-sound");
const marquee = document.querySelector(".marquee-block");
const marqueeSound = document.querySelector("#marquee-sound");
const root = document.documentElement;
let siteLoaded = false;
let arrivalFinished = !arrivalSound;

function revealMarquee() {
    if (!siteLoaded || !arrivalFinished || !marquee || marquee.classList.contains("is-ready")) {
        return;
    }

    marquee.classList.add("is-ready");
    marqueeSound?.play().catch((error) => {
        if (error.name !== "NotAllowedError") {
            console.error("Could not play the marquee sound:", error);
        }
    });
}

window.addEventListener("load", () => {
    siteLoaded = true;
    root.classList.add("site-loaded");
    revealMarquee();
}, { once: true });

if (arrivalSound) {
    const revealPage = () => root.classList.remove("audio-pending");
    const stopPlaybackRetries = () => {
        document.removeEventListener("pointerdown", startArrivalSound);
        document.removeEventListener("keydown", startArrivalSound);
    };

    arrivalSound.addEventListener("playing", () => {
        revealPage();
        stopPlaybackRetries();
    }, { once: true });
    arrivalSound.addEventListener("ended", () => {
        arrivalFinished = true;
        revealMarquee();
    }, { once: true });

    function startArrivalSound() {
        arrivalSound.play().catch((error) => {
            revealPage();

            if (error.name !== "NotAllowedError") {
                console.error("Could not play the arrival sound:", error);
                arrivalFinished = true;
                stopPlaybackRetries();
                revealMarquee();
            }
        });
    }

    document.addEventListener("pointerdown", startArrivalSound);
    document.addEventListener("keydown", startArrivalSound);
    startArrivalSound();
} else {
    root.classList.remove("audio-pending");
}

// MAGNIFYING LENS

function magnify(imgID, zoom) {
  var img, glass, w, h, bw;
  img = document.getElementById(imgID);

  /* Create magnifier glass: */
  glass = document.createElement("DIV");
  glass.setAttribute("class", "img-magnifier-glass");

  /* Insert magnifier glass: */
  img.parentElement.insertBefore(glass, img);

  /* Set background properties for the magnifier glass: */
  glass.style.backgroundImage = "url('" + img.src + "')";
  glass.style.backgroundRepeat = "no-repeat";
  glass.style.backgroundSize = (img.width * zoom) + "px " + (img.height * zoom) + "px";
  bw = 3;
  w = glass.offsetWidth / 2;
  h = glass.offsetHeight / 2;

  /* Execute a function when someone moves the magnifier glass over the image: */
  glass.addEventListener("mousemove", moveMagnifier);
  img.addEventListener("mousemove", moveMagnifier);

  /*and also for touch screens:*/
  glass.addEventListener("touchmove", moveMagnifier);
  img.addEventListener("touchmove", moveMagnifier);
  function moveMagnifier(e) {
    var pos, x, y;
    /* Prevent any other actions that may occur when moving over the image */
    e.preventDefault();
    /* Get the cursor's x and y positions: */
    pos = getCursorPos(e);
    x = pos.x;
    y = pos.y;
    /* Prevent the magnifier glass from being positioned outside the image: */
    if (x > img.width - (w / zoom)) {x = img.width - (w / zoom);}
    if (x < w / zoom) {x = w / zoom;}
    if (y > img.height - (h / zoom)) {y = img.height - (h / zoom);}
    if (y < h / zoom) {y = h / zoom;}
    /* Set the position of the magnifier glass: */
    glass.style.left = (x - w) + "px";
    glass.style.top = (y - h) + "px";
    /* Display what the magnifier glass "sees": */
    glass.style.backgroundPosition = "-" + ((x * zoom) - w + bw) + "px -" + ((y * zoom) - h + bw) + "px";
  }

  function getCursorPos(e) {
    var a, x = 0, y = 0;
    e = e || window.event;
    /* Get the x and y positions of the image: */
    a = img.getBoundingClientRect();
    /* Calculate the cursor's x and y coordinates, relative to the image: */
    x = e.pageX - a.left;
    y = e.pageY - a.top;
    /* Consider any page scrolling: */
    x = x - window.pageXOffset;
    y = y - window.pageYOffset;
    return {x : x, y : y};
  }
}

magnify("myimage", 3);