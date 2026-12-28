const Contact = require("../Models/Contact");

const allowedCategories = [
    "general",
    "order",
    "delivery",
    "product",
    "other"
];

exports.submitContact = async (req, res) => {
    try {
        const {
            name,
            email,
            phone,
            subject,
            category,
            message,
            website
        } = req.body;

        // Honeypot spam protection.
        if (website) {
            return res.status(200).json({
                success: true,
                message: "Your message has been received."
            });
        }

        if (
            typeof name !== "string" ||
            typeof email !== "string" ||
            typeof subject !== "string" ||
            typeof message !== "string" ||
            typeof (phone || "") !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide valid contact information."
            });
        }

        const cleanName = name.trim();
        const cleanEmail = email.trim().toLowerCase();
        const cleanPhone = (phone || "").trim();
        const cleanSubject = subject.trim();
        const cleanMessage = message.trim();
        const cleanCategory = category || "general";

        if (
            !cleanName ||
            !cleanEmail ||
            !cleanSubject ||
            !cleanMessage
        ) {
            return res.status(400).json({
                success: false,
                message: "Please complete all required fields."
            });
        }

        if (
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) ||
            cleanName.length > 100 ||
            cleanEmail.length > 150 ||
            cleanPhone.length > 25 ||
            cleanSubject.length > 150 ||
            cleanMessage.length > 3000 ||
            !allowedCategories.includes(cleanCategory)
        ) {
            return res.status(400).json({
                success: false,
                message: "Please check your information and try again."
            });
        }

        await Contact.create({
            name: cleanName,
            email: cleanEmail,
            phone: cleanPhone,
            subject: cleanSubject,
            category: cleanCategory,
            message: cleanMessage
        });

        return res.status(201).json({
            success: true,
            message: "Thank you for contacting Kokobeads. Your message has been received."
        });

    } catch (error) {
        console.error("Contact submission error:", error);

        return res.status(500).json({
            success: false,
            message: "We could not submit your message. Please try again later."
        });
    }
};
