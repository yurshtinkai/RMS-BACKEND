import express from 'express';
import { uploadDocument, sendAnnouncement, getRequirementsStatus, updateRequirementStatus, getAllDocuments, getDocumentById } from '../controllers/requirementsController';
import { registrarSessionAuthMiddleware } from '../middleware/sessionAuthMiddleware';
import upload from '../middleware/fileUpload';

const router = express.Router();

// Apply authentication middleware to all routes
router.use(registrarSessionAuthMiddleware);

// Upload a requirement document
router.post('/upload', upload.single('document'), uploadDocument);

// Send announcement to student about requirements
router.post('/announcement', sendAnnouncement);

// Get requirements status for a student
router.get('/status/:idNo', getRequirementsStatus);

// Update requirement status
router.put('/status', updateRequirementStatus);

// Get all documents for registrar review
router.get('/registrar/documents', getAllDocuments);

// Get document by ID for viewing
router.get('/registrar/documents/:documentId', getDocumentById);

export default router;
