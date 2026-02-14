import { Request, Response, NextFunction } from 'express';
import { UserModel, UserSessionModel, ActivityLogModel } from '../database';
import { logActivity } from './activityLogController';
import bcrypt from 'bcrypt';
import crypto from 'crypto';

/**
 * Extended Express Request interface with user information
 */
interface ExpressRequest extends Request {
    user?: {
        id: number;
        role: 'student' | 'registrar' | 'accounting' | 'admin';
    };
}

/**
 * Generate a secure session token using crypto
 * @returns {string} A 64-character hexadecimal token
 */
const generateSessionToken = (): string => {
    return crypto.randomBytes(32).toString('hex');
};

/**
 * Create a new session for a user
 * @param {number} userId - The user ID to create session for
 * @param {number} expiresInHours - Hours until session expires (default: 87600 = 10 years)
 * @returns {Promise<string>} The generated session token
 */
export const createSession = async (userId: number, expiresInHours: number = 87600): Promise<string> => {
    const sessionToken = generateSessionToken();
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + expiresInHours);

    await UserSessionModel.create({
        userId,
        sessionToken,
        expiresAt
    });

    return sessionToken;
};

// Login and create session
export const loginAndCreateSession = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        const { idNumber, password } = req.body;

        if (!idNumber || !password) {
            res.status(400).json({ message: 'ID Number and password are required' });
            return;
        }

        // Find user by ID number
        const user = await UserModel.findOne({
            where: { idNumber, isActive: true }
        });

        if (!user) {
            res.status(401).json({ message: 'Invalid credentials' });
            return;
        }

        // Verify password
        const isValidPassword = await bcrypt.compare(password, user.password);
        if (!isValidPassword) {
            res.status(401).json({ message: 'Invalid credentials' });
            return;
        }

        // Create session
        const sessionToken = await createSession(user.id);

        // Log login event - this is handled by logActivity below

        // Return user info and session token
        // Log successful login activity
        await logActivity(
            user.id, 
            'login', 
            `User ${user.idNumber} logged in successfully via session`,
            req,
            { role: user.role, loginMethod: 'session' }
        );

        res.json({
            message: 'Login successful',
            user: {
                id: user.id,
                idNumber: user.idNumber,
                firstName: user.firstName,
                middleName: user.middleName,
                lastName: user.lastName,
                role: user.role
            },
            sessionToken,
            expiresIn: '10 years'
        });

    } catch (error) {
        console.error('Login error:', error);
        next(error);
    }
};

// Logout and destroy session
export const logoutAndDestroySession = async (req: ExpressRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
        const sessionToken = req.cookies?.sessionToken || req.headers['x-session-token'] as string;
        
        if (sessionToken) {
            // Find the session to get user info before destroying
            // First find the session
            const session = await UserSessionModel.findOne({
                where: { sessionToken }
            });

            if (session) {
                // Then get the user separately since we don't have a direct association
                const user = await UserModel.findByPk(session.userId);
                if (user) {
                    // Log logout activity
                    await logActivity(
                        session.userId, 
                        'logout', 
                        `User ${user.idNumber} logged out`,
                        req,
                        { role: user.role }
                    );
                }
                
                // Destroy session
                await UserSessionModel.destroy({
                    where: { sessionToken }
                });
            }
        }

        res.json({ message: 'Logout successful' });
    } catch (error) {
        console.error('Logout error:', error);
        next(error);
    }
};

// Get current session info
export const getCurrentSession = async (req: ExpressRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
        if (!req.user) {
            res.status(401).json({ message: 'Not authenticated' });
            return;
        }

        res.json({
            user: req.user,
            authenticated: true
        });
    } catch (error) {
        console.error('Get session error:', error);
        next(error);
    }
};
// Refresh session if it's close to expiring
export const refreshSession = async (req: ExpressRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
        const sessionToken = req.cookies?.sessionToken || req.headers['x-session-token'] as string;
        
        if (!sessionToken) {
            res.status(401).json({ message: 'No session token provided' });
            return;
        }

        // Find the session
        const session = await UserSessionModel.findOne({
            where: { sessionToken }
        });

        if (!session) {
            res.status(401).json({ message: 'Invalid session' });
            return;
        }

        // Check if session expires within the next 30 days
        const now = new Date();
        const expiresIn30Days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
        
        if (session.expiresAt <= expiresIn30Days) {
            // Extend session by 10 years
            const newExpiresAt = new Date();
            newExpiresAt.setHours(newExpiresAt.getHours() + 87600);
            
            await session.update({ expiresAt: newExpiresAt });
            
            res.json({
                message: 'Session refreshed',
                sessionToken: sessionToken, // Return the same session token
                expiresAt: newExpiresAt
            });
        } else {
            res.json({
                message: 'Session is still valid',
                sessionToken: sessionToken, // Return the same session token
                expiresAt: session.expiresAt
            });
        }
    } catch (error) {
        console.error('Session refresh error:', error);
        next(error);
    }
};

// Get login/logout history for a user
export const getLoginHistory = async (req: ExpressRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
        if (!req.user) {
            res.status(401).json({ message: 'Not authenticated' });
            return;
        }

        const { page = 1, limit = 50 } = req.query;
        const offset = (Number(page) - 1) * Number(limit);

        // Use ActivityLogModel instead of LoginHistoryModel
        const history = await ActivityLogModel.findAndCountAll({
            where: { 
                userId: req.user.id,
                action: ['login', 'logout'] // Only get login and logout actions
            },
            order: [['createdAt', 'DESC']],
            limit: Number(limit),
            offset: offset
        });

        // Format the response
        const formattedHistory = history.rows.map(record => ({
            id: record.id,
            action: record.action,
            date: record.createdAt.toLocaleDateString('en-US', {
                month: 'numeric',
                day: 'numeric',
                year: '2-digit'
            }),
            time: record.createdAt.toLocaleTimeString('en-US', {
                hour: 'numeric',
                minute: '2-digit',
                hour12: true
            }),
            ipAddress: record.ipAddress,
            userAgent: record.userAgent,
            description: record.description
        }));

        res.json({
            history: formattedHistory,
            totalCount: history.count,
            currentPage: Number(page),
            totalPages: Math.ceil(history.count / Number(limit))
        });

    } catch (error) {
        console.error('Get login history error:', error);
        next(error);
    }
};

// Get login/logout history for a specific student registrar only)
export const getStudentLoginHistory = async (req: ExpressRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
        if (!req.user || req.user.role !== 'registrar') {
            res.status(403).json({ message: 'Access restricted to registrar only' });
            return;
        }

        const { studentId } = req.params;
        const { page = 1, limit = 50 } = req.query;
        const offset = (Number(page) - 1) * Number(limit);

        if (!studentId) {
            res.status(400).json({ message: 'Student ID is required' });
            return;
        }

        const history = await ActivityLogModel.findAndCountAll({
            where: { 
                userId: studentId,
                action: ['login', 'logout'] // Only get login and logout actions
            },
            order: [['createdAt', 'DESC']],
            limit: Number(limit),
            offset: offset
        });

        // Format the response
        const formattedHistory = history.rows.map(record => ({
            id: record.id,
            action: record.action,
            date: record.createdAt.toLocaleDateString('en-US', {
                month: 'numeric',
                day: 'numeric',
                year: '2-digit'
            }),
            time: record.createdAt.toLocaleTimeString('en-US', {
                hour: 'numeric',
                minute: '2-digit',
                hour12: true
            }),
            ipAddress: record.ipAddress,
            userAgent: record.userAgent,
            description: record.description
        }));

        res.json({
            history: formattedHistory,
            totalCount: history.count,
            currentPage: Number(page),
            totalPages: Math.ceil(history.count / Number(limit))
        });

    } catch (error) {
        console.error('Get student login history error:', error);
        next(error);
    }
};
