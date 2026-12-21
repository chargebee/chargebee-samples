// Requests to /api/* are proxied to the API server (apps/server) by Vite. See vite.config.js.

const post = async (path, body) => {
    const response = await fetch(`/api${path}`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: body ? JSON.stringify(body) : undefined,
    });
    if (!response.ok) {
        throw new Error(`Response status: ${response.status}`);
    }
    return response.json();
};

export const createPaymentIntent = () => post('/payment-intent');

export const submitCheckout = (paymentIntentId) =>
    post('/submit', {payment_intent_id: paymentIntentId});
