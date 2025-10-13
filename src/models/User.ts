import { DataTypes, Model, Optional, Sequelize } from 'sequelize';
import bcrypt from 'bcrypt';

interface UserAttributes {
    id: number;
    idNumber: string;
    password: string;
    role: 'student' | 'admin' | 'accounting';
    firstName: string;
    lastName: string;
    middleName?: string;
    email?: string;
    isActive: boolean;
    profilePhoto?: string; // URL to registrar-uploaded photo
    studentSelfProfilePhoto?: string; // URL to student self-uploaded photo
}

interface UserCreationAttributes extends Optional<UserAttributes, 'id'> {}

export class User extends Model<UserAttributes, UserCreationAttributes> implements UserAttributes {
    public id!: number;
    public idNumber!: string;
    public password!: string;
    public role!: 'student' | 'admin' | 'accounting';
    public firstName!: string;
    public lastName!: string;
    public middleName?: string;
    public email?: string;
    public isActive!: boolean;
    public profilePhoto?: string; // Add registrar-uploaded profile photo property
    public studentSelfProfilePhoto?: string; // Add student self-uploaded profile photo property
    // timestamps!
    public readonly createdAt!: Date;
    public readonly updatedAt!: Date;

    public async comparePassword(candidatePassword: string): Promise<boolean> {
        console.log('🔐 comparePassword called for user:', this.idNumber);
        console.log('🔐 Candidate password:', candidatePassword);
        console.log('🔐 Stored hash:', this.password);
        
        const result = await bcrypt.compare(candidatePassword, this.password);
        console.log('🔐 bcrypt.compare result:', result);
        
        return result;
    }
}

export const initUser = (sequelize: Sequelize) => {
    User.init({
        id: {
            type: DataTypes.INTEGER.UNSIGNED,
            autoIncrement: true,
            primaryKey: true,
        },
        idNumber: {
            type: DataTypes.STRING(20),
            allowNull: false,
            // Removed unique constraint to avoid "Too many keys" error
            // Uniqueness will be handled at application level
        },
        password: {
            type: DataTypes.STRING(255),
            allowNull: false,
        },
        role: {
            type: DataTypes.ENUM('student', 'admin', 'accounting'),
            allowNull: false,
            defaultValue: 'student',
        },
        firstName: {
            type: DataTypes.STRING(50),
            allowNull: false,
        },
        lastName: {
            type: DataTypes.STRING(50),
            allowNull: false,
        },
        middleName: {
            type: DataTypes.STRING(50),
            allowNull: true,
        },
        email: {
            type: DataTypes.STRING(100),
            allowNull: true,
            // Removed unique constraint to avoid "Too many keys" error
        },
        isActive: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: true,
        },
        profilePhoto: {
            type: DataTypes.STRING(500),
            allowNull: true,
            comment: 'URL to registrar-uploaded profile photo'
        },
        studentSelfProfilePhoto: {
            type: DataTypes.STRING(500),
            allowNull: true,
            comment: 'URL to student self-uploaded profile photo'
        },
    }, {
        sequelize,
        tableName: 'users',
        hooks: {
            beforeCreate: async (user: User) => {
                // Only hash if password is not already hashed
                if (!user.password.startsWith('$2b$')) {
                    const salt = await bcrypt.genSalt(10);
                    user.password = await bcrypt.hash(user.password, salt);
                }
            },
            beforeUpdate: async (user: User) => {
                if (user.changed('password')) {
                    // Only hash if password is not already hashed
                    if (!user.password.startsWith('$2b$')) {
                        const salt = await bcrypt.genSalt(10);
                        user.password = await bcrypt.hash(user.password, salt);
                    }
                }
            },
        },
    });
};