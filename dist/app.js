"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config({ path: '.env' });
const express_1 = __importDefault(require("express"));
const logger_1 = require("./utils/logger");
const cors_1 = __importDefault(require("cors"));
const path_1 = __importDefault(require("path"));
const cookie_parser_1 = __importDefault(require("cookie-parser"));
const database_1 = require("./database");
const seedData_1 = require("./seedData");
const authRoutes_1 = __importDefault(require("./routes/authRoutes"));
const requestRoutes_1 = __importDefault(require("./routes/requestRoutes"));
const studentRoutes_1 = __importDefault(require("./routes/studentRoutes"));
const sessionRoutes_1 = __importDefault(require("./routes/sessionRoutes"));
const accountRoutes_1 = __importDefault(require("./routes/accountRoutes"));
const notificationRoutes_1 = __importDefault(require("./routes/notificationRoutes"));
// Import the new registration routes
const registrationRoutes_1 = __importDefault(require("./routes/registrationRoutes"));
// Import new routes for enrollment and subject management
const enrollmentRoutes_1 = __importDefault(require("./routes/enrollmentRoutes"));
const subjectRoutes_1 = __importDefault(require("./routes/subjectRoutes"));
const scheduleRoutes_1 = __importDefault(require("./routes/scheduleRoutes"));
const courseRoutes_1 = __importDefault(require("./routes/courseRoutes"));
const bsitCurriculumRoutes_1 = __importDefault(require("./routes/bsitCurriculumRoutes"));
const dashboardRoutes_1 = __importDefault(require("./routes/dashboardRoutes"));
const photoRoutes_1 = __importDefault(require("./routes/photoRoutes"));
const studentPhotoRoutes_1 = __importDefault(require("./routes/studentPhotoRoutes"));
const adminPhotoRoutes_1 = __importDefault(require("./routes/adminPhotoRoutes"));
const requirementsRoutes_1 = __importDefault(require("./routes/requirementsRoutes"));
const studentDocumentRoutes_1 = __importDefault(require("./routes/studentDocumentRoutes"));
const paymentRoutes_1 = __importDefault(require("./routes/paymentRoutes"));
const accountingRoutes_1 = __importDefault(require("./routes/accountingRoutes"));
const settingsRoutes_1 = __importDefault(require("./routes/settingsRoutes"));
const activityLogRoutes_1 = __importDefault(require("./routes/activityLogRoutes"));
const semesterRoutes_1 = __importDefault(require("./routes/semesterRoutes"));
const curriculumRoutes_1 = __importDefault(require("./routes/curriculumRoutes"));
dotenv_1.default.config();
const app = (0, express_1.default)();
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
app.use((0, cors_1.default)(corsOptions));
// Debug CORS configuration
if (isProduction) {
    console.log('🔧 CORS Configuration:', corsOptions);
    console.log('🌐 Frontend URL:', process.env.FRONTEND_URL);
}
app.use((0, cookie_parser_1.default)());
app.use(express_1.default.json({ limit: '10mb' }));
app.use(express_1.default.urlencoded({ extended: true, limit: '10mb' }));
// Production request logging
if (isProduction) {
    app.use(logger_1.requestLogger);
}
// Serve static files from the project's root 'uploads' directory
app.use('/api/uploads', express_1.default.static(path_1.default.resolve(process.cwd(), 'uploads')));
// Test endpoint to verify static file serving
app.get('/api/test-upload', (req, res) => {
    const uploadDir = path_1.default.resolve(process.cwd(), 'uploads');
    res.json({
        uploadDir,
        exists: require('fs').existsSync(uploadDir),
        profilePhotosDir: path_1.default.join(uploadDir, 'profile-photos'),
        profilePhotosExists: require('fs').existsSync(path_1.default.join(uploadDir, 'profile-photos'))
    });
});
// Health check endpoint for Render
app.get('/health', (req, res) => {
    res.status(200).json({
        status: 'OK',
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV || 'development'
    });
});
// --- Routes ---
app.use('/api/auth', authRoutes_1.default);
app.use('/api/requests', requestRoutes_1.default);
app.use('/api/sessions', sessionRoutes_1.default);
app.use('/api/accounts', accountRoutes_1.default);
app.use('/api/notifications', notificationRoutes_1.default);
// Add the new registration route
app.use('/api/register', registrationRoutes_1.default);
//balance
// Student enrollment routes (for student dashboard) - register BEFORE studentRoutes to avoid conflicts
app.use('/api/students', enrollmentRoutes_1.default);
// Student management routes (for admin functions like viewing student details)
app.use('/api/students', studentRoutes_1.default);
// Add new routes for enrollment and subject management
app.use('/api/enrollments', enrollmentRoutes_1.default);
app.use('/api/subjects', subjectRoutes_1.default);
app.use('/api/schedules', scheduleRoutes_1.default);
app.use('/api/courses', courseRoutes_1.default);
app.use('/api/bsit-curriculum', bsitCurriculumRoutes_1.default);
app.use('/api/admin/dashboard', dashboardRoutes_1.default);
app.use('/api/photos', photoRoutes_1.default);
app.use('/api/student-photos', studentPhotoRoutes_1.default);
app.use('/api/admin-photos', adminPhotoRoutes_1.default);
app.use('/api/requirements', requirementsRoutes_1.default);
app.use('/api/semesters', semesterRoutes_1.default);
app.use('/api/curriculum', curriculumRoutes_1.default);
app.use('/api/students', studentDocumentRoutes_1.default);
app.use('/api/payments', paymentRoutes_1.default);
app.use('/api/accounting', accountingRoutes_1.default);
app.use('/api/settings', settingsRoutes_1.default);
app.use('/api/activity-logs', activityLogRoutes_1.default);
// --- Error Handling Middleware ---
const errorHandlerMiddleware = (err, req, res, next) => {
    logger_1.logger.error("An error occurred:", err.message);
    // Handle multer errors specifically
    if (err.code === 'LIMIT_FILE_SIZE') {
        res.status(400).json({ message: 'File too large. Maximum size is 5MB.' });
        return;
    }
    if (err.code === 'LIMIT_UNEXPECTED_FILE') {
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
const startServer = () => __awaiter(void 0, void 0, void 0, function* () {
    try {
        // Initialize database and sync all models
        yield (0, database_1.connectAndInitialize)();
        logger_1.logger.info('🚀 Server starting up...');
        // Automatically seed BSIT curriculum and schedules
        try {
            logger_1.logger.info('🌱 Starting automatic data seeding...');
            yield (0, seedData_1.seedInitialData)();
            logger_1.logger.info('✅ Automatic seeding completed successfully!');
        }
        catch (seedError) {
            logger_1.logger.warn('⚠️  Warning: Automatic seeding failed, but server will continue:', seedError);
        }
        // Start the server
        app.listen(PORT, () => {
            logger_1.logger.info(`✅ Server running on port ${PORT}`);
            logger_1.logger.info(`🌐 API available at: http://localhost:${PORT}/api`);
            logger_1.logger.info(`📚 Database tables created/verified automatically`);
            logger_1.logger.info(`🌱 BSIT curriculum and schedules seeded automatically`);
            logger_1.logger.info(`🔑 Sample users created for testing`);
        });
    }
    catch (err) {
        logger_1.logger.error('❌ Unable to start the server:', err);
        process.exit(1);
    }
});
startServer();
exports.default = app;
