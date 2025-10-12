import { Request, Response, NextFunction } from 'express';
import { UserModel, sequelize } from '../database';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { Transaction } from 'sequelize';

// Configure upload directory for student photos
const STUDENT_UPLOAD_DIR = path.join(__dirname, '../../uploads/student-photos');
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif'];

// Ensure upload directory exists
if (!fs.existsSync(STUDENT_UPLOAD_DIR)) {
    fs.mkdirSync(STUDENT_UPLOAD_DIR, { recursive: true });
}

export const uploadStudentProfilePhoto = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        console.log('📸 Student photo upload started');
        
        if (!req.file) {
            console.log('❌ No file uploaded');
            res.status(400).json({ message: 'No file uploaded' });
            return;
        }

        // Get the authenticated user's ID from the request (set by middleware)
        const userId = req.user?.id;
        console.log('📸 User ID from middleware:', userId);
        
        if (!userId) {
            console.log('❌ User not authenticated');
            res.status(401).json({ message: 'User not authenticated' });
            return;
        }
        
        // Validate file type
        if (!ALLOWED_TYPES.includes(req.file.mimetype)) {
            console.log('❌ Invalid file type:', req.file.mimetype);
            // Delete uploaded file
            fs.unlinkSync(req.file.path);
            res.status(400).json({ 
                message: 'Invalid file type. Only JPEG, PNG, and GIF are allowed.' 
            });
            return;
        }

        // Validate file size
        if (req.file.size > MAX_FILE_SIZE) {
            console.log('❌ File too large:', req.file.size);
            // Delete uploaded file
            fs.unlinkSync(req.file.path);
            res.status(400).json({ 
                message: 'File too large. Maximum size is 5MB.' 
            });
            return;
        }

        // Generate unique filename
        const fileExtension = path.extname(req.file.originalname);
        const fileName = `${uuidv4()}${fileExtension}`;
        const newFilePath = path.join(STUDENT_UPLOAD_DIR, fileName);

        // Rename file to unique name
        fs.renameSync(req.file.path, newFilePath);

        // Generate URL for the photo
        const photoUrl = `/uploads/student-photos/${fileName}`;
        console.log('📸 Student photo uploaded successfully:', {
            fileName,
            photoUrl,
            fullPath: newFilePath,
            userId
        });

        // Update user profile with photo URL
        console.log('📸 Fetching user from database...');
        const user = await UserModel.findByPk(userId);
        if (!user) {
            console.log('❌ User not found in database');
            // Delete uploaded file
            fs.unlinkSync(newFilePath);
            res.status(404).json({ message: 'User not found' });
            return;
        }

        console.log('📸 User found:', { id: user.id, idNumber: user.idNumber, role: user.role });

        // Delete old photo if exists
        if (user.studentSelfProfilePhoto) {
            console.log('📸 Deleting old student photo:', user.studentSelfProfilePhoto);
            const oldPhotoPath = path.join(__dirname, '../..', user.studentSelfProfilePhoto);
            if (fs.existsSync(oldPhotoPath)) {
                fs.unlinkSync(oldPhotoPath);
                console.log('📸 Old student photo deleted');
            }
        }

        // Update user profile with student self-uploaded photo
        console.log('📸 Updating user with new student photo URL...');
        
        // Use transaction with retry mechanism to prevent conflicts
        let retries = 3;
        let success = false;
        
        while (retries > 0 && !success) {
            const transaction = await sequelize.transaction();
            try {
                await user.update({ studentSelfProfilePhoto: photoUrl }, { transaction });
                await transaction.commit();
                console.log('📸 User updated successfully');
                success = true;
            } catch (error) {
                await transaction.rollback();
                console.error(`❌ Transaction failed (${4-retries} retries left), rolling back:`, error);
                retries--;
                
                if (retries === 0) {
                    console.error('❌ All retries failed, deleting uploaded file');
                    // Delete uploaded file
                    fs.unlinkSync(newFilePath);
                    throw error;
                }
                
                // Wait a bit before retrying
                await new Promise(resolve => setTimeout(resolve, 100));
            }
        }

        res.json({ 
            message: 'Student profile photo uploaded successfully',
            photoUrl: photoUrl
        });

    } catch (error) {
        console.error('❌ Error uploading student profile photo:', error);
        next(error);
    }
};

export const deleteStudentProfilePhoto = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        // Get the authenticated user's ID from the request
        const userId = req.user?.id;
        if (!userId) {
            res.status(401).json({ message: 'User not authenticated' });
            return;
        }

        const user = await UserModel.findByPk(userId);
        if (!user) {
            res.status(404).json({ message: 'User not found' });
            return;
        }

        // Delete photo file if exists
        if (user.studentSelfProfilePhoto) {
            const photoPath = path.join(__dirname, '../..', user.studentSelfProfilePhoto);
            if (fs.existsSync(photoPath)) {
                fs.unlinkSync(photoPath);
            }
        }

        // Remove photo URL from user profile
        await user.update({ studentSelfProfilePhoto: undefined });

        res.json({ message: 'Student profile photo deleted successfully' });

    } catch (error) {
        console.error('Error deleting student profile photo:', error);
        next(error);
    }
};

export const getStudentProfilePhoto = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        // Get the authenticated user's ID from the request
        const userId = req.user?.id;
        if (!userId) {
            res.status(401).json({ message: 'User not authenticated' });
            return;
        }

        const user = await UserModel.findByPk(userId);
        if (!user) {
            res.status(404).json({ message: 'User not found' });
            return;
        }

        if (!user.studentSelfProfilePhoto) {
            res.status(404).json({ message: 'No profile photo found' });
            return;
        }

        const photoPath = path.join(__dirname, '../..', user.studentSelfProfilePhoto);
        
        if (!fs.existsSync(photoPath)) {
            res.status(404).json({ message: 'Photo file not found' });
            return;
        }

        // Send the photo file
        res.sendFile(photoPath);

    } catch (error) {
        console.error('Error getting student profile photo:', error);
        next(error);
    }
};
