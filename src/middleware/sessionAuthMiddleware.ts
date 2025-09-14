import { Request, Response, NextFunction } from 'express';
import { UserSessionModel, UserModel } from '../database';
import { Op } from 'sequelize';



export const sessionAuthMiddleware = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        // Get session token from cookies or headers
        const sessionToken = req.cookies?.sessionToken || req.headers['x-session-token'] as string;
        
        if (!sessionToken) {
            res.status(401).json({ message: 'No session token provided' });
            return;
        }

        // Find valid session in database
        const session = await UserSessionModel.findOne({
            where: {
                sessionToken: sessionToken,
                expiresAt: {
                    [Op.gt]: new Date() // expiresAt > current time
                }
            }
        });

        if (!session) {
            res.status(401).json({ message: 'Invalid or expired session' });
            return;
        }

        // Get user details separately
        const user = await UserModel.findByPk(session.userId);
        if (!user) {
            res.status(401).json({ message: 'User not found' });
            return;
        }

        // Set user info in request
        req.user = {
            id: session.userId,
            role: user.role,
            idNumber: user.idNumber,
            firstName: user.firstName,
            lastName: user.lastName
        };

        console.log('✅ Student session auth successful - User set:', req.user);
        next();
    } catch (error) {
        console.error('Session auth error:', error);
        res.status(500).json({ message: 'Authentication error' });
    }
};

export const adminSessionAuthMiddleware = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        // First authenticate the session
        const sessionToken = req.cookies?.sessionToken || req.headers['x-session-token'] as string;
        
        console.log('🔐 Admin session auth - Headers:', req.headers);
        console.log('🔐 Admin session auth - Cookies:', req.cookies);
        console.log('🔐 Admin session auth - Session token:', sessionToken ? 'EXISTS' : 'MISSING');
        
        if (!sessionToken || sessionToken === 'null' || sessionToken === 'undefined') {
            res.status(401).json({ message: 'No session token provided' });
            return;
        }

        // Find valid session in database
        const session = await UserSessionModel.findOne({
            where: {
                sessionToken: sessionToken,
                expiresAt: {
                    [Op.gt]: new Date() // expiresAt > current time
                }
            }
        });

        if (!session) {
            res.status(401).json({ message: 'Invalid or expired session' });
            return;
        }

        // Get user details separately
        const user = await UserModel.findByPk(session.userId);
        if (!user) {
            res.status(401).json({ message: 'User not found' });
            return;
        }

        // Check if user is an admin
        if (user.role !== 'admin') {
            res.status(403).json({ message: 'Access restricted to administrators only' });
            return;
        }

        // Set user info in request
        req.user = {
            id: session.userId,
            role: user.role,
            idNumber: user.idNumber,
            firstName: user.firstName,
            lastName: user.lastName
        };

        next();
    } catch (error) {
        console.error('Admin session auth error:', error);
        res.status(500).json({ message: 'Authentication error' });
    }
};

export const accountingSessionAuthMiddleware = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        // First authenticate the session
        const sessionToken = req.cookies?.sessionToken || req.headers['x-session-token'] as string;
        
        console.log('🔐 Accounting session auth - Session token:', sessionToken ? 'EXISTS' : 'MISSING');
        
        if (!sessionToken || sessionToken === 'null' || sessionToken === 'undefined') {
            res.status(401).json({ message: 'No session token provided' });
            return;
        }

        // Find valid session in database
        const session = await UserSessionModel.findOne({
            where: {
                sessionToken: sessionToken,
                expiresAt: {
                    [Op.gt]: new Date() // expiresAt > current time
                }
            }
        });

        if (!session) {
            res.status(401).json({ message: 'Invalid or expired session' });
            return;
        }

        // Get user details separately
        const user = await UserModel.findByPk(session.userId);
        if (!user) {
            res.status(401).json({ message: 'User not found' });
            return;
        }

        // Check if user is accounting or admin
        if (user.role !== 'accounting' && user.role !== 'admin') {
            res.status(403).json({ message: 'Access restricted to accounting staff only' });
            return;
        }

        // Set user info in request
        req.user = {
            id: session.userId,
            role: user.role,
            idNumber: user.idNumber,
            firstName: user.firstName,
            lastName: user.lastName
        };

        next();
    } catch (error) {
        console.error('Accounting session auth error:', error);
        res.status(500).json({ message: 'Authentication error' });
    }
};

export const adminOrAccountingSessionAuthMiddleware = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        // First authenticate the session
        const sessionToken = req.cookies?.sessionToken || req.headers['x-session-token'] as string;
        
        console.log('🔐 Admin/Accounting session auth - Session token:', sessionToken ? 'EXISTS' : 'MISSING');
        
        if (!sessionToken || sessionToken === 'null' || sessionToken === 'undefined') {
            res.status(401).json({ message: 'No session token provided' });
            return;
        }

        // Find valid session in database
        const session = await UserSessionModel.findOne({
            where: {
                sessionToken: sessionToken,
                expiresAt: {
                    [Op.gt]: new Date() // expiresAt > current time
                }
            }
        });

        if (!session) {
            res.status(401).json({ message: 'Invalid or expired session' });
            return;
        }

        // Get user details separately
        const user = await UserModel.findByPk(session.userId);
        if (!user) {
            res.status(401).json({ message: 'User not found' });
            return;
        }

        // Check if user is admin or accounting
        if (user.role !== 'admin' && user.role !== 'accounting') {
            res.status(403).json({ message: 'Access restricted to administrators and accounting staff only' });
            return;
        }

        // Set user info in request
        req.user = {
            id: session.userId,
            role: user.role,
            idNumber: user.idNumber,
            firstName: user.firstName,
            lastName: user.lastName
        };

        next();
    } catch (error) {
        console.error('Admin/Accounting session auth error:', error);
        res.status(500).json({ message: 'Authentication error' });
    }
};

export const allRolesSessionAuthMiddleware = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        // First authenticate the session
        const sessionToken = req.cookies?.sessionToken || req.headers['x-session-token'] as string;
        
        console.log('🔐 All roles session auth - Session token:', sessionToken ? 'EXISTS' : 'MISSING');
        
        if (!sessionToken || sessionToken === 'null' || sessionToken === 'undefined') {
            res.status(401).json({ message: 'No session token provided' });
            return;
        }

        // Find valid session in database
        const session = await UserSessionModel.findOne({
            where: {
                sessionToken: sessionToken,
                expiresAt: {
                    [Op.gt]: new Date() // expiresAt > current time
                }
            }
        });

        if (!session) {
            res.status(401).json({ message: 'Invalid or expired session' });
            return;
        }

        // Get user details separately
        const user = await UserModel.findByPk(session.userId);
        if (!user) {
            res.status(401).json({ message: 'User not found' });
            return;
        }

        // Allow all valid roles
        if (!['student', 'admin', 'accounting'].includes(user.role)) {
            res.status(403).json({ message: 'Invalid user role' });
            return;
        }

        // Set user info in request
        req.user = {
            id: session.userId,
            role: user.role,
            idNumber: user.idNumber,
            firstName: user.firstName,
            lastName: user.lastName
        };

        next();
    } catch (error) {
        console.error('All roles session auth error:', error);
        res.status(500).json({ message: 'Authentication error' });
    }
};

export const studentSessionAuthMiddleware = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        // Get session token from cookies or headers
        const sessionToken = req.cookies?.sessionToken || req.headers['x-session-token'] as string;
        
        if (!sessionToken || sessionToken === 'null' || sessionToken === 'undefined') {
            res.status(401).json({ message: 'No session token provided' });
            return;
        }

        // Find valid session in database
        const session = await UserSessionModel.findOne({
            where: {
                sessionToken: sessionToken,
                expiresAt: {
                    [Op.gt]: new Date() // expiresAt > current time
                }
            }
        });

        if (!session) {
            res.status(401).json({ message: 'Invalid or expired session' });
            return;
        }

        // Get user details separately
        const user = await UserModel.findByPk(session.userId);
        
        if (!user) {
            res.status(401).json({ message: 'User not found' });
            return;
        }

        // Check if user is a student or admin (admins can also access student data)
        if (user.role !== 'student' && user.role !== 'admin') {
            res.status(403).json({ message: 'Access restricted to students and administrators only' });
            return;
        }

        // Set user info in request
        req.user = {
            id: session.userId,
            role: user.role,
            idNumber: user.idNumber,
            firstName: user.firstName,
            lastName: user.lastName
        };

        next();
    } catch (error) {
        console.error('Student session auth error:', error);
        res.status(500).json({ message: 'Authentication error' });
    }
};


export const accountingSessionAuthMiddleware = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        // Get session token from cookies or headers
        const sessionToken = req.cookies?.sessionToken || req.headers['x-session-token'] as string;
        
        if (!sessionToken) {
            res.status(401).json({ message: 'No session token provided' });
            return;
        }

        // Find a valid, non-expired session
        const session = await UserSessionModel.findOne({
            where: {
                sessionToken: sessionToken,
                expiresAt: {
                    [Op.gt]: new Date()
                }
            }
        });

        if (!session) {
            res.status(401).json({ message: 'Invalid or expired session' });
            return;
        }

        // Get the user associated with the session
        const user = await UserModel.findByPk(session.userId);
        if (!user) {
            res.status(401).json({ message: 'User not found' });
            return;
        }

        // IMPORTANT: Check if the user is 'accounting' OR 'admin'
        if (user.role !== 'accounting' && user.role !== 'admin') {
            res.status(403).json({ message: 'Access restricted to accounting or admin staff' });
            return;
        }

        // Attach user info to the request object
        req.user = {
            id: session.userId,
            role: user.role,
            idNumber: user.idNumber,
            firstName: user.firstName,
            lastName: user.lastName
        };

        next();
    } catch (error) {
        console.error('Accounting session auth error:', error);
        res.status(500).json({ message: 'Authentication error' });
    }
};