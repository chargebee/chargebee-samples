const express = require('express');

const app = express();
const PORT = process.env.PORT || 8082;
const env = require('./env.js');

app.use(express.json());

// Sends a request to the Chargebee API with your full access API key.
// If Chargebee returns an error, it is thrown with Chargebee's error message.
// idempotencyKey is optional. When it is set and the same request is sent again within
// 30 minutes, Chargebee doesn't repeat it. It returns the first response instead.
const chargebeeRequest = async (path, params = {}, idempotencyKey) => {
    const url = `https://${env.site}.chargebee.com/api/v2/${path}`;
    const headers = {
        'Authorization': 'Basic ' + btoa(`${env.apiKey}:`),
        'Content-Type': 'application/x-www-form-urlencoded'
    };
    if (idempotencyKey) {
        headers['chargebee-idempotency-key'] = idempotencyKey;
    }
    const result = await fetch(url, {
        method: 'POST',
        headers: headers,
        body: new URLSearchParams(params)
    });

    // Chargebee always returns JSON, but a network or proxy error can return an HTML page.
    const response = await result.json().catch(() => ({}));

    if (!result.ok) {
        const error = new Error(response.message || `Chargebee API error: ${result.status}`);
        error.status = result.status;
        throw error;
    }
    return response;
};

// Step 1: Create a payment intent.
// The checkout page uses it to set up the payment component.
app.post('/payment-intent', async (req, res) => {
    // The amount to collect, in the smallest currency unit (5000 = 50.00 USD).
    // It must match the price of the item price used in /submit.
    const amount = 5000;
    const currencyCode = 'USD';
    try {
        const response = await chargebeeRequest('payment_intents', {
            amount: amount,
            currency_code: currencyCode
        });
        res.status(200);
        res.send(response.payment_intent);
    } catch (error) {
        console.log(error);
        res.status(error.status || 500);
        res.send({message: error.message});
    }
});

// Step 2: Create the subscription.
// The checkout page calls this after the customer pays and the payment intent is authorized.
// The checkout page may call it again with the same payment intent if the first call fails.
app.post('/submit', async (req, res) => {
    const paymentIntentId = req.body.payment_intent_id;
    if (!paymentIntentId) {
        res.status(400);
        res.send({message: 'payment_intent_id is required.'});
        return;
    }

    // Each payment intent belongs to one checkout, so its ID is used in the idempotency keys below.
    // If this request is sent again for the same checkout, Chargebee returns the customer and
    // subscription it already created instead of creating new ones.
    try {
        // Create a customer.
        // In your app, create the customer with the details your customer signed up with.
        const {customer} = await chargebeeRequest('customers', {}, `${paymentIntentId}-customer`);

        // Create a subscription for the customer and pay for it with the authorized payment intent.
        // Replace the item price ID with one from your Chargebee site.
        const {subscription} = await chargebeeRequest(`customers/${customer.id}/subscription_for_items`, {
            'subscription_items[item_price_id][0]': 'Non-Zero-Dollar-Plan-USD-Monthly',
            'subscription_items[quantity][0]': '1',
            'payment_intent[id]': paymentIntentId
        }, `${paymentIntentId}-subscription`);

        res.status(200);
        res.send({customer: customer, subscription: subscription});
    } catch (error) {
        console.log(error);
        res.status(error.status || 500);
        res.send({message: error.message});
    }
});

app.listen(PORT, () => {
    console.log(`API server is running at http://localhost:${PORT}/`);
});
