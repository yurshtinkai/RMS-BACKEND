import { Request, Response, NextFunction } from 'express';
import { UserModel, sequelize } from '../database';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { Transaction } from 'sequelize';

// Configure upload directory for registrar photos 
const REGISTRAR_UPLOAD_DIR = path.join(__dirname, '../../uploads/registrar-photos');
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif'];

// Ensure upload directory exists
if (!fs.existsSync(REGISTRAR_UPLOAD_DIR)) {
    fs.mkdirSync(REGISTRAR_UPLOAD_DIR, { recursive: true });
    console.log('📁 Created registrar photos directory:', REGISTRAR_UPLOAD_DIR);
}

export const uploadRegistrarProfilePhoto = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        console.log('📸 Registrar photo upload started');
        
        if (!req.file) {
            console.log('❌ No file uploaded');
            res.status(400).json({ message: 'No file uploaded' });
            return;
        }

        // Get the authenticated user's ID from the request (set by middleware)
        const userId = req.user?.id;
        console.log('📸 Registrar User ID from middleware:', userId);
        
        if (!userId) {
            console.log('❌ Registrar user not authenticated');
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
        const newFilePath = path.join(REGISTRAR_UPLOAD_DIR, fileName);

        // Rename file to unique name
        fs.renameSync(req.file.path, newFilePath);

        // Generate URL for the photo
        const photoUrl = `/uploads/registrar-photos/${fileName}`;
        console.log('📸 Registrar photo uploaded successfully:', {
            fileName,
            photoUrl,
            fullPath: newFilePath,
            userId,
            uploadDir: REGISTRAR_UPLOAD_DIR,
            fileExists: fs.existsSync(newFilePath)
        });

        // Update user profile with photo URL
        console.log('📸 Fetching registrar user from database...');
        const user = await UserModel.findByPk(userId);
        if (!user) {
            console.log('❌ Registrar user not found in database');
            // Delete uploaded file
            fs.unlinkSync(newFilePath);
            res.status(404).json({ message: 'User not found' });
            return;
        }

        console.log('📸 Registrar user found:', { id: user.id, idNumber: user.idNumber, role: user.role });

        // Delete old photo if exists
        if (user.profilePhoto) {
            console.log('📸 Deleting old registrar photo:', user.profilePhoto);
            const oldPhotoPath = path.join(__dirname, '../..', user.profilePhoto);
            if (fs.existsSync(oldPhotoPath)) {
                fs.unlinkSync(oldPhotoPath);
                console.log('📸 Old registrar photo deleted');
            }
        }

        // Update user profile with registrar photo
        console.log('📸 Updating registrar user with new photo URL...');
        
        // Use transaction to prevent conflicts
        const transaction = await sequelize.transaction();
        try {
            await user.update({ profilePhoto: photoUrl }, { transaction });
            await transaction.commit();
            
            console.log('✅ Registrar profile photo updated successfully');
            res.status(200).json({
                message: 'Profile photo uploaded successfully',
                photoUrl: photoUrl,
                user: {
                    id: user.id,
                    idNumber: user.idNumber,
                    role: user.role,
                    firstName: user.firstName,
                    lastName: user.lastName
                }
            });
        } catch (error) {
            await transaction.rollback();
            console.error('❌ Error updating registrar profile photo:', error);
            // Delete uploaded file
            fs.unlinkSync(newFilePath);
            res.status(500).json({ message: 'Failed to update profile photo' });
        }
    } catch (error) {
        console.error('❌ Error in registrar photo upload:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

export const getRegistrarProfilePhoto = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        const userId = req.user?.id;
        console.log('📸 getRegistrarProfilePhoto - User ID:', userId);
        console.log('📸 getRegistrarProfilePhoto - User role:', req.user?.role);
        
        if (!userId) {
            console.log('❌ No user ID in request');
            res.status(401).json({ message: 'User not authenticated' });
            return;
        }

        const user = await UserModel.findByPk(userId);
        if (!user) {
            console.log('❌ User not found in database');
            res.status(404).json({ message: 'User not found' });
            return;
        }

        console.log('📸 User found:', { 
            id: user.id, 
            idNumber: user.idNumber, 
            role: user.role, 
            profilePhoto: user.profilePhoto 
        });

        // Check if the photo file actually exists
        let photoExists = false;
        if (user.profilePhoto) {
            const photoPath = path.join(__dirname, '../..', user.profilePhoto);
            photoExists = fs.existsSync(photoPath);
            console.log('📸 Photo file check:', {
                profilePhoto: user.profilePhoto,
                photoPath: photoPath,
                exists: photoExists,
                __dirname: __dirname,
                processCwd: process.cwd(),
                resolvedPath: path.resolve(process.cwd(), 'uploads', user.profilePhoto.replace('/uploads/', ''))
            });
        }

        res.status(200).json({
            profilePhoto: user.profilePhoto || null,
            photoExists: photoExists,
            user: {
                id: user.id,
                idNumber: user.idNumber,
                role: user.role,
                firstName: user.firstName,
                lastName: user.lastName
            }
        });
    } catch (error) {
        console.error('❌ Error fetching registrar profile photo:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

export const deleteRegistrarProfilePhoto = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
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
        if (user.profilePhoto) {
            const photoPath = path.join(__dirname, '../..', user.profilePhoto);
            if (fs.existsSync(photoPath)) {
                fs.unlinkSync(photoPath);
                console.log('📸 Registrar profile photo file deleted');
            }
        }
        // Update database to remove photo URL
        await user.update({ profilePhoto: undefined });
        
        console.log('✅ Registrar profile photo deleted successfully');
        res.status(200).json({ message: 'Profile photo deleted successfully' });
    } catch (error) {
        console.error('❌ Error deleting registrar profile photo:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};