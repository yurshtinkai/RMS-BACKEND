import dotenv from 'dotenv';
dotenv.config({ path: '.env' });
import express, { Request, Response, NextFunction, ErrorRequestHandler } from 'express';
import { logger, requestLogger } from './utils/logger';

import cors from 'cors';
import path from 'path';
import cookieParser from 'cookie-parser';
import { sequelize, connectAndInitialize } from './database';
import { seedInitialData } from './seedData';
import authRoutes from './routes/authRoutes';
import requestRoutes from './routes/requestRoutes';
import studentRoutes from './routes/studentRoutes';
import sessionRoutes from './routes/sessionRoutes';
import accountRoutes from './routes/accountRoutes';
import notificationRoutes from './routes/notificationRoutes';
// Import the new registration routes
import registrationRoutes from './routes/registrationRoutes';
// Import new routes for enrollment and subject management
import enrollmentRoutes from './routes/enrollmentRoutes';
import subjectRoutes from './routes/subjectRoutes';
import scheduleRoutes from './routes/scheduleRoutes';
import courseRoutes from './routes/courseRoutes';
import bsitCurriculumRoutes from './routes/bsitCurriculumRoutes';
import dashboardRoutes from './routes/dashboardRoutes';
import photoRoutes from './routes/photoRoutes';
import studentPhotoRoutes from './routes/studentPhotoRoutes';
import adminPhotoRoutes from './routes/adminPhotoRoutes';
import requirementsRoutes from './routes/requirementsRoutes';

import studentDocumentRoutes from './routes/studentDocumentRoutes';
import paymentRoutes from './routes/paymentRoutes';
import accountingRoutes from './routes/accountingRoutes';
import settingsRoutes from './routes/settingsRoutes';
import activityLogRoutes from './routes/activityLogRoutes';
import semesterRoutes from './routes/semesterRoutes';
import curriculumRoutes from './routes/curriculumRoutes';


dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const isProduction = process.env.NODE_ENV === 'production';

app.set('json spaces', 7);
// --- Global Middleware ---
// CORS configuration for production
const corsOptions = {
    origin: isProduction
        ? [
            'https://benedictocollege-rms.onrender.com',
            process.env.FRONTEND_URL || 'https://benedictocollege-rms.onrender.com'
        ]
        : ['http://localhost:3000', 'http://localhost:3001'],
    credentials: true,
    optionsSuccessStatus: 200
};
app.use(cors(corsOptions));

// Debug CORS configuration
if (isProduction) {
    console.log('🔧 CORS Configuration:', corsOptions);
    console.log('🌐 Frontend URL:', process.env.FRONTEND_URL);
}

app.use(cookieParser());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Production request logging
if (isProduction) {
    app.use(requestLogger);
}

// Serve static files from the project's root 'uploads' directory
app.use('/api/uploads', express.static(path.resolve(process.cwd(), 'uploads')));

// Test endpoint to verify static file serving
app.get('/api/test-upload', (req: Request, res: Response) => {
    const uploadDir = path.resolve(process.cwd(), 'uploads');
    res.json({
        uploadDir,
        exists: require('fs').existsSync(uploadDir),
        profilePhotosDir: path.join(uploadDir, 'profile-photos'),
        profilePhotosExists: require('fs').existsSync(path.join(uploadDir, 'profile-photos'))
    });
});

// Health check endpoint for Render
app.get('/health', (req: Request, res: Response) => {
    res.status(200).json({
        status: 'OK',
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV || 'development'
    });
});

// Temporary password fix endpoint (remove after use)
app.post('/fix-passwords', async (req: Request, res: Response) => {
    try {
        const bcrypt = require('bcrypt');
        const { UserModel } = require('./database');
        
        // Fix admin password
        const adminUser = await UserModel.findOne({ where: { idNumber: 'A001' } });
        if (adminUser) {
            const salt = await bcrypt.genSalt(10);
            const newHash = await bcrypt.hash('adminpass', salt);
            await adminUser.update({ password: newHash });
        }
        
        // Fix accounting password
        const accountingUser = await UserModel.findOne({ where: { idNumber: 'ACC01' } });
        if (accountingUser) {
            const salt = await bcrypt.genSalt(10);
            const newHash = await bcrypt.hash('accpass', salt);
            await accountingUser.update({ password: newHash });
        }
        
        res.json({ message: 'Passwords fixed successfully!' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to fix passwords' });
    }
});
// --- Routes ---
app.use('/api/auth', authRoutes);
app.use('/api/requests', requestRoutes);
app.use('/api/sessions', sessionRoutes);
app.use('/api/accounts', accountRoutes);
app.use('/api/notifications', notificationRoutes);
// Add the new registration route
app.use('/api/register', registrationRoutes);
//balance

// Student enrollment routes (for student dashboard) - register BEFORE studentRoutes to avoid conflicts
app.use('/api/students', enrollmentRoutes);

// Student management routes (for admin functions like viewing student details)
app.use('/api/students', studentRoutes);

// Add new routes for enrollment and subject management
app.use('/api/enrollments', enrollmentRoutes);
app.use('/api/subjects', subjectRoutes);
app.use('/api/schedules', scheduleRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/bsit-curriculum', bsitCurriculumRoutes);
app.use('/api/admin/dashboard', dashboardRoutes);
app.use('/api/photos', photoRoutes);
app.use('/api/student-photos', studentPhotoRoutes);
app.use('/api/admin-photos', adminPhotoRoutes);
app.use('/api/requirements', requirementsRoutes);
app.use('/api/semesters', semesterRoutes);
app.use('/api/curriculum', curriculumRoutes);
app.use('/api/students', studentDocumentRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/accounting', accountingRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/activity-logs', activityLogRoutes);

// --- Error Handling Middleware ---
const errorHandlerMiddleware = (err: any, req: Request, res: Response, next: NextFunction): void => {
    logger.error("An error occurred:", err.message);
    
    // Handle multer errors specifically
    if ((err as any).code === 'LIMIT_FILE_SIZE') {
        res.status(400).json({ message: 'File too large. Maximum size is 5MB.' });
        return;
    }
    
    if ((err as any).code === 'LIMIT_UNEXPECTED_FILE') {
        res.status(400).json({ message: 'Unexpected field name in file upload.' });
        return;
    }
    
    if (err && err.message && err.message.includes('File upload only supports')) {
        res.status(400).json({ message: err.message });
        return;
    }
    
    if (res.headersSent) {
        return next(err);
    }
    res.status(500).json({ message: err.message || 'An internal server error occurred.' });
};

app.use(errorHandlerMiddleware);


const startServer = async () => {
    try {
        // Initialize database and sync all models
        await connectAndInitialize();
        logger.info('🚀 Server starting up...');

        // Automatically seed BSIT curriculum and schedules
        try {
            logger.info('🌱 Starting automatic data seeding...');
            await seedInitialData();
            logger.info('✅ Automatic seeding completed successfully!');
        } catch (seedError) {
            logger.warn('⚠️  Warning: Automatic seeding failed, but server will continue:', seedError);
        }

        // Start the server
        app.listen(PORT, () => {
            logger.info(`✅ Server running on port ${PORT}`);
            logger.info(`🌐 API available at: http://localhost:${PORT}/api`);
            logger.info(`📚 Database tables created/verified automatically`);
            logger.info(`🌱 BSIT curriculum and schedules seeded automatically`);
            logger.info(`🔑 Sample users created for testing`);
        });

    } catch (err) {
        logger.error('❌ Unable to start the server:', err);
        process.exit(1);
    }
};

startServer();

export default app;