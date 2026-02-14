import express from 'express';
import {
    getAllSchoolYears,
    getSchoolYearById,
    createSchoolYear,
    updateSchoolYear,
    deleteSchoolYear
} from '../controllers/schoolYearController';
import { dashboardAuthMiddleware } from '../middleware/sessionAuthMiddleware';

const router = express.Router();

router.get('/', getAllSchoolYears);
router.get('/:id', getSchoolYearById);
router.post('/', dashboardAuthMiddleware, createSchoolYear);
router.put('/:id', dashboardAuthMiddleware, updateSchoolYear);
router.delete('/:id', dashboardAuthMiddleware, deleteSchoolYear);

export default router;
