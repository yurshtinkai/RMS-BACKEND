import { Request, Response, NextFunction } from 'express';
import { SubjectsModel, CourseModel } from '../database';

interface ExpressRequest extends Request {
    user?: {
        id: number;
        role: 'student' | 'registrar' | 'accounting' | 'admin';
    };
}

export const getAllSubjects = async (req: ExpressRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
        const subjects = await SubjectsModel.findAll({
            include: [
                {
                    model: CourseModel,
                    as: 'course'
                }
            ],
            where: { isActive: true }
        });
        res.json(subjects);
    } catch (error) {
        next(error);
    }
};

export const getSubjectById = async (req: ExpressRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
        const { id } = req.params;
        const subject = await SubjectsModel.findByPk(id, {
            include: [
                {
                    model: CourseModel,
                    as: 'course'
                }
            ]
        });

        if (!subject) {
            res.status(404).json({ message: 'Subject not found.' });
            return;
        }

        res.json(subject);
    } catch (error) {
        next(error);
    }
};

export const getSubjectsByCourse = async (req: ExpressRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
        const { course } = req.params;

        const subjects = await SubjectsModel.findAll({
            include: [
                {
                    model: CourseModel,
                    as: 'course',
                    where: { code: course }
                }
            ],
            where: { isActive: true }
        });

        res.json(subjects);
    } catch (error) {
        next(error);
    }
};

export const createSubject = async (req: ExpressRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
        const {
            code,
            name,
            description,
            units,
            courseId,
            yearLevel,
            semester,
            subjectType
        } = req.body;

        if (!code || !name || !units || !yearLevel || !semester) {
            res.status(400).json({ message: 'Missing required fields.' });
            return;
        }

        const subject = await SubjectsModel.create({
            courseCode: code,
            courseDescription: name,
            units,
            yearLevel,
            courseType: subjectType || 'Both',
            prerequisites: description,
            isActive: true,
            courseId: parseInt(courseId) // Add courseId to link with Course model
        });

        res.status(201).json(subject);
    } catch (error) {
        next(error);
    }
};

export const updateSubject = async (req: ExpressRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
        const { id } = req.params;
        const { code, name, description, units, courseId, yearLevel, semester, subjectType, isActive } = req.body;

        const subject = await SubjectsModel.findByPk(id);
        if (!subject) {
            res.status(404).json({ message: 'Subject not found.' });
            return;
        }

        await subject.update({
            courseCode: code,
            courseDescription: name,
            prerequisites: description,
            units,
            courseId: parseInt(courseId),
            yearLevel,
            courseType: subjectType, // Assuming frontend might send this, explicit mapping is safer
            isActive
        });
        res.json(subject);
    } catch (error) {
        next(error);
    }
};

export const deleteSubject = async (req: ExpressRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
        const { id } = req.params;

        const subject = await SubjectsModel.findByPk(id);
        if (!subject) {
            res.status(404).json({ message: 'Subject not found.' });
            return;
        }

        await subject.update({ isActive: false });
        res.json({ message: 'Subject deleted successfully.' });
    } catch (error) {
        next(error);
    }
}; 