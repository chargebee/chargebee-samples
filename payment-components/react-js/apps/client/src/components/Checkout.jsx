import {useEffect, useRef, useState} from 'react';
import {createPaymentIntent, submitCheckout} from '../api.js';

// Chargebee.js can pass an Error, a string or a plain object to onError.
const getErrorMessage = (error) => {
    if (typeof error === 'string') {
        return error;
    }
    return error?.message || JSON.stringify(error);
};

export default function Checkout() {
    // The message shown above the payment form.
    // type is one of: loading, ready, processing, success, error.
    const [status, setStatus] = useState({type: 'loading', message: 'Loading payment options…'});

    // In development, React runs the effect below twice (React StrictMode).
    // This makes sure the payment components are set up only once, with one payment intent.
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
            // Send the payment intent ID to your server to create the subscription.
            console.log(paymentIntent, extra);
            setStatus({type: 'processing', message: 'Payment authorized. Creating your subscription…'});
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
            // The value you return decides the message shown inside the payment component.
            // The payment button component ignores it.
            // This sample already shows the error above the payment form, so return false to hide it inside the component.
            return false;
            // To show Chargebee's default message (`error.message`) inside the component, return nothing.
            // To show your own message, return a string.
            // If Chargebee has a translated message for the error, the translated message is shown instead.
            // For example:
            // return "We couldn't process your payment. Try again or use another payment method.";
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

        const setUpPaymentComponents = async () => {
            // Your Chargebee site and publishable API key, from apps/client/.env.
            const site = import.meta.env.VITE_CHARGEBEE_SITE;
            const publishableKey = import.meta.env.VITE_CHARGEBEE_PUBLISHABLE_KEY;
            if (!site || !publishableKey) {
                showError('Set VITE_CHARGEBEE_SITE and VITE_CHARGEBEE_PUBLISHABLE_KEY in apps/client/.env ' +
                    '(see .env.example), then restart the dev server.');
                return;
            }

            try {
                const chargebee = window.Chargebee.init({
                    site: site,
                    publishableKey: publishableKey,
                });

                // Ask your server to create a payment intent for the amount to collect.
                const paymentIntent = await createPaymentIntent();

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

                const paymentComponentOptions = {
                    paymentIntent: paymentIntent,
                    layout: {
                        type: 'tab',
                        showRadioButtons: true,
                    },
                    paymentMethods: {
                        sortOrder: ['card', 'paypal_express_checkout', 'google_pay', 'apple_pay'],
                        allowed: ['apple_pay', 'paypal_express_checkout', 'card', 'google_pay'],
                    },
                };

                const components = chargebee.components(componentOptions);

                const paymentComponent = components.create(
                    'payment',
                    paymentComponentOptions,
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

        setUpPaymentComponents();
    }, []);

    // Hide the payment form while the subscription is being created and after it is created.
    const hideForm = status.type === 'processing' || status.type === 'success';

    return (
        <>
            {status.message && <p className={`status ${status.type}`}>{status.message}</p>}
            {/* Chargebee.js shows the payment form and the pay button inside these two elements. */}
            <div hidden={hideForm}>
                <div id="payment-component"/>
                <div id="payment-button-component"/>
            </div>
        </>
    );
}
