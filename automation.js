const { chromium } = require("playwright");

function getHeadlessMode() {
    return process.env.HEADLESS !== "false";
}

async function getTransactionId(page) {
    const bodyText = await page.locator("body").textContent();
    const match = bodyText.match(
        /C[oó]digo de la transacci[oó]n:?\s*([A-Z0-9-]+)/i
    );

    return match ? match[1].trim() : null;
}

async function runAutomation(checkoutUrl, name, email, phone, method) {
    const browser = await chromium.launch({ headless: getHeadlessMode() });
    const page = await browser.newPage();

    await page.route("**/*", (route) => {
        const type = route.request().resourceType();

        if (type === "image" || type === "font" || type === "media") {
            return route.abort();
        }

        return route.continue();
    });

    const result = { method, email_used: email };

    try {
        console.log("Starting automation...");

        await page.goto(checkoutUrl, {
            waitUntil: "domcontentloaded",
            timeout: 60000,
        });

        await page.waitForSelector("#country-select", { timeout: 20000 });
        await page.click("#country-select");
        await page.click("span.flag-sprite-mexico");

        await page.waitForSelector('input[name="EMAIL"]', { timeout: 20000 });

        await page.fill('input[name="EMAIL"]', email);
        await page.fill('input[name="EMAIL_CONFIRMATION"]', email);
        await page.fill("#NAME", name);
        await page.fill('input[name="PHONE"]', phone);

        method = String(method || "").toLowerCase();

        if (method === "oxxo") {
            await page.click("#payment-tab-cash_payment");
        } else if (method === "spei") {
            await page.click("#payment-method-tabs-view-more");
            await page.waitForSelector("#payment-tab-direct_debit", {
                timeout: 20000,
            });
            await page.click("#payment-tab-direct_debit");
        } else {
            throw new Error(`Unknown payment method: ${method}`);
        }

        await Promise.all([
            page.waitForNavigation({
                waitUntil: "domcontentloaded",
                timeout: 120000,
            }),
            page.click("#payment-button"),
        ]);

        if (method === "oxxo") {
            await page.waitForSelector("#billet-code", { timeout: 120000 });
        } else {
            await page.waitForSelector("text=CLABE", { timeout: 120000 });
        }

        result.voucher_url = page.url();

        if (method === "oxxo") {
            result.barcode = (await page.textContent("#billet-code")).trim();
            result.barcode_title = "Codigo de barras OXXO";
            result.amount = (
                await page.textContent("#product-transaction-price-0")
            ).trim();

            try {
                result.product_name = (await page.textContent("h1")).trim();
            } catch {
                result.product_name = "Unknown Product";
            }

            result.transaction_id =
                (await getTransactionId(page)) || "Unknown Transaction";
        } else {
            const spans = await page.locator("span._bg-white").allTextContents();

            if (!spans || spans.length < 2) {
                throw new Error("Could not find CLABE / reference spans.");
            }

            result.clabe = spans[0].trim();
            result.reference = spans[1].trim();
            result.amount = (
                await page.textContent("#product-transaction-price-0")
            ).trim();

            try {
                result.product_name = (await page.textContent("h1")).trim();
            } catch {
                result.product_name = "Unknown Product";
            }

            result.transaction_id =
                (await getTransactionId(page)) || result.reference;
        }
    } finally {
        try {
            await page.close();
        } catch {}

        await browser.close();
        await new Promise((resolve) => setTimeout(resolve, 200));
    }

    return result;
}

module.exports = { runAutomation };
