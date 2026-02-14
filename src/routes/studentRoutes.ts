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
    checkDuplicateIdNumber,
    checkDuplicateFullName,
    submitBalanceInquiry
} from '../controllers/studentController';
import { authMiddleware } from '../middleware/authMiddleware';
import { studentSessionAuthMiddleware, registrarSessionAuthMiddleware } from '../middleware/sessionAuthMiddleware';

const router = express.Router();
router.get('/me/balance', studentSessionAuthMiddleware, getMyBalance);
router.post('/balance-inquiry', studentSessionAuthMiddleware, submitBalanceInquiry);
// Student registration (no auth required - this creates the account)
router.post('/register', registerStudent);

// Debug endpoint
router.get('/debug', authMiddleware, debugStudentRegistration);

// Registrar routes for student management
router.get('/', registrarSessionAuthMiddleware, getAllStudents);

// Get current student profile (requires session authentication) - MUST be before /:id route
router.get('/profile', studentSessionAuthMiddleware, getCurrentStudentProfile);

// Registrar routes that use /:id parameter - MUST be after specific routes like /profile
router.get('/:id', registrarSessionAuthMiddleware, getStudentDetails);
router.put('/:id', registrarSessionAuthMiddleware, updateStudent);
router.delete('/:id', registrarSessionAuthMiddleware, deleteStudent);

// Create and enroll student (registrar only)
router.post('/create-and-enroll', registrarSessionAuthMiddleware, createAndEnrollStudent);

// Complete student registration with permanent data (requires session authentication)
router.post('/complete-registration', studentSessionAuthMiddleware, completeStudentRegistration);

// Get student registration data by user ID (registrar only)
router.get('/registration/:userId', getStudentRegistrationData);

// Get student enrolled subjects by year level and semester
router.get('/enrolled-subjects/:userId', getStudentEnrolledSubjects);

// Search user by ID number (registrar only)
router.get('/search/:idNumber', registrarSessionAuthMiddleware, searchUserByIdNumber);

// Update student registration data (registrar only)
router.put('/registration/:userId', registrarSessionAuthMiddleware, updateStudentRegistration);

// Update all approved registrations to enrolled status (registrar only)
router.put('/update-registration-statuses', registrarSessionAuthMiddleware, updateApprovedRegistrationsToEnrolled);

// Check for duplicate ID number (no auth required for registration form)
router.get('/check-duplicate-id/:idNumber', checkDuplicateIdNumber);

// Check for duplicate full name (no auth required for registration form)
router.post('/check-duplicate-name', checkDuplicateFullName);

export default router;