const express = require('express');
const rateLimit = require('express-rate-limit');
const contentController = require('../controllers/contentController');
const authenticate = require('../middleware/authenticate');
const requireAdmin = require('../middleware/requireAdmin');
const posterUpload = require('../middleware/upload');
const { validate } = require('../middleware/validateRequest');
const { contentDetailQuery, contentInput, contentListQuery } = require('../schemas/contentSchemas');

const contentRouter = express.Router();
const publicLimiter = rateLimit({ windowMs: 60_000, limit: 100, standardHeaders: true, legacyHeaders: false });
contentRouter.get('/', publicLimiter, validate(contentListQuery, 'query'), contentController.listPublicContent);
contentRouter.get('/:id', publicLimiter, validate(contentDetailQuery, 'query'), contentController.getPublicContent);

const adminContentRouter = express.Router();
adminContentRouter.use(authenticate, requireAdmin());
adminContentRouter.get('/', validate(contentListQuery, 'query'), contentController.listAdminContent);
adminContentRouter.get('/:id', contentController.getAdminContent);
adminContentRouter.post('/', validate(contentInput, 'body'), contentController.createContent);
adminContentRouter.put('/:id', validate(contentInput, 'body'), contentController.updateContent);
adminContentRouter.patch('/:id/status', validate(require('zod').z.object({ status: require('zod').z.enum(['draft', 'published', 'archived']) }), 'body'), contentController.updateContentStatus);
adminContentRouter.delete('/:id', contentController.deleteContent);
adminContentRouter.post('/:id/cover', posterUpload, contentController.uploadCover);

module.exports = { contentRouter, adminContentRouter };
