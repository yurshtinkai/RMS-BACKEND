import express from 'express';
import multer from 'multer';
import { uploadRegistrarProfilePhoto, getRegistrarProfilePhoto, deleteRegistrarProfilePhoto } from '../controllers/registrarPhotoController';
import { dashboardAuthMiddleware } from '../middleware/sessionAuthMiddleware';

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/registrar-photos/');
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

// Registrar photo upload routes
router.post('/upload', dashboardAuthMiddleware, upload.single('photo'), uploadRegistrarProfilePhoto);
router.get('/profile', dashboardAuthMiddleware, getRegistrarProfilePhoto);
router.delete('/profile', dashboardAuthMiddleware, deleteRegistrarProfilePhoto);

export default router;
