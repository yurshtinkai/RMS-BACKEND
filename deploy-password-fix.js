// Deploy password fix to production database
const { UserModel, connectAndInitialize } = require('./dist/database');
const bcrypt = require('bcrypt');

async function deployPasswordFix() {
    try {
        console.log('🚀 Deploying password fix to production...');
        
        await connectAndInitialize();
        
        // Fix admin password
        const adminUser = await UserModel.findOne({ where: { idNumber: 'A001' } });
        if (adminUser) {
            const newPassword = 'adminpass';
            const salt = await bcrypt.genSalt(10);
            const newHash = await bcrypt.hash(newPassword, salt);
            
            await adminUser.update({ password: newHash });
            console.log('✅ Admin password fixed (A001/adminpass)');
        }
        
        // Fix accounting password
        const accountingUser = await UserModel.findOne({ where: { idNumber: 'ACC01' } });
        if (accountingUser) {
            const newPassword = 'accpass';
            const salt = await bcrypt.genSalt(10);
            const newHash = await bcrypt.hash(newPassword, salt);
            
            await accountingUser.update({ password: newHash });
            console.log('✅ Accounting password fixed (ACC01/accpass)');
        }
        
        console.log('🎉 Password fix deployed successfully!');
        console.log('🔑 You can now login with:');
        console.log('   - Admin: A001/adminpass');
        console.log('   - Accounting: ACC01/accpass');
        
        process.exit(0);
    } catch (error) {
        console.error('❌ Error deploying password fix:', error);
        process.exit(1);
    }
}

deployPasswordFix();
