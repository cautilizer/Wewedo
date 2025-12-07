// User self-service routes.
import express from 'express';
import { getMe, updateMe, requestEmailChange, verifyEmailChange } from '../controllers/user.controller.js';
import { verifyToken } from '../middleware/verifyToken.js';

const router = express.Router();

router.get('/me', verifyToken, getMe);
router.put('/me', verifyToken, updateMe);
router.post('/change-email/request', verifyToken, requestEmailChange);
router.get('/change-email/verify', verifyEmailChange);

export default router;
