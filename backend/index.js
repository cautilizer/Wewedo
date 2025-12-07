import express from "express"; // Main framework for building our web server
import dotenv from "dotenv"; // Loads environment variables from .env file (like secret keys)
import cookieParser from "cookie-parser"; // Helps us read and write cookies (for user sessions)
import http from 'http'; // Node.js built-in module for creating HTTP server
import { Server as IOServer } from 'socket.io'; // Real-time communication between server and browser
import path from 'path'; // Helps us work with file and folder paths
import cors from 'cors'; // Allows our frontend to talk to our backend (Cross-Origin Resource Sharing)

// Import our database 
import { connectDB } from "./db/connectDB.js";

// Import all our route files
import authRoutes from "./routes/auth.route.js"; // Handles login, signup, password reset
import productRoutes from "./routes/product.route.js"; // Handles product listings
import adminRoutes from "./routes/admin.route.js"; // Admin-only features
import userRoutes from "./routes/user.route.js"; // User profile management
import paymentRoutes from "./routes/payment.route.js"; // Stripe payment integration
import contactRoutes from "./routes/contact.route.js"; // Contact form submissions
import orderRoutes from "./routes/order.route.js"; // Order history and tracking

// Load environment variables 
dotenv.config();

// Create our Express application 
const app = express();

// Set the port number 
const PORT = process.env.PORT || 5000;

app.use('/api/payment/webhook', express.raw({ type: 'application/json' }));


// Allows our frontend ( that are running on different port) to communicate with backend
app.use(cors({ origin: true, credentials: true }));

app.use(express.json());

// Parse cookies from incoming requests so we can read authentication tokens
app.use(cookieParser());

// Any image uploaded will be accessible at /uploads/filename.jpg
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

// This allows users to access our website pages
const __dirname = path.dirname(new URL(import.meta.url).pathname);
const frontendPath = path.join(process.cwd(), 'frontend');
app.use(express.static(frontendPath));

// Map URL paths to their respective route handlers
app.use("/api/auth", authRoutes); // Authentication: login, signup, password reset
app.use("/api/products", productRoutes); // Product operations: get, create, update, delete
app.use("/api/admin", adminRoutes); // Admin operations: user management
app.use("/api/users", userRoutes); // User profile operations
app.use("/api/payment", paymentRoutes); // Stripe payment processing
app.use("/api/contact", contactRoutes); // Contact form submissions
app.use("/api/orders", orderRoutes); // Order history and management

const server = http.createServer(app);

const io = new IOServer(server, {
    cors: { origin: true, credentials: true }
});

app.set('io', io);

// Listen for new client connections
io.on('connection', (socket) => {
    console.log('New socket connected', socket.id);
    
    // Listen for disconnections
    socket.on('disconnect', () => {
        console.log('Socket disconnected', socket.id);
    });
});


// Start listening for incoming requests
server.listen(PORT, () => {
    // Connect to MongoDB database
    connectDB();
    console.log("Server is running on port: ", PORT);
});

