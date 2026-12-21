# Collect payment using payment components (React)

The Chargebee payment components are ready-to-use UI components that include input fields and buttons, designed to help you build your checkout process. This feature is part of Chargebee.js and securely tokenizes sensitive data within the component, ensuring that the data never interacts with your server.

This sample shows how to use the payment components in a React app. It contains two apps:

- `apps/client`: the checkout page, a React app built with [Vite](https://vite.dev/). The payment components are set up in [`src/components/Checkout.jsx`](apps/client/src/components/Checkout.jsx).
- `apps/server`: your API server, built with [Express](https://expressjs.com/). It calls the Chargebee API with your full access API key, which must never be used in the browser. See [`server.js`](apps/server/server.js).

During development, requests the checkout page makes to `/api/*` are forwarded to the API server (see [`vite.config.js`](apps/client/vite.config.js)).

## How it works

1. The checkout page asks your API server to create a payment intent (`POST /payment-intent`). A payment intent holds the amount and currency to collect.
2. The checkout page shows the payment component and the payment button for that payment intent.
3. The customer pays. Chargebee.js authorizes the payment intent and calls `onSuccess`.
4. `onSuccess` sends the payment intent ID to your API server (`POST /submit`). The server creates a customer and a subscription, and pays for the subscription with the payment intent.
   If this step fails, the payment form stays hidden so the customer can't pay again, and the checkout page offers to try again with the same payment intent. Your API server uses the payment intent ID as the ID of the customer and the subscription. On each try, it first looks them up and creates only what is missing, so a retry returns what an earlier try already created instead of creating it again.

## Run the sample app locally

Follow the steps below to set up the Payment Components Quickstart app in your local environment:

1. Clone this repository.
2. Rename the file `payment-components/react-js/apps/client/.env.example` to `.env`.
3. In `payment-components/react-js/apps/client/.env`:
    - Replace `your-chargebee-subdomain` with the subdomain of your Chargebee [Test site](https://www.chargebee.com/docs/2.0/sites-intro.html#test-site). For example, if your Chargebee Test site is `acme-test.chargebee.com`, then enter `acme-test`.
    - Replace `your-publishable-api-key` with a [publishable API](https://www.chargebee.com/docs/2.0/api_keys.html#types-of-api-keys_publishable-key) key obtained from the Chargebee web app.

4. Rename the file `payment-components/react-js/apps/server/env.js.example` to `env.js`.
5. In `payment-components/react-js/apps/server/env.js`:
    - Replace `your-chargebee-subdomain` with the subdomain of your Chargebee Test site. Refer to the example in the previous step.
    - Replace `your-full-access-api-key` with a [full access API](https://www.chargebee.com/docs/2.0/api_keys.html#types-of-api-keys_full-access-key) key obtained from the Chargebee web app.

6. In `payment-components/react-js/apps/server/server.js`:
    - In `/submit`, replace the item price ID `Non-Zero-Dollar-Plan-USD-Monthly` with the ID of an item price in your Chargebee Test site.
    - In `/payment-intent`, set `amount` and `currencyCode` to the price of that item price. The amount is in the smallest currency unit, so `5000` with `USD` means 50.00 USD.
7. Change the working directory to `payment-components/react-js`.
8. Use [nvm](https://github.com/nvm-sh/nvm/blob/master/README.md) to change the Node.js version to v20 or later.
    ```shell
    nvm use 20
    ```
9. Install dependencies (required only when setting up the app for the first time).
    ```shell
    pnpm i
    ```
10. Start the development servers.
    ```shell
    pnpm run dev
    ```
11. The output should include these lines:
    ```shell
    apps/client dev:   ➜  Local:   http://localhost:8081/
    apps/server dev: API server is running at http://localhost:8082/
    ```
12. Launch the checkout page of the sample app by navigating to `http://localhost:8081/`.

---
