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
Object.defineProperty(exports, "__esModule", { value: true });
exports.submitBalanceInquiry = exports.checkDuplicateFullName = exports.checkDuplicateIdNumber = exports.getStudentBalance = exports.updateApprovedRegistrationsToEnrolled = exports.updateStudentRegistration = exports.searchUserByIdNumber = exports.getCurrentStudentProfile = exports.debugStudentRegistration = exports.registerStudent = exports.deleteStudent = exports.updateStudent = exports.getRegistrationStatus = exports.createAndEnrollStudent = exports.getStudentEnrolledSubjects = exports.getStudentRegistrationData = exports.getStudentDetails = exports.getAllStudents = exports.completeStudentRegistration = void 0;
const sequelize_1 = require("sequelize");
const database_1 = require("../database");
const scheduleController_1 = require("./scheduleController");
// Helper function to enroll student in subjects based on year level and semester
const enrollStudentInSubjects = (studentId, yearLevel, semester) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        console.log(`🎓 Enrolling student ${studentId} in subjects for ${yearLevel} Year, ${semester} Semester`);
        // Convert year level and semester to match database format
        const yearLevelMap = {
            '1st': '1st Year',
            '2nd': '2nd Year',
            '3rd': '3rd Year',
            '4th': '4th Year',
            '1': '1st Year',
            '2': '2nd Year',
            '3': '3rd Year',
            '4': '4th Year'
        };
        const semesterMap = {
            '1st': 'First Semester',
            '2nd': 'Second Semester',
            'Summer': 'Summer',
            '1': 'First Semester',
            '2': 'Second Semester'
        };
        const dbYearLevel = yearLevelMap[yearLevel] || `${yearLevel} Year`;
        const dbSemester = semesterMap[semester] || `${semester} Semester`;
        console.log(`🎓 Looking for schedules: ${dbYearLevel}, ${dbSemester}`);
        console.log(`🎓 Original values: yearLevel="${yearLevel}", semester="${semester}"`);
        console.log(`🎓 Converted values: dbYearLevel="${dbYearLevel}", dbSemester="${dbSemester}"`);
        // Get all available schedules for the student's year level and semester
        const schedulesQuery = `
            SELECT 
                s.id as scheduleId,
                s.subjectId,
                sub.courseCode,
                sub.courseDescription
            FROM schedules s
            JOIN subjects sub ON s.subjectId = sub.id
            JOIN school_years sy ON s.schoolYearId = sy.id
            JOIN semesters sem ON s.semesterId = sem.id
            WHERE sub.yearLevel = ? 
                AND sem.name = ?
                AND sub.isActive = TRUE
                AND s.isActive = TRUE
                AND sy.year = '2025-2026'
        `;
        const schedules = yield database_1.sequelize.query(schedulesQuery, {
            replacements: [dbYearLevel, dbSemester],
            type: sequelize_1.QueryTypes.SELECT
        });
        console.log(`📚 Found ${schedules.length} schedules for enrollment`);
        console.log(`📚 Query used: ${schedulesQuery}`);
        console.log(`📚 Parameters: [${dbYearLevel}, ${dbSemester}]`);
        if (schedules.length === 0) {
            console.log('⚠️ No schedules found for the given year level and semester');
            console.log('🔍 Checking what schedules exist in the database...');
            // Debug query to see what's in the database
            const debugQuery = `
                SELECT 
                    sub.yearLevel,
                    sem.name as semester,
                    COUNT(*) as count
                FROM subjects sub
                JOIN schedules s ON sub.id = s.subjectId
                JOIN semesters sem ON s.semesterId = sem.id
                WHERE sub.isActive = TRUE
                GROUP BY sub.yearLevel, sem.name
                ORDER BY sub.yearLevel, sem.name
            `;
            const debugResults = yield database_1.sequelize.query(debugQuery, { type: sequelize_1.QueryTypes.SELECT });
            console.log('🔍 Available year levels and semesters in database:');
            debugResults.forEach((result) => {
                console.log(`  - ${result.yearLevel}, ${result.semester}: ${result.count} subjects`);
            });
        }
        // Enroll student in each schedule
        for (const schedule of schedules) {
            try {
                // Check if student is already enrolled in this schedule
                const existingEnrollment = yield database_1.StudentEnrollmentModel.findOne({
                    where: {
                        studentId: studentId,
                        scheduleId: schedule.scheduleId
                    }
                });
                if (!existingEnrollment) {
                    yield database_1.StudentEnrollmentModel.create({
                        studentId: studentId,
                        scheduleId: schedule.scheduleId,
                        enrollmentStatus: 'Enrolled'
                    });
                    // Update enrollment count for this schedule
                    yield (0, scheduleController_1.updateScheduleEnrollmentCount)(schedule.scheduleId);
                    console.log(`✅ Enrolled in ${schedule.courseCode} - ${schedule.courseDescription}`);
                }
                else {
                    console.log(`⚠️ Already enrolled in ${schedule.courseCode}`);
                }
            }
            catch (enrollmentError) {
                console.error(`❌ Failed to enroll in ${schedule.courseCode}:`, enrollmentError);
                // Continue with other enrollments even if one fails
            }
        }
        console.log(`🎓 Enrollment process completed for student ${studentId}`);
    }
    catch (error) {
        console.error('❌ Error in enrollStudentInSubjects:', error);
        throw error;
    }
});
// Helper function to generate a unique ID Number
const generateIdNumber = () => __awaiter(void 0, void 0, void 0, function* () {
    const currentYear = new Date().getFullYear();
    const lastUser = yield database_1.UserModel.findOne({
        where: { idNumber: { [sequelize_1.Op.like]: `${currentYear}-%` } },
        order: [['idNumber', 'DESC']],
    });
    if (lastUser) {
        const lastNumber = parseInt(lastUser.idNumber.split('-')[1]);
        return `${currentYear}-${String(lastNumber + 1).padStart(4, '0')}`;
    }
    return `${currentYear}-0001`;
});
// Helper function to generate a random password
const generatePassword = (length = 6) => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
};
// Complete student registration with permanent data (requires session authentication)
const completeStudentRegistration = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    try {
        // Get userId from the authenticated session
        const userId = (_a = req.user) === null || _a === void 0 ? void 0 : _a.id;
        if (!userId) {
            res.status(401).json({ message: 'User not authenticated' });
            return;
        }
        const registrationData = req.body;
        console.log('📝 Student completing registration for user ID:', userId);
        console.log('📝 Registration data:', registrationData);
        // Check if user exists and is a student
        const user = yield database_1.UserModel.findByPk(userId);
        if (!user || user.role !== 'student') {
            res.status(404).json({ message: 'Student user not found' });
            return;
        }
        // Create student registration record with proper data types
        const studentRegistration = yield database_1.StudentRegistrationModel.create({
            userId: userId,
            firstName: user.firstName,
            middleName: user.middleName || '',
            lastName: user.lastName,
            dateOfBirth: registrationData.dateOfBirth || '',
            placeOfBirth: registrationData.placeOfBirth || '',
            gender: registrationData.gender || 'N/A',
            maritalStatus: registrationData.maritalStatus || 'Single',
            nationality: registrationData.nationality || 'Filipino',
            religion: registrationData.religion || '',
            email: registrationData.email || user.email || '',
            contactNumber: registrationData.contactNumber || '',
            cityAddress: registrationData.cityAddress || '',
            cityTelNumber: registrationData.cityTelNumber || '',
            provincialAddress: registrationData.provincialAddress || '',
            provincialTelNumber: registrationData.provincialTelNumber || '',
            fatherName: registrationData.fatherName || '',
            fatherAddress: registrationData.fatherAddress || '',
            fatherOccupation: registrationData.fatherOccupation || '',
            fatherCompany: registrationData.fatherCompany || '',
            fatherContactNumber: registrationData.fatherContactNumber || '',
            fatherIncome: registrationData.fatherIncome || '',
            motherName: registrationData.motherName || '',
            motherAddress: registrationData.motherAddress || '',
            motherOccupation: registrationData.motherOccupation || '',
            motherCompany: registrationData.motherCompany || '',
            motherContactNumber: registrationData.motherContactNumber || '',
            motherIncome: registrationData.motherIncome || '',
            guardianName: registrationData.guardianName || '',
            guardianAddress: registrationData.guardianAddress || '',
            guardianOccupation: registrationData.guardianOccupation || '',
            guardianCompany: registrationData.guardianCompany || '',
            guardianContactNumber: registrationData.guardianContactNumber || '',
            guardianIncome: registrationData.guardianIncome || '',
            yearLevel: registrationData.yearLevel || '1st Year',
            semester: registrationData.semester || 'First Semester',
            schoolYear: registrationData.schoolYear || new Date().getFullYear().toString(),
            applicationType: registrationData.applicationType || 'Freshmen',
            studentType: registrationData.studentType || 'First',
            elementarySchool: registrationData.elementarySchool || '',
            elementaryAddress: registrationData.elementaryAddress || '',
            elementaryHonor: registrationData.elementaryHonor || '',
            elementaryYearGraduated: registrationData.elementaryYearGraduated ? parseInt(registrationData.elementaryYearGraduated) || undefined : undefined,
            juniorHighSchool: registrationData.juniorHighSchool || '',
            juniorHighAddress: registrationData.juniorHighAddress || '',
            juniorHighHonor: registrationData.juniorHighHonor || '',
            juniorHighYearGraduated: registrationData.juniorHighYearGraduated ? parseInt(registrationData.juniorHighYearGraduated) || undefined : undefined,
            seniorHighSchool: registrationData.seniorHighSchool || '',
            seniorHighAddress: registrationData.seniorHighAddress || '',
            seniorHighStrand: registrationData.seniorHighStrand || '',
            seniorHighHonor: registrationData.seniorHighHonor || '',
            seniorHighYearGraduated: registrationData.seniorHighYearGraduated ? parseInt(registrationData.seniorHighYearGraduated) || undefined : undefined,
            ncaeGrade: registrationData.ncaeGrade || '',
            specialization: registrationData.specialization || '',
            lastCollegeAttended: registrationData.lastCollegeAttended || '',
            lastCollegeYearTaken: registrationData.lastCollegeYearTaken ? parseInt(registrationData.lastCollegeYearTaken) || undefined : undefined,
            lastCollegeCourse: registrationData.lastCollegeCourse || '',
            lastCollegeMajor: registrationData.lastCollegeMajor || '',
            course: 'Bachelor of Science in Information Technology',
            major: 'Information Technology',
            registrationStatus: 'Approved'
        });
        console.log('✅ Created student registration record:', studentRegistration.id);
        // Create Student record with reference to the registration
        // Get BSIT course ID
        const bsitCourse = yield database_1.CourseModel.findOne({ where: { code: 'BSIT' } });
        if (!bsitCourse) {
            res.status(500).json({ message: 'BSIT course not found' });
            return;
        }
        const student = yield database_1.StudentModel.create({
            userId: userId,
            courseId: bsitCourse.id, // Set the correct course ID
            studentRegistrationId: studentRegistration.id
        });
        console.log('✅ Student record created successfully:', student.id);
        // Auto-enroll student in subjects based on their year level and semester
        try {
            // Use the year level and semester directly from registration data
            const yearLevelStr = registrationData.yearLevel; // e.g., "4th"
            const semesterStr = registrationData.semester; // e.g., "1st"
            yield enrollStudentInSubjects(user.id, yearLevelStr, semesterStr);
            console.log('✅ Student auto-enrolled in subjects');
        }
        catch (enrollmentError) {
            console.warn('⚠️ Auto-enrollment failed, but registration succeeded:', enrollmentError);
        }
        res.status(201).json({
            message: 'Student registration completed successfully',
            studentId: student.id,
            userId: userId,
            registrationId: studentRegistration.id,
            status: 'Enrolled'
        });
    }
    catch (error) {
        console.error('❌ Error completing student registration:', error);
        res.status(500).json({
            message: 'Failed to complete student registration',
            error: process.env.NODE_ENV === 'development' ? error.message : 'Contact administrator'
        });
    }
});
exports.completeStudentRegistration = completeStudentRegistration;
const getAllStudents = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        console.log('🔍 Fetching all students...');
        const students = yield database_1.UserModel.findAll({
            where: { role: 'student', isActive: true },
            order: [['createdAt', 'DESC']]
        });
        console.log(`📊 Found ${students.length} students in users table`);
        // Debug: Check what's in the student_enrollments table
        const allEnrollments = yield database_1.StudentEnrollmentModel.findAll({
            attributes: ['id', 'studentId', 'scheduleId', 'enrollmentStatus'],
            raw: true
        });
        console.log(`🔍 Total enrollments in database: ${allEnrollments.length}`);
        console.log('🔍 Enrollment details:', allEnrollments);
        // Get registration and enrollment data for all students
        const studentsWithDetails = yield Promise.all(students.map((student) => __awaiter(void 0, void 0, void 0, function* () {
            console.log(`🔍 Processing student: ${student.firstName} ${student.lastName} (ID: ${student.id})`);
            // Get student registration data
            const registration = yield database_1.StudentRegistrationModel.findOne({
                where: { userId: student.id },
                order: [['createdAt', 'DESC']]
            });
            console.log(`📋 Registration found: ${registration ? 'YES' : 'NO'}`);
            if (registration) {
                console.log(`📝 Registration details: ${registration.yearLevel} ${registration.semester}, Status: ${registration.registrationStatus}`);
            }
            // Get student enrollment count - check if student has any enrollments
            const enrollmentCount = yield database_1.StudentEnrollmentModel.count({
                where: { studentId: student.id } // studentId is INTEGER in StudentEnrollmentModel
            });
            console.log(`📚 Enrollment count for student ${student.id}: ${enrollmentCount}`);
            // Get current year level and semester from registration
            let currentYearLevel = 'Not registered';
            let currentSemester = 'Not registered';
            let totalUnits = 0;
            let registrationStatus = 'Not registered';
            let registrationDate = null;
            if (registration) {
                currentYearLevel = registration.yearLevel;
                currentSemester = registration.semester;
                registrationStatus = registration.registrationStatus;
                registrationDate = new Date(registration.createdAt).toISOString().split('T')[0];
                // Calculate total units from curriculum
                // Get curriculum through schedules table since semester is now in schedules
                const curriculumQuery = `
                    SELECT DISTINCT sub.*
                    FROM subjects sub
                    JOIN schedules s ON sub.id = s.subjectId
                    JOIN semesters sem ON s.semesterId = sem.id
                    WHERE sub.yearLevel = ? 
                        AND sem.name = ?
                        AND sub.isActive = true
                `;
                const curriculum = yield database_1.sequelize.query(curriculumQuery, {
                    replacements: [registration.yearLevel, registration.semester],
                    type: sequelize_1.QueryTypes.SELECT
                });
                totalUnits = curriculum.reduce((sum, course) => sum + course.units, 0);
            }
            // 1. Create a 'name' field in the desired "Last, First M." format.
            const name = `${student.lastName}, ${student.firstName} ${student.middleName || ''}`.trim();
            // 2. Format the 'createdAt' date into a 'YYYY-MM-DD' string to prevent "Invalid Date".
            const formattedDate = new Date(student.createdAt).toISOString().split('T')[0];
            return {
                id: student.id,
                idNumber: student.idNumber,
                firstName: student.firstName,
                lastName: student.lastName,
                middleName: student.middleName,
                gender: (registration === null || registration === void 0 ? void 0 : registration.gender) || 'N/A',
                email: student.email,
                profilePhoto: student.profilePhoto || null, // Return registrar-uploaded photo for admin view
                isRegistered: !!registration,
                course: 'Bachelor of Science in Information Technology', // BSIT is the course
                studentNumber: student.idNumber,
                fullName: `${student.firstName} ${student.lastName}`,
                academicStatus: (registration === null || registration === void 0 ? void 0 : registration.registrationStatus) || 'Not registered',
                createdAt: formattedDate,
                // New fields for registration and enrollment
                registrationStatus: registrationStatus,
                registrationDate: registrationDate,
                currentYearLevel: currentYearLevel,
                currentSemester: currentSemester,
                totalUnits: totalUnits,
                enrollmentCount: enrollmentCount,
                isFullyEnrolled: enrollmentCount > 0 || (registration && registration.registrationStatus === 'Approved')
            };
        })));
        console.log(`✅ Processed ${studentsWithDetails.length} students with details`);
        console.log('📊 Final student data:', studentsWithDetails.map(s => ({
            name: `${s.firstName} ${s.lastName}`,
            yearLevel: s.currentYearLevel,
            semester: s.currentSemester,
            enrollmentCount: s.enrollmentCount,
            isFullyEnrolled: s.isFullyEnrolled
        })));
        res.json(studentsWithDetails);
    }
    catch (error) {
        console.error('Error fetching all students:', error);
        next(error);
    }
});
exports.getAllStudents = getAllStudents;
const getStudentDetails = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { id } = req.params;
        // First, get the user without includes to avoid association errors
        const student = yield database_1.UserModel.findByPk(id);
        if (!student) {
            res.status(404).json({ message: 'Student not found.' });
            return;
        }
        // Get student registration data for detailed information
        const studentRegistration = yield database_1.StudentRegistrationModel.findOne({
            where: { userId: id },
            order: [['createdAt', 'DESC']]
        });
        // StudentModel and CourseModel are not available, so we'll work with registration data only
        let studentDetails = null;
        // Combine user and registration data
        const studentData = Object.assign(Object.assign({}, student.toJSON()), { profilePhoto: student.profilePhoto || null, studentDetails: null, registration: studentRegistration ? {
                yearLevel: studentRegistration.yearLevel,
                semester: studentRegistration.semester,
                email: studentRegistration.email,
                contactNumber: studentRegistration.contactNumber,
                gender: studentRegistration.gender,
                dateOfBirth: studentRegistration.dateOfBirth,
                placeOfBirth: studentRegistration.placeOfBirth,
                religion: studentRegistration.religion,
                nationality: studentRegistration.nationality,
                cityAddress: studentRegistration.cityAddress,
                provincialAddress: studentRegistration.provincialAddress,
                fatherName: studentRegistration.fatherName,
                fatherOccupation: studentRegistration.fatherOccupation,
                motherName: studentRegistration.motherName,
                motherOccupation: studentRegistration.motherOccupation,
                guardianName: studentRegistration.guardianName,
                registrationStatus: studentRegistration.registrationStatus,
                registrationDate: studentRegistration.createdAt
            } : null });
        res.json(studentData);
    }
    catch (error) {
        console.error('Error in getStudentDetails:', error);
        next(error);
    }
});
exports.getStudentDetails = getStudentDetails;
// Get student registration data by user ID (admin only)
const getStudentRegistrationData = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { userId } = req.params;
        console.log('🔍 Fetching registration data for userId:', userId);
        const studentRegistration = yield database_1.StudentRegistrationModel.findOne({
            where: { userId: userId },
            order: [['createdAt', 'DESC']]
        });
        console.log('📋 Found registration data:', studentRegistration ? 'YES' : 'NO');
        if (studentRegistration) {
            console.log('📝 Registration details:', {
                id: studentRegistration.id,
                firstName: studentRegistration.firstName,
                lastName: studentRegistration.lastName,
                gender: studentRegistration.gender,
                email: studentRegistration.email
            });
        }
        if (!studentRegistration) {
            res.status(404).json({ message: 'Student registration not found' });
            return;
        }
        res.json(studentRegistration);
    }
    catch (error) {
        console.error('Error fetching student registration data:', error);
        next(error);
    }
});
exports.getStudentRegistrationData = getStudentRegistrationData;
// Get student enrolled subjects by year level and semester
const getStudentEnrolledSubjects = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { userId } = req.params;
        console.log('🔍 Fetching enrolled subjects for userId:', userId);
        // First get the student's current year level and semester
        const studentRegistration = yield database_1.StudentRegistrationModel.findOne({
            where: { userId: userId },
            order: [['createdAt', 'DESC']]
        });
        if (!studentRegistration) {
            res.status(404).json({ message: 'Student registration not found' });
            return;
        }
        const { yearLevel, semester } = studentRegistration;
        console.log('📚 Student is in:', yearLevel, semester);
        // Map year level and semester to match database format
        const mappedYearLevel = yearLevel === '4th' ? '4th Year' :
            yearLevel === '3rd' ? '3rd Year' :
                yearLevel === '2nd' ? '2nd Year' :
                    yearLevel === '1st' ? '1st Year' : yearLevel;
        const mappedSemester = semester === '1st' ? 'First Semester' :
            semester === '2nd' ? 'Second Semester' :
                semester === 'summer' ? 'Summer' : semester;
        console.log('📚 Mapped to:', mappedYearLevel, mappedSemester);
        // Get actual enrolled subjects from student_enrollments table
        // Group by courseCode to combine lecture and lab units into single rows
        // Use GROUP BY in subquery to handle duplicate enrollment records
        const enrolledSubjectsQuery = `
            SELECT 
                sub.courseCode,
                TRIM(REPLACE(REPLACE(sub.courseDescription, ' - Lec', ''), ' - Lab', '')) as courseDescription,
                SUM(sub.units) as totalUnits,
                sub.yearLevel,
                sub.semester,
                MIN(enrollmentDate) as enrollmentDate,
                GROUP_CONCAT(DISTINCT sub.courseType ORDER BY sub.courseType) as courseTypes
            FROM (
                SELECT 
                    sub.courseCode,
                    sub.courseDescription,
                    sub.units,
                    sub.courseType,
                    sub.yearLevel,
                    sem.name as semester,
                    MIN(se.enrollmentDate) as enrollmentDate
                FROM student_enrollments se
                JOIN schedules sched ON se.scheduleId = sched.id
                JOIN subjects sub ON sched.subjectId = sub.id
                JOIN semesters sem ON sched.semesterId = sem.id
                WHERE se.studentId = ? 
                    AND se.enrollmentStatus = 'Enrolled'
                GROUP BY sub.courseCode, sub.courseDescription, sub.units, sub.courseType, sub.yearLevel, sem.name
            ) sub
            GROUP BY sub.courseCode, TRIM(REPLACE(REPLACE(sub.courseDescription, ' - Lec', ''), ' - Lab', '')), sub.yearLevel, sub.semester
            ORDER BY sub.courseCode ASC
        `;
        const enrolledSubjects = yield database_1.sequelize.query(enrolledSubjectsQuery, {
            replacements: [userId],
            type: sequelize_1.QueryTypes.SELECT
        });
        console.log('📋 Found enrolled subjects:', enrolledSubjects.length);
        // If no enrolled subjects found, return curriculum subjects for the student's year level and semester
        if (enrolledSubjects.length === 0) {
            console.log('📚 No enrolled subjects found, returning curriculum subjects for year level and semester');
            // Get curriculum subjects for the student's year level and semester
            const curriculumQuery = `
                SELECT DISTINCT
                    s.id as subjectId, s.courseCode, s.courseDescription, s.units, s.courseType, s.prerequisites,
                    sch.id as scheduleId, sch.dayOfWeek, sch.startTime, sch.endTime, sch.room, sch.isActive as scheduleActive,
                    sem.name as semesterName
                FROM subjects s
                LEFT JOIN schedules sch ON s.id = sch.subjectId
                LEFT JOIN semesters sem ON sch.semesterId = sem.id
                WHERE s.yearLevel = ? 
                    AND s.isActive = TRUE
                    AND (sem.name = ? OR sem.name IS NULL)
                ORDER BY s.courseCode ASC, s.courseType ASC
            `;
            const curriculumData = yield database_1.sequelize.query(curriculumQuery, {
                replacements: [mappedYearLevel, mappedSemester],
                type: sequelize_1.QueryTypes.SELECT
            });
            console.log('📚 Found curriculum subjects:', curriculumData.length);
            console.log('📚 First few curriculum items:', curriculumData.slice(0, 3));
            // Group by courseCode to combine Lec/Lab as one subject
            const groupedSubjects = new Map();
            curriculumData.forEach((item) => {
                const key = item.courseCode;
                if (!groupedSubjects.has(key)) {
                    groupedSubjects.set(key, {
                        courseCode: item.courseCode,
                        courseDescription: item.courseDescription.replace(/ - (Lec|Lab)$/, ''), // Remove Lec/Lab suffix
                        totalUnits: 0,
                        courseTypes: [],
                        prerequisites: item.prerequisites,
                        schedules: [],
                        subjectIds: []
                    });
                }
                const currentSubject = groupedSubjects.get(key);
                // Add units (only count once per course, not per Lec/Lab)
                if (!currentSubject.subjectIds.includes(item.subjectId)) {
                    currentSubject.totalUnits += item.units;
                    currentSubject.subjectIds.push(item.subjectId);
                    currentSubject.courseTypes.push(item.courseType);
                }
                if (item.scheduleId && item.scheduleActive) {
                    const newSchedule = {
                        id: item.scheduleId,
                        dayOfWeek: item.dayOfWeek,
                        startTime: item.startTime,
                        endTime: item.endTime,
                        room: item.room,
                        courseType: item.courseType
                    };
                    const scheduleExists = currentSubject.schedules.some(s => s.dayOfWeek === newSchedule.dayOfWeek &&
                        s.startTime === newSchedule.startTime &&
                        s.endTime === newSchedule.endTime &&
                        s.room === newSchedule.room &&
                        s.courseType === newSchedule.courseType);
                    if (!scheduleExists) {
                        currentSubject.schedules.push(newSchedule);
                    }
                }
            });
            const subjectsWithSchedules = Array.from(groupedSubjects.values()).map(subject => ({
                id: `${subject.courseCode}-${yearLevel}-${semester}`,
                courseCode: subject.courseCode,
                courseTitle: subject.courseDescription,
                units: subject.totalUnits,
                prerequisites: subject.prerequisites,
                isEnrolled: false, // Not actually enrolled
                finalGrade: 'N/A',
                status: 'Available', // Available for enrollment
                yearLevel: yearLevel,
                semester: semester,
                enrollmentDate: null,
                courseTypes: subject.courseTypes,
                schedules: subject.schedules,
                hasSchedule: subject.schedules.length > 0
            }));
            const totalUnits = subjectsWithSchedules.reduce((sum, subject) => sum + subject.units, 0);
            console.log('📚 Final subjects with schedules:', subjectsWithSchedules.length);
            console.log('📚 First subject:', subjectsWithSchedules[0]);
            res.json({
                yearLevel: mappedYearLevel,
                semester: mappedSemester,
                totalUnits,
                subjects: subjectsWithSchedules,
                totalSubjects: subjectsWithSchedules.length
            });
            return;
        }
        // Transform the data to match frontend expectations
        const subjects = enrolledSubjects.map(enrollment => {
            return {
                id: `${enrollment.courseCode}-${enrollment.yearLevel}-${enrollment.semester}`, // Generate unique ID
                courseCode: enrollment.courseCode,
                courseTitle: enrollment.courseDescription,
                units: enrollment.totalUnits, // Use the summed units
                prerequisites: null, // Not available in current query
                isEnrolled: true,
                finalGrade: 'N/A', // As requested
                status: 'Enrolled', // Student is enrolled in this subject
                yearLevel: enrollment.yearLevel,
                semester: enrollment.semester,
                enrollmentDate: enrollment.enrollmentDate,
                courseTypes: enrollment.courseTypes // Include course types for reference
            };
        });
        console.log('📋 Processed subjects:', subjects.length);
        res.json({
            yearLevel: mappedYearLevel,
            semester: mappedSemester,
            totalUnits: subjects.reduce((sum, sub) => sum + sub.units, 0),
            subjects
        });
    }
    catch (error) {
        console.error('Error fetching student enrolled subjects:', error);
        next(error);
    }
});
exports.getStudentEnrolledSubjects = getStudentEnrolledSubjects;
const createAndEnrollStudent = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { firstName, lastName, middleName, gender, courseId } = req.body;
        const idNumber = yield generateIdNumber();
        const password = generatePassword();
        const newUser = yield database_1.UserModel.create({
            idNumber,
            password,
            role: 'student',
            firstName,
            lastName,
            middleName,
            isActive: true
        });
        res.status(201).json({
            message: 'Student account created successfully!',
            user: {
                id: newUser.id,
                idNumber: newUser.idNumber,
                password: password,
                name: `${lastName}, ${firstName} ${middleName || ''}`,
                gender
            },
        });
    }
    catch (error) {
        next(error);
    }
});
exports.createAndEnrollStudent = createAndEnrollStudent;
const getRegistrationStatus = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    try {
        const userId = (_a = req.user) === null || _a === void 0 ? void 0 : _a.id;
        if (!userId) {
            res.status(401).json({ message: 'Unauthorized' });
            return;
        }
        // Check registration status using StudentRegistrationModel instead of StudentModel
        const registration = yield database_1.StudentRegistrationModel.findOne({ where: { userId } });
        res.json({ isRegistered: !!registration });
    }
    catch (error) {
        next(error);
    }
});
exports.getRegistrationStatus = getRegistrationStatus;
const updateStudent = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { id } = req.params;
        const updateData = req.body;
        const user = yield database_1.UserModel.findByPk(id);
        if (!user) {
            res.status(404).json({ message: 'Student user account not found.' });
            return;
        }
        // Update user data
        yield user.update({
            firstName: updateData.firstName,
            lastName: updateData.lastName,
            middleName: updateData.middleName,
            email: updateData.email,
        });
        // Update student registration data instead of student details
        const studentRegistration = yield database_1.StudentRegistrationModel.findOne({ where: { userId: id } });
        if (studentRegistration) {
            yield studentRegistration.update({
                gender: updateData.gender,
                contactNumber: updateData.contactNumber,
                cityAddress: updateData.cityAddress,
                provincialAddress: updateData.provincialAddress,
                // Add other fields as needed
            });
        }
        res.json({ message: 'Student updated successfully.' });
    }
    catch (error) {
        console.error("Error updating student:", error);
        next(error);
    }
});
exports.updateStudent = updateStudent;
const deleteStudent = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { id } = req.params;
        const student = yield database_1.UserModel.findByPk(id);
        if (!student) {
            res.status(404).json({ message: 'Student not found.' });
            return;
        }
        // Soft delete by setting isActive to false
        yield student.update({ isActive: false });
        // Also soft delete student registration if it exists
        const studentRegistration = yield database_1.StudentRegistrationModel.findOne({ where: { userId: id } });
        if (studentRegistration) {
            yield studentRegistration.update({ registrationStatus: 'Rejected' });
        }
        res.json({ message: 'Student deleted successfully.' });
    }
    catch (error) {
        next(error);
    }
});
exports.deleteStudent = deleteStudent;
const registerStudent = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { idNumber, password, firstName, lastName, middleName } = req.body;
        // Validate required fields
        if (!idNumber || !password || !firstName || !lastName) {
            res.status(400).json({ message: 'School ID, Password, First Name, and Last Name are required.' });
            return;
        }
        // Check if user already exists
        const existingUser = yield database_1.UserModel.findOne({ where: { idNumber } });
        if (existingUser) {
            res.status(409).json({ message: `The School ID '${idNumber}' is already registered. Please use a different School ID.` });
            return;
        }
        // Create user account
        const newUser = yield database_1.UserModel.create({
            idNumber,
            password,
            role: 'student',
            firstName,
            lastName,
            middleName: middleName || '',
            isActive: true
        });
        res.status(201).json({
            message: 'Student registration completed successfully! You can now login with your School ID and password.',
            studentId: idNumber,
            firstName,
            lastName,
            redirectTo: '/student-homepage'
        });
    }
    catch (error) {
        console.error('Error registering student:', error);
        next(error);
    }
});
exports.registerStudent = registerStudent;
const debugStudentRegistration = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    try {
        const userId = (_a = req.user) === null || _a === void 0 ? void 0 : _a.id;
        if (!userId) {
            res.status(401).json({ message: 'Unauthorized' });
            return;
        }
        // Check if user exists
        const user = yield database_1.UserModel.findByPk(userId);
        if (!user) {
            res.status(404).json({ message: 'User not found' });
            return;
        }
        // Check if student registration exists
        const registration = yield database_1.StudentRegistrationModel.findOne({ where: { userId } });
        res.json({
            user: {
                id: user.id,
                idNumber: user.idNumber,
                firstName: user.firstName,
                lastName: user.lastName,
                role: user.role
            },
            registration: registration ? {
                id: registration.id,
                yearLevel: registration.yearLevel,
                semester: registration.semester,
                course: registration.course,
                registrationStatus: registration.registrationStatus
            } : null,
            isRegistered: !!registration
        });
    }
    catch (error) {
        console.error('Error in debug endpoint:', error);
        next(error);
    }
});
exports.debugStudentRegistration = debugStudentRegistration;
const getCurrentStudentProfile = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    try {
        const userId = (_a = req.user) === null || _a === void 0 ? void 0 : _a.id;
        if (!userId) {
            res.status(401).json({ message: 'User not authenticated' });
            return;
        }
        // Get user and student data
        const user = yield database_1.UserModel.findByPk(userId);
        if (!user) {
            res.status(404).json({ message: 'User not found' });
            return;
        }
        console.log('📋 Looking for registration for userId:', userId);
        const registration = yield database_1.StudentRegistrationModel.findOne({ where: { userId } });
        if (!registration) {
            // Return user data without registration data instead of 404
            const responseData = {
                id: user.id,
                idNumber: user.idNumber,
                firstName: user.firstName,
                lastName: user.lastName,
                middleName: user.middleName,
                email: '', // No email available without registration
                profilePhoto: user.profilePhoto || null,
                fullName: `${user.firstName} ${user.lastName} ${user.middleName || ''}`.trim(),
                studentNumber: user.idNumber,
                currentYearLevel: 'N/A',
                currentSemester: 'N/A',
                totalUnitsEarned: 0,
                cumulativeGPA: 0.0,
                academicStatus: 'Not registered',
                yearOfEntry: new Date().getFullYear(),
                applicationType: 'N/A',
                studentType: 'N/A',
                registration: {
                    email: '',
                    contactNumber: '',
                    gender: '',
                    nationality: ''
                }
            };
            res.json(responseData);
            return;
        }
        const responseData = {
            id: user.id,
            idNumber: user.idNumber,
            firstName: user.firstName,
            lastName: user.lastName,
            middleName: user.middleName,
            email: registration.email || '', // Get email from registration since users table doesn't have email column
            profilePhoto: user.studentSelfProfilePhoto || null, // Return student self-uploaded photo (frontend will handle default)
            fullName: `${user.firstName} ${user.lastName} ${user.middleName || ''}`.trim(),
            studentNumber: user.idNumber,
            currentYearLevel: registration.yearLevel,
            currentSemester: registration.semester,
            totalUnitsEarned: 0, // Not available without StudentModel
            cumulativeGPA: 0.0, // Not available without StudentModel
            academicStatus: registration.registrationStatus,
            yearOfEntry: new Date().getFullYear(),
            applicationType: registration.applicationType,
            studentType: registration.studentType,
            // Expose selected registration details for profile display
            registration: {
                email: registration.email,
                contactNumber: registration.contactNumber,
                gender: registration.gender,
                nationality: registration.nationality
            }
        };
        res.json(responseData);
    }
    catch (error) {
        console.error('Student profile controller error:', error);
        next(error);
    }
});
exports.getCurrentStudentProfile = getCurrentStudentProfile;
const searchUserByIdNumber = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { idNumber } = req.params;
        console.log('🔍 Searching for user with ID number:', idNumber);
        const user = yield database_1.UserModel.findOne({
            where: { idNumber },
            attributes: ['id', 'idNumber', 'firstName', 'lastName', 'middleName', 'email', 'role']
        });
        if (!user) {
            res.status(404).json({ message: 'User not found' });
            return;
        }
        res.json(user);
    }
    catch (error) {
        console.error('❌ Error searching for user:', error);
        next(error);
    }
});
exports.searchUserByIdNumber = searchUserByIdNumber;
const updateStudentRegistration = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { userId } = req.params;
        const updateData = req.body;
        console.log('🔍 Updating student registration for userId:', userId);
        console.log('🔍 Update data received:', updateData);
        // Find the user
        const user = yield database_1.UserModel.findByPk(parseInt(userId, 10));
        if (!user) {
            res.status(404).json({ message: 'User not found' });
            return;
        }
        // Find the student registration record
        const studentRegistration = yield database_1.StudentRegistrationModel.findOne({
            where: { userId: parseInt(userId, 10) },
            order: [['createdAt', 'DESC']]
        });
        if (!studentRegistration) {
            res.status(404).json({ message: 'Student registration not found' });
            return;
        }
        // Update the student registration data
        yield studentRegistration.update(updateData);
        console.log('✅ Student registration updated successfully');
        // Also update the user data if basic fields are provided
        const userUpdateData = {
            firstName: updateData.firstName || user.firstName,
            lastName: updateData.lastName || user.lastName,
            middleName: updateData.middleName || user.middleName,
            email: updateData.email || user.email
        };
        yield user.update(userUpdateData);
        console.log('✅ User data updated successfully');
        res.json({ message: 'Student registration updated successfully.' });
    }
    catch (error) {
        console.error('❌ Error updating student registration:', error);
        next(error);
    }
});
exports.updateStudentRegistration = updateStudentRegistration;
// Update all approved registrations to "Enrolled" status
const updateApprovedRegistrationsToEnrolled = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        console.log('🔄 Checking current registration statuses...');
        // Get all registrations with their current status
        const allRegistrations = yield database_1.StudentRegistrationModel.findAll({
            order: [['createdAt', 'DESC']]
        });
        console.log(`📋 Found ${allRegistrations.length} total registrations`);
        // Show current status distribution
        const statusCounts = allRegistrations.reduce((acc, reg) => {
            acc[reg.registrationStatus] = (acc[reg.registrationStatus] || 0) + 1;
            return acc;
        }, {});
        console.log('📊 Current status distribution:', statusCounts);
        // Find registrations that should be considered "enrolled" (have student records)
        const enrolledRegistrations = [];
        for (const registration of allRegistrations) {
            // Since StudentModel is not available, we'll consider all registrations as enrolled
            if (registration.registrationStatus === 'Pending') {
                // Update to "Approved" since they're registered
                yield registration.update({ registrationStatus: 'Approved' });
                enrolledRegistrations.push(registration);
                console.log(`✅ Updated ${registration.firstName} ${registration.lastName} to "Approved" (enrolled)`);
            }
        }
        console.log(`✅ Successfully updated ${enrolledRegistrations.length} registrations to "Approved" status`);
        res.json({
            message: `Updated ${enrolledRegistrations.length} registrations to "Approved" status`,
            note: 'Note: Database uses "Approved" status for enrolled students. Frontend can display this as "Enrolled".',
            updatedCount: enrolledRegistrations.length,
            currentStatusDistribution: statusCounts,
            updatedRegistrations: enrolledRegistrations.map(r => ({
                id: r.id,
                firstName: r.firstName,
                lastName: r.lastName,
                registrationStatus: r.registrationStatus
            }))
        });
    }
    catch (error) {
        console.error('❌ Error updating registrations:', error);
        next(error);
    }
});
exports.updateApprovedRegistrationsToEnrolled = updateApprovedRegistrationsToEnrolled;
// Get student balance
const getStudentBalance = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    try {
        const userId = (_a = req.user) === null || _a === void 0 ? void 0 : _a.id;
        if (!userId) {
            res.status(401).json({ message: 'User not authenticated' });
            return;
        }
        // Query the Accounting table for the student's balance
        const accounting = yield database_1.AccountingModel.findOne({
            where: { studentId: userId }
        });
        const balance = accounting ? accounting.balance : 0.00;
        res.json({
            tuitionBalance: balance,
            message: 'Balance retrieved successfully'
        });
    }
    catch (error) {
        console.error('Error getting student balance:', error);
        next(error);
    }
});
exports.getStudentBalance = getStudentBalance;
// Check for duplicate ID number
const checkDuplicateIdNumber = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { idNumber } = req.params;
        console.log('🔍 Backend: Checking duplicate ID number:', idNumber);
        if (!idNumber) {
            res.status(400).json({ message: 'ID number is required' });
            return;
        }
        // Check if ID number exists in users table
        const existingUser = yield database_1.UserModel.findOne({
            where: { idNumber: idNumber }
        });
        console.log('🔍 Backend: Found existing user with ID:', existingUser ? 'YES' : 'NO');
        if (existingUser) {
            console.log('🔍 Backend: Existing user details:', {
                id: existingUser.id,
                idNumber: existingUser.idNumber,
                firstName: existingUser.firstName,
                lastName: existingUser.lastName
            });
        }
        res.json({
            exists: !!existingUser,
            idNumber: idNumber
        });
    }
    catch (error) {
        console.error('Error checking duplicate ID number:', error);
        next(error);
    }
});
exports.checkDuplicateIdNumber = checkDuplicateIdNumber;
// Check for duplicate full name
const checkDuplicateFullName = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { firstName, lastName, middleName } = req.body;
        console.log('🔍 Backend: Checking duplicate name:', { firstName, lastName, middleName });
        if (!firstName || !lastName) {
            res.status(400).json({ message: 'First name and last name are required' });
            return;
        }
        // Build the search criteria
        const whereClause = {
            firstName: firstName.trim(),
            lastName: lastName.trim()
        };
        // Include middle name in search if provided
        if (middleName && middleName.trim()) {
            whereClause.middleName = middleName.trim();
        }
        else {
            // If no middle name provided, check for records with empty or null middle name
            whereClause[sequelize_1.Op.or] = [
                { middleName: '' },
                { middleName: null }
            ];
        }
        console.log('🔍 Backend: Search criteria:', whereClause);
        // Check if full name exists in users table
        const existingUser = yield database_1.UserModel.findOne({
            where: whereClause
        });
        console.log('🔍 Backend: Found existing user:', existingUser ? 'YES' : 'NO');
        if (existingUser) {
            console.log('🔍 Backend: Existing user details:', {
                id: existingUser.id,
                firstName: existingUser.firstName,
                lastName: existingUser.lastName,
                middleName: existingUser.middleName
            });
        }
        res.json({
            exists: !!existingUser,
            firstName: firstName.trim(),
            lastName: lastName.trim(),
            middleName: middleName ? middleName.trim() : ''
        });
    }
    catch (error) {
        console.error('Error checking duplicate full name:', error);
        next(error);
    }
});
exports.checkDuplicateFullName = checkDuplicateFullName;
/**
 * Submit balance inquiry (Student function)
 */
const submitBalanceInquiry = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    try {
        const userId = (_a = req.user) === null || _a === void 0 ? void 0 : _a.id;
        const { message } = req.body;
        console.log('🔍 Balance inquiry - User ID:', userId);
        console.log('🔍 Balance inquiry - Message:', message);
        if (!userId) {
            res.status(401).json({
                success: false,
                message: 'User not authenticated'
            });
            return;
        }
        // Get student info
        const student = yield database_1.UserModel.findByPk(userId);
        if (!student) {
            res.status(404).json({
                success: false,
                message: 'Student not found'
            });
            return;
        }
        console.log('🔍 Balance inquiry - Student found:', student.firstName, student.lastName);
        // Create notification for accounting staff
        // Find all users with accounting role
        const accountingUsers = yield database_1.UserModel.findAll({
            where: { role: 'accounting' }
        });
        console.log('🔍 Balance inquiry - Accounting users found:', accountingUsers.length);
        // If no accounting users found, create notification for admin users as fallback
        let targetUsers = accountingUsers;
        if (targetUsers.length === 0) {
            console.log('🔍 Balance inquiry - No accounting users found, using admin users as fallback');
            targetUsers = yield database_1.UserModel.findAll({
                where: { role: 'admin' }
            });
        }
        if (targetUsers.length === 0) {
            console.log('🔍 Balance inquiry - No admin users found either');
            res.status(500).json({
                success: false,
                message: 'No accounting or admin users found to receive the inquiry'
            });
            return;
        }
        // Create notifications for all target users
        const notifications = targetUsers.map(targetUser => ({
            userId: targetUser.id,
            type: 'balance_inquiry',
            message: `${student.firstName} ${student.lastName} (${student.idNumber}) is asking about their tuition balance.`,
            requestId: undefined, // Set to undefined for balance inquiries since it's not a request
            isRead: false
        }));
        console.log('🔍 Balance inquiry - Creating notifications:', notifications.length);
        yield database_1.NotificationModel.bulkCreate(notifications);
        console.log('🔍 Balance inquiry - Notifications created successfully');
        res.json({
            success: true,
            message: 'Balance inquiry submitted successfully'
        });
    }
    catch (error) {
        console.error('Error submitting balance inquiry:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to submit balance inquiry'
        });
    }
});
exports.submitBalanceInquiry = submitBalanceInquiry;
