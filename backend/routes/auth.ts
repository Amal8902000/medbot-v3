import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pool from '../config/db.js';

const router = Router();
const JWT_SECRET = 'medbot_secret_key';
/* ================= REGISTER ================= */
router.post('/register', async (req: Request, res: Response) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({
        error: 'Champs manquants'
      });
    }

    // check if exists
    const [rows]: any = await pool.query(

      'SELECT id FROM users WHERE email = ?',
      [email]

    );
    if (rows.length > 0) {
      return res.status(409).json({
        error: 'Email déjà utilisé'
      });
    }
    // hash password
    const passwordHash = await bcrypt.hash(password, 10);
    // insert user
    const [result]: any = await pool.query(
      'INSERT INTO users (name, email, password) VALUES (?, ?, ?)',
      [name, email, passwordHash]
    );
    return res.status(201).json({
      message: 'Utilisateur créé',
      user: {
        id: result.insertId,
        name,
        email
      }
    });
  }
  catch (err) {
    console.error(err);
    return res.status(500).json({
      error: 'Erreur serveur'
    });
  }
});

/* ================= LOGIN ================= */

router.post('/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({
        error: 'Champs manquants'
      });
    }
    // find user

    const [rows]: any = await pool.query(
      'SELECT * FROM users WHERE email = ?',
      [email]
    );
    if (rows.length === 0) {
      return res.status(401).json({
        error: 'Email ou mot de passe incorrect'
      });
    }
    const user = rows[0];
    const ok = await bcrypt.compare(
      password,
      user.password
    );
    if (!ok) {
      return res.status(401).json({
        error: 'Email ou mot de passe incorrect'
      });
    }
    // create token
    const token = jwt.sign(
      { userId: user.id },
      JWT_SECRET,
      { expiresIn: '7d' }
    );
    // cookie
    res.cookie('token', token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: false
    });
    return res.json({
      message: 'Connecté',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email
      }
    });
  }
  catch (err) {
    console.error(err);
    return res.status(500).json({
      error: 'Erreur serveur'
    });
  }
});
/* ================= ME ================= */
router.get('/me', async (req: Request, res: Response) => {
  try {
    // support cookie OR header
    let token = req.cookies?.token;
    if (!token && req.headers.authorization) {
      token = req.headers.authorization.split(' ')[1];
    }
    if (!token) {
      return res.status(401).json(null);
    }
    const decoded = jwt.verify(
      token,
      JWT_SECRET
    ) as any;
    const [rows]: any = await pool.query(
      'SELECT id, name, email FROM users WHERE id = ?',
      [decoded.userId]
    );
    if (rows.length === 0)
      return res.status(401).json(null);
    return res.json(rows[0]);
  }
  catch {
    return res.status(401).json(null);
  }
});

/* ================= LOGOUT ================= */
router.post('/logout', (_req: Request, res: Response) => {
  res.clearCookie('token');
  res.json({
    message: 'Déconnecté'
  });
});
export default router;
