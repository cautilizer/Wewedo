// Product controller: CRUD + real‑time broadcasts.
import { Product } from "../models/product.model.js";
import path from "path";

// List products newest first.
export const getProducts = async (req, res) => {
    try {
        const products = await Product.find().sort({ createdAt: -1 });
        res.status(200).json({ success: true, products });
    } catch (error) {
        console.log('Error in getProducts', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
};

// Fetch single product by Mongo _id.
export const getProductById = async (req, res) => {
    try {
        const { id } = req.params;
        const product = await Product.findById(id);
        
        if (!product) {
            return res.status(404).json({ success: false, message: 'Product not found' });
        }
        
        res.status(200).json({ success: true, product });
    } catch (error) {
        console.log('Error in getProductById', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
};

// Create product (admin only) and emit socket update.
export const createProduct = async (req, res) => {
    try {
        const { title, description, price, quantity } = req.body;
        
        // Check if product with same title already exists
        const existingProduct = await Product.findOne({ title: { $regex: new RegExp(`^${title}$`, 'i') } });
        if (existingProduct) {
            return res.status(400).json({ success: false, message: 'A product with this name already exists' });
        }
        
        let imageUrl;
        if (req.file) {
            // store relative path to serve statically
            imageUrl = `/uploads/${req.file.filename}`;
        }

        const product = new Product({ title, description, price, quantity: quantity || 0, imageUrl, createdBy: req.userId });
        await product.save();

        // broadcast update
        const io = req.app.get('io');
        if (io) io.emit('productsUpdated');

        res.status(201).json({ success: true, product });
    } catch (error) {
        console.log('Error in createProduct', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
};

// Update product data; optional image replacement.
export const updateProduct = async (req, res) => {
    try {
        const { id } = req.params;
        const { title, description, price, quantity } = req.body;
        
        // Check if another product with same title exists (excluding current product)
        const existingProduct = await Product.findOne({ 
            title: { $regex: new RegExp(`^${title}$`, 'i') },
            _id: { $ne: id }
        });
        if (existingProduct) {
            return res.status(400).json({ success: false, message: 'A product with this name already exists' });
        }
        
        const update = { title, description, price, quantity: quantity || 0 };
        if (req.file) update.imageUrl = `/uploads/${req.file.filename}`;

        const product = await Product.findByIdAndUpdate(id, update, { new: true });

        const io = req.app.get('io');
        if (io) io.emit('productsUpdated');

        res.status(200).json({ success: true, product });
    } catch (error) {
        console.log('Error in updateProduct', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
};

// Delete product; clients refresh via socket.
export const deleteProduct = async (req, res) => {
    try {
        const { id } = req.params;
        await Product.findByIdAndDelete(id);

        const io = req.app.get('io');
        if (io) io.emit('productsUpdated');

        res.status(200).json({ success: true, message: 'Product deleted' });
    } catch (error) {
        console.log('Error in deleteProduct', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
};
