import { Router, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { User } from '../models/User';
import { logger } from '../utils/logger';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-here';

function authMiddleware(req: Request, res: Response, next: () => void): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'No token provided' });
    return;
  }

  const token = authHeader.slice(7);
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { userId: number };
    (req as any).userId = decoded.userId;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid token' });
  }
}

router.get('/me', authMiddleware, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    return res.json({
      id: user.id,
      _id: user._id,
      phoneNumber: user.phoneNumber,
      firstName: user.firstName,
      lastName: user.lastName,
      avatar: user.avatar,
      status: user.status,
      isOnline: user.isOnline,
      lastSeen: user.lastSeen,
      bio: user.bio,
      contactsPermission: user.settings?.contactsPermission || false,
    });
  } catch (error) {
    logger.error('Get profile error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/contacts/permission', authMiddleware, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    const { granted } = req.body;

    if (granted === undefined) {
      return res.status(400).json({ error: 'granted (boolean) is required' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const settings = {
      ...user.settings,
      contactsPermission: Boolean(granted),
    };

    await User.findByIdAndUpdate(userId, { settings });

    return res.json({ contactsPermission: Boolean(granted) });
  } catch (error) {
    logger.error('Contacts permission error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/contacts', authMiddleware, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const contacts = [];
    for (const contactId of user.contacts) {
      const contact = await User.findById(contactId);
      if (contact) {
        contacts.push({
          id: contact.id,
          _id: contact._id,
          phoneNumber: contact.phoneNumber,
          firstName: contact.firstName,
          lastName: contact.lastName,
          avatar: contact.avatar,
          status: contact.status,
          isOnline: contact.isOnline,
        });
      }
    }

    return res.json({ contacts });
  } catch (error) {
    logger.error('Get contacts error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/contacts/sync', authMiddleware, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    const { phoneNumbers } = req.body;

    if (!Array.isArray(phoneNumbers)) {
      return res.status(400).json({ error: 'phoneNumbers array is required' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const registeredContacts = [];
    for (const phone of phoneNumbers) {
      const contact = await User.findByPhone(phone);
      if (contact) {
        registeredContacts.push({
          id: contact.id,
          _id: contact._id,
          phoneNumber: contact.phoneNumber,
          firstName: contact.firstName,
          lastName: contact.lastName,
          avatar: contact.avatar,
          isOnline: contact.isOnline,
        });
      }
    }

    return res.json({ contacts: registeredContacts });
  } catch (error) {
    logger.error('Sync contacts error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
