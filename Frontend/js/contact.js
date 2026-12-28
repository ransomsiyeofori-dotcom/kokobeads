document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("contactForm");
    const submitButton = document.getElementById("contactSubmitButton");
    const statusMessage = document.getElementById("contactFormMessage");

    if (!form || !submitButton || !statusMessage) return;

    const API_URL = "http://localhost:5001/api";
    const WHATSAPP_NUMBER = "2349061465918";

    form.addEventListener("submit", async (event) => {
        event.preventDefault();

        if (!form.reportValidity()) return;

        const formData = new FormData(form);
        const payload = Object.fromEntries(formData.entries());

        const whatsappMessage = [
            "*NEW KOKOBEADS CUSTOMER ENQUIRY*",
            "",
            `*Name:* ${payload.name}`,
            `*Email:* ${payload.email}`,
            `*Phone:* ${payload.phone || "Not provided"}`,
            `*Category:* ${payload.category}`,
            `*Subject:* ${payload.subject}`,
            "",
            "*Message:*",
            payload.message
        ].join("\n");

        const whatsappURL =
            `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(whatsappMessage)}`;

        submitButton.disabled = true;
        submitButton.textContent = "SENDING...";
        statusMessage.textContent = "";
        statusMessage.className = "contact-form-message";

        try {
            const response = await fetch(`${API_URL}/contact`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(payload)
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.message || "Unable to send your message. Please try again."
                );
            }

            statusMessage.textContent =
                "Your enquiry has been saved successfully. Tap below to send it to us on WhatsApp.";
            statusMessage.classList.add("success");

            const whatsappLink = document.createElement("a");
            whatsappLink.href = whatsappURL;
            whatsappLink.target = "_blank";
            whatsappLink.rel = "noopener noreferrer";
            whatsappLink.className = "contact-whatsapp-link";
            whatsappLink.textContent = "CONTINUE TO WHATSAPP ↗";

            statusMessage.appendChild(document.createElement("br"));
            statusMessage.appendChild(whatsappLink);

            form.reset();

        } catch (error) {
            statusMessage.textContent =
                error.message || "Unable to connect. Please try again later.";
            statusMessage.classList.add("error");

        } finally {
            submitButton.disabled = false;
            submitButton.textContent = "SEND MESSAGE";
        }
    });
});
