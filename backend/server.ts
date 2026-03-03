import express from 'express';
import cors from 'cors';

// ❌ بلا ts extension, خلي .js حتى Node.js/ts-node ES modules يفهم
import pool from './config/db';
import authRoutes from './routes/auth';
import conversationsRoutes from './routes/conversations';

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/conversations', conversationsRoutes);


const startServer = async () => {
  try {
    const connection = await pool.getConnection();
    console.log("✅ Database connected!");
    connection.release();

    app.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
    });
  } catch (err: any) {
    console.error("❌ Database connection error:", err.message);
  }
};

startServer();
