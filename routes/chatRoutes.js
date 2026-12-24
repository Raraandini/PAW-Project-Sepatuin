// Routes: endpoint chat AI (/api/chat)
const express = require('express');
const router = express.Router();
const validateChatInput = require('../middlewares/validateChatInput');
const chatController = require('../controllers/chatController');

router.post('/', validateChatInput, chatController.handleChat);

module.exports = router;
