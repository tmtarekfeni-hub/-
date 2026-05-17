import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini
const ai = new GoogleGenAI({ 
  apiKey: process.env.GEMINI_API_KEY as string,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

// API Routes
app.post('/api/gemini/insight', async (req, res) => {
  const { transactions } = req.body;

  if (!transactions || transactions.length === 0) {
    return res.json({ insight: "কিছু লেনদেন যোগ করুন যাতে আমি আপনাকে পরামর্শ দিতে পারি।" });
  }

  try {
    const totalPaona = transactions.filter((t: any) => t.type === 'paona' && t.status === 'pending').reduce((sum: number, t: any) => sum + t.amount, 0);
    const totalDena = transactions.filter((t: any) => t.type === 'dena' && t.status === 'pending').reduce((sum: number, t: any) => sum + t.amount, 0);

    const prompt = `You are a helpful financial assistant for a small business or individual in Bangladesh.
    Here is their current debt status:
    - Total Receivable (Paona): ${totalPaona} BDT
    - Total Payable (Dena): ${totalDena} BDT
    - Number of transactions: ${transactions.length}

    Provide a short, 1-2 sentence encouraging and ACTIONABLE financial advice in BENGALI. 
    Use a friendly tone. Don't be too formal. Avoid using English terms if possible, or use them in brackets.
    Focus on prioritizing recovery or managing debt based on which one is higher.`;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [{ parts: [{ text: prompt }] }],
    });

    res.json({ insight: response.text });
  } catch (error) {
    console.error('Gemini Error:', error);
    res.status(500).json({ error: 'Failed to generate insight' });
  }
});

// Vite Middleware
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
}

startServer();
