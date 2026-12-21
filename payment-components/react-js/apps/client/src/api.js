// Calls the API server (apps/server).
// Vite forwards requests made to /api/* to http://localhost:8082. See vite.config.js.

const post = async (path, body) => {
    const response = await fetch(`/api${path}`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(body ?? {}),
    });

    const json = await response.json().catch(() => ({}));

    if (!response.ok) {
        // The API server sends Chargebee's error message, e.g. "Sorry, we couldn't find the site ...".
        throw new Error(json.message || `Response status: ${response.status}`);
    }
    return json;
};

export const createPaymentIntent = () => post('/payment-intent');

export const submitCheckout = (paymentIntentId) =>
    post('/submit', {payment_intent_id: paymentIntentId});
