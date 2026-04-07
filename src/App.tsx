/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { 
  Bot, 
  Send, 
  Youtube, 
  MessageSquare, 
  Settings, 
  Plus, 
  Trash2, 
  CheckCircle2, 
  AlertCircle,
  Sparkles,
  LayoutDashboard,
  History,
  LogOut,
  LogIn
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { auth, db } from './lib/firebase';
import { 
  signInWithPopup, 
  GoogleAuthProvider, 
  onAuthStateChanged, 
  signOut,
  User
} from 'firebase/auth';
import { 
  collection, 
  addDoc, 
  query, 
  where, 
  onSnapshot, 
  deleteDoc, 
  doc,
  serverTimestamp 
} from 'firebase/firestore';
import { GoogleGenAI } from "@google/genai";
import { cn } from './lib/utils';

// Initialize AI
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

type Platform = 'telegram' | 'discord' | 'youtube';

interface BotConfig {
  id: string;
  platform: Platform;
  name: string;
  token: string;
  status: 'active' | 'inactive';
}

interface Post {
  id: string;
  platform: Platform;
  content: string;
  status: 'pending' | 'published' | 'failed';
  createdAt: any;
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'bots' | 'content' | 'history'>('dashboard');
  const [bots, setBots] = useState<BotConfig[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  
  // Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Data listeners
  useEffect(() => {
    if (!user) return;

    const botsQuery = query(collection(db, 'bots'), where('userId', '==', user.uid));
    const unsubscribeBots = onSnapshot(botsQuery, (snapshot) => {
      setBots(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as BotConfig)));
    });

    const postsQuery = query(collection(db, 'posts'), where('userId', '==', user.uid));
    const unsubscribePosts = onSnapshot(postsQuery, (snapshot) => {
      setPosts(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Post)));
    });

    return () => {
      unsubscribeBots();
      unsubscribePosts();
    };
  }, [user]);

  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, new GoogleAuthProvider());
    } catch (error) {
      console.error("Login failed:", error);
    }
  };

  const handleLogout = () => signOut(auth);

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
        >
          <Bot className="w-8 h-8 text-blue-500" />
        </motion.div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center p-4">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md w-full text-center space-y-8"
        >
          <div className="space-y-2">
            <div className="flex justify-center">
              <div className="p-4 bg-blue-500/10 rounded-2xl border border-blue-500/20">
                <Bot className="w-12 h-12 text-blue-500" />
              </div>
            </div>
            <h1 className="text-4xl font-bold text-white tracking-tight">OmniAgent</h1>
            <p className="text-zinc-400">Automate your social presence with AI-powered agents across Telegram, Discord, and YouTube.</p>
          </div>
          
          <button
            onClick={handleLogin}
            className="w-full flex items-center justify-center gap-3 bg-white text-zinc-950 font-semibold py-4 px-6 rounded-xl hover:bg-zinc-200 transition-colors"
          >
            <LogIn className="w-5 h-5" />
            Sign in with Google
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex">
      {/* Sidebar */}
      <aside className="w-64 border-r border-zinc-800 p-6 flex flex-col gap-8">
        <div className="flex items-center gap-3 px-2">
          <Bot className="w-8 h-8 text-blue-500" />
          <span className="text-xl font-bold tracking-tight">OmniAgent</span>
        </div>

        <nav className="flex-1 space-y-2">
          <SidebarItem 
            icon={<LayoutDashboard />} 
            label="Dashboard" 
            active={activeTab === 'dashboard'} 
            onClick={() => setActiveTab('dashboard')} 
          />
          <SidebarItem 
            icon={<Bot />} 
            label="Bots" 
            active={activeTab === 'bots'} 
            onClick={() => setActiveTab('bots')} 
          />
          <SidebarItem 
            icon={<Sparkles />} 
            label="AI Content" 
            active={activeTab === 'content'} 
            onClick={() => setActiveTab('content')} 
          />
          <SidebarItem 
            icon={<History />} 
            label="History" 
            active={activeTab === 'history'} 
            onClick={() => setActiveTab('history')} 
          />
        </nav>

        <div className="pt-6 border-t border-zinc-800">
          <div className="flex items-center gap-3 px-2 mb-4">
            <img src={user.photoURL || ''} className="w-8 h-8 rounded-full border border-zinc-700" alt="" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{user.displayName}</p>
              <p className="text-xs text-zinc-500 truncate">{user.email}</p>
            </div>
          </div>
          <button 
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2 text-zinc-400 hover:text-white hover:bg-zinc-900 rounded-lg transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span className="text-sm font-medium">Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-8">
        <AnimatePresence mode="wait">
          {activeTab === 'dashboard' && <DashboardView key="dashboard" bots={bots} posts={posts} />}
          {activeTab === 'bots' && <BotsView key="bots" bots={bots} user={user} />}
          {activeTab === 'content' && <ContentView key="content" bots={bots} user={user} />}
          {activeTab === 'history' && <HistoryView key="history" posts={posts} />}
        </AnimatePresence>
      </main>
    </div>
  );
}

function SidebarItem({ icon, label, active, onClick }: { icon: React.ReactNode, label: string, active: boolean, onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group",
        active ? "bg-blue-500/10 text-blue-500" : "text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900"
      )}
    >
      <span className={cn("w-5 h-5", active ? "text-blue-500" : "text-zinc-500 group-hover:text-zinc-300")}>
        {icon}
      </span>
      <span className="text-sm font-medium">{label}</span>
    </button>
  );
}

function DashboardView({ bots, posts }: { bots: BotConfig[], posts: Post[] }) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="space-y-8"
    >
      <header>
        <h2 className="text-3xl font-bold">Overview</h2>
        <p className="text-zinc-400">Monitor your automated empire.</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard label="Active Bots" value={bots.filter(b => b.status === 'active').length} icon={<Bot className="text-blue-500" />} />
        <StatCard label="Scheduled Posts" value={posts.filter(p => p.status === 'pending').length} icon={<History className="text-purple-500" />} />
        <StatCard label="Total Success" value={posts.filter(p => p.status === 'published').length} icon={<CheckCircle2 className="text-emerald-500" />} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <History className="w-5 h-5 text-zinc-400" />
            Recent Activity
          </h3>
          <div className="space-y-4">
            {posts.slice(0, 5).map(post => (
              <div key={post.id} className="flex items-center gap-4 p-3 bg-zinc-950 rounded-xl border border-zinc-800">
                <div className={cn(
                  "p-2 rounded-lg",
                  post.platform === 'telegram' ? "bg-sky-500/10 text-sky-500" :
                  post.platform === 'discord' ? "bg-indigo-500/10 text-indigo-500" :
                  "bg-red-500/10 text-red-500"
                )}>
                  {post.platform === 'telegram' ? <MessageSquare className="w-4 h-4" /> : 
                   post.platform === 'discord' ? <Bot className="w-4 h-4" /> : 
                   <Youtube className="w-4 h-4" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{post.content}</p>
                  <p className="text-xs text-zinc-500 capitalize">{post.platform} • {post.status}</p>
                </div>
              </div>
            ))}
            {posts.length === 0 && <p className="text-center py-8 text-zinc-500">No recent activity</p>}
          </div>
        </div>

        <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Bot className="w-5 h-5 text-zinc-400" />
            Connected Bots
          </h3>
          <div className="space-y-4">
            {bots.map(bot => (
              <div key={bot.id} className="flex items-center justify-between p-3 bg-zinc-950 rounded-xl border border-zinc-800">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <div>
                    <p className="text-sm font-medium">{bot.name}</p>
                    <p className="text-xs text-zinc-500 capitalize">{bot.platform}</p>
                  </div>
                </div>
                <Settings className="w-4 h-4 text-zinc-600 cursor-pointer hover:text-zinc-400" />
              </div>
            ))}
            {bots.length === 0 && <p className="text-center py-8 text-zinc-500">No bots connected</p>}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function StatCard({ label, value, icon }: { label: string, value: number, icon: React.ReactNode }) {
  return (
    <div className="bg-zinc-900/50 border border-zinc-800 p-6 rounded-2xl">
      <div className="flex items-center justify-between mb-4">
        <span className="text-zinc-400 text-sm font-medium">{label}</span>
        <div className="p-2 bg-zinc-950 rounded-lg border border-zinc-800">
          {icon}
        </div>
      </div>
      <div className="text-3xl font-bold">{value}</div>
    </div>
  );
}

function BotsView({ bots, user }: { bots: BotConfig[], user: User }) {
  const [isAdding, setIsAdding] = useState(false);
  const [newBot, setNewBot] = useState<{ platform: Platform, name: string, token: string }>({
    platform: 'telegram',
    name: '',
    token: ''
  });

  const addBot = async () => {
    if (!newBot.name || !newBot.token) return;
    try {
      await addDoc(collection(db, 'bots'), {
        ...newBot,
        userId: user.uid,
        status: 'active',
        createdAt: serverTimestamp()
      });
      setIsAdding(false);
      setNewBot({ platform: 'telegram', name: '', token: '' });
    } catch (error) {
      console.error("Failed to add bot:", error);
    }
  };

  const deleteBot = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'bots', id));
    } catch (error) {
      console.error("Failed to delete bot:", error);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-8"
    >
      <header className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold">Bot Management</h2>
          <p className="text-zinc-400">Connect and configure your platform agents.</p>
        </div>
        <button 
          onClick={() => setIsAdding(true)}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-xl transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add Bot
        </button>
      </header>

      <AnimatePresence>
        {isAdding && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 overflow-hidden"
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <div className="space-y-2">
                <label className="text-xs font-semibold text-zinc-500 uppercase">Platform</label>
                <select 
                  value={newBot.platform}
                  onChange={(e) => setNewBot({ ...newBot, platform: e.target.value as Platform })}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="telegram">Telegram</option>
                  <option value="discord">Discord</option>
                  <option value="youtube">YouTube</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold text-zinc-500 uppercase">Bot Name</label>
                <input 
                  type="text"
                  placeholder="e.g. News Bot"
                  value={newBot.name}
                  onChange={(e) => setNewBot({ ...newBot, name: e.target.value })}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold text-zinc-500 uppercase">API Token / Secret</label>
                <input 
                  type="password"
                  placeholder="Paste token here"
                  value={newBot.token}
                  onChange={(e) => setNewBot({ ...newBot, token: e.target.value })}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
            <div className="flex justify-end gap-3">
              <button 
                onClick={() => setIsAdding(false)}
                className="px-4 py-2 text-zinc-400 hover:text-white transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={addBot}
                className="bg-blue-600 hover:bg-blue-500 text-white px-6 py-2 rounded-xl transition-colors"
              >
                Save Bot
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {bots.map(bot => (
          <div key={bot.id} className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-6 relative group">
            <button 
              onClick={() => deleteBot(bot.id)}
              className="absolute top-4 right-4 p-2 text-zinc-600 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-4 mb-6">
              <div className={cn(
                "p-3 rounded-xl",
                bot.platform === 'telegram' ? "bg-sky-500/10 text-sky-500" :
                bot.platform === 'discord' ? "bg-indigo-500/10 text-indigo-500" :
                "bg-red-500/10 text-red-500"
              )}>
                {bot.platform === 'telegram' ? <MessageSquare /> : 
                 bot.platform === 'discord' ? <Bot /> : 
                 <Youtube />}
              </div>
              <div>
                <h3 className="font-bold">{bot.name}</h3>
                <p className="text-xs text-zinc-500 uppercase tracking-wider">{bot.platform}</p>
              </div>
            </div>
            <div className="flex items-center justify-between pt-4 border-t border-zinc-800">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-emerald-500" />
                <span className="text-xs font-medium text-emerald-500">Active</span>
              </div>
              <button className="text-xs font-semibold text-blue-500 hover:underline">Test Connection</button>
            </div>
          </div>
        ))}
      </div>
    </motion.div>
  );
}

function ContentView({ bots, user }: { bots: BotConfig[], user: User }) {
  const [prompt, setPrompt] = useState('');
  const [platform, setPlatform] = useState<Platform>('telegram');
  const [generating, setGenerating] = useState(false);
  const [result, setResult] = useState('');

  const generateContent = async () => {
    if (!prompt) return;
    setGenerating(true);
    try {
      const model = ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Generate a highly engaging post for ${platform} about: ${prompt}. Keep it professional but viral-ready.`,
      });
      const response = await model;
      setResult(response.text || '');
    } catch (error) {
      console.error("Generation failed:", error);
    } finally {
      setGenerating(false);
    }
  };

  const schedulePost = async () => {
    if (!result) return;
    try {
      await addDoc(collection(db, 'posts'), {
        platform,
        content: result,
        userId: user.uid,
        status: 'pending',
        createdAt: serverTimestamp()
      });
      setResult('');
      setPrompt('');
      alert("Post scheduled successfully!");
    } catch (error) {
      console.error("Scheduling failed:", error);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-8 max-w-4xl"
    >
      <header>
        <h2 className="text-3xl font-bold">AI Content Studio</h2>
        <p className="text-zinc-400">Leverage Gemini to create cross-platform content in seconds.</p>
      </header>

      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-8 space-y-6">
        <div className="space-y-4">
          <div className="flex gap-4">
            {['telegram', 'discord', 'youtube'].map((p) => (
              <button
                key={p}
                onClick={() => setPlatform(p as Platform)}
                className={cn(
                  "flex-1 py-3 rounded-xl border transition-all flex items-center justify-center gap-2",
                  platform === p 
                    ? "bg-blue-500/10 border-blue-500 text-blue-500" 
                    : "bg-zinc-950 border-zinc-800 text-zinc-500 hover:border-zinc-700"
                )}
              >
                {p === 'telegram' && <MessageSquare className="w-4 h-4" />}
                {p === 'discord' && <Bot className="w-4 h-4" />}
                {p === 'youtube' && <Youtube className="w-4 h-4" />}
                <span className="capitalize">{p}</span>
              </button>
            ))}
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-400">What should the post be about?</label>
            <textarea 
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g. A summary of today's tech news focusing on AI breakthroughs..."
              className="w-full h-32 bg-zinc-950 border border-zinc-800 rounded-2xl p-4 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
          </div>

          <button 
            onClick={generateContent}
            disabled={generating || !prompt}
            className="w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-4 rounded-2xl transition-all flex items-center justify-center gap-2"
          >
            {generating ? (
              <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }}>
                <Sparkles className="w-5 h-5" />
              </motion.div>
            ) : (
              <Sparkles className="w-5 h-5" />
            )}
            {generating ? 'Generating Magic...' : 'Generate Content'}
          </button>
        </div>

        <AnimatePresence>
          {result && (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4 pt-6 border-t border-zinc-800"
            >
              <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs font-bold text-zinc-500 uppercase tracking-widest">AI Generated Draft</span>
                  <div className="flex gap-2">
                    <button onClick={() => setResult('')} className="p-2 text-zinc-500 hover:text-white"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
                <div className="prose prose-invert max-w-none text-zinc-300 whitespace-pre-wrap">
                  {result}
                </div>
              </div>
              <button 
                onClick={schedulePost}
                className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-4 rounded-2xl transition-all flex items-center justify-center gap-2"
              >
                <Send className="w-5 h-5" />
                Schedule for {platform}
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

function HistoryView({ posts }: { posts: Post[] }) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-8"
    >
      <header>
        <h2 className="text-3xl font-bold">Activity History</h2>
        <p className="text-zinc-400">Track all your automated interactions.</p>
      </header>

      <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-zinc-900 border-b border-zinc-800">
              <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Platform</th>
              <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Content</th>
              <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Status</th>
              <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800">
            {posts.map(post => (
              <tr key={post.id} className="hover:bg-zinc-900/50 transition-colors">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2">
                    {post.platform === 'telegram' ? <MessageSquare className="w-4 h-4 text-sky-500" /> : 
                     post.platform === 'discord' ? <Bot className="w-4 h-4 text-indigo-500" /> : 
                     <Youtube className="w-4 h-4 text-red-500" />}
                    <span className="text-sm capitalize">{post.platform}</span>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <p className="text-sm text-zinc-300 line-clamp-1 max-w-xs">{post.content}</p>
                </td>
                <td className="px-6 py-4">
                  <span className={cn(
                    "px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider",
                    post.status === 'published' ? "bg-emerald-500/10 text-emerald-500" :
                    post.status === 'pending' ? "bg-amber-500/10 text-amber-500" :
                    "bg-red-500/10 text-red-500"
                  )}>
                    {post.status}
                  </span>
                </td>
                <td className="px-6 py-4 text-sm text-zinc-500">
                  {post.createdAt?.toDate().toLocaleDateString()}
                </td>
              </tr>
            ))}
            {posts.length === 0 && (
              <tr>
                <td colSpan={4} className="px-6 py-12 text-center text-zinc-500">
                  No history found. Start creating content to see it here.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </motion.div>
  );
}

