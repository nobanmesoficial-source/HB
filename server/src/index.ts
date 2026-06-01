import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import dotenv from 'dotenv';
import { logger } from './utils/logger';
import { initializeDatabase } from './database';
import { setupSocketHandlers } from './socket/socketHandlers';
import { setupRoutes } from './routes';
import { setupWebRTC } from './webrtc/webrtcServer';
import { initializeEncryption } from './security/encryption';

dotenv.config();

const app = express();
const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    methods: ["GET", "POST"],
    credentials: true
  },
  transports: ['websocket', 'polling']
});

const PORT = process.env.PORT || 5000;

app.use(helmet());
app.use(compression());
app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:3000",
  credentials: true
}));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

initializeEncryption();

setupRoutes(app);

setupWebRTC(server);

setupSocketHandlers(io);

initializeDatabase()
  .then(() => {
    logger.info('SQLite database connected');

    server.listen(PORT, () => {
      logger.info(`Hello Bro Server running on port ${PORT}`);
      logger.info(`WebSocket server ready for real-time communication`);
      logger.info(`Security features initialized`);
    });
  })
  .catch((error) => {
    logger.error('Database initialization error:', error);
    process.exit(1);
  });

process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  server.close(() => {
    logger.info('Process terminated');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  server.close(() => {
    logger.info('Process terminated');
    process.exit(0);
  });
});
