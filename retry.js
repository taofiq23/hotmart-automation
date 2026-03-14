const { runAutomation } = require("./automation");

function generateRandomEmail(baseEmail = "user@example.com") {
    const rand = Math.random().toString(36).substring(2, 10);
    const [local, domain] = baseEmail.split("@");

    const safeLocal  = local  && local.length  ? local  : "user";
    const safeDomain = domain && domain.length ? domain : "example.com";

    return `${safeLocal}+${rand}@${safeDomain}`;
}

async function runWithRetries(checkoutUrl, name, baseEmail, phone, method, maxAttempts = 3) {
    let lastError = null;
    method = method.toLowerCase();

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        const emailForAttempt = generateRandomEmail(baseEmail);

        try {
            const result = await runAutomation(
                checkoutUrl,
                name,
                emailForAttempt,
                phone,
                method
            );

            result.attempt        = attempt;
            result.original_email = baseEmail;
            return result;
        } catch (err) {
            lastError = err;
        }
    }

    throw lastError || new Error("All attempts failed");
}

module.exports = {
    runWithRetries,
    generateRandomEmail,
};
