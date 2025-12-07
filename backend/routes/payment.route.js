// Payment routes: Stripe session + verification + webhook.
import express from 'express';
import { createCheckoutSession, verifyPayment, handleWebhook } from '../controllers/payment.controller.js';

const router = express.Router();

// Create checkout session (no auth required - guests can checkout)
router.post('/create-checkout-session', createCheckoutSession);

// Verify payment status
router.post('/verify-payment', verifyPayment);

// Stripe webhook (use raw body)
router.post('/webhook', express.raw({ type: 'application/json' }), handleWebhook);

export default router;
