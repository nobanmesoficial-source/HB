export interface IMessage {
  id: number;
  _id: string;
  chatId: number;
  sender: number;
  type: 'text' | 'image' | 'video' | 'audio' | 'file' | 'sticker' | 'voice' | 'location' | 'contact';
  content: string;
  mediaUrl?: string;
  thumbnailUrl?: string;
  fileSize?: number;
  duration?: number;
  width?: number;
  height?: number;
  mimeType?: string;
  fileName?: string;
  location?: any;
  contact?: any;
  replyTo?: number;
  forwardedFrom?: number;
  isEdited: boolean;
  editHistory: { content: string; editedAt: Date }[];
  isDeleted: boolean;
  deletedAt?: Date;
  readBy: { user: number; readAt: Date }[];
  reactions: { user: number; emoji: string; timestamp: Date }[];
  isPinned: boolean;
  pinnedAt?: Date;
  pinnedBy?: number;
  createdAt: Date;
  updatedAt: Date;
}

interface MessageRow {
  id: number;
  chatId: number;
  sender: number;
  type: string;
  content: string;
  mediaUrl: string | null;
  thumbnailUrl: string | null;
  fileSize: number | null;
  duration: number | null;
  width: number | null;
  height: number | null;
  mimeType: string | null;
  fileName: string | null;
  location: string | null;
  contact: string | null;
  replyTo: number | null;
  forwardedFrom: number | null;
  isEdited: number;
  editHistory: string;
  isDeleted: number;
  deletedAt: string | null;
  readBy: string;
  reactions: string;
  isPinned: number;
  pinnedAt: string | null;
  pinnedBy: number | null;
  createdAt: string;
  updatedAt: string;
}

import { getDatabase } from '../database';

function rowToMessage(row: MessageRow): IMessage {
  return {
    id: row.id,
    _id: String(row.id),
    chatId: row.chatId,
    sender: row.sender,
    type: row.type as IMessage['type'],
    content: row.content,
    mediaUrl: row.mediaUrl || undefined,
    thumbnailUrl: row.thumbnailUrl || undefined,
    fileSize: row.fileSize || undefined,
    duration: row.duration || undefined,
    width: row.width || undefined,
    height: row.height || undefined,
    mimeType: row.mimeType || undefined,
    fileName: row.fileName || undefined,
    location: row.location ? JSON.parse(row.location) : undefined,
    contact: row.contact ? JSON.parse(row.contact) : undefined,
    replyTo: row.replyTo || undefined,
    forwardedFrom: row.forwardedFrom || undefined,
    isEdited: Boolean(row.isEdited),
    editHistory: JSON.parse(row.editHistory || '[]').map((e: any) => ({
      ...e,
      editedAt: new Date(e.editedAt),
    })),
    isDeleted: Boolean(row.isDeleted),
    deletedAt: row.deletedAt ? new Date(row.deletedAt) : undefined,
    readBy: JSON.parse(row.readBy || '[]').map((r: any) => ({
      ...r,
      readAt: new Date(r.readAt),
    })),
    reactions: JSON.parse(row.reactions || '[]').map((r: any) => ({
      ...r,
      timestamp: new Date(r.timestamp),
    })),
    isPinned: Boolean(row.isPinned),
    pinnedAt: row.pinnedAt ? new Date(row.pinnedAt) : undefined,
    pinnedBy: row.pinnedBy || undefined,
    createdAt: new Date(row.createdAt),
    updatedAt: new Date(row.updatedAt),
  };
}

export const Message = {
  async findById(id: string | number): Promise<IMessage | undefined> {
    const db = getDatabase();
    const numId = typeof id === 'string' ? parseInt(id, 10) : id;
    const row = await db.get<MessageRow>('SELECT * FROM messages WHERE id = ?', numId);
    return row ? rowToMessage(row) : undefined;
  },

  async create(data: {
    chatId: number;
    sender: number;
    type: string;
    content: string;
    mediaUrl?: string;
    thumbnailUrl?: string;
    fileSize?: number;
    duration?: number;
    width?: number;
    height?: number;
    mimeType?: string;
    fileName?: string;
    replyTo?: number;
  }): Promise<IMessage> {
    const db = getDatabase();
    const result = await db.run(
      `INSERT INTO messages (chatId, sender, type, content, mediaUrl, thumbnailUrl,
        fileSize, duration, width, height, mimeType, fileName, replyTo)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.chatId, data.sender, data.type, data.content,
        data.mediaUrl || null, data.thumbnailUrl || null,
        data.fileSize || null, data.duration || null,
        data.width || null, data.height || null,
        data.mimeType || null, data.fileName || null,
        data.replyTo || null,
      ]
    );
    const msg = await Message.findById(result.lastID!);
    return msg!;
  },

  async update(id: number | string, updates: Partial<IMessage>): Promise<IMessage | undefined> {
    const db = getDatabase();
    const numId = typeof id === 'string' ? parseInt(id, 10) : id;

    const sets: string[] = [];
    const params: any[] = [];

    for (const [key, value] of Object.entries(updates)) {
      if (['editHistory', 'readBy', 'reactions'].includes(key)) {
        sets.push(`${key} = ?`);
        if (Array.isArray(value)) {
          params.push(JSON.stringify(value.map((v: any) => ({
            ...v,
            ...(v.editedAt instanceof Date ? { editedAt: v.editedAt.toISOString() } : {}),
            ...(v.readAt instanceof Date ? { readAt: v.readAt.toISOString() } : {}),
            ...(v.timestamp instanceof Date ? { timestamp: v.timestamp.toISOString() } : {}),
          }))));
        } else {
          params.push(JSON.stringify(value));
        }
      } else if (['isEdited', 'isDeleted', 'isPinned'].includes(key)) {
        sets.push(`${key} = ?`);
        params.push(value ? 1 : 0);
      } else if (['deletedAt', 'pinnedAt'].includes(key)) {
        sets.push(`${key} = ?`);
        params.push(value instanceof Date ? value.toISOString() : value);
      } else if (['chatId', 'sender', 'replyTo', 'forwardedFrom', 'pinnedBy'].includes(key)) {
        sets.push(`${key} = ?`);
        params.push(value);
      } else {
        sets.push(`${key} = ?`);
        params.push(value);
      }
    }

    if (sets.length === 0) return Message.findById(numId);

    sets.push("updatedAt = datetime('now')");
    params.push(numId);

    await db.run(`UPDATE messages SET ${sets.join(', ')} WHERE id = ?`, params);
    return Message.findById(numId);
  },

  async updateMany(chatId: number | string, filter: any, update: any): Promise<void> {
    const db = getDatabase();
    const numChatId = typeof chatId === 'string' ? parseInt(chatId, 10) : chatId;

    const rows = await db.all<MessageRow[]>('SELECT * FROM messages WHERE chatId = ?', numChatId);
    const userId = parseInt(update.$push?.readBy?.user, 10);

    for (const row of rows) {
      if (row.sender === parseInt(filter.sender?.$ne, 10)) continue;

      const readBy: { user: number; readAt: string }[] = JSON.parse(row.readBy || '[]');
      if (readBy.some(r => r.user === userId)) continue;

      readBy.push({ user: userId, readAt: new Date(update.$push?.readBy?.readAt).toISOString() });
      await db.run('UPDATE messages SET readBy = ?, updatedAt = datetime(\'now\') WHERE id = ?', [JSON.stringify(readBy), row.id]);
    }
  },

  async findByChatId(chatId: number | string): Promise<IMessage[]> {
    const db = getDatabase();
    const numChatId = typeof chatId === 'string' ? parseInt(chatId, 10) : chatId;
    const rows = await db.all<MessageRow[]>('SELECT * FROM messages WHERE chatId = ? ORDER BY createdAt ASC', numChatId);
    return rows.map(rowToMessage);
  },
};
