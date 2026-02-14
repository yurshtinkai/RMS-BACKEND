import express from 'express';
import {
    getStudentSchedule,
    getAllSchedules,
    getScheduleEnrolledStudents,
    checkDatabaseStructure,
    updateEnrollmentCounts,
    getEnrollmentStats,
    createSchedule,
    updateSchedule,
    deleteSchedule,
    getManageSchedules
} from '../controllers/scheduleController';
import { registrarSessionAuthMiddleware, studentSessionAuthMiddleware, dashboardAuthMiddleware } from '../middleware/sessionAuthMiddleware';

const router = express.Router();

// Get student's personal schedule (requires student authentication)
router.get('/student/:userId', studentSessionAuthMiddleware, getStudentSchedule);

// Get all schedules for registrar view (requires registrar authentication)
router.get('/registrar/all', dashboardAuthMiddleware, getAllSchedules);

// Get enrolled students for a specific schedule (requires registrar authentication)
router.get('/registrar/enrolled-students/:scheduleId', dashboardAuthMiddleware, getScheduleEnrolledStudents);

// Diagnostic route to check database structure (requires registrar authentication)
router.get('/registrar/diagnostic', registrarSessionAuthMiddleware, checkDatabaseStructure);

// Update enrollment counts in schedules table (requires registrar authentication)
router.post('/registrar/update-enrollment-counts', registrarSessionAuthMiddleware, updateEnrollmentCounts);

// Get enrollment statistics for debugging (requires registrar authentication)
router.get('/registrar/enrollment-stats', registrarSessionAuthMiddleware, getEnrollmentStats);

// --- Management Routes (Admin/Registrar) ---
router.get('/', dashboardAuthMiddleware, getManageSchedules);
router.post('/', dashboardAuthMiddleware, createSchedule);
router.put('/:id', dashboardAuthMiddleware, updateSchedule);
router.delete('/:id', dashboardAuthMiddleware, deleteSchedule);

export default router; 