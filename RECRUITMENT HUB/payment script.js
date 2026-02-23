// Assuming you have included Stripe.js in your payment.html file
const stripe = Stripe('your-publishable-key-here'); // Replace with your actual publishable key

document.getElementById('payButton').addEventListener('click', async () => {
    const response = await fetch('/api/create-checkout-session', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ amount: 1000 }) // Amount in cents ($10)
    });

    const session = await response.json();
    if (session.id) {
        // Redirect to Checkout
        await stripe.redirectToCheckout({ sessionId: session.id });
    } else {
        alert('Payment failed. Please try again.');
    }
});

