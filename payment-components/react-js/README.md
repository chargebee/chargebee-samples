# Collect payment using payment components (React)

The Chargebee payment components are ready-to-use UI components that includes input fields and buttons, designed to help you build your checkout process. This feature is part of Chargebee.js and securely tokenizes sensitive data within the component, ensuring that the data never interacts with your server.

This sample shows how to use the payment components in a React app. It contains two apps:

- `apps/client`: a React app built with [Vite](https://vite.dev/) that renders the checkout page. The payment components are mounted in [`src/components/Checkout.jsx`](apps/client/src/components/Checkout.jsx).
- `apps/server`: an [Express](https://expressjs.com/) API server that creates the payment intent and, once the payment is authorized, the customer and subscription in Chargebee.

During development, the Vite dev server proxies requests made to `/api/*` to the API server (see [`vite.config.js`](apps/client/vite.config.js)).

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

6. The API server creates a subscription for the item price `Non-Zero-Dollar-Plan-USD-Monthly`. Create an item price with this ID in your Chargebee Test site, or change the ID in `apps/server/server.js` to one that exists.
7. Change the working directory to `payment-components/react-js`.
8. Use [nvm](https://github.com/nvm-sh/nvm/blob/master/README.md) to change the Node.js version to v18 or later.
    ```shell
    nvm use 18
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
