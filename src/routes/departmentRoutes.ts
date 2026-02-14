import express from 'express';
import {
    getAllDepartments,
    getDepartmentById,
    createDepartment,
    updateDepartment,
    deleteDepartment
} from '../controllers/departmentController';
import { dashboardAuthMiddleware } from '../middleware/sessionAuthMiddleware';

const router = express.Router();

router.get('/', getAllDepartments);
router.get('/:id', getDepartmentById);
router.post('/', dashboardAuthMiddleware, createDepartment);
router.put('/:id', dashboardAuthMiddleware, updateDepartment);
router.delete('/:id', dashboardAuthMiddleware, deleteDepartment);

export default router;
