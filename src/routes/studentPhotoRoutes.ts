import express from 'express';
import multer from 'multer';
import { uploadStudentProfilePhoto, deleteStudentProfilePhoto, getStudentProfilePhoto } from '../controllers/studentPhotoController';
import { studentSessionAuthMiddleware } from '../middleware/sessionAuthMiddleware';

const router = express.Router();

// Configure multer for student file uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/student-photos/');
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

// Student photo upload routes (for students uploading their own photos)
router.post('/upload', studentSessionAuthMiddleware, upload.single('photo'), uploadStudentProfilePhoto);
router.delete('/', studentSessionAuthMiddleware, deleteStudentProfilePhoto);
router.get('/', studentSessionAuthMiddleware, getStudentProfilePhoto);

export default router;
