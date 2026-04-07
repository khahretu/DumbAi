import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import cors from "cors";
import { Telegraf } from "telegraf";
import { Client, GatewayIntentBits } from "discord.js";
import { google } from "googleapis";
import { GoogleGenAI } from "@google/genai";

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

// AI Service
const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

// API Routes
app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

// Bot Management
let tgBot: Telegraf | null = null;

if (process.env.TELEGRAM_BOT_TOKEN) {
  tgBot = new Telegraf(process.env.TELEGRAM_BOT_TOKEN);
  tgBot.start((ctx) => ctx.reply('OmniAgent is active! I will handle your automated posts.'));
  tgBot.help((ctx) => ctx.reply('Send me a message or use the dashboard to schedule posts.'));
  tgBot.launch().then(() => console.log('Telegram bot launched')).catch(err => console.error('TG Launch Error:', err));
}

// Automated Posting Logic (Simplified for demo)
// In a real app, this would be a cron job or a Firestore listener
app.post("/api/posts/publish", async (req, res) => {
  const { postId, platform, content, token } = req.body;
  
  try {
    if (platform === 'telegram') {
      const bot = tgBot || new Telegraf(token || process.env.TELEGRAM_BOT_TOKEN!);
      // We need a chat ID to post to. For now, we'll assume the user provides one or we use a default.
      // In a real scenario, the bot would store chat IDs when added to a group/channel.
      res.json({ success: true, message: "Telegram posting logic triggered (Chat ID required for broadcast)" });
    } else {
      res.json({ success: true, message: `${platform} posting logic triggered` });
    }
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Vite Middleware
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
