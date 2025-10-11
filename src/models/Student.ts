import { Model, DataTypes, Sequelize, Optional } from 'sequelize';

interface StudentAttributes {
    id: number;
    userId: number;
    courseId: number | null; // Allow null for tertiary level students
    studentRegistrationId: number | null; // Foreign key to student_registrations table
}

interface StudentCreationAttributes extends Optional<StudentAttributes, 'id'> {}

export class Student extends Model<StudentAttributes, StudentCreationAttributes> implements StudentAttributes {
    public id!: number;
    public userId!: number;
    public courseId!: number | null;
    public studentRegistrationId!: number | null;

    public readonly createdAt!: Date;
    public readonly updatedAt!: Date;
}

export const initStudent = (sequelize: Sequelize) => {
    Student.init({
        id: {
            type: DataTypes.INTEGER.UNSIGNED,
            autoIncrement: true,
            primaryKey: true,
        },
        userId: {
            type: DataTypes.INTEGER.UNSIGNED,
            allowNull: false,
        },
        courseId: {
            type: DataTypes.INTEGER.UNSIGNED,
            allowNull: true, // Allow null initially for existing records
        },
        studentRegistrationId: {
            type: DataTypes.INTEGER.UNSIGNED,
            allowNull: true, // Allow null initially for existing records
        },
    }, {
        tableName: 'students',
        sequelize: sequelize,
    });
};

export default initStudent;