/* =====================================
   KOKOBEADS PREMIUM PRELOADER
===================================== */

(() => {
    const preloader = document.createElement("div");

    preloader.className = "koko-preloader";
    preloader.setAttribute("role", "status");
    preloader.setAttribute("aria-label", "Loading Kokobeads");

    preloader.innerHTML = `
        <div class="preloader-content">
            <div class="preloader-brand">KOKOBEADS</div>
            <div class="preloader-tagline">
                AFRICAN BEAUTY. TIMELESS ELEGANCE.
            </div>

            <div class="preloader-beads" aria-hidden="true">
                <span></span>
                <span></span>
                <span></span>
                <span></span>
            </div>

            <div class="preloader-caption">
                Preparing something beautiful
            </div>
        </div>
    `;

    document.documentElement.appendChild(preloader);

    const hidePreloader = () => {
        preloader.classList.add("is-hidden");

        window.setTimeout(() => {
            preloader.remove();
        }, 700);
    };

    if (document.readyState === "complete") {
        window.setTimeout(hidePreloader, 350);
    } else {
        window.addEventListener("load", () => {
            window.setTimeout(hidePreloader, 350);
        }, { once: true });
    }

    window.setTimeout(hidePreloader, 10000);
})();
