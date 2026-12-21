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

const paymentMethods = {
    sortOrder: ['card', 'paypal_express_checkout', 'google_pay', 'apple_pay'],
    allowed: ['apple_pay', 'paypal_express_checkout', 'card', 'google_pay'],
};

export default function Checkout() {
    // pending | ready | processing | success | error
    const [status, setStatus] = useState('pending');
    const [message, setMessage] = useState('Loading payment options…');

    // React StrictMode runs effects twice in development. The ref makes sure we create
    // only one payment intent and mount the components only once.
    const initialized = useRef(false);

    useEffect(() => {
        if (initialized.current) {
            return;
        }
        initialized.current = true;

        const showError = (error) => {
            console.error(error);
            setStatus('error');
            setMessage(error?.message || String(error));
        };

        const onSuccess = async (paymentIntent, extra) => {
            // Triggered once the payment intent is authorized.
            // Use the authorized payment intent to create the subscription on your server.
            console.log(paymentIntent, extra);
            setStatus('processing');
            setMessage('Payment authorized. Creating subscription…');
            try {
                const result = await submitCheckout(paymentIntent.id);
                console.log('checkout-complete', result);
                setStatus('success');
                setMessage(`Subscription ${result.subscription?.id} created successfully.`);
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
            try {
                const paymentIntent = await createPaymentIntent();

                const chargebee = window.Chargebee.init({
                    site: import.meta.env.VITE_CHARGEBEE_SITE,
                    publishableKey: import.meta.env.VITE_CHARGEBEE_PUBLISHABLE_KEY,
                });

                const components = chargebee.components(componentOptions);

                const paymentComponent = components.create(
                    'payment',
                    {
                        paymentIntent,
                        layout: {
                            type: 'tab',
                            showRadioButtons: true,
                        },
                        paymentMethods,
                    },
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

                setStatus('ready');
                setMessage('');
            } catch (error) {
                showError(error);
            }
        };

        mountComponents();
    }, []);

    const statusClass = status === 'error' ? 'error' : status === 'success' ? 'success' : 'loading';

    return (
        <>
            {message && <p className={`status ${statusClass}`}>{message}</p>}
            {/* Chargebee.js renders the payment components into these containers. */}
            <div id="payment-component"/>
            <div id="payment-button-component"/>
        </>
    );
}
