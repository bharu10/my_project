// src/testscript_generator/routes/scriptRoutes.js
const express = require('express');
const scriptController = require('../controllers/scriptController');
const authMiddleware = require('../../middleware/authMiddleware');
const validationMiddleware = require('../../middleware/validationMiddleware');
const schemas = require('../../validators/schemas');

const router = express.Router();
router.use(authMiddleware.authenticateToken);

router.post(
  '/generate',
  validationMiddleware.validate(schemas.generateTestCasesSchema, 'body'),
  scriptController.generateScripts
);

router.get('/story/:storyId', scriptController.getScripts);
router.get('/story/:storyId/:scriptId', scriptController.getScript);
router.put('/story/:storyId/:scriptId', scriptController.updateScript);
router.delete('/story/:storyId/:scriptId', scriptController.deleteScript);
router.post('/story/:storyId/:scriptId/validate', scriptController.validateScript);

module.exports = router;
