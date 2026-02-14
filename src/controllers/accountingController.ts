import { Request, Response, NextFunction } from 'express';
import { AccountingModel, UserModel, NotificationModel } from '../database';
import { Op } from 'sequelize';

// Define a custom request type that includes the user session property
interface ExpressRequest extends Request {
    user?: {
        id: number;
        role: 'student' | 'registrar' | 'accounting' |'admin';
    };
}

/**
 * @description Get a specific student's balance by their user ID. For registrar/accounting use.
 */
export const getStudentBalanceById = async (req: ExpressRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
        const { studentId } = req.params;
        const accounting = await AccountingModel.findOne({ where: { studentId: studentId } });

        const balance = accounting ? accounting.balance : 0.00;
        res.json({ tuitionBalance: balance });

    } catch (error) {
        console.error('Error fetching student balance by ID:', error);
        next(error);
    }
};

/**
 * @description Get the currently logged-in student's own balance. For student use.
 */
export const getMyBalance = async (req: ExpressRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
        const userId = req.user?.id;
        if (!userId) {
            res.status(401).json({ message: 'User not authenticated' });
            return;
        }

        const accounting = await AccountingModel.findOne({ where: { studentId: userId } });
        const balance = accounting ? accounting.balance : 0.00;

        res.json({ tuitionBalance: balance });

    } catch (error) {
        console.error('Error fetching current student balance:', error);
        next(error);
    }
};


/**
 * @description Update a student's tuition balance. For registrar/accounting use.
 */
export const updateStudentBalance = async (req: ExpressRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
        const { studentId } = req.params; // This is the user ID of the student
        const { newBalance } = req.body;

        if (newBalance === undefined || isNaN(parseFloat(newBalance))) {
            res.status(400).json({ message: 'A valid new balance is required.' });
            return;
        }
        
        // Use findOrCreate to handle students who don't have an accounting record yet
        const [accounting, created] = await AccountingModel.findOrCreate({
            where: { studentId: parseInt(studentId, 10) },
            defaults: {
                studentId: parseInt(studentId, 10),
                balance: parseFloat(newBalance)
            }
        });

        // If the record was not new, update it
        if (!created) {
            await accounting.update({ balance: parseFloat(newBalance) });
        }

        res.json({
            message: 'Student balance updated successfully.',
            updatedBalance: accounting.balance
        });

    } catch (error) {
        console.error('Error updating student balance:', error);
        next(error);
    }
};

/**
 * Get all balance inquiries (Accounting function)
 * Shows only the most recent inquiry per student to avoid duplicates
 */
export const getBalanceInquiries = async (req: ExpressRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
        const inquiries = await NotificationModel.findAll({
            where: { 
                type: 'balance_inquiry',
                isRead: false 
            },
            order: [['createdAt', 'DESC']]
        });

        // Extract student ID from notification message and get current balance for each student
        const inquiriesWithBalance = await Promise.all(
            inquiries.map(async (inquiry) => {
                // Extract student ID number from message: "FirstName LastName (IDNumber) is asking..."
                const message = inquiry.message;
                const idMatch = message.match(/\(([^)]+)\)/);
                const studentIdNumber = idMatch ? idMatch[1] : null;
                
                let student = null;
                let currentBalance = 0.00;
                
                if (studentIdNumber) {
                    // Find student by ID number
                    student = await UserModel.findOne({
                        where: { idNumber: studentIdNumber },
                        attributes: ['id', 'firstName', 'lastName', 'idNumber']
                    });
                    
                    if (student) {
                        // Get current balance
                        const accounting = await AccountingModel.findOne({ 
                            where: { studentId: student.id }
                        });
                        currentBalance = accounting ? accounting.balance : 0.00;
                    }
                }
                
                return {
                    ...inquiry.toJSON(),
                    student: student,
                    currentBalance: currentBalance,
                    status: 'pending',
                    studentId: student ? student.id : null,
                    studentIdNumber: studentIdNumber, // Add this for deduplication
                    createdAt: inquiry.createdAt // Ensure createdAt is preserved
                };
            })
        );

        // Deduplicate by student ID - keep only the most recent inquiry per student
        const uniqueInquiries = new Map();
        inquiriesWithBalance.forEach(inquiry => {
            if (inquiry.studentIdNumber) {
                // If we haven't seen this student before, or this inquiry is more recent
                if (!uniqueInquiries.has(inquiry.studentIdNumber) || 
                    new Date(inquiry.createdAt) > new Date(uniqueInquiries.get(inquiry.studentIdNumber).createdAt)) {
                    uniqueInquiries.set(inquiry.studentIdNumber, inquiry);
                }
            }
        });

        // Convert Map back to array and sort by creation date (most recent first)
        const deduplicatedInquiries = Array.from(uniqueInquiries.values())
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

        res.json({
            success: true,
            data: deduplicatedInquiries
        });
    } catch (error) {
        console.error('Error fetching balance inquiries:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch balance inquiries'
        });
    }
};

/**
 * Update student balance (Accounting function)
 */
export const updateStudentBalanceById = async (req: ExpressRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
        const { studentId, balance } = req.body;

        if (!studentId || balance === undefined || isNaN(parseFloat(balance))) {
            res.status(400).json({
                success: false,
                message: 'Valid student ID and balance are required'
            });
            return;
        }

        // Use findOrCreate to handle students who don't have an accounting record yet
        const [accounting, created] = await AccountingModel.findOrCreate({
            where: { studentId: parseInt(studentId, 10) },
            defaults: {
                studentId: parseInt(studentId, 10),
                balance: parseFloat(balance)
            }
        });

        // If the record was not new, update it
        if (!created) {
            await accounting.update({ balance: parseFloat(balance) });
        }

        // Create notification for the student about balance update
        try {
            // Get student information for the notification message
            const student = await UserModel.findByPk(parseInt(studentId, 10), {
                attributes: ['firstName', 'lastName', 'idNumber']
            });

            if (student) {
                const notificationMessage = `Your tuition balance has been updated to ₱${parseFloat(balance).toFixed(2)}. Please check your billing page for details.`;
                
                await NotificationModel.create({
                    userId: parseInt(studentId, 10),
                    type: 'balance_update',
                    message: notificationMessage,
                    requestId: undefined, // Not related to a request
                    isRead: false
                });

                console.log(`✅ Balance update notification created for student ${student.firstName} ${student.lastName} (${student.idNumber})`);
            }
        } catch (notificationError) {
            console.error('Error creating balance update notification:', notificationError);
            // Don't fail the balance update if notification creation fails
        }

        res.json({
            success: true,
            message: 'Student balance updated successfully',
            updatedBalance: accounting.balance
        });
    } catch (error) {
        console.error('Error updating student balance:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update student balance'
        });
    }
};

/**
 * Resolve balance inquiry (Accounting function)
 * Marks ALL inquiries for the same student as resolved to prevent duplicates
 */
export const resolveBalanceInquiry = async (req: ExpressRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
        const { inquiryId } = req.params;

        const inquiry = await NotificationModel.findByPk(inquiryId);
        if (!inquiry) {
            res.status(404).json({
                success: false,
                message: 'Inquiry not found'
            });
            return;
        }

        // Extract student ID number from the inquiry message
        const message = inquiry.message;
        const idMatch = message.match(/\(([^)]+)\)/);
        const studentIdNumber = idMatch ? idMatch[1] : null;

        if (studentIdNumber) {
            // Mark ALL balance inquiries for this student as resolved
            await NotificationModel.update(
                { isRead: true },
                {
                    where: {
                        type: 'balance_inquiry',
                        isRead: false,
                        message: {
                            [Op.like]: `%(${studentIdNumber})%`
                        }
                    }
                }
            );

            console.log(`✅ Resolved all balance inquiries for student ${studentIdNumber}`);
        } else {
            // Fallback: just mark this specific inquiry as resolved
            await inquiry.update({ isRead: true });
        }

        res.json({
            success: true,
            message: 'All inquiries for this student have been resolved'
        });
    } catch (error) {
        console.error('Error resolving balance inquiry:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to resolve inquiry'
        });
    }
};