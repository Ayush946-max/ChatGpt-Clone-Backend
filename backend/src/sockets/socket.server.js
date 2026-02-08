const { Server } = require("socket.io");
const cookie = require("cookie");
const jwt = require("jsonwebtoken");
const userModel = require("../models/user.model");
const { generateResponse, generateVector } = require("../services/ai.service");
const messageModel = require("../models/message.model");
const { createMemory, queryMemory } = require("../services/vector.service");

const initSocketServer = (httpServer) => {
  const io = new Server(httpServer, {
    cors: {
      origin: "http://localhost:5173",
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    const cookies = cookie.parse(socket.handshake.headers?.cookie || "");

    if (!cookies.token) {
      next(new Error("Authentication Error: No Token Provided"));
    }

    try {
      const decoded = jwt.verify(cookies.token, process.env.JWT_SECRET);
      const user = await userModel.findById(decoded.id);
      socket.user = user;
      next();
    } catch (error) {
      next(new Error("Authentication Error: Invalid Token"));
    }
  });

  io.on("connection", (socket) => {
    socket.on("ai-message", async (payload) => {
      const [message, vectors] = await Promise.all([
        messageModel.create({
          chat: payload.chat,
          user: socket.user._id,
          content: payload.content,
          role: "user",
        }),

        generateVector(payload.content),
      ]);

      if (!vectors || vectors.length === 0) return;

      const [chatHistory, memory] = await Promise.all([

        messageModel
          .find({ chat: payload.chat })
          .sort({ createdAt: -1 })
          .limit(4)
          .lean()
          .then((docs) => docs.reverse()),
        
        queryMemory({
          queryVector: vectors,
          limit: 3,
          metadata: {
            user: socket.user._id.toString(),
          },
        }),
        
      ]);

      const stm = chatHistory.map((item) => {
        return {
          role: item.role,
          parts: [{ text: item.content }],
        };
      });

      const ltm = [
        {
          role: "user",
          parts: [
            {
              text: `
              These are some previous messages from the chat, use them to generate a response
              
              ${memory.map((item) => item.metadata.text).join("\n")}         
              `,
            },
          ],
        },
      ];

      const response = await generateResponse([...ltm, ...stm]);

      socket.emit("ai-response", {
        chat: payload.chat,
        content: response,
      });      

      const responseMessage = await messageModel.create({
        chat: payload.chat,
        user: socket.user._id,
        content: response,
        role: "model",
      });

      await Promise.all([
        createMemory({
          vectors,
          messageId: message._id,
          metadata: {
            chat: payload.chat,
            user: socket.user._id.toString(),
            text: payload.content,
            role: "user",
          },
        }),
        (async () => {
          const responseVectors = await generateVector(response);
          if (responseVectors?.length > 0) {
            await createMemory({
              vectors: responseVectors,
              messageId: responseMessage._id,
              metadata: {
                chat: payload.chat,
                user: socket.user._id.toString(),
                text: response,
                role: "model",
              },
            });
          }
        })(),
      ]);
  
    });
  });
};

module.exports = initSocketServer;