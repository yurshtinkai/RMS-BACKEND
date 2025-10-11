-- =====================================================
-- DATABASE RESTRUCTURING: Students and Student Registrations
-- =====================================================
-- This script restructures the relationship between students and student_registrations tables
-- 
-- Changes:
-- 1. Keep only id, userId, courseId in students table
-- 2. Add studentRegistrationId column to students table (FK to student_registrations)
-- 3. Remove studentId column from student_registrations table
-- 4. Update foreign key constraints
-- =====================================================

-- Step 1: Backup existing data (optional - for safety)
-- CREATE TABLE students_backup AS SELECT * FROM students;
-- CREATE TABLE student_registrations_backup AS SELECT * FROM student_registrations;

-- Step 2: Drop existing foreign key constraints that reference students table
-- First, find the constraint name
-- SELECT CONSTRAINT_NAME FROM information_schema.KEY_COLUMN_USAGE 
-- WHERE REFERENCED_TABLE_NAME = 'students' AND TABLE_SCHEMA = DATABASE();

-- Drop the foreign key constraint from student_enrollments (if it exists)
-- ALTER TABLE student_enrollments DROP FOREIGN KEY [constraint_name];

-- Step 3: Remove studentId column from student_registrations table
ALTER TABLE student_registrations DROP COLUMN IF EXISTS studentId;

-- Step 4: Add studentRegistrationId column to students table
ALTER TABLE students ADD COLUMN studentRegistrationId INT UNSIGNED NULL AFTER courseId;

-- Step 5: Create the new foreign key constraint
ALTER TABLE students 
ADD CONSTRAINT fk_students_registration 
FOREIGN KEY (studentRegistrationId) REFERENCES student_registrations(id) ON DELETE SET NULL;

-- Step 6: Update student_enrollments to reference users table instead of students table
-- First drop the old constraint (if it exists)
-- ALTER TABLE student_enrollments DROP FOREIGN KEY [old_constraint_name];

-- Add the correct foreign key constraint
ALTER TABLE student_enrollments 
ADD CONSTRAINT fk_student_enrollments_user 
FOREIGN KEY (studentId) REFERENCES users(id) ON DELETE CASCADE;

-- Step 7: Clean up students table - remove all columns except id, userId, courseId, studentRegistrationId
-- We'll do this by creating a new table and copying the data

-- Create temporary table with only the columns we want to keep
CREATE TABLE students_new (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    userId INT UNSIGNED NOT NULL,
    courseId INT UNSIGNED NULL,
    studentRegistrationId INT UNSIGNED NULL,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (courseId) REFERENCES courses(id) ON DELETE SET NULL,
    FOREIGN KEY (studentRegistrationId) REFERENCES student_registrations(id) ON DELETE SET NULL
);

-- Copy existing data (only the columns we're keeping)
INSERT INTO students_new (id, userId, courseId, studentRegistrationId, createdAt, updatedAt)
SELECT id, userId, courseId, studentRegistrationId, createdAt, updatedAt
FROM students;

-- Drop the old students table
DROP TABLE students;

-- Rename the new table to students
RENAME TABLE students_new TO students;

-- Step 8: Create indexes for better performance
CREATE INDEX idx_students_userId ON students(userId);
CREATE INDEX idx_students_courseId ON students(courseId);
CREATE INDEX idx_students_registrationId ON students(studentRegistrationId);

-- Step 9: Verification queries
SELECT 'Verification: Students table structure' as info;
DESCRIBE students;

SELECT 'Verification: Student registrations table structure' as info;
DESCRIBE student_registrations;

SELECT 'Verification: Foreign key constraints' as info;
SELECT 
    TABLE_NAME,
    COLUMN_NAME,
    CONSTRAINT_NAME,
    REFERENCED_TABLE_NAME,
    REFERENCED_COLUMN_NAME
FROM information_schema.KEY_COLUMN_USAGE 
WHERE TABLE_SCHEMA = DATABASE() 
AND (REFERENCED_TABLE_NAME = 'students' OR REFERENCED_TABLE_NAME = 'student_registrations' OR REFERENCED_TABLE_NAME = 'users')
ORDER BY TABLE_NAME, COLUMN_NAME;

-- Step 10: Sample data check
SELECT 'Sample data from students table:' as info;
SELECT * FROM students LIMIT 3;

SELECT 'Sample data from student_registrations table:' as info;
SELECT * FROM student_registrations LIMIT 3;

SELECT 'Sample data from student_enrollments table:' as info;
SELECT * FROM student_enrollments LIMIT 3;
