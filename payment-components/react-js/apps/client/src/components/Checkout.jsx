import {useEffect, useRef, useState} from 'react';
import {createPaymentIntent, submitCheckout} from '../api.js';

const componentOptions = {
    locale: 'en',
    style: {
        theme: {
            accentColor: 'gold',
            appearance: 'light',
        },
        variables: {
            spacing: 2,
            accentIndicator: '#ffff00',
        },
    },
};

// The payment intent is added to these options once the API server has created it.
const paymentComponentOptions = {
    layout: {
        type: 'tab',
        showRadioButtons: true,
    },
    paymentMethods: {
        sortOrder: ['card', 'paypal_express_checkout', 'google_pay', 'apple_pay'],
        allowed: ['apple_pay', 'paypal_express_checkout', 'card', 'google_pay'],
    },
};

// Chargebee.js can pass an Error, a string or a plain object to onError.
const getErrorMessage = (error) => {
    if (typeof error === 'string') {
        return error;
    }
    return error?.message || JSON.stringify(error);
};

export default function Checkout() {
    // status.type is one of: loading, ready, processing, success, error.
    const [status, setStatus] = useState({type: 'loading', message: 'Loading payment options…'});

    // React StrictMode runs effects twice in development. This ref makes sure the
    // components are mounted only once, so only one payment intent is created.
    const initialized = useRef(false);

    useEffect(() => {
        if (initialized.current) {
            return;
        }
        initialized.current = true;

        const showError = (error) => {
            console.error(error);
            setStatus({type: 'error', message: getErrorMessage(error)});
        };

        const onSuccess = async (paymentIntent, extra) => {
            // Triggered once the payment intent is authorized.
            // Send the payment intent to your server to create the subscription.
            console.log(paymentIntent, extra);
            setStatus({type: 'processing', message: 'Payment authorized. Creating subscription…'});
            try {
                const result = await submitCheckout(paymentIntent.id);
                console.log('checkout-complete', result);
                setStatus({type: 'success', message: `Subscription ${result.subscription.id} created.`});
            } catch (error) {
                showError(error);
            }
        };

        const onError = (error) => {
            // Handle payment and payment button errors here.
            showError(error);
        };

        const onPaymentMethodChange = (paymentMethod) => {
            // Triggered on first render of the payment component and when user selects a different payment method.
            console.log(paymentMethod);
        };

        const onButtonClick = () => {
            // Triggered whenever the user attempts to submit the payment.
            // Validate user input or run any critical checks here.
            // Ensure that this function returns within one second.
            // If your checks pass, return a resolved Promise to initiate payment submission.
            return Promise.resolve();
            // If your checks fail, return a rejected Promise with a `reason` to block payment submission.
            // For example:
            // return Promise.reject(reason);
            // `onError()` is called automatically with `reason` as the argument.
        };

        const onClose = () => {
            // Triggered when payment or payment button is closed.
            console.log('component closed');
        };

        const mountComponents = async () => {
            const site = import.meta.env.VITE_CHARGEBEE_SITE;
            const publishableKey = import.meta.env.VITE_CHARGEBEE_PUBLISHABLE_KEY;
            if (!site || !publishableKey) {
                showError('Set VITE_CHARGEBEE_SITE and VITE_CHARGEBEE_PUBLISHABLE_KEY in apps/client/.env ' +
                    '(see .env.example), then restart the dev server.');
                return;
            }

            try {
                const chargebee = window.Chargebee.init({site, publishableKey});

                const paymentIntent = await createPaymentIntent();

                const components = chargebee.components(componentOptions);

                const paymentComponent = components.create(
                    'payment',
                    {...paymentComponentOptions, paymentIntent},
                    {
                        onError,
                        onSuccess,
                        onPaymentMethodChange,
                        onButtonClick,
                        onClose,
                    },
                );
                paymentComponent.mount('#payment-component');

                const paymentButtonComponent = components.create(
                    'payment-button',
                    {},
                    {
                        onError,
                        onClose,
                    },
                );
                paymentButtonComponent.mount('#payment-button-component');

                setStatus({type: 'ready', message: ''});
            } catch (error) {
                showError(error);
            }
        };

        // This sample has a single page, so the components stay mounted until the page is closed.
        mountComponents();
    }, []);

    // Hide the payment form once the payment is authorized, so it can't be submitted twice.
    const hideForm = status.type === 'processing' || status.type === 'success';

    return (
        <>
            {status.message && <p className={`status ${status.type}`}>{status.message}</p>}
            {/* Chargebee.js renders the payment components into these containers. */}
            <div hidden={hideForm}>
                <div id="payment-component"/>
                <div id="payment-button-component"/>
            </div>
        </>
    );
}
