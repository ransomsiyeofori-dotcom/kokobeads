/* =========================================
   KOKOBEADS — LUXURY ANIMATED INTRODUCTION
   Total duration: 5 seconds
========================================= */

(() => {
    if (document.querySelector(".koko-preloader")) return;

    const startTime = performance.now();
    const TOTAL_DURATION = 5000;
    const FADE_DURATION = 500;
    const preloader = document.createElement("div");

    preloader.className = "koko-preloader";
    preloader.setAttribute("role", "status");
    preloader.setAttribute("aria-label", "Welcome to KOKOBEADS");

    preloader.innerHTML = `
        <div class="preloader-content">

            <div class="preloader-orbit" aria-hidden="true">

                <div class="preloader-ring"></div>
                <div class="preloader-ring-inner"></div>

                <div class="preloader-center">
                    <div class="preloader-brand">KOKOBEADS</div>
                </div>

                <span class="preloader-bead"></span>
                <span class="preloader-bead"></span>
                <span class="preloader-bead"></span>
                <span class="preloader-bead"></span>
                <span class="preloader-bead"></span>
                <span class="preloader-bead"></span>

                <span class="preloader-sparkle">✧</span>
                <span class="preloader-sparkle">✦</span>
                <span class="preloader-sparkle">✧</span>

            </div>

            <div class="preloader-tagline">
                AFRICAN BEAUTY. TIMELESS ELEGANCE.
            </div>

            <div class="preloader-caption">
                Beaded with love
            </div>

        </div>
    `;

    document.documentElement.appendChild(preloader);

    let pageLoaded = document.readyState === "complete";
    let hidden = false;

    const hidePreloader = () => {
        if (hidden || !pageLoaded) return;

        const elapsed = performance.now() - startTime;
        const remaining = Math.max(0, TOTAL_DURATION - FADE_DURATION - elapsed);

        window.setTimeout(() => {
            if (hidden) return;

            hidden = true;
            preloader.classList.add("is-hidden");

            window.setTimeout(() => {
                preloader.remove();
            }, FADE_DURATION);
        }, remaining);
    };

    if (!pageLoaded) {
        window.addEventListener("load", () => {
            pageLoaded = true;
            hidePreloader();
        }, { once: true });
    }

    hidePreloader();
})();
