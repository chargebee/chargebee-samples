// Calls to your API server (apps/server).
// During development, Vite forwards requests made to /api/* to http://localhost:8082. See vite.config.js.

const post = async (path, body) => {
    const response = await fetch(`/api${path}`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(body ?? {}),
    });

    const json = await response.json().catch(() => ({}));

    if (!response.ok) {
        // Your API server sends Chargebee's error message, for example
        // "Sorry, we couldn't find the site your-chargebee-subdomain".
        throw new Error(json.message || `Response status: ${response.status}`);
    }
    return json;
};

// Step 1: Create a payment intent for the amount to collect.
export const createPaymentIntent = () => post('/payment-intent');

// Step 2: Create the subscription with the authorized payment intent.
export const submitCheckout = (paymentIntentId) =>
    post('/submit', {payment_intent_id: paymentIntentId});
