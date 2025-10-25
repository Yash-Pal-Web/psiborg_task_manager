const express = require('express');
const router = express.Router();
const auth = require('../middlewares/auth.middleware');
const taskCtrl = require('../controllers/task.controller');

// CRUD
router.post('/', auth, taskCtrl.createTask);
router.get('/', auth, taskCtrl.listTasks);
router.get('/:id', auth, taskCtrl.getTask);
router.put('/:id', auth, taskCtrl.updateTask);
router.delete('/:id', auth, taskCtrl.deleteTask);

// assign
router.post('/:taskId/assign', auth, taskCtrl.assignTask);

module.exports = router;
