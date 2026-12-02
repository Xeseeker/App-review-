const multer = require('multer');
const AppError = require('../utils/AppError');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (request, file, callback) => callback(null, ['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype))
});

function posterUpload(request, response, next) {
  upload.single('poster')(request, response, (error) => {
    if (error) return next(new AppError(400, error.code === 'LIMIT_FILE_SIZE' ? 'Poster images must be 5 MB or smaller.' : error.message));
    if (!request.file) return next(new AppError(400, 'Upload a JPEG, PNG, or WebP poster in the poster field.'));
    const bytes = request.file.buffer;
    const validSignature = request.file.mimetype === 'image/jpeg'
      ? bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
      : request.file.mimetype === 'image/png'
        ? bytes.length > 8 && bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
        : request.file.mimetype === 'image/webp'
          ? bytes.length > 12 && bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP'
          : false;
    if (!validSignature) return next(new AppError(400, 'The uploaded file content does not match a supported image format.'));
    next();
  });
}

module.exports = posterUpload;
