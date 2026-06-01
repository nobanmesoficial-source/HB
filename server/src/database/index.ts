import { open, Database } from 'sqlite';
import sqlite3 from 'sqlite3';
import path from 'path';
import fs from 'fs';
import { logger } from '../utils/logger';

let db: Database;

export async function initializeDatabase(): Promise<Database> {
  const dbPath = process.env.DB_PATH || path.join(__dirname, '../../data/hello_bro.db');
  const dir = path.dirname(dbPath);
  
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  db = await open({
    filename: dbPath,
    driver: sqlite3.Database,
  });

  await db.exec('PRAGMA journal_mode = WAL');
  await db.exec('PRAGMA foreign_keys = ON');

  await createTables();
  
  logger.info(`SQLite database initialized at ${dbPath}`);
  return db;
}

export function getDatabase(): Database {
  if (!db) {
    throw new Error('Database not initialized. Call initializeDatabase() first.');
  }
  return db;
}

async function createTables(): Promise<void> {
  await db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      firstName TEXT NOT NULL,
      lastName TEXT NOT NULL,
      phoneNumber TEXT,
      avatar TEXT,
      status TEXT DEFAULT 'offline',
      lastSeen TEXT,
      bio TEXT,
      location TEXT,
      birthDate TEXT,
      language TEXT DEFAULT 'en',
      timezone TEXT DEFAULT 'UTC',
      isOnline INTEGER DEFAULT 0,
      isVerified INTEGER DEFAULT 0,
      isBlocked INTEGER DEFAULT 0,
      contacts TEXT DEFAULT '[]',
      blockedUsers TEXT DEFAULT '[]',
      settings TEXT DEFAULT '{}',
      createdAt TEXT DEFAULT (datetime('now')),
      updatedAt TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS chats (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL CHECK(type IN ('private', 'group', 'channel')),
      name TEXT,
      description TEXT,
      avatar TEXT,
      isActive INTEGER DEFAULT 1,
      lastMessage TEXT,
      pinnedMessages TEXT DEFAULT '[]',
      settings TEXT DEFAULT '{}',
      createdAt TEXT DEFAULT (datetime('now')),
      updatedAt TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS chat_participants (
      chatId INTEGER NOT NULL,
      userId INTEGER NOT NULL,
      isAdmin INTEGER DEFAULT 0,
      PRIMARY KEY (chatId, userId),
      FOREIGN KEY (chatId) REFERENCES chats(id) ON DELETE CASCADE,
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      chatId INTEGER NOT NULL,
      sender INTEGER NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('text','image','video','audio','file','sticker','voice','location','contact')),
      content TEXT NOT NULL,
      mediaUrl TEXT,
      thumbnailUrl TEXT,
      fileSize INTEGER,
      duration INTEGER,
      width INTEGER,
      height INTEGER,
      mimeType TEXT,
      fileName TEXT,
      location TEXT,
      contact TEXT,
      replyTo INTEGER,
      forwardedFrom INTEGER,
      isEdited INTEGER DEFAULT 0,
      editHistory TEXT DEFAULT '[]',
      isDeleted INTEGER DEFAULT 0,
      deletedAt TEXT,
      readBy TEXT DEFAULT '[]',
      reactions TEXT DEFAULT '[]',
      isPinned INTEGER DEFAULT 0,
      pinnedAt TEXT,
      pinnedBy INTEGER,
      createdAt TEXT DEFAULT (datetime('now')),
      updatedAt TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (chatId) REFERENCES chats(id) ON DELETE CASCADE,
      FOREIGN KEY (sender) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE UNIQUE INDEX IF NOT EXISTS idx_users_phone ON users(phoneNumber);
    CREATE INDEX IF NOT EXISTS idx_users_isOnline ON users(isOnline);
    CREATE INDEX IF NOT EXISTS idx_chats_type ON chats(type);
    CREATE INDEX IF NOT EXISTS idx_chats_isActive ON chats(isActive);
    CREATE INDEX IF NOT EXISTS idx_messages_chatId ON messages(chatId);
    CREATE INDEX IF NOT EXISTS idx_messages_sender ON messages(sender);
    CREATE INDEX IF NOT EXISTS idx_messages_createdAt ON messages(createdAt);
    CREATE INDEX IF NOT EXISTS idx_messages_isDeleted ON messages(isDeleted);
    CREATE INDEX IF NOT EXISTS idx_messages_isPinned ON messages(isPinned);
    CREATE INDEX IF NOT EXISTS idx_chat_participants_userId ON chat_participants(userId);
    CREATE INDEX IF NOT EXISTS idx_chat_participants_chatId ON chat_participants(chatId);
  `);
}
