# Hotmart Automation

Node.js and Playwright service that opens a Hotmart checkout page, fills the buyer form, selects a payment method, and returns the payment data needed to complete the order.

## Features

- Supports `oxxo` and `spei` payment flows
- Exposes a simple HTTP API with `POST /api/scrape`
- Retries failed runs with a fresh email alias on each attempt
- Includes a Dockerfile for container deployment
- Defaults to headless browser mode for server environments

## Tech Stack

- Node.js
- Express
- Playwright

## Project Structure

```text
.
|- automation.js   # Core browser automation
|- retry.js        # Retry wrapper and email alias generation
|- server.js       # Express API
|- index.js        # Local demo runner
|- Dockerfile
```

## Requirements

- Node.js 18+
- npm

## Local Setup

```bash
npm install
npx playwright install chromium
```

## Run the API

```bash
npm start
```

The API listens on `http://localhost:3000`.

If you want to see the browser UI while debugging locally:

```bash
HEADLESS=false npm start
```

## API Usage

### Endpoint

`POST /api/scrape`

### Request Body

```json
{
  "checkoutUrl": "https://pay.hotmart.com/xxxxxxx",
  "name": "John Doe",
  "email": "test@example.com",
  "phone": "5512345678",
  "method": "oxxo"
}
```

### Required Fields

- `checkoutUrl`
- `name`
- `phone`
- `method`

`email` is optional. When provided, each retry uses a generated alias such as `name+random@example.com`.

### Supported Methods

- `oxxo`
- `spei`

### Success Response

```json
{
  "success": true,
  "data": {
    "method": "oxxo",
    "email_used": "test+abc123@example.com",
    "voucher_url": "https://pay.hotmart.com/...",
    "attempt": 1,
    "original_email": "test@example.com"
  }
}
```

Depending on the payment method, the response may also include:

- `barcode`
- `barcode_title`
- `clabe`
- `reference`
- `amount`
- `product_name`
- `transaction_id`

### Error Response

```json
{
  "success": false,
  "error": "Missing required fields: checkoutUrl, name, phone, method"
}
```

## Demo Runner

For quick manual testing with the sample checkout URL in `index.js`:

```bash
npm run demo:oxxo
npm run demo:spei
```

## Docker

Build the image:

```bash
docker build -t hotmart-automation .
```

Run the container:

```bash
docker run -p 3000:3000 hotmart-automation
```

## Notes

- Hotmart can change selectors and page structure at any time. Most future maintenance will be in `automation.js`.
- The service is designed for Mexican checkout flows because it targets OXXO and SPEI.
- Some environments may require a fresh Playwright browser install before first run.
