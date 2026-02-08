const express = require('express');
const {authMiddleware} = require('../middlewares/auth.middleware');
const { createChat, getChats, deleteChat, getMessages } = require('../controllers/chat.controller');

const router = express.Router();


router.post('/', authMiddleware, createChat);
router.get('/', authMiddleware, getChats);
router.delete("/:id", authMiddleware, deleteChat)
router.get("/messages/:id", authMiddleware, getMessages);

module.exports = router;