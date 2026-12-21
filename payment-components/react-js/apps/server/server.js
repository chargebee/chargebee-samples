const express = require('express');

const env = require('./env.js');

const app = express();
const PORT = process.env.PORT || 8082;

// The plan the sample subscribes the customer to.
// AMOUNT must be the price of ITEM_PRICE_ID in the smallest currency unit (5000 = 50.00 USD).
// Change these to match an item price in your Chargebee Test site.
const ITEM_PRICE_ID = 'Non-Zero-Dollar-Plan-USD-Monthly';
const AMOUNT = 5000;
const CURRENCY_CODE = 'USD';

app.use(express.json());

// Sends a POST request to the Chargebee API and returns the JSON response.
// Throws an error with Chargebee's message when the request fails.
const chargebeeRequest = async (path, params = {}) => {
    const response = await fetch(`https://${env.site}.chargebee.com/api/v2/${path}`, {
        method: 'POST',
        headers: {
            'Authorization': 'Basic ' + Buffer.from(`${env.apiKey}:`).toString('base64'),
            'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: new URLSearchParams(params)
    });

    // Chargebee returns JSON, but a network or proxy error can return an HTML page.
    const json = await response.json().catch(() => ({}));

    if (!response.ok) {
        const error = new Error(json.message || `Chargebee API error: ${response.status}`);
        error.status = response.status;
        throw error;
    }
    return json;
};

const sendError = (res, error) => {
    console.log(error);
    res.status(error.status || 500);
    res.send({message: error.message});
};

// Creates the payment intent that the payment component uses to collect the payment.
app.post('/payment-intent', async (req, res) => {
    try {
        const response = await chargebeeRequest('payment_intents', {
            amount: AMOUNT,
            currency_code: CURRENCY_CODE
        });
        res.status(200);
        res.send(response.payment_intent);
    } catch (error) {
        sendError(res, error);
    }
});

// Called after the payment intent is authorized.
// Creates a customer, then a subscription paid with the authorized payment intent.
app.post('/submit', async (req, res) => {
    const paymentIntentId = req.body.payment_intent_id;
    try {
        const {customer} = await chargebeeRequest('customers');

        // If this request fails, the customer above is left without a subscription.
        // In a real app, create the customer from your own sign-up data and reuse it.
        const {subscription} = await chargebeeRequest(
            `customers/${customer.id}/subscription_for_items`,
            {
                'subscription_items[item_price_id][0]': ITEM_PRICE_ID,
                'subscription_items[quantity][0]': '1',
                'payment_intent[id]': paymentIntentId
            }
        );

        res.status(200);
        res.send({customer: customer, subscription: subscription});
    } catch (error) {
        sendError(res, error);
    }
});

app.listen(PORT, () => {
    console.log(`API server is running at http://localhost:${PORT}/`);
});
