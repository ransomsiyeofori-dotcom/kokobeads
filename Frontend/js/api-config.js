(function () {
    const isLocalDevelopment =
        window.location.protocol === "http:" &&
        ["localhost", "127.0.0.1"].includes(window.location.hostname) &&
        ["5500", "5501", "8158", "8160"].includes(window.location.port);

    window.KOKOBEADS_API = isLocalDevelopment
        ? "http://localhost:5001/api"
        : "https://kokobeads-api-dkoq.onrender.com/api";
})();
