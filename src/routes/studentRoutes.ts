import express from 'express';
import { getMyBalance } from '../controllers/accountingController';
import {
    createAndEnrollStudent,
    // getRegistrationStatus,
    getAllStudents,
    getStudentDetails,
    updateStudent,
    deleteStudent,
    registerStudent,
    debugStudentRegistration,
    completeStudentRegistration,
    getCurrentStudentProfile,
    getStudentRegistrationData,
    getStudentEnrolledSubjects,
    searchUserByIdNumber,
    updateStudentRegistration,
    updateApprovedRegistrationsToEnrolled,
    getStudentBalance,
    checkDuplicateIdNumber,
    checkDuplicateFullName
} from '../controllers/studentController';
import { authMiddleware } from '../middleware/authMiddleware';
import { studentSessionAuthMiddleware, adminSessionAuthMiddleware } from '../middleware/sessionAuthMiddleware';

const router = express.Router();
router.get('/me/balance', studentSessionAuthMiddleware, getMyBalance);
// Student registration (no auth required - this creates the account)
router.post('/register', registerStudent);

// Debug endpoint
router.get('/debug', authMiddleware, debugStudentRegistration);

// Admin routes for student management
router.get('/', adminSessionAuthMiddleware, getAllStudents);

// Get current student profile (requires session authentication) - MUST be before /:id route
router.get('/profile', studentSessionAuthMiddleware, getCurrentStudentProfile);

// Admin routes that use /:id parameter - MUST be after specific routes like /profile
router.get('/:id', adminSessionAuthMiddleware, getStudentDetails);
router.put('/:id', adminSessionAuthMiddleware, updateStudent);
router.delete('/:id', adminSessionAuthMiddleware, deleteStudent);

// Create and enroll student (admin only)
router.post('/create-and-enroll', adminSessionAuthMiddleware, createAndEnrollStudent);

// Complete student registration with permanent data (requires session authentication)
router.post('/complete-registration', studentSessionAuthMiddleware, completeStudentRegistration);

// Get student balance (requires session authentication)
router.get('/me/balance', studentSessionAuthMiddleware, getStudentBalance);

// Get student registration data by user ID (admin only)
router.get('/registration/:userId', getStudentRegistrationData);

// Get student enrolled subjects by year level and semester
router.get('/enrolled-subjects/:userId', getStudentEnrolledSubjects);

// Search user by ID number (admin only)
router.get('/search/:idNumber', adminSessionAuthMiddleware, searchUserByIdNumber);

// Update student registration data (admin only)
router.put('/registration/:userId', adminSessionAuthMiddleware, updateStudentRegistration);

// Update all approved registrations to enrolled status (admin only)
router.put('/update-registration-statuses', adminSessionAuthMiddleware, updateApprovedRegistrationsToEnrolled);

// Check for duplicate ID number (no auth required for registration form)
router.get('/check-duplicate-id/:idNumber', checkDuplicateIdNumber);

// Check for duplicate full name (no auth required for registration form)
router.post('/check-duplicate-name', checkDuplicateFullName);

export default router;