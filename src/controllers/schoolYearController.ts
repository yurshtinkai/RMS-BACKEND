import { Request, Response, NextFunction } from 'express';
import { SchoolYearModel } from '../database';

interface ExpressRequest extends Request {
    user?: {
        id: number;
        role: 'student' | 'registrar' | 'accounting' | 'admin';
    };
}

// Get all school years
export const getAllSchoolYears = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        const schoolYears = await SchoolYearModel.findAll({
            where: { isActive: true },
            order: [['startDate', 'DESC']]
        });
        res.json(schoolYears);
    } catch (error) {
        next(error);
    }
};

// Get single school year
export const getSchoolYearById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        const { id } = req.params;
        const schoolYear = await SchoolYearModel.findByPk(id);

        if (!schoolYear) {
            res.status(404).json({ message: 'School Year not found' });
            return;
        }

        res.json(schoolYear);
    } catch (error) {
        next(error);
    }
};

// Create school year
export const createSchoolYear = async (req: ExpressRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
        const { year, description, startDate, endDate, isCurrent } = req.body;

        if (!year || !startDate || !endDate) {
            res.status(400).json({ message: 'Year, Start Date, and End Date are required' });
            return;
        }

        const existingYear = await SchoolYearModel.findOne({ where: { year } });
        if (existingYear) {
            res.status(400).json({ message: 'School Year already exists' });
            return;
        }

        // If setting as current, unset others
        if (isCurrent) {
            await SchoolYearModel.update({ isCurrent: false }, { where: {} });
        }

        const schoolYear = await SchoolYearModel.create({
            year,
            description,
            startDate,
            endDate,
            isCurrent: isCurrent || false,
            isActive: true
        });

        res.status(201).json(schoolYear);
    } catch (error) {
        next(error);
    }
};

// Update school year
export const updateSchoolYear = async (req: ExpressRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
        const { id } = req.params;
        const { year, description, startDate, endDate, isCurrent } = req.body;

        const schoolYear = await SchoolYearModel.findByPk(id);
        if (!schoolYear) {
            res.status(404).json({ message: 'School Year not found' });
            return;
        }

        // If setting as current, unset others
        if (isCurrent && !schoolYear.isCurrent) {
            await SchoolYearModel.update({ isCurrent: false }, { where: {} });
        }

        await schoolYear.update({
            year,
            description,
            startDate,
            endDate,
            isCurrent
        });

        res.json(schoolYear);
    } catch (error) {
        next(error);
    }
};

// Delete school year
export const deleteSchoolYear = async (req: ExpressRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
        const { id } = req.params;

        const schoolYear = await SchoolYearModel.findByPk(id);
        if (!schoolYear) {
            res.status(404).json({ message: 'School Year not found' });
            return;
        }

        await schoolYear.update({ isActive: false });
        res.json({ message: 'School Year deleted successfully' });
    } catch (error) {
        next(error);
    }
};
