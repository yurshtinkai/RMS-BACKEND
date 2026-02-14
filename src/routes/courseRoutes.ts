import express from 'express';
import {
    getAllCourses,
    getCourseById,
    getCoursesByDepartment,
    createCourse,
    updateCourse,
    deleteCourse
} from '../controllers/courseController';
import { dashboardAuthMiddleware } from '../middleware/sessionAuthMiddleware';

const router = express.Router();

// Public routes (no registrar required for viewing courses)
// Public routes (no registrar required for viewing courses)
router.get('/', getAllCourses);
router.get('/department/:departmentId', getAllCourses); // Public now
router.get('/:id', getCourseById);

// Protected routes (Admin/Registrar)
router.post('/', dashboardAuthMiddleware, createCourse);
router.put('/:id', dashboardAuthMiddleware, updateCourse);
router.delete('/:id', dashboardAuthMiddleware, deleteCourse);

export default router; 