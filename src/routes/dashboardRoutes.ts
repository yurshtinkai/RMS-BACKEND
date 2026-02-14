import express from 'express';
import { getDashboardStats, getRecentActivity } from '../controllers/dashboardController';
import { dashboardAuthMiddleware } from '../middleware/sessionAuthMiddleware';

const router = express.Router();

// Dashboard statistics endpoint
router.get('/stats', dashboardAuthMiddleware, getDashboardStats);

// Recent activity endpoint
router.get('/recent-activity', dashboardAuthMiddleware, getRecentActivity);

export default router;
