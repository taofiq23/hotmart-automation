const { chromium } = require("playwright");

const CHECKOUT_URL = "https://pay.hotmart.com/Y100168951A?off=b22mpxie";

function getHeadlessMode() {
  return process.env.HEADLESS !== "false";
}

async function runHotmartFlow(method = "oxxo") {
  const browser = await chromium.launch({ headless: getHeadlessMode() });
  const page = await browser.newPage();

  try {
    await page.goto(CHECKOUT_URL, { waitUntil: "networkidle", timeout: 60000 });

    await page.fill('input[name="EMAIL"]', "test-hotmart@example.com");
    await page.fill('input[name="EMAIL_CONFIRMATION"]', "test-hotmart@example.com");
    await page.fill("#NAME", "John Doe");
    await page.fill('input[name="PHONE"]', "5512345678");

    await page.click("#country-select", { timeout: 15000 });
    await page.click("span.flag-sprite-mexico", { timeout: 15000 });

    method = method.toLowerCase();

    if (method === "oxxo") {
      await page.click("#payment-tab-cash_payment", { timeout: 20000 });
    } else if (method === "spei") {
      await page.click("#payment-method-tabs-view-more", { timeout: 20000 });
      await page.waitForSelector("#payment-tab-direct_debit", { timeout: 20000 });
      await page.click("#payment-tab-direct_debit", { timeout: 20000 });
    } else {
      throw new Error(`Unknown method: ${method} (use "oxxo" or "spei")`);
    }

    await page.click("#payment-button", { timeout: 30000 });
    await page.waitForTimeout(5000);

    let pageType = "";

    if (await page.$("#billet-code")) {
      pageType = "oxxo";
    } else if (await page.$("text=CLABE")) {
      pageType = "spei";
    } else if (method === "spei") {
      pageType = "spei";
    } else if (method === "oxxo") {
      pageType = "oxxo";
    } else {
      throw new Error("Could not detect payment type");
    }

    const result = {
      method: pageType,
      voucher_url: page.url(),
    };

    if (pageType === "oxxo") {
      try {
        result.barcode = (await page.textContent("#billet-code")).trim();
      } catch {
        result.barcode = "Not found";
      }

      try {
        result.amount = (await page.textContent("#product-transaction-price-0")).trim();
      } catch {
        result.amount = "Not found";
      }
    }

    if (pageType === "spei") {
      try {
        const spans = await page.$$(
          "div._d-flex span._w-full._bg-white._border._border-gray-200._rounded._px-3._py-2._mr-2"
        );

        if (spans.length >= 2) {
          result.clabe = (await spans[0].textContent()).trim();
          result.reference = (await spans[1].textContent()).trim();
        } else {
          result.clabe = "Not found";
          result.reference = "Not found";
        }
      } catch {
        result.clabe = "Not found";
        result.reference = "Not found";
      }

      try {
        result.amount = (await page.textContent("#product-transaction-price-0")).trim();
      } catch {
        result.amount = "Not found";
      }
    }

    console.log(result);
    return result;
  } finally {
    await browser.close();
  }
}

async function runWithRetry(method = "oxxo", maxRetries = 3) {
  let lastError = null;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      await runHotmartFlow(method);
      return;
    } catch (err) {
      lastError = err;
    }
  }

  console.error(lastError);
}

(async () => {
  const method = process.argv[2] || "oxxo";
  await runWithRetry(method, 3);
})();
