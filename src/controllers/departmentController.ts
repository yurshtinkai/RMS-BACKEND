import { Request, Response, NextFunction } from 'express';
import { DepartmentModel } from '../database';

interface ExpressRequest extends Request {
    user?: {
        id: number;
        role: 'student' | 'registrar' | 'accounting' | 'admin';
    };
}

// Get all departments
export const getAllDepartments = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        const departments = await DepartmentModel.findAll({
            where: { isActive: true },
            order: [['name', 'ASC']]
        });
        res.json(departments);
    } catch (error) {
        next(error);
    }
};

// Get single department
export const getDepartmentById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        const { id } = req.params;
        const department = await DepartmentModel.findByPk(id);

        if (!department) {
            res.status(404).json({ message: 'Department not found' });
            return;
        }

        res.json(department);
    } catch (error) {
        next(error);
    }
};

// Create department
export const createDepartment = async (req: ExpressRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
        const { code, name, description } = req.body;

        if (!code || !name) {
            res.status(400).json({ message: 'Code and Name are required' });
            return;
        }

        const existingDepartment = await DepartmentModel.findOne({ where: { code } });
        if (existingDepartment) {
            res.status(400).json({ message: 'Department code already exists' });
            return;
        }

        const department = await DepartmentModel.create({
            code,
            name,
            description,
            isActive: true
        });

        res.status(201).json(department);
    } catch (error) {
        next(error);
    }
};

// Update department
export const updateDepartment = async (req: ExpressRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
        const { id } = req.params;
        const { code, name, description } = req.body;

        const department = await DepartmentModel.findByPk(id);
        if (!department) {
            res.status(404).json({ message: 'Department not found' });
            return;
        }

        await department.update({
            code,
            name,
            description
        });

        res.json(department);
    } catch (error) {
        next(error);
    }
};

// Delete department (Soft delete)
export const deleteDepartment = async (req: ExpressRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
        const { id } = req.params;

        const department = await DepartmentModel.findByPk(id);
        if (!department) {
            res.status(404).json({ message: 'Department not found' });
            return;
        }

        await department.update({ isActive: false });
        res.json({ message: 'Department deleted successfully' });
    } catch (error) {
        next(error);
    }
};
