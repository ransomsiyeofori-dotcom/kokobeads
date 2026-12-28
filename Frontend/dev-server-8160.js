const http = require("http");
const fs = require("fs");
const path = require("path");

const root = __dirname;
const types = {
    ".html": "text/html",
    ".css": "text/css",
    ".js": "application/javascript",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".svg": "image/svg+xml"
};

http.createServer((req, res) => {
    const pathname = decodeURIComponent(req.url.split("?")[0]);
    const requested = pathname === "/" ? "/index.html" : pathname;
    const file = path.resolve(root, "." + requested);

    if (!file.startsWith(root + path.sep)) {
        res.writeHead(403);
        return res.end("Forbidden");
    }

    fs.readFile(file, (err, data) => {
        if (err) {
            res.writeHead(404);
            return res.end("File not found");
        }

        res.writeHead(200, {
            "Content-Type": types[path.extname(file)] || "application/octet-stream"
        });
        res.end(data);
    });
}).listen(8160, "127.0.0.1", () => {
    console.log("KOKOBEADS frontend running at http://localhost:8160");
});
