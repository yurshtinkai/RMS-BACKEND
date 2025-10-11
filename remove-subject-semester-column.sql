-- =====================================================
-- DATABASE RESTRUCTURING: Remove 'semester' from 'subjects' table
-- =====================================================
-- This script removes the 'semester' column from the 'subjects' table
-- to avoid redundancy, as semester information is already linked via
-- 'semesterId' in the 'schedules' table.
-- =====================================================

-- Step 1: Check if the 'semester' column exists in the 'subjects' table
-- This is a precautionary step. If the column doesn't exist, the ALTER TABLE command will fail.
SELECT 'Checking if semester column exists in subjects table...' as status;
SELECT COLUMN_NAME
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME = 'subjects'
  AND COLUMN_NAME = 'semester';

-- Step 2: Show current subjects table structure before modification
SELECT 'Current subjects table structure:' as status;
DESCRIBE subjects;

-- Step 3: Remove the 'semester' column from the 'subjects' table
-- IMPORTANT: Ensure no critical data or foreign key constraints directly rely on this column
-- before executing. If there are, they must be handled first.
ALTER TABLE subjects DROP COLUMN IF EXISTS semester;

-- Step 4: Verify the column has been removed
SELECT 'Verification: subjects table structure after modification:' as status;
DESCRIBE subjects;

-- Step 5: Show sample data to verify the change
SELECT 'Sample data from subjects table (first 5 records):' as status;
SELECT * FROM subjects LIMIT 5;

-- Step 6: Show that semester information is still available via schedules table
SELECT 'Verification: semester information available via schedules table:' as status;
SELECT 
    s.id as subject_id,
    s.courseCode,
    s.courseDescription,
    sch.semesterId,
    sem.semesterName
FROM subjects s
LEFT JOIN schedules sch ON s.id = sch.subjectId
LEFT JOIN semesters sem ON sch.semesterId = sem.id
LIMIT 5;

-- =====================================================
-- END OF SCRIPT
-- =====================================================
