import express from 'express';
import { getAllStudentAccounts, resetStudentPassword, getRegistrarProfile, changeRegistrarPassword, updateRegistrarProfile } from '../controllers/accountController';
import { registrarSessionAuthMiddleware, sessionAuthMiddleware, dashboardAuthMiddleware } from '../middleware/sessionAuthMiddleware';

const router = express.Router();

// Test endpoint without authentication
router.get('/test', (req, res) => {
    res.json({ message: 'Account routes are working', timestamp: new Date().toISOString() });
});

// Debug endpoint to check database
router.get('/debug', async (req, res) => {
    try {
        const { UserModel, StudentRegistrationModel } = require('../database');
        const userCount = await UserModel.count({ where: { role: 'student' } });
        const registrationCount = await StudentRegistrationModel.count();
        res.json({
            message: 'Database debug info',
            userCount,
            registrationCount,
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        res.status(500).json({ error: (error as Error).message });
    }
});

// Test endpoint to get all students without authentication
router.get('/test-students', async (req, res) => {
    try {
        const { getAllStudentAccounts } = require('../controllers/accountController');
        await getAllStudentAccounts(req, res, () => { });
    } catch (error) {
        res.status(500).json({ error: (error as Error).message });
    }
});

// Test endpoint with session authentication
router.get('/test-auth', registrarSessionAuthMiddleware, (req, res) => {
    res.json({
        message: 'Authentication working!',
        user: req.user,
        timestamp: new Date().toISOString()
    });
});

// Existing route to get all accounts
router.get('/', dashboardAuthMiddleware, getAllStudentAccounts);

router.patch('/:id/reset-password', dashboardAuthMiddleware, resetStudentPassword);

// Registrar/Accounting profile routes
router.get('/profile', sessionAuthMiddleware, getRegistrarProfile);
router.post('/change-password', sessionAuthMiddleware, changeRegistrarPassword);
router.post('/update-profile', sessionAuthMiddleware, updateRegistrarProfile);

export default router;