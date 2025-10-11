import { Request, Response, NextFunction } from 'express';
import { UserModel, StudentRegistrationModel, sequelize } from '../database';
import { Op, QueryTypes } from 'sequelize';

export const getDashboardStats = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        console.log('📊 Fetching dashboard statistics...');

        // Get total students (users with student role) - use this as the primary count
        const totalStudents = await UserModel.count({
            where: { role: 'student' }
        });

        // Get total courses from courses table
        const courseCount = await sequelize.query('SELECT COUNT(*) as count FROM courses', {
            type: QueryTypes.SELECT
        }) as any[];
        const totalCourses = courseCount[0].count;

        // Get request statistics from requests table
        const requestStats = await sequelize.query(`
            SELECT 
                COUNT(*) as totalRequests,
                SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pendingRequests,
                SUM(CASE WHEN status IN ('approved', 'ready for pick-up') THEN 1 ELSE 0 END) as approvedRequests,
                SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) as rejectedRequests
            FROM requests
        `, {
            type: QueryTypes.SELECT
        }) as any[];
        const totalRequests = requestStats[0].totalRequests;
        const pendingRequests = requestStats[0].pendingRequests;
        const approvedRequests = requestStats[0].approvedRequests;
        const rejectedRequests = requestStats[0].rejectedRequests;

        // Get student status statistics - simplified approach
        const enrolledStats = await sequelize.query(`
            SELECT 
                COUNT(DISTINCT u.id) as totalEnrolledStudents
            FROM users u
            LEFT JOIN students s ON u.id = s.userId
            WHERE u.role = 'student'
        `, {
            type: QueryTypes.SELECT
        }) as any[];

        const totalEnrolledStudents = enrolledStats[0].totalEnrolledStudents;
        const activeStudents = totalEnrolledStudents; // Simplified - all enrolled students are active
        const inactiveStudents = 0;
        const suspendedStudents = 0;
        const graduatedStudents = 0;

        // Get new students (pending registrations)
        const newStudents = await StudentRegistrationModel.count({
            where: { registrationStatus: 'Pending' }
        });

        // Get BSIT students count and gender distribution from students table
        const bsitStats = await sequelize.query(`
            SELECT 
                COUNT(*) as bsitStudents,
                SUM(CASE WHEN sr.gender = 'Male' THEN 1 ELSE 0 END) as bsitMaleCount,
                SUM(CASE WHEN sr.gender = 'Female' THEN 1 ELSE 0 END) as bsitFemaleCount
            FROM students s
            JOIN courses c ON s.courseId = c.id
            JOIN student_registrations sr ON s.studentRegistrationId = sr.id
            WHERE c.code = 'BSIT' AND sr.registrationStatus = 'Approved'
        `, {
            type: QueryTypes.SELECT
        }) as any[];
        const bsitStudents = bsitStats[0].bsitStudents;
        const bsitMaleCount = parseInt(bsitStats[0].bsitMaleCount) || 0;
        const bsitFemaleCount = parseInt(bsitStats[0].bsitFemaleCount) || 0;

        // Get gender distribution - get actual data from student registrations
        const genderStats = await sequelize.query(`
            SELECT 
                SUM(CASE WHEN sr.gender = 'Male' THEN 1 ELSE 0 END) as maleCount,
                SUM(CASE WHEN sr.gender = 'Female' THEN 1 ELSE 0 END) as femaleCount,
                SUM(CASE WHEN sr.gender = 'Other' THEN 1 ELSE 0 END) as otherCount
            FROM student_registrations sr
            WHERE sr.registrationStatus = 'Approved'
        `, {
            type: QueryTypes.SELECT
        }) as any[];
        const maleCount = parseInt(genderStats[0].maleCount) || 0;
        const femaleCount = parseInt(genderStats[0].femaleCount) || 0;
        const otherCount = parseInt(genderStats[0].otherCount) || 0;

        // Get year level distribution - use actual data from student_registrations
        const yearLevelStats = await sequelize.query(`
            SELECT 
                sr.yearLevel,
                COUNT(*) as count
            FROM users u
            INNER JOIN student_registrations sr ON u.id = sr.userId
            WHERE u.role = 'student'
            GROUP BY sr.yearLevel
        `, {
            type: QueryTypes.SELECT
        }) as any[];

        // Initialize counters
        let firstYearCount = 0;
        let secondYearCount = 0;
        let thirdYearCount = 0;
        let fourthYearCount = 0;

        // Count students by year level
        yearLevelStats.forEach((stat: any) => {
            const yearLevel = stat.yearLevel?.toLowerCase();
            const count = parseInt(stat.count);
            
            if (yearLevel?.includes('1st') || yearLevel?.includes('first')) {
                firstYearCount = count;
            } else if (yearLevel?.includes('2nd') || yearLevel?.includes('second')) {
                secondYearCount = count;
            } else if (yearLevel?.includes('3rd') || yearLevel?.includes('third')) {
                thirdYearCount = count;
            } else if (yearLevel?.includes('4th') || yearLevel?.includes('fourth')) {
                fourthYearCount = count;
            }
        });


        // Get semester distribution - use actual data from student_registrations
        const semesterStats = await sequelize.query(`
            SELECT 
                sr.semester,
                COUNT(*) as count
            FROM users u
            INNER JOIN student_registrations sr ON u.id = sr.userId
            WHERE u.role = 'student'
            GROUP BY sr.semester
        `, {
            type: QueryTypes.SELECT
        }) as any[];

        // Initialize counters
        let firstSemesterCount = 0;
        let secondSemesterCount = 0;
        let summerCount = 0;

        // Count students by semester
        semesterStats.forEach((stat: any) => {
            const semester = stat.semester?.toLowerCase();
            const count = parseInt(stat.count);
            
            if (semester?.includes('1st') || semester?.includes('first')) {
                firstSemesterCount = count;
            } else if (semester?.includes('2nd') || semester?.includes('second')) {
                secondSemesterCount = count;
            } else if (semester?.includes('summer')) {
                summerCount = count;
            }
        });

        // Get monthly enrollment data from students table
        const monthlyEnrollments = await sequelize.query(`
            SELECT 
                DATE_FORMAT(createdAt, '%Y-%m') as month,
                COUNT(*) as count
            FROM students
            WHERE createdAt >= DATE_SUB(NOW(), INTERVAL 12 MONTH)
            GROUP BY DATE_FORMAT(createdAt, '%Y-%m')
            ORDER BY month
        `, {
            type: QueryTypes.SELECT
        }) as any[];

        // Get course distribution from students and courses tables
        const courseDistribution = await sequelize.query(`
            SELECT 
                c.name as name,
                COUNT(s.id) as studentCount
            FROM courses c
            LEFT JOIN students s ON c.id = s.courseId
            GROUP BY c.id, c.name
            ORDER BY studentCount DESC
        `, {
            type: QueryTypes.SELECT
        }) as any[];

        const stats = {
            totalStudents,
            totalCourses,
            totalRequests,
            pendingRequests,
            approvedRequests,
            rejectedRequests,
            newStudents,
            activeStudents,
            inactiveStudents,
            suspendedStudents,
            graduatedStudents,
            totalEnrolledStudents,
            bsitStudents,
            bsitGenderDistribution: {
                male: bsitMaleCount,
                female: bsitFemaleCount,
                other: 0
            },
            genderDistribution: {
                male: maleCount,
                female: femaleCount,
                other: otherCount
            },
            yearLevelDistribution: {
                firstYear: firstYearCount,
                secondYear: secondYearCount,
                thirdYear: thirdYearCount,
                fourthYear: fourthYearCount
            },
            semesterDistribution: {
                firstSemester: firstSemesterCount,
                secondSemester: secondSemesterCount,
                summer: summerCount
            },
            courseDistribution: courseDistribution,
            monthlyEnrollments: monthlyEnrollments
        };

        console.log('✅ Dashboard statistics fetched successfully');
        res.json(stats);

    } catch (error) {
        console.error('❌ Error fetching dashboard stats:', error);
        next(error);
    }
};

export const getRecentActivity = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        console.log('📋 Fetching recent activity...');

        // Get recent student registrations with actual student names
        const recentRegistrations = await StudentRegistrationModel.findAll({
            attributes: ['id', 'firstName', 'lastName', 'middleName', 'registrationStatus', 'createdAt'],
            order: [['createdAt', 'DESC']],
            limit: 5,
            raw: true
        });

        // Get recent requests from requests table
        const recentRequests = await sequelize.query(`
            SELECT 
                r.id,
                r.documentType,
                r.purpose,
                r.status,
                r.createdAt,
                u.firstName,
                u.lastName,
                u.middleName
            FROM requests r
            JOIN users u ON r.studentId = u.id
            ORDER BY r.createdAt DESC
            LIMIT 5
        `, {
            type: QueryTypes.SELECT
        }) as any[];

        // Get recent enrolled students - simplified approach
        const recentStudents = await sequelize.query(`
            SELECT 
                u.id,
                u.idNumber as studentNumber,
                CONCAT(u.lastName, ', ', u.firstName, ' ', COALESCE(u.middleName, '')) as fullName,
                'Active' as academicStatus,
                u.createdAt,
                c.name as courseName
            FROM users u
            LEFT JOIN students s ON u.id = s.userId
            LEFT JOIN courses c ON s.courseId = c.id
            WHERE u.role = 'student'
            ORDER BY u.createdAt DESC
            LIMIT 5
        `, {
            type: QueryTypes.SELECT
        }) as any[];

        const recentActivity = {
            registrations: recentRegistrations.map(reg => ({
                id: reg.id,
                studentName: `${reg.lastName}, ${reg.firstName} ${reg.middleName || ''}`.trim(),
                idNumber: `REG-${reg.id}`,
                status: reg.registrationStatus,
                date: reg.createdAt
            })),
            requests: recentRequests.map((req: any) => ({
                id: req.id,
                studentName: `${req.lastName}, ${req.firstName} ${req.middleName || ''}`.trim(),
                documentType: req.documentType,
                purpose: req.purpose,
                status: req.status,
                date: req.createdAt
            })),
            students: recentStudents.map((student: any) => ({
                id: student.id,
                studentName: student.fullName,
                studentNumber: student.studentNumber,
                course: student.courseName,
                status: student.academicStatus,
                date: student.createdAt
            }))
        };

        console.log('✅ Recent activity fetched successfully');
        res.json(recentActivity);

    } catch (error) {
        console.error('❌ Error fetching recent activity:', error);
        next(error);
    }
};
