import express from 'express';
import { getUserOrders, getOrderById, getAllOrders, updateOrderStatus } from '../controllers/order.controller.js';
import { verifyToken } from '../middleware/verifyToken.js';
import { verifyAdmin } from '../middleware/verifyAdmin.js';

const router = express.Router();

// User routes
router.get('/my-orders', getUserOrders);
router.get('/:id', getOrderById);

// Admin routes
router.get('/', verifyToken, verifyAdmin, getAllOrders);
router.put('/:id/status', verifyToken, verifyAdmin, updateOrderStatus);

export default router;
