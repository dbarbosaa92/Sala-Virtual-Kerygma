const fs = require('fs');
const path = require('path');
const multer = require('multer');

const uploadDir = path.join(__dirname, '..', 'uploads', 'lesson-files');

fs.mkdirSync(uploadDir, { recursive: true });

const allowedExtensions = new Set([
    '.pdf', '.doc', '.docx', '.ppt', '.pptx', '.xls', '.xlsx',
    '.txt', '.csv', '.zip', '.rar', '.7z', '.odt', '.ods', '.odp'
]);

const storage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, uploadDir),
    filename: (_req, file, cb) => {
        const ext = path.extname(file.originalname || '').toLowerCase();
        const safeBaseName = path.basename(file.originalname || 'arquivo', ext)
            .replace(/[^a-zA-Z0-9-_]/g, '-')
            .replace(/-+/g, '-')
            .slice(0, 80);
        cb(null, `${Date.now()}-${safeBaseName || 'arquivo'}${ext}`);
    }
});

const fileFilter = (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();

    if (!allowedExtensions.has(ext)) {
        return cb(new Error('Tipo de arquivo nao permitido.'));
    }

    cb(null, true);
};

const attachmentUpload = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 25 * 1024 * 1024
    }
});

module.exports = {
    attachmentUpload,
    uploadDir,
    allowedExtensions
};
