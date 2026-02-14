import { Request, Response, NextFunction } from 'express';
import { SemesterModel } from '../database';

// Get all active semesters
export const getAllSemesters = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        console.log('📅 Fetching all active semesters...');

        const semesters = await SemesterModel.findAll({
            where: { isActive: true },
            order: [['startDate', 'ASC']]
        });

        console.log(`✅ Found ${semesters.length} active semesters`);
        res.json(semesters);
    } catch (error) {
        console.error('❌ Error fetching semesters:', error);
        res.status(500).json({
            message: 'Error fetching semesters',
            error: (error as Error).message
        });
    }
};

// Get semester by ID
export const getSemesterById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        const { id } = req.params;
        console.log('📅 Fetching semester with ID:', id);

        const semester = await SemesterModel.findByPk(id);

        if (!semester) {
            res.status(404).json({ message: 'Semester not found' });
            return;
        }

        console.log('✅ Found semester:', semester.name);
        res.json(semester);
    } catch (error) {
        console.error('❌ Error fetching semester:', error);
        res.status(500).json({
            message: 'Error fetching semester',
            error: (error as Error).message
        });
    }
};

// Create semester
export const createSemester = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        const { name, code, description, startDate, endDate, isActive } = req.body;

        if (!name || !code || !startDate || !endDate) {
            res.status(400).json({ message: 'Name, Code, Start Date, and End Date are required' });
            return;
        }

        const existingSemester = await SemesterModel.findOne({ where: { code } });
        if (existingSemester) {
            res.status(400).json({ message: 'Semester code already exists' });
            return;
        }

        const semester = await SemesterModel.create({
            name,
            code,
            description,
            startDate,
            endDate,
            isActive: isActive !== undefined ? isActive : true
        });

        res.status(201).json(semester);
    } catch (error) {
        next(error);
    }
};

// Update semester
export const updateSemester = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        const { id } = req.params;
        const { name, code, description, startDate, endDate, isActive } = req.body;

        const semester = await SemesterModel.findByPk(id);
        if (!semester) {
            res.status(404).json({ message: 'Semester not found' });
            return;
        }

        await semester.update({
            name,
            code,
            description,
            startDate,
            endDate,
            isActive
        });

        res.json(semester);
    } catch (error) {
        next(error);
    }
};

// Delete semester
export const deleteSemester = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        const { id } = req.params;

        const semester = await SemesterModel.findByPk(id);
        if (!semester) {
            res.status(404).json({ message: 'Semester not found' });
            return;
        }

        await semester.update({ isActive: false });
        res.json({ message: 'Semester deleted successfully' });
    } catch (error) {
        next(error);
    }
};
