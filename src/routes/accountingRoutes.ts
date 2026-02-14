import express from 'express';
import { 
    getStudentBalanceById, 
    updateStudentBalance,
    getBalanceInquiries,
    updateStudentBalanceById,
    resolveBalanceInquiry
} from '../controllers/accountingController';
import { accountingSessionAuthMiddleware } from '../middleware/sessionAuthMiddleware';

const router = express.Router();

// --- Routes for Accounting Staff ---
// These routes are protected and can only be accessed by users with the 'accounting' or 'registrar' role.

// GET a student's balance by their user ID
router.get('/:studentId/balance', accountingSessionAuthMiddleware, getStudentBalanceById);

// PUT (update) a student's balance by their user ID
router.put('/:studentId/balance', accountingSessionAuthMiddleware, updateStudentBalance);

// Balance Inquiry Routes
router.get('/balance-inquiries', accountingSessionAuthMiddleware, getBalanceInquiries);
router.post('/update-balance', accountingSessionAuthMiddleware, updateStudentBalanceById);
router.put('/resolve-inquiry/:inquiryId', accountingSessionAuthMiddleware, resolveBalanceInquiry);

export default router;