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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const database_1 = require("../database");
const sequelize_1 = require("sequelize");
const router = express_1.default.Router();
// Get all BSIT curriculum
router.get('/', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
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
        const curriculum = yield database_1.sequelize.query(curriculumQuery, {
            type: sequelize_1.QueryTypes.SELECT
        });
        res.json(curriculum);
    }
    catch (error) {
        console.error('Error fetching BSIT curriculum:', error);
        res.status(500).json({ message: 'Error fetching curriculum data' });
    }
}));
exports.default = router;
