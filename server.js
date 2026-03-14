const express = require("express");
const { runWithRetries } = require("./retry");

const app = express();

app.use(express.json());

app.post("/api/scrape", async (req, res) => {
    const { checkoutUrl, name, email, phone, method } = req.body;

    if (!checkoutUrl || !name || !phone || !method) {
        return res.status(400).json({
            success: false,
            error: "Missing required fields: checkoutUrl, name, phone, method",
        });
    }

    try {
        console.log("Running automation request...");

        const data = await runWithRetries(
            checkoutUrl,
            name,
            email || "user@example.com",
            phone,
            method
        );

        return res.json({ success: true, data });
    } catch (err) {
        console.error("API error:", err);
        return res.status(500).json({ success: false, error: err.message });
    }
});

app.listen(3000, () => {
    console.log("API running at http://localhost:3000");
});
