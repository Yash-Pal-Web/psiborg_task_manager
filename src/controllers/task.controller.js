const Task = require('../models/task.model');
const User = require('../models/user.model');
const { getIo } = require('../sockets/socketInstance');

async function createTask(req, res) {
  const data = req.body;
  data.creator = req.user._id;
  if(!data.team && req.user.team) data.team = req.user.team;
  const t = await Task.create(data);
  const io = getIo();
  if(t.assignee && io) io.to(String(t.assignee)).emit('taskAssigned', t);
  res.status(201).json(t);
}

async function listTasks(req, res) {
  const { status, priority, assignee, q, sortBy='createdAt', order='desc', page=1, limit=20 } = req.query;
  const filter = {};
  if(status) filter.status = status;
  if(priority) filter.priority = priority;
  if(assignee) filter.assignee = assignee;
  if(q) filter.$or = [{ title: new RegExp(q, 'i') }, { description: new RegExp(q, 'i') }];

  if(req.user.roles.includes('User') && !req.user.roles.includes('Manager') && !req.user.roles.includes('Admin')) {
    filter.$or = filter.$or ? filter.$or.concat({ creator: req.user._id }, { assignee: req.user._id }) : [{ creator: req.user._id }, { assignee: req.user._id }];
  } else if(req.user.roles.includes('Manager') && !req.user.roles.includes('Admin')) {
    filter.team = req.user.team;
  }

  const tasks = await Task.find(filter).sort({ [sortBy]: order === 'desc' ? -1 : 1 }).skip((page-1)*limit).limit(Number(limit)).populate('creator assignee', 'username email roles');
  res.json(tasks);
}

async function getTask(req, res) {
  const t = await Task.findById(req.params.id).populate('creator assignee', 'username email roles');
  if(!t) return res.status(404).json({ message: 'Not found' });
  const allowed = req.user.roles.includes('Admin') || t.creator.equals(req.user._id) || (t.assignee && t.assignee.equals(req.user._id)) || (req.user.roles.includes('Manager') && t.team === req.user.team);
  if(!allowed) return res.status(403).json({ message: 'Forbidden' });
  res.json(t);
}

async function updateTask(req, res) {
  const t = await Task.findById(req.params.id);
  if(!t) return res.status(404).json({ message: 'Not found' });
  const allowed = req.user.roles.includes('Admin') || t.creator.equals(req.user._id) || (t.assignee && t.assignee.equals(req.user._id)) || (req.user.roles.includes('Manager') && t.team === req.user.team);
  if(!allowed) return res.status(403).json({ message: 'Forbidden' });
  Object.assign(t, req.body, { updatedAt: new Date() });
  await t.save();
  const io = getIo();
  if(t.assignee && io) io.to(String(t.assignee)).emit('taskUpdated', t);
  res.json(t);
}

async function deleteTask(req, res) {
  const t = await Task.findById(req.params.id);
  if(!t) return res.status(404).json({ message: 'Not found' });
  const allowed = req.user.roles.includes('Admin') || t.creator.equals(req.user._id);
  if(!allowed) return res.status(403).json({ message: 'Forbidden' });
  await t.remove();
  res.json({ message: 'Deleted' });
}

async function assignTask(req, res) {
  const { taskId } = req.params;
  const { userId } = req.body;
  const t = await Task.findById(taskId);
  if(!t) return res.status(404).json({ message: 'Not found' });
  if(req.user.roles.includes('Manager') && !req.user.roles.includes('Admin')) {
    const assignee = await User.findById(userId);
    if(!assignee || assignee.team !== req.user.team) return res.status(403).json({ message: 'Cannot assign outside team' });
  }
  t.assignee = userId;
  await t.save();
  const io = getIo();
  if(io) io.to(String(userId)).emit('taskAssigned', t);
  res.json(t);
}

module.exports = { createTask, listTasks, getTask, updateTask, deleteTask, assignTask };
