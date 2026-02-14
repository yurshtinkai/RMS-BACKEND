import { Request, Response } from 'express';
import asyncHandler from '../utils/asyncHandler';
import { sequelize, RequirementsModel, UserModel, StudentModel } from '../database';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';

// Upload a requirement document
export const uploadDocument = asyncHandler(async (req: Request, res: Response) => {
  console.log('🔍 Requirements controller - uploadDocument called');
  console.log('🔍 Requirements controller - Request body:', req.body);
  console.log('🔍 Requirements controller - Request file:', req.file);
  console.log('🔍 Requirements controller - Request params:', req.params);
  
  // Accept student identifier from body (preferred) or params for flexibility
  const { studentId: bodyStudentId, requirementType } = req.body as any;
  const { idNo: paramsIdNo } = req.params as any;
  const idNo = bodyStudentId || paramsIdNo;
  const documentFile = req.file;

  if (!documentFile) {
    console.log('❌ Requirements controller - No document file provided');
    return res.status(400).json({ message: 'No document file provided' });
  }

  if (!idNo || !requirementType) {
    console.log('❌ Requirements controller - Missing required fields for document upload');
    return res.status(400).json({ message: 'Student ID and requirement type are required' });
  }

  try {
    // First, find the user by their idNumber
    const user = await UserModel.findOne({
      where: { idNumber: idNo }
    });

    if (!user) {
      console.log(`❌ Requirements controller - User not found with idNumber: ${idNo}`);
      return res.status(404).json({ message: 'Student not found' });
    }

    const studentId = user.id; // This is the actual database ID
    console.log(`🔍 Requirements controller - Found user with ID: ${studentId} for idNumber: ${idNo}`);

    // Configure upload directory for requirements documents under project root uploads
    const UPLOAD_DIR = path.join(process.cwd(), 'uploads', 'requirements');
    
    // Ensure upload directory exists
    if (!fs.existsSync(UPLOAD_DIR)) {
      fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    }

    // Generate unique filename
    const fileExtension = path.extname(documentFile.originalname);
    const fileName = `${uuidv4()}${fileExtension}`;
    const newFilePath = path.join(UPLOAD_DIR, fileName);

    // Move file to requirements directory
    fs.renameSync(documentFile.path, newFilePath);

    // Generate URL for the document
    const documentUrl = `/uploads/requirements/${fileName}`;

    // Check if requirement already exists for this student and type
    let requirement = await RequirementsModel.findOne({
      where: {
        studentId: studentId,
        requirementType: requirementType
      }
    });

    if (requirement) {
      // Update existing requirement
      await requirement.update({
        fileName: documentFile.originalname,
        filePath: documentUrl,
        fileSize: documentFile.size,
        mimeType: documentFile.mimetype,
        isSubmitted: true,
        submittedAt: new Date(),
        status: 'submitted'
      });
    } else {
      // Create new requirement
      requirement = await RequirementsModel.create({
        studentId: studentId,
        requirementType: requirementType,
        fileName: documentFile.originalname,
        filePath: documentUrl,
        fileSize: documentFile.size,
        mimeType: documentFile.mimetype,
        isSubmitted: true,
        submittedAt: new Date(),
        status: 'submitted'
      });
    }
    
    console.log(`✅ Requirements controller - Document uploaded for student ${idNo}, type: ${requirementType}`);
    
    console.log('✅ Requirements controller - Sending success response for document upload');
    res.status(200).json({
      message: 'Document uploaded successfully',
      requirementType,
      studentId: idNo,
      fileName: documentFile.originalname,
      documentUrl: documentUrl
    });
  } catch (error) {
    console.error('❌ Requirements controller - Error uploading document:', error);
    console.error('❌ Requirements controller - Error stack:', error instanceof Error ? error.stack : 'No stack trace');
    
    // Clean up uploaded file if database operation failed
    if (documentFile && documentFile.path && fs.existsSync(documentFile.path)) {
      fs.unlinkSync(documentFile.path);
    }
    
    res.status(500).json({ message: 'Failed to upload document' });
  }
});

// Send announcement to student about requirements
export const sendAnnouncement = asyncHandler(async (req: Request, res: Response) => {
  console.log('🔍 Requirements controller - sendAnnouncement called');
  console.log('🔍 Requirements controller - Request body:', req.body);
  console.log('🔍 Requirements controller - Request headers:', req.headers);
  
  const { studentId, message, type } = req.body;
  
  console.log('🔍 Requirements controller - Raw request data:', {
    studentId,
    message,
    type,
    studentIdType: typeof studentId
  });

  if (!studentId || !message) {
    console.log('❌ Requirements controller - Missing required fields');
    return res.status(400).json({ message: 'Student ID and message are required' });
  }

  try {
    // Import the Notification model
    const { NotificationModel } = await import('../database');
    
    // Create a notification for the student
    console.log('🔍 Requirements controller - Creating notification in database...');
    console.log('🔍 Requirements controller - Notification data:', {
      userId: parseInt(studentId),
      message: message,
      type: type || 'requirements_reminder',
      isRead: false
    });
    
    let notification;
    try {
      notification = await NotificationModel.create({
        userId: parseInt(studentId),
        message: message,
        type: type || 'requirements_reminder',
        isRead: false
        // requestId is optional for requirements announcements
      });
      
      console.log('✅ Requirements controller - Notification created successfully:', notification.toJSON());
    } catch (createError) {
      console.error('❌ Requirements controller - Error creating notification:', createError);
      if (createError instanceof Error) {
        console.error('❌ Requirements controller - Error details:', {
          message: createError.message,
          code: (createError as any).code,
          sqlMessage: (createError as any).sqlMessage
        });
      }
      throw createError; // Re-throw to be caught by the outer try-catch
    }
    
    console.log(`✅ Requirements controller - Announcement sent to student ${studentId}:`, {
      message,
      type: type || 'requirements_reminder',
      timestamp: new Date().toISOString(),
      notificationId: notification.id
    });
    
    console.log('✅ Requirements controller - Sending success response');
    res.status(200).json({
      message: 'Announcement sent successfully',
      studentId,
      announcementType: type || 'requirements_reminder',
      notificationId: notification.id
    });
  } catch (error) {
    console.error('❌ Requirements controller - Error sending announcement:', error);
    console.error('❌ Requirements controller - Error stack:', error instanceof Error ? error.stack : 'No stack trace');
    res.status(500).json({ message: 'Failed to send announcement' });
  }
});

// Get requirements status for a student
export const getRequirementsStatus = asyncHandler(async (req: Request, res: Response) => {
  console.log('🔍 Requirements controller - getRequirementsStatus called');
  console.log('🔍 Requirements controller - Request params:', req.params);
  
  // GET requests may not have a body; guard against undefined
  const safeBody: any = (req as any).body || {};
  const bodyStudentId = safeBody.studentId;
  const { idNo: paramsIdNo } = req.params as any;
  const idNoOrUserId = bodyStudentId || paramsIdNo;

  if (!idNoOrUserId) {
    console.log('❌ Requirements controller - No student identifier provided');
    return res.status(400).json({ message: 'Student ID is required' });
  }

  try {
    // Resolve to user record
    let userIdNumber = String(idNoOrUserId);
    let userRecord = await UserModel.findOne({ where: { idNumber: userIdNumber } });

    // If not found by idNumber but looks numeric, try as primary key
    if (!userRecord && /^[0-9]+$/.test(userIdNumber)) {
      const userPk = parseInt(userIdNumber, 10);
      userRecord = await UserModel.findByPk(userPk);
    }

    if (!userRecord) {
      console.log('❌ Requirements controller - Student not found for identifier:', idNoOrUserId);
      return res.status(404).json({ message: 'Student not found' });
    }

    const studentDbId = userRecord.id;

    // Fetch requirement documents for this student
    const records = await RequirementsModel.findAll({
      where: { studentId: studentDbId },
      order: [['submittedAt', 'DESC']]
    });

    const requirementsMap: Record<'psa' | 'validId' | 'form137' | 'idPicture', boolean> = {
      psa: false,
      validId: false,
      form137: false,
      idPicture: false
    };

    const requirementsDetails: Record<string, any> = {};
    for (const rec of records as any[]) {
      const type = rec.requirementType as keyof typeof requirementsMap;
      if (type in requirementsMap) {
        requirementsMap[type] = !!rec.isSubmitted || rec.status === 'submitted' || rec.status === 'verified' || rec.status === 'approved';
        // Normalize URL to /api/uploads
        let documentUrl = rec.filePath;
        if (documentUrl && !String(documentUrl).startsWith('/api/')) {
          documentUrl = String(documentUrl).replace('/uploads/', '/api/uploads/');
        }
        requirementsDetails[type] = {
          fileName: rec.fileName,
          documentUrl,
          fileSize: rec.fileSize,
          uploadedAt: rec.submittedAt || rec.createdAt,
          status: rec.status
        };
      }
    }

    const submittedCount = Object.values(requirementsMap).filter(Boolean).length;
    const pendingCount = 4 - submittedCount;

    console.log('✅ Requirements controller - Successfully fetched requirements status for student:', userRecord.idNumber);
    res.status(200).json({
      studentId: userRecord.idNumber,
      requirements: requirementsMap,
      requirementsDetails,
      submittedCount,
      pendingCount
    });
  } catch (error) {
    console.error('❌ Requirements controller - Error fetching requirements status:', error);
    console.error('❌ Requirements controller - Error stack:', error instanceof Error ? error.stack : 'No stack trace');
    res.status(500).json({ message: 'Failed to fetch requirements status' });
  }
});

// Update requirement status
export const updateRequirementStatus = asyncHandler(async (req: Request, res: Response) => {
  console.log('🔍 Requirements controller - updateRequirementStatus called');
  console.log('🔍 Requirements controller - Request body:', req.body);
  
  const { studentId, requirementType, status, remarks, reviewedBy } = req.body;

  if (!studentId || !requirementType || !status) {
    console.log('❌ Requirements controller - Missing required fields for status update');
    return res.status(400).json({ message: 'Student ID, requirement type, and status are required' });
  }

  // Validate status
  const validStatuses = ['pending', 'approved', 'rejected'];
  if (!validStatuses.includes(status)) {
    console.log('❌ Requirements controller - Invalid status');
    return res.status(400).json({ message: 'Invalid status. Must be pending, approved, or rejected' });
  }

  try {
    // Check if student exists - first try to find by student number, then by ID
    let student = null;
    
    // First, try to find by student number (if studentId is a string like "2022-00242")
    if (isNaN(parseInt(studentId))) {
      // Find student by joining with users table to get idNumber
      const studentWithUser = await StudentModel.findOne({
        include: [{
          model: UserModel,
          where: { idNumber: studentId }
        }]
      });
      student = studentWithUser;
    } else {
      // If it's a number, try to find by ID
      student = await StudentModel.findByPk(parseInt(studentId));
    }
    
    // If student not found in StudentModel, check if user exists in UserModel
    if (!student) {
      console.log('🔍 Student not found in StudentModel, checking UserModel for:', studentId);
      
      let user = null;
      if (isNaN(parseInt(studentId))) {
        // Search by idNumber in UserModel
        user = await UserModel.findOne({
          where: { idNumber: studentId }
        });
      } else {
        // Search by ID in UserModel
        user = await UserModel.findByPk(parseInt(studentId));
      }
      
      if (user) {
        console.log('✅ User found in UserModel, creating StudentModel record for:', user.idNumber);
        
        // Create a basic student record
        student = await StudentModel.create({
          userId: user.id,
          courseId: null,
          studentRegistrationId: null
        });
        
        console.log('✅ Student record created successfully');
      } else {
        console.log('❌ Requirements controller - User not found for ID:', studentId);
        return res.status(404).json({ message: 'Student not found' });
      }
    }

    // Find the document
    const document = await RequirementsModel.findOne({
      where: {
        studentId: student.id, // Use the actual student database ID
        requirementType: requirementType
      }
    });

    if (!document) {
      console.log('❌ Requirements controller - Document not found');
      return res.status(404).json({ message: 'Document not found' });
    }

    // Update the document status
    await document.update({
      status: status,
      verifiedAt: new Date(),
      // verifiedBy column likely disallows null; only set when provided
      ...(reviewedBy ? { verifiedBy: parseInt(reviewedBy) } : {}),
      notes: remarks || null
    });

    console.log(`✅ Requirements controller - Requirement status updated for student ${studentId}, type: ${requirementType}, status: ${status}`);
    
    console.log('✅ Requirements controller - Sending success response for status update');
    res.status(200).json({
      message: 'Requirement status updated successfully',
      studentId,
      requirementType,
      status,
      verifiedAt: document.verifiedAt,
      verifiedBy: document.verifiedBy,
      notes: document.notes
    });
  } catch (error) {
    console.error('❌ Requirements controller - Error updating requirement status:', error);
    console.error('❌ Requirements controller - Error stack:', error instanceof Error ? error.stack : 'No stack trace');
    res.status(500).json({ message: 'Failed to update requirement status' });
  }
});

// Verify a requirement document
export const verifyRequirement = asyncHandler(async (req: Request, res: Response) => {
  console.log('🔍 Requirements controller - verifyRequirement called');
  console.log('🔍 Requirements controller - Request body:', req.body);
  console.log('🔍 Requirements controller - Request params:', req.params);
  
  const { idNo } = req.params;
  const { requirementType, status, notes } = req.body;

  if (!idNo || !requirementType || !status) {
    console.log('❌ Requirements controller - Missing required fields for requirement verification');
    return res.status(400).json({ message: 'Student ID, requirement type, and status are required' });
  }

  try {
    // First, find the user by their idNumber
    const user = await UserModel.findOne({
      where: { idNumber: idNo }
    });

    if (!user) {
      console.log(`❌ Requirements controller - User not found with idNumber: ${idNo}`);
      return res.status(404).json({ message: 'Student not found' });
    }

    const studentId = user.id; // This is the actual database ID
    console.log(`🔍 Requirements controller - Found user with ID: ${studentId} for idNumber: ${idNo}`);

    // Find and update the requirement
    const requirement = await RequirementsModel.findOne({
      where: {
        studentId: studentId,
        requirementType: requirementType
      }
    });

    if (!requirement) {
      console.log(`❌ Requirements controller - Requirement not found for student ${idNo}, type: ${requirementType}`);
      return res.status(404).json({ message: 'Requirement not found' });
    }

    // Update the requirement status
    await requirement.update({
      status: status,
      verifiedBy: (req as any).user?.id, // Registrar user ID from session
      verifiedAt: new Date(),
      notes: notes || null
    });

    console.log(`✅ Requirements controller - Requirement ${requirementType} for student ${idNo} updated to status: ${status}`);
    
    res.status(200).json({
      message: 'Requirement status updated successfully',
      requirementType,
      studentId: idNo,
      status,
      verifiedAt: new Date()
    });
  } catch (error) {
    console.error('❌ Requirements controller - Error updating requirement status:', error);
    console.error('❌ Requirements controller - Error stack:', error instanceof Error ? error.stack : 'No stack trace');
    res.status(500).json({ message: 'Failed to update requirement status' });
  }
});

// Registrar: Get all submitted requirement documents
export const getAllDocuments = asyncHandler(async (req: Request, res: Response) => {
  console.log('🔍 Requirements controller - getAllDocuments called');
  try {
    const documents = await RequirementsModel.findAll({
      order: [['submittedAt', 'DESC']]
    });
    res.status(200).json({ documents });
  } catch (error) {
    console.error('❌ Requirements controller - Error fetching documents:', error);
    res.status(500).json({ message: 'Failed to fetch documents' });
  }
});

// Registrar: Get a single document by ID
export const getDocumentById = asyncHandler(async (req: Request, res: Response) => {
  console.log('🔍 Requirements controller - getDocumentById called');
  const { documentId } = req.params;
  if (!documentId) {
    return res.status(400).json({ message: 'Document ID is required' });
  }
  try {
    // Try RequirementsModel first since uploads are stored there
    let document = await RequirementsModel.findByPk(documentId as any);
    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }
    res.status(200).json({ document });
  } catch (error) {
    console.error('❌ Requirements controller - Error fetching document:', error);
    res.status(500).json({ message: 'Failed to fetch document' });
  }
});
