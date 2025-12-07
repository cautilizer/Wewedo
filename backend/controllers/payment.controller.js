// Payment controller: Stripe checkout + verification + webhook.
import Stripe from 'stripe';
import dotenv from 'dotenv';
import { Product } from '../models/product.model.js';
import { Order } from '../models/order.model.js';

dotenv.config();

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

// Build Stripe session from cart items.
export const createCheckoutSession = async (req, res) => {
    try {
        const { items } = req.body;

        if (!items || items.length === 0) {
            return res.status(400).json({ success: false, message: 'No items in cart' });
        }

        // Create line items for Stripe
        const lineItems = items.map(item => {
            const productData = {
                name: item.title,
                images: item.imageUrl ? [item.imageUrl.startsWith('http') ? item.imageUrl : `${process.env.BASE_URL}${item.imageUrl}`] : [],
            };
            
            // Only add description if option exists
            if (item.option) {
                productData.description = `Option: ${item.option}`;
            }
            
            return {
                price_data: {
                    currency: 'myr',
                    product_data: productData,
                    unit_amount: Math.round(item.price * 100), // Convert to cents
                },
                quantity: item.quantity,
            };
        });

        // Create Stripe checkout session
        const session = await stripe.checkout.sessions.create({
            payment_method_types: ['card'],
            line_items: lineItems,
            mode: 'payment',
            success_url: `${process.env.CLIENT_URL}/payment-success.html?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${process.env.CLIENT_URL}/cart.html`,
            metadata: {
                userId: 'guest',
                cartItems: JSON.stringify(items.map(item => ({ productId: item.id || item._id, quantity: item.quantity }))),
            },
        });

        res.status(200).json({ success: true, sessionId: session.id, url: session.url });
    } catch (error) {
        console.error('Error creating checkout session:', error);
        res.status(500).json({ success: false, message: 'Failed to create checkout session' });
    }
};

// Confirm Stripe payment and create order once.
export const verifyPayment = async (req, res) => {
    try {
        const { sessionId } = req.body;

        if (!sessionId) {
            return res.status(400).json({ success: false, message: 'Session ID required' });
        }

        const session = await stripe.checkout.sessions.retrieve(sessionId);

        if (session.payment_status === 'paid') {
            // Check if order already exists to prevent duplicates
            const existingOrder = await Order.findOne({ stripeSessionId: sessionId });
            
            if (!existingOrder) {
                // Deduct product quantities from inventory and create order
                try {
                    const cartItems = JSON.parse(session.metadata.cartItems || '[]');
                    console.log('Processing cart items for quantity deduction:', cartItems);
                    
                    // Get full product details for order
                    const orderItems = [];
                    for (const item of cartItems) {
                        const product = await Product.findById(item.productId);
                        if (product) {
                            orderItems.push({
                                productId: product._id,
                                title: product.title,
                                price: product.price,
                                quantity: item.quantity,
                                imageUrl: product.imageUrl,
                                option: item.option || null
                            });
                            
                            // Deduct quantity
                            const updatedProduct = await Product.findByIdAndUpdate(
                                item.productId,
                                { $inc: { quantity: -item.quantity } },
                                { new: true }
                            );
                            console.log(`Updated product ${item.productId}: new quantity = ${updatedProduct?.quantity}`);
                        }
                    }

                    // Create order record
                    const order = new Order({
                        customerEmail: session.customer_email || session.customer_details?.email,
                        items: orderItems,
                        totalAmount: session.amount_total / 100,
                        stripeSessionId: sessionId,
                        paymentStatus: 'paid',
                        orderStatus: 'processing'
                    });
                    await order.save();
                    console.log('Order created:', order._id);

                    // Emit socket event for real-time updates
                    const io = req.app.get('io');
                    if (io) io.emit('productsUpdated');
                } catch (error) {
                    console.error('Error updating product quantities:', error);
                    console.error('Full error:', error.stack);
                }
            } else {
                console.log('Order already exists for session:', sessionId);
            }

            res.status(200).json({
                success: true,
                paymentStatus: session.payment_status,
                customerEmail: session.customer_email,
                amountTotal: session.amount_total / 100,
            });
        } else {
            res.status(400).json({
                success: false,
                message: 'Payment not completed',
                paymentStatus: session.payment_status,
            });
        }
    } catch (error) {
        console.error('Error verifying payment:', error);
        res.status(500).json({ success: false, message: 'Failed to verify payment' });
    }
};

// Stripe webhook: reacts to async payment events.
export const handleWebhook = async (req, res) => {
    const sig = req.headers['stripe-signature'];
    let event;

    try {
        event = stripe.webhooks.constructEvent(
            req.body,
            sig,
            process.env.STRIPE_WEBHOOK_SECRET
        );
    } catch (err) {
        console.error('Webhook signature verification failed:', err.message);
        return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    // Handle the event
    switch (event.type) {
        case 'checkout.session.completed':
            const session = event.data.object;
            console.log('Payment successful:', session.id);
            // Here you can update order status in database, send confirmation email, etc.
            break;
        case 'payment_intent.succeeded':
            const paymentIntent = event.data.object;
            console.log('PaymentIntent successful:', paymentIntent.id);
            break;
        case 'payment_intent.payment_failed':
            const failedPayment = event.data.object;
            console.log('Payment failed:', failedPayment.id);
            break;
        default:
            console.log(`Unhandled event type ${event.type}`);
    }

    res.json({ received: true });
};
