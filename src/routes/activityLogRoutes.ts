import express from 'express';
import { 
    getUserActivityLogs, 
    getAllActivityLogs, 
    getUserActivitySummary 
} from '../controllers/activityLogController';
import { registrarOrAccountingSessionAuthMiddleware, registrarSessionAuthMiddleware } from '../middleware/sessionAuthMiddleware';

const router = express.Router();

// Get activity logs for a specific user (registrar/accounting can view any user)
router.get('/user/:userId', registrarOrAccountingSessionAuthMiddleware, getUserActivityLogs);

// Get activity summary for a user (registrar/accounting only)
router.get('/user/:userId/summary', registrarOrAccountingSessionAuthMiddleware, getUserActivitySummary);

// Get all activity logs (registrar only)
router.get('/', registrarSessionAuthMiddleware, getAllActivityLogs);

export default router;
