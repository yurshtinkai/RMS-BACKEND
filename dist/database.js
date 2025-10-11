"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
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
exports.AccountingModel = exports.SchedulesModel = exports.SubjectsModel = exports.EnrollmentModel = exports.SemesterModel = exports.SchoolYearModel = exports.CourseModel = exports.DepartmentModel = exports.StudentModel = exports.ActivityLogModel = exports.SettingsModel = exports.PaymentModel = exports.RequestModel = exports.NotificationModel = exports.RequirementsModel = exports.UserSessionModel = exports.StudentEnrollmentModel = exports.StudentRegistrationModel = exports.UserModel = exports.connectAndInitialize = exports.defineAssociations = exports.initializeModels = exports.sequelize = void 0;
const sequelize_1 = require("sequelize");
const dotenv_1 = __importDefault(require("dotenv"));
const mysql2_1 = __importDefault(require("mysql2"));
// Import all model initializers
const User_1 = require("./models/User");
Object.defineProperty(exports, "UserModel", { enumerable: true, get: function () { return User_1.User; } });
const Student_1 = require("./models/Student");
Object.defineProperty(exports, "StudentModel", { enumerable: true, get: function () { return Student_1.Student; } });
const Department_1 = require("./models/Department");
Object.defineProperty(exports, "DepartmentModel", { enumerable: true, get: function () { return Department_1.Department; } });
const Course_1 = require("./models/Course");
Object.defineProperty(exports, "CourseModel", { enumerable: true, get: function () { return Course_1.Course; } });
const SchoolYear_1 = require("./models/SchoolYear");
Object.defineProperty(exports, "SchoolYearModel", { enumerable: true, get: function () { return SchoolYear_1.SchoolYear; } });
const Semester_1 = require("./models/Semester");
Object.defineProperty(exports, "SemesterModel", { enumerable: true, get: function () { return Semester_1.Semester; } });
const Enrollment_1 = require("./models/Enrollment");
Object.defineProperty(exports, "EnrollmentModel", { enumerable: true, get: function () { return Enrollment_1.Enrollment; } });
const StudentRegistration_1 = require("./models/StudentRegistration");
Object.defineProperty(exports, "StudentRegistrationModel", { enumerable: true, get: function () { return StudentRegistration_1.StudentRegistration; } });
const Subjects_1 = require("./models/Subjects");
Object.defineProperty(exports, "SubjectsModel", { enumerable: true, get: function () { return Subjects_1.Subjects; } });
const Schedules_1 = require("./models/Schedules");
Object.defineProperty(exports, "SchedulesModel", { enumerable: true, get: function () { return Schedules_1.Schedules; } });
const StudentEnrollment_1 = require("./models/StudentEnrollment");
Object.defineProperty(exports, "StudentEnrollmentModel", { enumerable: true, get: function () { return StudentEnrollment_1.StudentEnrollment; } });
const UserSession_1 = require("./models/UserSession");
Object.defineProperty(exports, "UserSessionModel", { enumerable: true, get: function () { return UserSession_1.UserSession; } });
const Request_1 = require("./models/Request");
Object.defineProperty(exports, "RequestModel", { enumerable: true, get: function () { return Request_1.Request; } });
const Notification_1 = require("./models/Notification");
Object.defineProperty(exports, "NotificationModel", { enumerable: true, get: function () { return Notification_1.Notification; } });
const Accounting_1 = require("./models/Accounting");
Object.defineProperty(exports, "AccountingModel", { enumerable: true, get: function () { return Accounting_1.Accounting; } });
const Requirements_1 = require("./models/Requirements");
Object.defineProperty(exports, "RequirementsModel", { enumerable: true, get: function () { return Requirements_1.Requirements; } });
const Payment_1 = require("./models/Payment");
Object.defineProperty(exports, "PaymentModel", { enumerable: true, get: function () { return Payment_1.Payment; } });
const Settings_1 = require("./models/Settings");
Object.defineProperty(exports, "SettingsModel", { enumerable: true, get: function () { return Settings_1.Settings; } });
const ActivityLog_1 = require("./models/ActivityLog");
Object.defineProperty(exports, "ActivityLogModel", { enumerable: true, get: function () { return ActivityLog_1.ActivityLog; } });
// Load environment variables
dotenv_1.default.config();
// check if we are in production
const isProduction = process.env.NODE_ENV === 'production';
// Database configuration
const DB_HOST = process.env.DB_HOST || 'localhost';
const DB_USER = process.env.DB_USER || 'root';
const DB_PASSWORD = process.env.DB_PASSWORD || 'root';
const DB_NAME = process.env.DB_NAME;
const DB_PORT = parseInt(process.env.DB_PORT || '3306');
// Create Sequelize instance
exports.sequelize = new sequelize_1.Sequelize({
    dialect: 'mysql',
    host: DB_HOST,
    username: DB_USER,
    password: DB_PASSWORD,
    database: DB_NAME,
    port: DB_PORT,
    dialectModule: mysql2_1.default,
    dialectOptions: {
        // MySQL2 configuration
        supportBigNumbers: true,
        bigNumberStrings: true,
        dateStrings: true,
        decimalNumbers: true,
        connectTimeout: 60000,
        acquireTimeout: 60000,
        timeout: 60000
    },
    logging: isProduction ? false : console.log,
    pool: {
        max: 5,
        min: 0,
        acquire: 30000,
        idle: 10000
    }
});
// Initialize all models
const initializeModels = () => {
    console.log('🔄 Initializing models...');
    // Initialize core models first
    (0, User_1.initUser)(exports.sequelize);
    (0, StudentRegistration_1.initStudentRegistration)(exports.sequelize);
    (0, UserSession_1.initUserSession)(exports.sequelize);
    (0, Request_1.initRequest)(exports.sequelize);
    (0, Notification_1.initNotification)(exports.sequelize);
    (0, StudentEnrollment_1.initStudentEnrollment)(exports.sequelize);
    (0, Requirements_1.initRequirements)(exports.sequelize);
    (0, Payment_1.initPayment)(exports.sequelize);
    (0, Settings_1.initSettings)(exports.sequelize);
    (0, ActivityLog_1.initActivityLog)(exports.sequelize);
    (0, Student_1.initStudent)(exports.sequelize);
    (0, Department_1.initDepartment)(exports.sequelize);
    (0, Course_1.initCourse)(exports.sequelize);
    (0, SchoolYear_1.initSchoolYear)(exports.sequelize);
    (0, Semester_1.initSemester)(exports.sequelize);
    (0, Enrollment_1.initEnrollment)(exports.sequelize);
    (0, StudentRegistration_1.initStudentRegistration)(exports.sequelize);
    (0, Subjects_1.initSubjects)(exports.sequelize);
    (0, Schedules_1.initSchedules)(exports.sequelize);
    (0, StudentEnrollment_1.initStudentEnrollment)(exports.sequelize);
    (0, UserSession_1.initUserSession)(exports.sequelize);
    (0, Request_1.initRequest)(exports.sequelize);
    (0, Notification_1.initNotification)(exports.sequelize);
    (0, Accounting_1.initAccounting)(exports.sequelize);
};
exports.initializeModels = initializeModels;
// Define associations
const defineAssociations = () => {
    // User associations
    User_1.User.hasOne(Student_1.Student, { foreignKey: 'userId' });
    Student_1.Student.belongsTo(User_1.User, { foreignKey: 'userId' });
    // A User (who is a student) has one Accounting record
    User_1.User.hasOne(Accounting_1.Accounting, { foreignKey: 'studentId', as: 'accounting' });
    Accounting_1.Accounting.belongsTo(User_1.User, { foreignKey: 'studentId', as: 'user' });
    // Department associations
    Department_1.Department.hasMany(Course_1.Course, { foreignKey: 'departmentId' });
    Course_1.Course.belongsTo(Department_1.Department, { foreignKey: 'departmentId' });
    // Course associations
    Course_1.Course.hasMany(Student_1.Student, { foreignKey: 'courseId' });
    Student_1.Student.belongsTo(Course_1.Course, { foreignKey: 'courseId' });
    // Schedule associations
    Schedules_1.Schedules.belongsTo(Subjects_1.Subjects, { foreignKey: 'subjectId' });
    Subjects_1.Subjects.hasMany(Schedules_1.Schedules, { foreignKey: 'subjectId' });
    // Enrollment associations
    Enrollment_1.Enrollment.belongsTo(Student_1.Student, { foreignKey: 'studentId' });
    Student_1.Student.hasMany(Enrollment_1.Enrollment, { foreignKey: 'studentId' });
    Enrollment_1.Enrollment.belongsTo(Schedules_1.Schedules, { foreignKey: 'scheduleId' });
    Schedules_1.Schedules.hasMany(Enrollment_1.Enrollment, { foreignKey: 'scheduleId' });
    // Student Registration associations
    StudentRegistration_1.StudentRegistration.belongsTo(User_1.User, { foreignKey: 'userId' });
    User_1.User.hasMany(StudentRegistration_1.StudentRegistration, { foreignKey: 'userId' });
    // Student Registration associations (NEW - Student to StudentRegistration)
    Student_1.Student.belongsTo(StudentRegistration_1.StudentRegistration, { foreignKey: 'studentRegistrationId' });
    StudentRegistration_1.StudentRegistration.hasOne(Student_1.Student, { foreignKey: 'studentRegistrationId' });
    // Subjects associations
    Subjects_1.Subjects.hasMany(Schedules_1.Schedules, { foreignKey: 'subjectId' });
    Schedules_1.Schedules.belongsTo(Subjects_1.Subjects, { foreignKey: 'subjectId' });
    // Student Enrollment associations
    StudentEnrollment_1.StudentEnrollment.belongsTo(Student_1.Student, { foreignKey: 'studentId' });
    Student_1.Student.hasMany(StudentEnrollment_1.StudentEnrollment, { foreignKey: 'studentId' });
    StudentEnrollment_1.StudentEnrollment.belongsTo(Schedules_1.Schedules, { foreignKey: 'scheduleId' });
    Schedules_1.Schedules.hasMany(StudentEnrollment_1.StudentEnrollment, { foreignKey: 'scheduleId' });
    // Request associations
    Request_1.Request.belongsTo(User_1.User, { foreignKey: 'studentId', as: 'student' });
    User_1.User.hasMany(Request_1.Request, { foreignKey: 'studentId', as: 'requests' });
    // Activity Log associations
    ActivityLog_1.ActivityLog.belongsTo(User_1.User, { foreignKey: 'userId', as: 'user' });
    User_1.User.hasMany(ActivityLog_1.ActivityLog, { foreignKey: 'userId', as: 'activityLogs' });
    // Notification associations
    Notification_1.Notification.belongsTo(User_1.User, { foreignKey: 'userId' });
    User_1.User.hasMany(Notification_1.Notification, { foreignKey: 'userId' });
    Notification_1.Notification.belongsTo(Request_1.Request, { foreignKey: 'requestId' });
    Request_1.Request.hasMany(Notification_1.Notification, { foreignKey: 'requestId' });
};
exports.defineAssociations = defineAssociations;
// Connect to database and initialize
const connectAndInitialize = () => __awaiter(void 0, void 0, void 0, function* () {
    try {
        console.log('🔌 Attempting to connect to database...');
        console.log(`📍 Host: ${DB_HOST}:${DB_PORT}`);
        console.log(`👤 User: ${DB_USER}`);
        console.log(`🗄️  Database: ${DB_NAME}`);
        // Informative log when falling back to default DB name
        if (!DB_NAME) {
            throw new Error('DB_NAME environment variable is required. Please check your .env file.');
        }
        // Create database if it doesn't exist
        const mysql = require('mysql2/promise');
        const connection = yield mysql.createConnection({
            host: DB_HOST,
            user: DB_USER,
            password: DB_PASSWORD,
            port: DB_PORT
        });
        yield connection.query(`CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\`;`);
        yield connection.end();
        console.log(`✅ Database '${DB_NAME}' ensured to exist.`);
        // Test connection
        yield exports.sequelize.authenticate();
        console.log('✅ Database connection established successfully.');
        // Initialize models
        (0, exports.initializeModels)();
        console.log('✅ Models initialized successfully.');
        // Small delay to ensure all models are properly loaded
        yield new Promise(resolve => setTimeout(resolve, 200));
        // Re-check models after delay
        console.log('🔍 Checking models after initialization...');
        console.log('UserModel:', !!User_1.User);
        console.log('StudentRegistrationModel:', !!StudentRegistration_1.StudentRegistration);
        console.log('RequestModel:', !!Request_1.Request);
        console.log('NotificationModel:', !!Notification_1.Notification);
        console.log('StudentEnrollmentModel:', !!StudentEnrollment_1.StudentEnrollment);
        // Define associations
        (0, exports.defineAssociations)();
        console.log('✅ Model associations defined successfully.');
        // Database sync - ensure all tables exist with correct structure
        try {
            yield exports.sequelize.sync({ alter: true }); // This will create missing tables and alter existing ones
            console.log('✅ Database tables created/synced successfully.');
        }
        catch (syncError) {
            console.warn('⚠️ Database sync had issues, but continuing...');
            console.warn('Sync error:', syncError instanceof Error ? syncError.message : String(syncError));
            // Continue anyway - the server can still work with existing tables
        }
        const { seedInitialData } = yield Promise.resolve().then(() => __importStar(require('./seedData')));
        yield seedInitialData();
        // Create sample admin user if it doesn't exist
        const adminUser = yield User_1.User.findOne({
            where: { idNumber: 'A001' }
        });
        if (!adminUser) {
            const bcrypt = require('bcrypt');
            const hashedPassword = yield bcrypt.hash('adminpass', 10);
            yield User_1.User.create({
                idNumber: 'A001',
                password: hashedPassword,
                role: 'admin',
                firstName: 'Admin',
                lastName: 'User',
                email: 'admin@benedicto.edu.ph',
                isActive: true
            });
            console.log('✅ Sample admin user created (A001/adminpass)');
        }
        // Create sample accounting user if it doesn't exist
        const accountingUser = yield User_1.User.findOne({
            where: { idNumber: 'ACC01' }
        });
        if (!accountingUser) {
            const bcrypt = require('bcrypt');
            const hashedPassword = yield bcrypt.hash('accpass', 10);
            yield User_1.User.create({
                idNumber: 'ACC01',
                password: hashedPassword,
                role: 'accounting',
                firstName: 'Accounting',
                lastName: 'User',
                email: 'accounting@benedicto.edu.ph',
                isActive: true
            });
            console.log('✅ Sample accounting user created (ACC01/accpass)');
        }
        // Initialize default settings
        const { initializeDefaultSettings } = yield Promise.resolve().then(() => __importStar(require('./controllers/settingsController')));
        yield initializeDefaultSettings();
        console.log('✅ Default settings initialized');
        console.log('🎉 Database initialization completed successfully!');
    }
    catch (error) {
        console.error('❌ Database initialization failed:');
        if (error instanceof Error) {
            console.error(`   Error: ${error.message}`);
            if (error.message.includes('ECONNREFUSED')) {
                console.error('   💡 Make sure MySQL server is running and accessible');
                console.error('   💡 Check if the host and port are correct');
            }
            else if (error.message.includes('Access denied')) {
                console.error('   💡 Check your username and password');
            }
            else if (error.message.includes('Unknown database')) {
                console.error('   💡 Make sure the database exists');
            }
        }
        else {
            console.error('   Unknown error:', error);
        }
        throw error;
    }
});
exports.connectAndInitialize = connectAndInitialize;
