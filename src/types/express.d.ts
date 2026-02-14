declare namespace Express {
    interface Request {
        user?: {
            id: number;
            role: 'student' | 'registrar' | 'accounting' | 'admin'
            idNumber?: string;
            firstName?: string;
            lastName?: string;
        };
    }
}
