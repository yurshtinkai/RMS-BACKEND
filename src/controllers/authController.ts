import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { UserModel } from '../database';
import { logActivity } from './activityLogController';

const JWT_SECRET = process.env.JWT_SECRET || 'supersecretkey';

export const changePassword = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        const { currentPassword, newPassword } = req.body;
        const userId = (req as any).user?.id;

        if (!userId) {
            res.status(401).json({ message: 'User not authenticated' });
            return;
        }

        if (!currentPassword || !newPassword) {
            res.status(400).json({ message: 'Current password and new password are required' });
            return;
        }

        if (newPassword.length < 6) {
            res.status(400).json({ message: 'New password must be at least 6 characters long' });
            return;
        }

        const user = await UserModel.findByPk(userId);
        if (!user) {
            res.status(404).json({ message: 'User not found' });
            return;
        }

        // Verify current password
        const isCurrentPasswordValid = await (user as any).comparePassword(currentPassword);
        if (!isCurrentPasswordValid) {
            res.status(400).json({ message: 'Current password is incorrect' });
            return;
        }

        // Update password with manual hashing to ensure it's properly hashed
        console.log('🔐 Changing password for user:', user.idNumber);
        console.log('🔐 Old password hash:', user.password);
        
        // Manually hash the new password
        const salt = await bcrypt.genSalt(10);
        const hashedNewPassword = await bcrypt.hash(newPassword, salt);
        
        // Update the password directly with the hashed version
        await user.update({ password: hashedNewPassword });
        
        console.log('🔐 New password hash:', hashedNewPassword);
        console.log('🔐 Password change completed for user:', user.idNumber);

        // Log password change activity
        await logActivity(
            user.id,
            'password_change',
            `User ${user.idNumber} changed their password`,
            req,
            { role: user.role }
        );

        res.json({ message: 'Password changed successfully' });

    } catch (error) {
        console.error('Error changing password:', error);
        next(error);
    }
};

export const login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const { idNumber, password } = req.body;

    try {
        const user = await UserModel.findOne({ where: { idNumber } });

        if (!user) {
            // FIX: Removed 'return' from res.json() to prevent the function from returning a 'Response' object.
            res.status(400).json({ message: 'Invalid ID Number or password.' });
            return; // Explicitly return to exit the function.
        }

        // NOTE: Using '(user as any)' to call a custom method. Ensure 'comparePassword' exists on your User model.
        const isMatch = await (user as any).comparePassword(password);

        if (!isMatch) {
            // FIX: Removed 'return' here as well.
            res.status(400).json({ message: 'Invalid ID Number or password.' });
            return; // Explicitly return to exit the function.
        }

        const token = jwt.sign(
            // NOTE: Using '(user as any)' to access model properties.
            { id: (user as any).id, idNumber: (user as any).idNumber, role: (user as any).role },
            JWT_SECRET,
            { expiresIn: '1h' }
        );

        // Log successful login activity
        await logActivity(
            user.id, 
            'login', 
            `User ${user.idNumber} logged in successfully`,
            req,
            { role: user.role, loginMethod: 'password' }
        );

        res.json({ 
            token, 
            user: { 
                id: user.id, 
                idNumber: user.idNumber, 
                role: user.role,
                firstName: user.firstName,
                lastName: user.lastName,
                middleName: user.middleName
            } 
        });

    } catch (error) {
        console.error('Login error:', error);
        next(error); // Pass the error to the error-handling middleware
    }
};
