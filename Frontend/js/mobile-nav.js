document.addEventListener("DOMContentLoaded", () => {

    const menuButton = document.getElementById("menuToggle");
    const navigation = document.getElementById("navigation");

    if (!menuButton || !navigation) return;

    function closeMenu() {
        navigation.classList.remove("active");
        menuButton.classList.remove("active");

        menuButton.setAttribute("aria-expanded", "false");
        menuButton.setAttribute("aria-label", "Open navigation");
        menuButton.textContent = "☰";
    }

    function openMenu() {
        navigation.classList.add("active");
        menuButton.classList.add("active");

        menuButton.setAttribute("aria-expanded", "true");
        menuButton.setAttribute("aria-label", "Close navigation");
        menuButton.textContent = "✕";
    }

    menuButton.addEventListener("click", () => {
        if (navigation.classList.contains("active")) {
            closeMenu();
        } else {
            openMenu();
        }
    });

    navigation.querySelectorAll("a").forEach(link => {
        link.addEventListener("click", closeMenu);
    });

    document.addEventListener("click", event => {
        if (
            !navigation.contains(event.target) &&
            !menuButton.contains(event.target)
        ) {
            closeMenu();
        }
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") closeMenu();
    });

    window.addEventListener("resize", () => {
        if (window.innerWidth > 800) closeMenu();
    });

});
