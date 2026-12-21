const express = require('express');
const cors = require('cors');

const env = require('./env.js');

const app = express();
const PORT = process.env.PORT || 8082;

app.use(cors());
app.use(express.json());

const chargebeeRequest = async (path, params = {}) => {
    const response = await fetch(`https://${env.site}.chargebee.com/api/v2/${path}`, {
        method: 'POST',
        headers: {
            'Authorization': 'Basic ' + Buffer.from(`${env.apiKey}:`).toString('base64'),
            'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: new URLSearchParams(params)
    });
    const json = await response.json();
    if (!response.ok) {
        const error = new Error(json.message || `Chargebee API error: ${response.status}`);
        error.status = response.status;
        error.details = json;
        throw error;
    }
    return json;
};

const sendError = (res, error) => {
    console.log(error);
    res.status(error.status || 500);
    res.send(error.details || {message: error.message});
};

// Creates a payment intent that the payment component uses to collect payment.
app.post('/payment-intent', async (req, res) => {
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
        sendError(res, error);
    }
});

// Called after the payment intent is authorized: creates a customer and a subscription
// using the authorized payment intent.
app.post('/submit', async (req, res) => {
    const paymentIntentId = req.body.payment_intent_id;
    try {
        const {customer} = await chargebeeRequest('customers');

        const {subscription} = await chargebeeRequest(
            `customers/${customer.id}/subscription_for_items`,
            {
                'subscription_items[item_price_id][0]': 'Non-Zero-Dollar-Plan-USD-Monthly',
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
