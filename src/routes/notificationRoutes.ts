import express from 'express';
import { getMyNotifications, markAllAsRead, markNotificationAsRead, clearAllNotifications, getNotificationsByStudentId } from '../controllers/notificationController';
import { studentSessionAuthMiddleware, registrarSessionAuthMiddleware } from '../middleware/sessionAuthMiddleware';

const router = express.Router();

// Route to get a user's notifications
router.get('/', studentSessionAuthMiddleware, getMyNotifications);

// Route to get notifications by student ID (registrar only)
router.get('/student/:studentId', registrarSessionAuthMiddleware, getNotificationsByStudentId);

// Route to mark all notifications as read
router.patch('/read', studentSessionAuthMiddleware, markAllAsRead);

// Route to mark a specific notification as read
router.patch('/:id/read', studentSessionAuthMiddleware, markNotificationAsRead);
router.delete('/', studentSessionAuthMiddleware, clearAllNotifications);

export default router;