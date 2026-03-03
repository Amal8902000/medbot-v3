import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import pool from '../config/db';

// change this secret later and put it in .env
const JWT_SECRET = 'medbot_secret_key';


/* ================= REGISTER ================= */
export const register = async (req: Request, res: Response) => {

  try {

    const { name, email, password } = req.body;

    // check if user exists
    const [existing]: any = await pool.query(
      'SELECT * FROM users WHERE email = ?',
      [email]
    );

    if (existing.length > 0) {
      return res.status(400).json({
        message: 'Email already exists'
      });
    }

    // hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // insert user
    const [result]: any = await pool.query(
      'INSERT INTO users (name, email, password) VALUES (?, ?, ?)',
      [name, email, hashedPassword]
    );

    res.status(201).json({
      message: 'User registered successfully',
      userId: result.insertId
    });

  }
  catch (error) {

    console.error(error);

    res.status(500).json({
      message: 'Server error'
    });

  }

};



/* ================= LOGIN ================= */
export const login = async (req: Request, res: Response) => {

  try {

    const { email, password } = req.body;

    // find user
    const [rows]: any = await pool.query(
      'SELECT * FROM users WHERE email = ?',
      [email]
    );

    if (rows.length === 0) {
      return res.status(400).json({
        message: 'Invalid email or password'
      });
    }

    const user = rows[0];

    // compare password
    const isMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!isMatch) {
      return res.status(400).json({
        message: 'Invalid email or password'
      });
    }

    // create token
    const token = jwt.sign(

      {
        id: user.id,
        email: user.email
      },

      JWT_SECRET,

      {
        expiresIn: '7d'
      }

    );

    res.json({

      message: 'Login successful',

      token,

      user: {
        id: user.id,
        name: user.name,
        email: user.email
      }

    });

  }

  catch (error) {

    console.error(error);

    res.status(500).json({
      message: 'Server error'
    });

  }

};
