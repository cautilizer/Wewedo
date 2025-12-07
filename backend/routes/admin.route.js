// Admin routes: privileged user management.
import express from 'express';
import { setUserRole, listUsers } from '../controllers/admin.controller.js';
import { verifyToken } from '../middleware/verifyToken.js';
import { verifyAdmin } from '../middleware/verifyAdmin.js';

const router = express.Router();

// PUT /api/admin/users/:id/role
router.put('/users/:id/role', verifyToken, verifyAdmin, setUserRole);
router.get('/users', verifyToken, verifyAdmin, listUsers);

export default router;
