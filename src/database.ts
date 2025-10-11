import { Sequelize } from 'sequelize';
import dotenv from 'dotenv';
import mysql2 from 'mysql2';

// Import all model initializers
import { User as UserModel, initUser } from './models/User';
import { Student as StudentModel, initStudent } from './models/Student';
import { Department as DepartmentModel, initDepartment } from './models/Department';
import { Course as CourseModel, initCourse } from './models/Course';
import { SchoolYear as SchoolYearModel, initSchoolYear } from './models/SchoolYear';
import { Semester as SemesterModel, initSemester } from './models/Semester';
import { Enrollment as EnrollmentModel, initEnrollment } from './models/Enrollment';
import { StudentRegistration as StudentRegistrationModel, initStudentRegistration } from './models/StudentRegistration';
import { Subjects as SubjectsModel, initSubjects } from './models/Subjects';
import { Schedules as SchedulesModel, initSchedules } from './models/Schedules';
import { StudentEnrollment as StudentEnrollmentModel, initStudentEnrollment } from './models/StudentEnrollment';
import { UserSession as UserSessionModel, initUserSession } from './models/UserSession';
import { Request as RequestModel, initRequest } from './models/Request';
import { Notification as NotificationModel, initNotification } from './models/Notification';
import { Accounting as AccountingModel, initAccounting } from './models/Accounting';
import { Requirements as RequirementsModel, initRequirements } from './models/Requirements';
import { Payment as PaymentModel, initPayment } from './models/Payment';
import { Settings as SettingsModel, initSettings } from './models/Settings';
import { ActivityLog as ActivityLogModel, initActivityLog } from './models/ActivityLog';

// Load environment variables
dotenv.config();

// check if we are in production
const isProduction = process.env.NODE_ENV === 'production';

// Database configuration
const DB_HOST = process.env.DB_HOST || 'localhost';
const DB_USER = process.env.DB_USER || 'root';
const DB_PASSWORD = process.env.DB_PASSWORD || 'root';
const DB_NAME = process.env.DB_NAME;
const DB_PORT = parseInt(process.env.DB_PORT || '3306');

// Create Sequelize instance
export const sequelize = new Sequelize({
    dialect: 'mysql',
    host: DB_HOST,
    username: DB_USER,
    password: DB_PASSWORD,
    database: DB_NAME,
    port: DB_PORT,
    dialectModule: mysql2,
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
export const initializeModels = () => {
    console.log('🔄 Initializing models...');
    // Initialize core models first
    initUser(sequelize);
    initStudentRegistration(sequelize);
    initUserSession(sequelize);
    initRequest(sequelize);
    initNotification(sequelize);
    initStudentEnrollment(sequelize);
    initRequirements(sequelize);
    initPayment(sequelize);   
    initSettings(sequelize);
    initActivityLog(sequelize);
    initStudent(sequelize);
    initDepartment(sequelize);
    initCourse(sequelize);
    initSchoolYear(sequelize);
    initSemester(sequelize);
    initEnrollment(sequelize);
    initStudentRegistration(sequelize);
    initSubjects(sequelize);
    initSchedules(sequelize);
    initStudentEnrollment(sequelize);
    initUserSession(sequelize);
    initRequest(sequelize);
    initNotification(sequelize);
    initAccounting(sequelize);
};

// Define associations
export const defineAssociations = () => {
    // User associations
    UserModel.hasOne(StudentModel, { foreignKey: 'userId' });
    StudentModel.belongsTo(UserModel, { foreignKey: 'userId' });

     // A User (who is a student) has one Accounting record
    UserModel.hasOne(AccountingModel, { foreignKey: 'studentId', as: 'accounting' });
    AccountingModel.belongsTo(UserModel, { foreignKey: 'studentId', as: 'user' });

    // Department associations
    DepartmentModel.hasMany(CourseModel, { foreignKey: 'departmentId' });
    CourseModel.belongsTo(DepartmentModel, { foreignKey: 'departmentId' });

    // Course associations
    CourseModel.hasMany(StudentModel, { foreignKey: 'courseId' });
    StudentModel.belongsTo(CourseModel, { foreignKey: 'courseId' });

    // Schedule associations
    SchedulesModel.belongsTo(SubjectsModel, { foreignKey: 'subjectId' });
    SubjectsModel.hasMany(SchedulesModel, { foreignKey: 'subjectId' });

    // Enrollment associations
    EnrollmentModel.belongsTo(StudentModel, { foreignKey: 'studentId' });
    StudentModel.hasMany(EnrollmentModel, { foreignKey: 'studentId' });
    EnrollmentModel.belongsTo(SchedulesModel, { foreignKey: 'scheduleId' });
    SchedulesModel.hasMany(EnrollmentModel, { foreignKey: 'scheduleId' });

    // Student Registration associations
    StudentRegistrationModel.belongsTo(UserModel, { foreignKey: 'userId' });
    UserModel.hasMany(StudentRegistrationModel, { foreignKey: 'userId' });

    // Student Registration associations (NEW - Student to StudentRegistration)
    StudentModel.belongsTo(StudentRegistrationModel, { foreignKey: 'studentRegistrationId' });
    StudentRegistrationModel.hasOne(StudentModel, { foreignKey: 'studentRegistrationId' });

    // Subjects associations
    SubjectsModel.hasMany(SchedulesModel, { foreignKey: 'subjectId' });
    SchedulesModel.belongsTo(SubjectsModel, { foreignKey: 'subjectId' });

    // Student Enrollment associations
    StudentEnrollmentModel.belongsTo(StudentModel, { foreignKey: 'studentId' });
    StudentModel.hasMany(StudentEnrollmentModel, { foreignKey: 'studentId' });
    StudentEnrollmentModel.belongsTo(SchedulesModel, { foreignKey: 'scheduleId' });
    SchedulesModel.hasMany(StudentEnrollmentModel, { foreignKey: 'scheduleId' });

    // Request associations
    RequestModel.belongsTo(UserModel, { foreignKey: 'studentId', as: 'student' });
    UserModel.hasMany(RequestModel, { foreignKey: 'studentId', as: 'requests' });

    // Activity Log associations
    ActivityLogModel.belongsTo(UserModel, { foreignKey: 'userId', as: 'user' });
    UserModel.hasMany(ActivityLogModel, { foreignKey: 'userId', as: 'activityLogs' });

    // Notification associations
    NotificationModel.belongsTo(UserModel, { foreignKey: 'userId' });
    UserModel.hasMany(NotificationModel, { foreignKey: 'userId' });
    NotificationModel.belongsTo(RequestModel, { foreignKey: 'requestId' });
    RequestModel.hasMany(NotificationModel, { foreignKey: 'requestId' });
};

// Connect to database and initialize
export const connectAndInitialize = async () => {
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
        const connection = await mysql.createConnection({
            host: DB_HOST,
            user: DB_USER,
            password: DB_PASSWORD,
            port: DB_PORT
        });
        await connection.query(`CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\`;`);
        await connection.end();
        console.log(`✅ Database '${DB_NAME}' ensured to exist.`);

        // Test connection
        await sequelize.authenticate();
        console.log('✅ Database connection established successfully.');

        // Initialize models
        initializeModels();
        console.log('✅ Models initialized successfully.');

        // Small delay to ensure all models are properly loaded
        await new Promise(resolve => setTimeout(resolve, 200));

        // Re-check models after delay
        console.log('🔍 Checking models after initialization...');
        console.log('UserModel:', !!UserModel);
        console.log('StudentRegistrationModel:', !!StudentRegistrationModel);
        console.log('RequestModel:', !!RequestModel);
        console.log('NotificationModel:', !!NotificationModel);
        console.log('StudentEnrollmentModel:', !!StudentEnrollmentModel);

        // Define associations
        defineAssociations();
        console.log('✅ Model associations defined successfully.');



        // Database sync - ensure all tables exist with correct structure
        try {
            await sequelize.sync({ alter: true }); // This will create missing tables and alter existing ones
            console.log('✅ Database tables created/synced successfully.');
        } catch (syncError) {
            console.warn('⚠️ Database sync had issues, but continuing...');
            console.warn('Sync error:', syncError instanceof Error ? syncError.message : String(syncError));
            // Continue anyway - the server can still work with existing tables
        }

        const { seedInitialData } = await import('./seedData');
        await seedInitialData();

        // Create sample admin user if it doesn't exist
        const adminUser = await UserModel.findOne({
            where: { idNumber: 'A001' }
        });

        if (!adminUser) {
            const bcrypt = require('bcrypt');
            const hashedPassword = await bcrypt.hash('adminpass', 10);
            
            await UserModel.create({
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
        const accountingUser = await UserModel.findOne({
            where: { idNumber: 'ACC01' }
        });

        if (!accountingUser) {
            const bcrypt = require('bcrypt');
            const hashedPassword = await bcrypt.hash('accpass', 10);
            
            await UserModel.create({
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
        const { initializeDefaultSettings } = await import('./controllers/settingsController');
        await initializeDefaultSettings();
        console.log('✅ Default settings initialized');

        console.log('🎉 Database initialization completed successfully!');
        
    } catch (error) {
        console.error('❌ Database initialization failed:');
        if (error instanceof Error) {
            console.error(`   Error: ${error.message}`);
            if (error.message.includes('ECONNREFUSED')) {
                console.error('   💡 Make sure MySQL server is running and accessible');
                console.error('   💡 Check if the host and port are correct');
            } else if (error.message.includes('Access denied')) {
                console.error('   💡 Check your username and password');
            } else if (error.message.includes('Unknown database')) {
                console.error('   💡 Make sure the database exists');
            }
        } else {
            console.error('   Unknown error:', error);
        }
        throw error;
    }
};

// Export models for use in other parts of the application
export {
    UserModel,
    StudentRegistrationModel,
    StudentEnrollmentModel,
    UserSessionModel,
    RequirementsModel,
    NotificationModel,
    RequestModel,
    PaymentModel,
    SettingsModel,
    ActivityLogModel,
    // Add missing models that are needed by controllers
    StudentModel,
    DepartmentModel,
    CourseModel,
    SchoolYearModel,
    SemesterModel,
    EnrollmentModel,
    SubjectsModel,
    SchedulesModel,
    AccountingModel
};