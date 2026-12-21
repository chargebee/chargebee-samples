const express = require('express');

const app = express();
const PORT = process.env.PORT || 8082;
const env = require('./env.js');

app.use(express.json());

// Sends a request to the Chargebee API with your full access API key.
// If Chargebee returns an error, it is thrown with Chargebee's error message and status code.
const chargebeeRequest = async (method, path, params = {}) => {
    const url = `https://${env.site}.chargebee.com/api/v2/${path}`;
    const result = await fetch(url, {
        method: method,
        headers: {
            'Authorization': 'Basic ' + btoa(`${env.apiKey}:`),
            'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: method === 'POST' ? new URLSearchParams(params) : undefined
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

// Returns the Chargebee record at path, or null if it doesn't exist.
const findInChargebee = async (path) => {
    try {
        return await chargebeeRequest('GET', path);
    } catch (error) {
        if (error.status === 404) {
            return null;
        }
        throw error;
    }
};

// Step 1: Create a payment intent.
// The checkout page uses it to set up the payment component.
app.post('/payment-intent', async (req, res) => {
    // The amount to collect, in the smallest currency unit (5000 = 50.00 USD).
    // It must match the price of the item price used in /submit.
    const amount = 5000;
    const currencyCode = 'USD';
    try {
        const response = await chargebeeRequest('POST', 'payment_intents', {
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

    // Each payment intent belongs to one checkout, so its ID is also used as the ID of the
    // customer and the subscription. If this request is sent again for the same checkout,
    // it finds what an earlier request already created and creates only what is missing.
    // This way a retry never creates a second customer or subscription.
    try {
        // Find the customer created by an earlier request, or create the customer.
        // In your app, create the customer with your own customer ID and the details your customer signed up with.
        let customerResult = await findInChargebee(`customers/${encodeURIComponent(paymentIntentId)}`);
        if (!customerResult) {
            customerResult = await chargebeeRequest('POST', 'customers', {
                id: paymentIntentId
            });
        }
        const customer = customerResult.customer;

        // Find the subscription created by an earlier request, or create the subscription
        // and pay for it with the authorized payment intent.
        // Replace the item price ID with one from your Chargebee site.
        let subscriptionResult = await findInChargebee(`subscriptions/${encodeURIComponent(paymentIntentId)}`);
        if (!subscriptionResult) {
            subscriptionResult = await chargebeeRequest('POST', `customers/${customer.id}/subscription_for_items`, {
                id: paymentIntentId,
                'subscription_items[item_price_id][0]': 'Non-Zero-Dollar-Plan-USD-Monthly',
                'subscription_items[quantity][0]': '1',
                'payment_intent[id]': paymentIntentId
            });
        }
        const subscription = subscriptionResult.subscription;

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
