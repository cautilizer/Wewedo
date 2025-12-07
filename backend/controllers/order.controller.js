// Order controller: querying and updating order status.
import { Order } from '../models/order.model.js';

// List all orders for a buyer email.
export const getUserOrders = async (req, res) => {
    try {
        const { email } = req.query;
        
        if (!email) {
            return res.status(400).json({ success: false, message: 'Email is required' });
        }

        // Find all orders for this email, sorted by newest first
        const orders = await Order.find({ customerEmail: email })
            .sort({ createdAt: -1 })
            .populate('items.productId', 'title imageUrl');

        res.status(200).json({ success: true, orders });
    } catch (error) {
        console.error('Error in getUserOrders:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
};

// Fetch single order with populated product info.
export const getOrderById = async (req, res) => {
    try {
        const { id } = req.params;
        
        const order = await Order.findById(id)
            .populate('items.productId', 'title imageUrl');

        if (!order) {
            return res.status(404).json({ success: false, message: 'Order not found' });
        }

        res.status(200).json({ success: true, order });
    } catch (error) {
        console.error('Error in getOrderById:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
};

// Admin: list all orders.
export const getAllOrders = async (req, res) => {
    try {
        const orders = await Order.find()
            .sort({ createdAt: -1 })
            .populate('items.productId', 'title imageUrl');

        res.status(200).json({ success: true, orders });
    } catch (error) {
        console.error('Error in getAllOrders:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
};

// Admin: move order through fulfillment lifecycle.
export const updateOrderStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { orderStatus } = req.body;

        const order = await Order.findByIdAndUpdate(
            id,
            { orderStatus },
            { new: true }
        );

        if (!order) {
            return res.status(404).json({ success: false, message: 'Order not found' });
        }

        res.status(200).json({ success: true, order });
    } catch (error) {
        console.error('Error in updateOrderStatus:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
};
