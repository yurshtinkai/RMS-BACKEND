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
        supportBigNumbers: true,
        bigNumberStrings: true,
        dateStrings: true,
        decimalNumbers: true,
        connectTimeout: 60000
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
    initSubjects(sequelize);
    initSchedules(sequelize);
    initAccounting(sequelize);
};

// Define associations
export const defineAssociations = () => {
    UserModel.hasOne(StudentModel, { foreignKey: 'userId' });
    StudentModel.belongsTo(UserModel, { foreignKey: 'userId' });

    UserModel.hasOne(AccountingModel, { foreignKey: 'studentId', as: 'accounting' });
    AccountingModel.belongsTo(UserModel, { foreignKey: 'studentId', as: 'user' });

    DepartmentModel.hasMany(CourseModel, { foreignKey: 'departmentId', as: 'courses' });
    CourseModel.belongsTo(DepartmentModel, { foreignKey: 'departmentId', as: 'department' });

    CourseModel.hasMany(StudentModel, { foreignKey: 'courseId' });
    StudentModel.belongsTo(CourseModel, { foreignKey: 'courseId' });

    SchedulesModel.belongsTo(SubjectsModel, { foreignKey: 'subjectId' });
    SubjectsModel.hasMany(SchedulesModel, { foreignKey: 'subjectId' });

    SubjectsModel.belongsTo(CourseModel, { foreignKey: 'courseId', as: 'course' });
    CourseModel.hasMany(SubjectsModel, { foreignKey: 'courseId', as: 'subjects' });

    EnrollmentModel.belongsTo(StudentModel, { foreignKey: 'studentId' });
    StudentModel.hasMany(EnrollmentModel, { foreignKey: 'studentId' });

    StudentRegistrationModel.belongsTo(UserModel, { foreignKey: 'userId' });
    UserModel.hasMany(StudentRegistrationModel, { foreignKey: 'userId' });

    StudentModel.belongsTo(StudentRegistrationModel, { foreignKey: 'studentRegistrationId' });
    StudentRegistrationModel.hasOne(StudentModel, { foreignKey: 'studentRegistrationId' });

    RequestModel.belongsTo(UserModel, { foreignKey: 'studentId', as: 'student' });
    UserModel.hasMany(RequestModel, { foreignKey: 'studentId', as: 'requests' });

    ActivityLogModel.belongsTo(UserModel, { foreignKey: 'userId', as: 'user' });
    UserModel.hasMany(ActivityLogModel, { foreignKey: 'userId', as: 'activityLogs' });

    NotificationModel.belongsTo(UserModel, { foreignKey: 'userId' });
    UserModel.hasMany(NotificationModel, { foreignKey: 'userId' });
};

// Connect and Initialize
export const connectAndInitialize = async () => {
    try {
        console.log('🔌 Connecting to database...');

        const mysql = require('mysql2/promise');
        const connection = await mysql.createConnection({
            host: DB_HOST,
            user: DB_USER,
            password: DB_PASSWORD,
            port: DB_PORT
        });
        await connection.query(`CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\`;`);
        await connection.end();

        await sequelize.authenticate();
        initializeModels();
        defineAssociations();

        await sequelize.sync({ alter: true });

        const bcrypt = require('bcrypt');

        // 1. Create Sample Registrar
        const registrarUser = await UserModel.findOne({ where: { idNumber: 'A001' } });
        if (!registrarUser) {
            const hashedPassword = await bcrypt.hash('registrarpass', 10);
            await UserModel.create({
                idNumber: 'A001',
                password: hashedPassword,
                role: 'registrar',
                firstName: 'Registrar',
                lastName: 'User',
                email: 'registrar@benedicto.edu.ph',
                isActive: true
            });
            console.log('✅ Sample registrar user created (A001/registrarpass)');
        }

        // 2. Create Sample Accounting
        const accountingUser = await UserModel.findOne({ where: { idNumber: 'ACC01' } });
        if (!accountingUser) {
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

        // 3. NEW: Create Sample Admin
        const adminUser = await UserModel.findOne({ where: { idNumber: 'ADM01' } });
        if (!adminUser) {
            const hashedPassword = await bcrypt.hash('adminpass', 10);
            await UserModel.create({
                idNumber: 'ADM01',
                password: hashedPassword,
                role: 'admin',
                firstName: 'System',
                lastName: 'Admin',
                email: 'admin@benedicto.edu.ph',
                isActive: true
            });
            console.log('✅ Sample admin user created (ADM01/adminpass)');
        }

        console.log('🎉 Database initialization completed successfully!');
    } catch (error) {
        console.error('❌ Database initialization failed:', error);
        throw error;
    }
};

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