document.addEventListener("DOMContentLoaded", () => {
    const preloader = document.getElementById("appPreloader");

    if (!preloader) return;

    const minimumDisplayTime = 1800;
    const startedAt = Date.now();

    window.addEventListener("load", () => {
        const remaining = Math.max(
            0,
            minimumDisplayTime - (Date.now() - startedAt)
        );

        setTimeout(() => {
            preloader.classList.add("hide");

            setTimeout(() => preloader.remove(), 950);
        }, remaining);
    });
});
