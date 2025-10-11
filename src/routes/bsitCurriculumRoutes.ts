import express from 'express';
import { sequelize } from '../database';
import { QueryTypes } from 'sequelize';

const router = express.Router();

// Get all BSIT curriculum
router.get('/', async (req, res) => {
    try {
        const curriculumQuery = `
            SELECT DISTINCT 
                s.id, s.courseCode, s.courseDescription, s.units, s.yearLevel, 
                s.courseType, s.prerequisites, s.isActive, s.createdAt, s.updatedAt,
                sem.name as semester
            FROM subjects s
            LEFT JOIN schedules sch ON s.id = sch.subjectId
            LEFT JOIN semesters sem ON sch.semesterId = sem.id
            WHERE s.isActive = TRUE
            ORDER BY s.yearLevel ASC, sem.name ASC, s.courseCode ASC
        `;

        const curriculum = await sequelize.query(curriculumQuery, {
            type: QueryTypes.SELECT
        });

        res.json(curriculum);
    } catch (error) {
        console.error('Error fetching BSIT curriculum:', error);
        res.status(500).json({ message: 'Error fetching curriculum data' });
    }
});

export default router;
