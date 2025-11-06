import React from 'react';
import { loadStripe } from '@stripe/stripe-js';
import { createCheckoutSession } from '../api';

const stripePromise = loadStripe('your_stripe_public_key');

function SubscriptionPage() {
    const handleClick = async (event) => {
        const stripe = await stripePromise;
        const response = await createCheckoutSession();
        const session = response.data;
        const result = await stripe.redirectToCheckout({
            sessionId: session.id,
        });

        if (result.error) {
            console.error(result.error.message);
        }
    };

    return (
        <div>
            <h2>Subscribe to Premium</h2>
            <p>Unlock all content by subscribing to our premium plan for $10/month.</p>
            <button role="link" onClick={handleClick}>
                Subscribe
            </button>
        </div>
    );
}

export default SubscriptionPage;
