import { Request as ExpressRequest, Response, NextFunction } from 'express';
import { 
    UserModel, 
    StudentRegistrationModel,
    SubjectsModel,
    StudentEnrollmentModel,
    sequelize
} from '../database';
import { Op, QueryTypes } from 'sequelize';

// Get current registrar/accounting user profile
export const getRegistrarProfile = async (req: ExpressRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
        if (!req.user) {
            res.status(401).json({ message: 'Not authenticated' });
            return;
        }

        const user = await UserModel.findByPk(req.user.id);
        if (!user) {
            res.status(404).json({ message: 'User not found' });
            return;
        }

        res.json({
            id: user.id,
            idNumber: user.idNumber,
            firstName: user.firstName,
            middleName: user.middleName,
            lastName: user.lastName,
            email: user.email,
            role: user.role,
            isActive: user.isActive,
            createdAt: user.createdAt,
            updatedAt: user.updatedAt
        });
    } catch (error) {
        console.error('Error getting registrar profile:', error);
        next(error);
    }
};

// Change password for registrar/accounting users
export const changeRegistrarPassword = async (req: ExpressRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
        if (!req.user) {
            res.status(401).json({ message: 'Not authenticated' });
            return;
        }

        const { currentPassword, newPassword } = req.body;

        if (!currentPassword || !newPassword) {
            res.status(400).json({ message: 'Current password and new password are required' });
            return;
        }

        if (newPassword.length < 6) {
            res.status(400).json({ message: 'New password must be at least 6 characters long' });
            return;
        }

        const user = await UserModel.findByPk(req.user.id);
        if (!user) {
            res.status(404).json({ message: 'User not found' });
            return;
        }

        // Verify current password
        const bcrypt = require('bcryptjs');
        const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.password);
        if (!isCurrentPasswordValid) {
            res.status(400).json({ message: 'Current password is incorrect' });
            return;
        }

        // Hash new password
        const hashedNewPassword = await bcrypt.hash(newPassword, 10);

        // Update password
        await user.update({ password: hashedNewPassword });

        res.json({ message: 'Password changed successfully' });
    } catch (error) {
        console.error('Error changing registrar password:', error);
        next(error);
    }
};

// Helper function to generate a new random password
const generatePassword = (length: number = 6): string => {
    return Math.random().toString().substring(2, 2 + length);
};

// Enhanced function to fetch all students with registration and enrollment data
export const getAllStudentAccounts = async (req: ExpressRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
        console.log('🔍 Fetching students from database...');
        
        // Get query parameters for filtering
        const { schoolYear, semester } = req.query;
        console.log('Filter parameters:', { schoolYear, semester });
        console.log('📊 Available models:', { UserModel: !!UserModel, StudentRegistrationModel: !!StudentRegistrationModel, SubjectsModel: !!SubjectsModel, StudentEnrollmentModel: !!StudentEnrollmentModel });
        
        // Only fetch students who have completed their registration form
        const students = await UserModel.findAll({
            where: { role: 'student', isActive: true },
            order: [['createdAt', 'DESC']]
        });

        // Filter to only include students who have submitted registration form
        const studentsWithRegistrations = await Promise.all(
            students.map(async (student) => {
                // Build where clause for registration filtering
                const registrationWhere: any = { userId: student.id };
                
                // Add school year and semester filters if provided
                if (schoolYear) {
                    registrationWhere.schoolYear = schoolYear;
                }
                if (semester) {
                    registrationWhere.semester = semester;
                }
                
                const registration = await StudentRegistrationModel.findOne({
                    where: registrationWhere,
                    order: [['createdAt', 'DESC']]
                });
                return { student, registration };
            })
        );

        // Filter students based on registration criteria
        let filteredStudents;
        if (schoolYear || semester) {
            // If filters are applied, only show students with matching registrations
            filteredStudents = studentsWithRegistrations
                .filter(item => item.registration !== null)
                .map(item => item.student);
            console.log('Filtered students with matching registrations:', filteredStudents.length);
        } else {
            // If no filters, show all students
            filteredStudents = studentsWithRegistrations.map(item => item.student);
            console.log('All students (no filters):', filteredStudents.length);
        }
        
        console.log('Found students:', students.length);
        console.log('Students with registrations:', studentsWithRegistrations.filter(item => item.registration !== null).length);

        // Get registration and enrollment data for filtered students
        const studentsWithDetails = await Promise.all(filteredStudents.map(async (student) => {
            // Find the corresponding registration data for this student
            const studentWithRegistration = studentsWithRegistrations.find(item => item.student.id === student.id);
            const registration = studentWithRegistration?.registration;

            // Get student enrollment count
            const enrollmentCount = await StudentEnrollmentModel.count({
                where: { studentId: student.id } // studentId is INTEGER in StudentEnrollmentModel
            });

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
                    LEFT JOIN schedules s ON sub.id = s.subjectId
                    LEFT JOIN semesters sem ON s.semesterId = sem.id
                    WHERE sub.yearLevel = ? 
                        AND sub.isActive = true
                `;
                
                const curriculum = await sequelize.query(curriculumQuery, {
                    replacements: [registration.yearLevel],
                    type: QueryTypes.SELECT
                }) as any[];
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
                gender: registration?.gender || 'N/A',
                email: student.email,
                profilePhoto: student.profilePhoto, // Add profile photo field
                isRegistered: !!registration,
                course: 'Bachelor of Science in Information Technology', // BSIT is the course
                studentNumber: student.idNumber,
                fullName: `${student.firstName} ${student.lastName}`,
                academicStatus: registration?.registrationStatus || 'Not registered',
                createdAt: formattedDate,
                // New fields for registration and enrollment
                registrationStatus: registrationStatus,
                registrationDate: registrationDate,
                currentYearLevel: currentYearLevel,
                currentSemester: currentSemester,
                totalUnits: totalUnits,
                enrollmentCount: enrollmentCount,
                isFullyEnrolled: enrollmentCount > 0
            };
        }));

        console.log('Fetched students:', studentsWithDetails.length);
        console.log('Sample student data:', studentsWithDetails[0]);
        res.json(studentsWithDetails);
    } catch (error) {
        console.error('Error fetching all students:', error);
        next(error);
    }
};

// --- START: Add this new function ---
export const resetStudentPassword = async (req: ExpressRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
        const { id } = req.params;
        const user = await UserModel.findByPk(id);

        if (!user || user.role !== 'student') {
            res.status(404).json({ message: 'Student account not found.' });
            return;
        }

        const newPassword = generatePassword();
        
        // The beforeUpdate hook in your User model will automatically hash this new password
        user.password = newPassword;
        await user.save();

        // Return the new, un-hashed password to the registrar
        res.json({
            message: 'Password reset successfully.',
            idNumber: user.idNumber,
            newPassword: newPassword,
        });

    } catch (error) {
        next(error);
    }
};

// Update registrar/accounting user profile
export const updateRegistrarProfile = async (req: ExpressRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
        if (!req.user) {
            res.status(401).json({ message: 'Not authenticated' });
            return;
        }

        const { firstName, middleName, lastName, email, idNumber } = req.body;

        // Validate required fields
        if (!firstName || !lastName || !email || !idNumber) {
            res.status(400).json({ message: 'First name, last name, email, and ID number are required' });
            return;
        }

        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            res.status(400).json({ message: 'Invalid email format' });
            return;
        }

        // Check if email is already taken by another user
        const existingUserByEmail = await UserModel.findOne({
            where: {
                email: email,
                id: { [Op.ne]: req.user.id }
            }
        });

        if (existingUserByEmail) {
            res.status(400).json({ message: 'Email is already taken by another user' });
            return;
        }

        // Check if ID number is already taken by another user
        const existingUserByIdNumber = await UserModel.findOne({
            where: {
                idNumber: idNumber,
                id: { [Op.ne]: req.user.id }
            }
        });

        if (existingUserByIdNumber) {
            res.status(400).json({ message: 'ID number is already taken by another user' });
            return;
        }

        // Update user profile
        const [updatedRowsCount] = await UserModel.update({
            firstName: firstName.trim(),
            middleName: middleName ? middleName.trim() : null,
            lastName: lastName.trim(),
            email: email.trim(),
            idNumber: idNumber.trim()
        }, {
            where: { id: req.user.id }
        });

        if (updatedRowsCount === 0) {
            res.status(404).json({ message: 'User not found' });
            return;
        }

        // Get updated user data
        const updatedUser = await UserModel.findByPk(req.user.id);
        if (!updatedUser) {
            res.status(404).json({ message: 'User not found after update' });
            return;
        }

        res.json({
            message: 'Profile updated successfully',
            user: {
                id: updatedUser.id,
                idNumber: updatedUser.idNumber,
                firstName: updatedUser.firstName,
                middleName: updatedUser.middleName,
                lastName: updatedUser.lastName,
                email: updatedUser.email,
                role: updatedUser.role,
                createdAt: updatedUser.createdAt
            }
        });

    } catch (error) {
        console.error('Error updating registrar profile:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};
// --- END: Add this new function ---