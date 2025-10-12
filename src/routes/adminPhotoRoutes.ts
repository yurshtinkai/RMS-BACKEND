import express from 'express';
import multer from 'multer';
import { uploadAdminProfilePhoto, getAdminProfilePhoto, deleteAdminProfilePhoto } from '../controllers/adminPhotoController';
import { adminSessionAuthMiddleware } from '../middleware/sessionAuthMiddleware';

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/admin-photos/');
    },
    filename: (req, file, cb) => {
        // Use original filename for now, will be renamed in controller
        cb(null, file.originalname);
    }
});

const upload = multer({ 
    storage: storage,
    limits: {
        fileSize: 5 * 1024 * 1024 // 5MB limit
    }
});

// Admin photo upload routes
router.post('/upload', adminSessionAuthMiddleware, upload.single('photo'), uploadAdminProfilePhoto);
router.get('/profile', adminSessionAuthMiddleware, getAdminProfilePhoto);
router.delete('/profile', adminSessionAuthMiddleware, deleteAdminProfilePhoto);

export default router;
