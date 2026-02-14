import express from 'express';
import { 
    getAllRequests, 
    getRequestById, 
    updateRequestStatus, 
    createRequest,
    deleteRequest,
    getStudentRequests,
    getRequestDocument,
    getRequestsByStudentId,
    requestDocumentFromAccounting,
    approveRequest,
    markAsPrinted,
    getStudentBilling
} from '../controllers/requestController';
import { authMiddleware, registrarMiddleware } from '../middleware/authMiddleware';
import { studentSessionAuthMiddleware, registrarSessionAuthMiddleware, registrarOrAccountingSessionAuthMiddleware, allRolesSessionAuthMiddleware } from '../middleware/sessionAuthMiddleware';
import upload from '../middleware/fileUpload';

const router = express.Router();

// Get all requests (registrar/accounting can see all, students see their own)
router.get('/', registrarOrAccountingSessionAuthMiddleware, getAllRequests);

// Get student's own requests (must come before /:id route)
router.get('/my-requests', studentSessionAuthMiddleware, getStudentRequests);
router.get('/student/:studentId', registrarSessionAuthMiddleware, getRequestsByStudentId);

// Create new request (all roles can create) - with file upload support
router.post('/', allRolesSessionAuthMiddleware, upload.array('documents', 5), createRequest);

// Get specific request by ID
router.get('/:id', registrarSessionAuthMiddleware, getRequestById);

// Get document by request ID and document index (registrar/accounting only)
router.get('/:id/document/:docIndex', registrarSessionAuthMiddleware, getRequestDocument);

// Update request status (registrar/accounting only)
router.patch('/:id', registrarSessionAuthMiddleware, updateRequestStatus);

// Delete request (registrar only)
router.delete('/:id', registrarSessionAuthMiddleware, deleteRequest);

// New workflow endpoints
// Registrar requests document from accounting
router.post('/:id/request-document', registrarSessionAuthMiddleware, requestDocumentFromAccounting);

// Registrar approves request after payment confirmation
router.post('/:id/approve', registrarSessionAuthMiddleware, approveRequest);

// Mark request as printed
router.post('/:id/print', registrarSessionAuthMiddleware, markAsPrinted);

// Get student billing information
router.get('/student/:studentId/billing', studentSessionAuthMiddleware, getStudentBilling);

export default router;