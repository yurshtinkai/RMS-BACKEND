-- Add initiatedBy column to requests table
-- This column tracks who initiated the request (student or registrar)

-- Add the column if it doesn't exist
ALTER TABLE requests 
ADD COLUMN IF NOT EXISTS initiatedBy ENUM('student', 'registrar') 
NOT NULL DEFAULT 'student' 
AFTER requestedAt;

-- Add index for better query performance
CREATE INDEX IF NOT EXISTS idx_requests_initiated_by ON requests(initiatedBy);

-- Update existing records to have the default value
UPDATE requests 
SET initiatedBy = 'student' 
WHERE initiatedBy IS NULL;

-- Verify the column was added
DESCRIBE requests;
