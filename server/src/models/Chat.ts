export interface IChat {
  id: number;
  _id: string;
  type: 'private' | 'group' | 'channel';
  participants: number[];
  admins: number[];
  name?: string;
  description?: string;
  avatar?: string;
  isActive: boolean;
  lastMessage?: {
    content: string;
    sender: number;
    timestamp: string;
    type: string;
  };
  pinnedMessages: number[];
  settings: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

interface ChatRow {
  id: number;
  type: string;
  name: string | null;
  description: string | null;
  avatar: string | null;
  isActive: number;
  lastMessage: string | null;
  pinnedMessages: string;
  settings: string;
  createdAt: string;
  updatedAt: string;
}

import { getDatabase } from '../database';

function rowToChat(row: ChatRow, participants: number[], admins: number[]): IChat {
  return {
    id: row.id,
    _id: String(row.id),
    type: row.type as IChat['type'],
    participants,
    admins,
    name: row.name || undefined,
    description: row.description || undefined,
    avatar: row.avatar || undefined,
    isActive: Boolean(row.isActive),
    lastMessage: row.lastMessage ? JSON.parse(row.lastMessage) : undefined,
    pinnedMessages: JSON.parse(row.pinnedMessages || '[]'),
    settings: JSON.parse(row.settings || '{}'),
    createdAt: new Date(row.createdAt),
    updatedAt: new Date(row.updatedAt),
  };
}

async function getParticipants(chatId: number): Promise<{ userId: number; isAdmin: number }[]> {
  const db = getDatabase();
  return db.all<{ userId: number; isAdmin: number }[]>('SELECT userId, isAdmin FROM chat_participants WHERE chatId = ?', chatId);
}

export const Chat = {
  async findById(id: string | number): Promise<IChat | undefined> {
    const db = getDatabase();
    const numId = typeof id === 'string' ? parseInt(id, 10) : id;

    const row = await db.get<ChatRow>('SELECT * FROM chats WHERE id = ?', numId);
    if (!row) return undefined;

    const members = await getParticipants(numId);
    const participants = members.map(m => m.userId);
    const admins = members.filter(m => m.isAdmin).map(m => m.userId);

    return rowToChat(row, participants, admins);
  },

  async updateLastMessage(chatId: number | string, lastMessage: IChat['lastMessage']): Promise<void> {
    const db = getDatabase();
    const numId = typeof chatId === 'string' ? parseInt(chatId, 10) : chatId;
    await db.run(
      "UPDATE chats SET lastMessage = ?, updatedAt = datetime('now') WHERE id = ?",
      [JSON.stringify(lastMessage), numId]
    );
  },
};
