import { QueryInterface, DataTypes } from 'sequelize';

export async function up(queryInterface: QueryInterface): Promise<void> {
    try {
        // Add studentSelfProfilePhoto column to users table
        await queryInterface.addColumn('users', 'studentSelfProfilePhoto', {
            type: DataTypes.STRING(500),
            allowNull: true,
            comment: 'URL to student self-uploaded profile photo (separate from registrar uploads)'
        });
        
        console.log('✅ Added studentSelfProfilePhoto column to users table');
    } catch (error) {
        console.error('❌ Error adding studentSelfProfilePhoto column:', error);
        throw error;
    }
}

export async function down(queryInterface: QueryInterface): Promise<void> {
    try {
        // Remove studentSelfProfilePhoto column from users table
        await queryInterface.removeColumn('users', 'studentSelfProfilePhoto');
        
        console.log('✅ Removed studentSelfProfilePhoto column from users table');
    } catch (error) {
        console.error('❌ Error removing studentSelfProfilePhoto column:', error);
        throw error;
    }
}
