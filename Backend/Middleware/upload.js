import multer from 'multer';

// Configure multer to store files in memory
const storage = multer.memoryStorage();

// File filter to accept images and common file types
const fileFilter = (req, file, cb) => {
    // Allow images, videos, audio, and documents
    const allowedTypes = [
        'image/', 'video/', 'audio/',
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument',
        'application/vnd.ms-excel',
        'application/zip',
        'text/'
    ];
    
    const isAllowed = allowedTypes.some(type => file.mimetype.startsWith(type));
    
    if (isAllowed) {
        cb(null, true);
    } else {
        cb(new Error('File type not supported!'), false);
    }
};

// Configure multer
const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: 10 * 1024 * 1024 // 10MB limit
    }
});

export default upload;
