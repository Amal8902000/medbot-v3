import express from 'express';
import pool from '../config/db';

const router = express.Router();

router.get('/', async (req, res) => {
  try {

    const [convs]: any = await pool.query(
      'SELECT * FROM conversations ORDER BY updated_at DESC'
    );

    const result = [];

    for (const conv of convs) {

      const [msgs]: any = await pool.query(
        'SELECT * FROM messages WHERE conversation_id = ? ORDER BY timestamp ASC',
        [conv.id]
      );

      result.push({
        id: conv.id,
        title: conv.title,
        createdAt: conv.created_at,
        updatedAt: conv.updated_at,

        messages: msgs.map((m: any) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          timestamp: m.timestamp
        }))
      });
    }
    res.json(result);
  }
  catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});
export default router;
