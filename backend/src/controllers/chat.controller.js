const chatModel = require("../models/chat.model");
const messageModel = require("../models/message.model");

const createChat = async (req, res) => {
  const user = req.user;
  const { title } = req.body;

  if (!title) {
    return res.status(400).json({ message: "Title is required" });
  }

  const existChat = await chatModel.findOne({ title: title });
  if (existChat) {
    return res
      .status(409)
      .json({ message: "Chat Already exist, Use a unique name" });
  }

  const newChat = new chatModel({
    user: user._id,
    title,
  });
  await newChat.save();
  res.status(201).json({
    message: "Chat created successfully",
    chat: {
      _id: newChat._id,
      title: newChat.title,
      lastActivity: newChat.lastActivity,
      createdAt: newChat.createdAt,
    },
  });
};

const getChats = async (req, res) => {
  const user = req.user;

  const chats = await chatModel.find({ user: user._id });

  res.status(200).json({
    message: "Chat retrieved successfully",
    chats: chats.map((chat) => ({
      _id: chat._id,
      title: chat.title,
      lastActivity: chat.lastActivity,
      createdAt: chat.createdAt,
      user: chat.user,
    })),
  });
};

const deleteChat = async (req, res) => {
  const chatId = req.params.id;

  const deletedChat = await chatModel.findByIdAndDelete(chatId);
  await messageModel.findOneAndDelete({ chat: chatId });

  if (!deletedChat) {
    return res.status(404).json({
      message: "Chat not found",
    });
  }

  res.status(200).json({
    message: "Chat deleted successfully",
  });
};


const getMessages = async (req, res) => {
  const chatId = req.params.id;  

  const message = await messageModel.find({ chat: chatId }).select("-__v");

  res.status(200).json({
    message: "Messages retrieved successfully",
    messages: message,
  });
};

module.exports = { createChat, getChats, deleteChat, getMessages };
