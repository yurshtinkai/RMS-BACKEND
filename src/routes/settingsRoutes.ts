import express from 'express';
import {
    getSettings,
    updateSetting,
    deleteSetting
} from '../controllers/settingsController';
import { dashboardAuthMiddleware, registrarSessionAuthMiddleware } from '../middleware/sessionAuthMiddleware';

const router = express.Router();

// Get settings (public for login form, but can be filtered)
router.get('/', getSettings);

// Update/create setting (registrar only)
router.post('/', dashboardAuthMiddleware, updateSetting);
router.put('/', dashboardAuthMiddleware, updateSetting);

// Delete setting (registrar only)
router.delete('/:key', dashboardAuthMiddleware, deleteSetting);

export default router;
