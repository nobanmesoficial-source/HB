import { getDatabase } from '../database';

export interface UserData {
  id: number;
  username: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phoneNumber?: string;
  avatar?: string;
  status: 'online' | 'offline' | 'away' | 'busy';
  lastSeen: string;
  bio?: string;
  location?: string;
  birthDate?: string;
  language: string;
  timezone: string;
  isOnline: number;
  isVerified: number;
  isBlocked: number;
  contacts: string;
  blockedUsers: string;
  settings: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserDocument {
  id: number;
  _id: string;
  username: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phoneNumber?: string;
  avatar?: string;
  status: string;
  lastSeen: string;
  bio?: string;
  location?: string;
  birthDate?: string;
  language: string;
  timezone: string;
  isOnline: boolean;
  isVerified: boolean;
  isBlocked: boolean;
  contacts: any[];
  blockedUsers: any[];
  settings: any;
  createdAt: string;
  updatedAt: string;
}

function rowToUser(row: UserData): UserDocument {
  return {
    id: row.id,
    _id: String(row.id),
    username: row.username,
    email: row.email,
    password: row.password,
    firstName: row.firstName,
    lastName: row.lastName,
    phoneNumber: row.phoneNumber,
    avatar: row.avatar,
    status: row.status,
    lastSeen: row.lastSeen,
    bio: row.bio,
    location: row.location,
    birthDate: row.birthDate,
    language: row.language,
    timezone: row.timezone,
    isOnline: Boolean(row.isOnline),
    isVerified: Boolean(row.isVerified),
    isBlocked: Boolean(row.isBlocked),
    contacts: JSON.parse(row.contacts || '[]'),
    blockedUsers: JSON.parse(row.blockedUsers || '[]'),
    settings: JSON.parse(row.settings || '{}'),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export const User = {
  async findById(id: string | number): Promise<UserDocument | null> {
    const db = getDatabase();
    const row = await db.get<UserData>('SELECT * FROM users WHERE id = ?', id);
    return row ? rowToUser(row) : null;
  },

  async findByPhone(phone: string): Promise<UserDocument | null> {
    const db = getDatabase();
    const row = await db.get<UserData>('SELECT * FROM users WHERE phoneNumber = ?', phone);
    return row ? rowToUser(row) : null;
  },

  async findByEmail(email: string): Promise<UserDocument | null> {
    const db = getDatabase();
    const row = await db.get<UserData>('SELECT * FROM users WHERE email = ?', email);
    return row ? rowToUser(row) : null;
  },

  async findByUsername(username: string): Promise<UserDocument | null> {
    const db = getDatabase();
    const row = await db.get<UserData>('SELECT * FROM users WHERE username = ?', username);
    return row ? rowToUser(row) : null;
  },

  async create(data: {
    phoneNumber: string;
    password: string;
    firstName: string;
    lastName: string;
    username?: string;
    email?: string;
  }): Promise<UserDocument> {
    const db = getDatabase();
    const username = data.username || `user_${Date.now()}`;
    const email = data.email || `${username}@hello-bro.local`;

    const result = await db.run(
      `INSERT INTO users (username, email, password, firstName, lastName, phoneNumber)
       VALUES (?, ?, ?, ?, ?, ?)`,
      username, email, data.password, data.firstName, data.lastName, data.phoneNumber
    );

    const row = await db.get<UserData>('SELECT * FROM users WHERE id = ?', result.lastID);
    return rowToUser(row!);
  },

  async findByIdAndUpdate(id: string | number, data: Record<string, any>): Promise<void> {
    const db = getDatabase();
    const fields: string[] = [];
    const values: any[] = [];

    for (const [key, value] of Object.entries(data)) {
      if (key === 'settings' || key === 'contacts' || key === 'blockedUsers') {
        fields.push(`${key} = ?`);
        values.push(typeof value === 'string' ? value : JSON.stringify(value));
      } else if (key === 'isOnline' || key === 'isVerified' || key === 'isBlocked') {
        fields.push(`${key} = ?`);
        values.push(value ? 1 : 0);
      } else if (key === 'lastSeen') {
        fields.push(`${key} = ?`);
        values.push(value instanceof Date ? value.toISOString() : value);
      } else {
        fields.push(`${key} = ?`);
        values.push(value);
      }
    }

    if (fields.length > 0) {
      fields.push("updatedAt = datetime('now')");
      await db.run(
        `UPDATE users SET ${fields.join(', ')} WHERE id = ?`,
        ...values, id
      );
    }
  },
};
