import { Request, Response, NextFunction } from 'express';
import { UserModel, sequelize } from '../database';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { Transaction } from 'sequelize';

// Configure upload directory
const UPLOAD_DIR = path.join(__dirname, '../../uploads/profile-photos');
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif'];

// Ensure upload directory exists
if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

export const uploadProfilePhoto = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        console.log('📸 Registrar photo upload started');
        
        if (!req.file) {
            console.log('❌ No file uploaded');
            res.status(400).json({ message: 'No file uploaded' });
            return;
        }

        const { studentId } = req.params;
        console.log('📸 Student ID from params:', studentId);
        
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
        const newFilePath = path.join(UPLOAD_DIR, fileName);

        // Rename file to unique name
        fs.renameSync(req.file.path, newFilePath);

        // Generate URL for the photo
        const photoUrl = `/uploads/profile-photos/${fileName}`;
        console.log('📸 Registrar photo uploaded successfully:', {
            fileName,
            photoUrl,
            fullPath: newFilePath,
            studentId
        });

        // Update user profile with photo URL
        console.log('📸 Fetching user from database...');
        const user = await UserModel.findOne({ where: { idNumber: studentId } });
        if (!user) {
            console.log('❌ Student not found in database');
            // Delete uploaded file
            fs.unlinkSync(newFilePath);
            res.status(404).json({ message: 'Student not found' });
            return;
        }

        console.log('📸 Student found:', { id: user.id, idNumber: user.idNumber, role: user.role });

        // Delete old photo if exists
        if (user.profilePhoto) {
            console.log('📸 Deleting old registrar photo:', user.profilePhoto);
            const oldPhotoPath = path.join(__dirname, '../..', user.profilePhoto);
            if (fs.existsSync(oldPhotoPath)) {
                fs.unlinkSync(oldPhotoPath);
                console.log('📸 Old registrar photo deleted');
            }
        }

        // Update user profile
        console.log('📸 Updating user with new registrar photo URL...');
        
        // Use transaction to prevent conflicts
        const transaction = await sequelize.transaction();
        try {
            await user.update({ profilePhoto: photoUrl }, { transaction });
            await transaction.commit();
            console.log('📸 User updated successfully');
        } catch (error) {
            await transaction.rollback();
            console.error('❌ Transaction failed, rolling back:', error);
            // Delete uploaded file
            fs.unlinkSync(newFilePath);
            throw error;
        }

        res.json({ 
            message: 'Profile photo uploaded successfully',
            photoUrl: photoUrl
        });

    } catch (error) {
        console.error('❌ Error uploading profile photo:', error);
        next(error);
    }
};

export const deleteProfilePhoto = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        const { studentId } = req.params;

        const user = await UserModel.findOne({ where: { idNumber: studentId } });
        if (!user) {
            res.status(404).json({ message: 'Student not found' });
            return;
        }

        // Delete photo file if exists
        if (user.profilePhoto) {
            const photoPath = path.join(__dirname, '../..', user.profilePhoto);
            if (fs.existsSync(photoPath)) {
                fs.unlinkSync(photoPath);
            }
        }

        // Remove photo URL from user profile
        await user.update({ profilePhoto: undefined });

        res.json({ message: 'Profile photo deleted successfully' });

    } catch (error) {
        console.error('Error deleting profile photo:', error);
        next(error);
    }
};

export const getProfilePhoto = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        const { studentId } = req.params;

        const user = await UserModel.findOne({ where: { idNumber: studentId } });
        if (!user) {
            res.status(404).json({ message: 'Student not found' });
            return;
        }

        if (!user.profilePhoto) {
            res.status(404).json({ message: 'No profile photo found' });
            return;
        }

        const photoPath = path.join(__dirname, '../..', user.profilePhoto);
        
        if (!fs.existsSync(photoPath)) {
            res.status(404).json({ message: 'Photo file not found' });
            return;
        }

        // Send the photo file
        res.sendFile(photoPath);

    } catch (error) {
        console.error('Error getting profile photo:', error);
        next(error);
    }
};
