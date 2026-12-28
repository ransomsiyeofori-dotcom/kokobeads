const cloudinary = require("../Config/cloudinary");

function uploadToCloudinary(buffer) {
    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            {
                folder: "kokobeads/products",
                resource_type: "image",
                transformation: [
                    {
                        quality: "auto",
                        fetch_format: "auto"
                    }
                ]
            },
            (error, result) => {
                if (error) {
                    return reject(error);
                }

                resolve({
                    url: result.secure_url,
                    publicId: result.public_id,
                    alt: ""
                });
            }
        );

        stream.end(buffer);
    });
}

async function deleteFromCloudinary(publicId) {
    if (!publicId) return;

    return cloudinary.uploader.destroy(publicId, {
        resource_type: "image"
    });
}

module.exports = {
    uploadToCloudinary,
    deleteFromCloudinary
};
