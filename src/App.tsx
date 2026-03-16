import React, { useState, useEffect, useRef } from 'react';
import { 
  auth, db, googleProvider, signInWithPopup, signOut, onAuthStateChanged, 
  handleFirestoreError, OperationType 
} from './firebase';
import { 
  doc, getDoc, setDoc, collection, query, where, orderBy, onSnapshot, 
  addDoc, serverTimestamp, deleteDoc, getDocs, limit, updateDoc, arrayUnion, arrayRemove, or
} from 'firebase/firestore';
import { 
  Search, MessageSquare, Users, Layout, Settings, LogOut, Plus, 
  Send, Mic, Image as ImageIcon, FileText, Trash2, User as UserIcon,
  ChevronRight, Github, Linkedin, ExternalLink, Moon, Sun, Cpu, Globe,
  Terminal, Code2, Rocket, Sparkles, BrainCircuit, Microscope,
  ArrowLeft, RotateCcw, Copy, FolderPlus, Folder, FolderOpen, MoreVertical, FolderInput,
  AlertTriangle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI, Type } from "@google/genai";
import ReactMarkdown from 'react-markdown';
import { format } from 'date-fns';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { UserProfile, IdeaPost, ChatSession, ChatMessage, AIModelMode, ProjectFolder } from './types';

// Utility for tailwind classes
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Components ---

function CollaboratorModal({ 
  folder, 
  onClose, 
  onAdd, 
  onRemove,
  isAdding,
  email,
  setEmail,
  isDarkMode 
}: { 
  folder: ProjectFolder, 
  onClose: () => void, 
  onAdd: () => void,
  onRemove: (email: string) => void,
  isAdding: boolean,
  email: string,
  setEmail: (e: string) => void,
  isDarkMode: boolean
}) {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className={cn("w-full max-w-md rounded-3xl border shadow-2xl overflow-hidden", isDarkMode ? "bg-zinc-950 border-zinc-800" : "bg-white border-zinc-200")}
      >
        <div className="p-6 border-b border-zinc-800/50 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold">Collaborators</h3>
            <p className="text-xs text-zinc-500">Share "{folder.name}" with your team</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-zinc-800 rounded-full transition-colors">
            <Plus className="w-5 h-5 rotate-45" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div className="flex gap-2">
            <Input 
              placeholder="Enter email address..." 
              value={email}
              onChange={e => setEmail(e.target.value)}
              className={isDarkMode ? "" : "bg-zinc-50 border-zinc-200 text-black"}
            />
            <Button onClick={onAdd} disabled={isAdding || !email.trim()}>
              {isAdding ? <RotateCcw className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            </Button>
          </div>

          <div className="space-y-3">
            <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">People with access</span>
            <div className="space-y-2 max-h-48 overflow-y-auto pr-2">
              {folder.collaborators?.length ? folder.collaborators.map(c => (
                <div key={c} className="flex items-center justify-between p-3 bg-zinc-900/50 rounded-xl border border-zinc-800">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center">
                      <UserIcon className="w-4 h-4 text-zinc-500" />
                    </div>
                    <span className="text-xs font-medium">{c}</span>
                  </div>
                  <button 
                    onClick={() => onRemove(c)}
                    className="p-1.5 text-zinc-600 hover:text-red-400 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )) : (
                <div className="text-center py-4 text-zinc-600 text-xs italic">
                  No collaborators added yet.
                </div>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

function ProjectAnalysisDashboard({ 
  folder, 
  onAnalyze, 
  isAnalyzing,
  isDarkMode
}: { 
  folder: ProjectFolder, 
  onAnalyze: () => void, 
  isAnalyzing: boolean,
  isDarkMode: boolean
}) {
  const analysis = folder.lastAnalysis;

  const criteria = [
    { label: 'Technical Feasibility', key: 'technicalFeasibility', icon: Cpu },
    { label: 'Originality (Novelty)', key: 'originality', icon: Sparkles },
    { label: 'Economical Affordability', key: 'economicalAffordability', icon: Rocket },
    { label: 'Service & After Purchase', key: 'serviceHandling', icon: Settings },
    { label: 'Potential Threats', key: 'potentialThreats', icon: Microscope },
  ];

  return (
    <div className="max-w-4xl mx-auto py-12 px-6 space-y-12">
      <div className="flex items-center justify-between">
        <div>
          <h2 className={cn("text-3xl font-bold mb-2", isDarkMode ? "text-white" : "text-black")}>{folder.name}</h2>
          <p className="text-zinc-500">Project Analysis & Progress Tracking</p>
        </div>
        <Button 
          onClick={onAnalyze} 
          disabled={isAnalyzing}
          className={cn(isDarkMode ? "bg-white text-black hover:bg-zinc-200" : "bg-black text-white hover:bg-zinc-800")}
        >
          {isAnalyzing ? (
            <RotateCcw className="w-4 h-4 animate-spin mr-2" />
          ) : (
            <Sparkles className="w-4 h-4 mr-2" />
          )}
          {analysis ? 'Re-Analyze Project' : 'Analyze Project'}
        </Button>
      </div>

      {analysis ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-6">
            <h3 className="text-sm font-bold uppercase tracking-widest text-zinc-500">Progress Metrics</h3>
            <div className="space-y-8">
              {criteria.map(c => {
                const score = (analysis as any)[c.key] || 0;
                const Icon = c.icon;
                return (
                  <div key={c.key} className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2 text-zinc-400">
                        <Icon className="w-4 h-4" />
                        <span>{c.label}</span>
                      </div>
                      <span className={cn("font-mono font-bold", isDarkMode ? "text-white" : "text-black")}>{score.toFixed(2)}%</span>
                    </div>
                    <div className={cn("h-2 rounded-full overflow-hidden border", isDarkMode ? "bg-zinc-900 border-zinc-800" : "bg-zinc-200 border-zinc-300")}>
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${score}%` }}
                        transition={{ duration: 1, ease: "easeOut" }}
                        className={cn("h-full", isDarkMode ? "bg-gradient-to-r from-zinc-700 to-white" : "bg-gradient-to-r from-zinc-400 to-black")}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-6">
            <h3 className="text-sm font-bold uppercase tracking-widest text-zinc-500">Executive Summary</h3>
            <div className={cn("p-6 border rounded-2xl relative overflow-hidden group", isDarkMode ? "bg-zinc-900/50 border-zinc-800" : "bg-white border-zinc-200 shadow-sm")}>
              <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                <BrainCircuit className="w-24 h-24" />
              </div>
              <div className="relative z-10">
                <div className={cn("text-sm leading-relaxed prose max-w-none", isDarkMode ? "text-zinc-400 prose-invert" : "text-zinc-600")}>
                  <ReactMarkdown>{analysis.summary}</ReactMarkdown>
                </div>
              </div>
              <div className={cn("mt-6 pt-6 border-t flex items-center justify-between text-[10px]", isDarkMode ? "border-zinc-800 text-zinc-600" : "border-zinc-100 text-zinc-400")}>
                <span>Last analyzed: {analysis.analyzedAt?.toDate ? format(analysis.analyzedAt.toDate(), 'MMM d, yyyy HH:mm') : 'Just now'}</span>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                  AI Verified
                </div>
              </div>
            </div>
          </div>
        </div>

        {analysis.threatSuggestions && analysis.threatSuggestions.length > 0 && (
          <div className="space-y-6">
            <h3 className="text-sm font-bold uppercase tracking-widest text-zinc-500">Threat Mitigation Suggestions</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {analysis.threatSuggestions.map((suggestion, idx) => (
                <div 
                  key={idx}
                  className={cn(
                    "p-4 border rounded-xl flex gap-4 items-start transition-all hover:scale-[1.02]",
                    isDarkMode ? "bg-zinc-900/30 border-zinc-800 hover:border-zinc-700" : "bg-white border-zinc-200 shadow-sm hover:shadow-md"
                  )}
                >
                  <div className={cn(
                    "w-8 h-8 rounded-lg flex items-center justify-center shrink-0",
                    isDarkMode ? "bg-zinc-800 text-zinc-400" : "bg-zinc-100 text-zinc-500"
                  )}>
                    <AlertTriangle className="w-4 h-4" />
                  </div>
                  <p className={cn("text-xs leading-relaxed", isDarkMode ? "text-zinc-400" : "text-zinc-600")}>
                    {suggestion}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
        </>
      ) : (
        <div className={cn("py-20 text-center border-2 border-dashed rounded-3xl", isDarkMode ? "border-zinc-900" : "border-zinc-200")}>
          < Microscope className="w-12 h-12 text-zinc-800 mx-auto mb-4" />
          <p className="text-zinc-600">No analysis data available for this project yet.</p>
          <p className="text-sm text-zinc-700 mt-2">Click the analyze button to evaluate all project chats.</p>
        </div>
      )}
    </div>
  );
}

const Button = React.forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'danger' }>(
  ({ className, variant = 'primary', ...props }, ref) => {
    const variants = {
      primary: 'bg-white text-black hover:bg-zinc-200',
      secondary: 'bg-zinc-800 text-white hover:bg-zinc-700 border border-zinc-700',
      ghost: 'bg-transparent text-zinc-400 hover:text-white hover:bg-zinc-800',
      danger: 'bg-red-900/20 text-red-400 hover:bg-red-900/40 border border-red-900/50'
    };
    return (
      <button
        ref={ref}
        className={cn(
          'px-4 py-2 rounded-lg font-medium transition-all active:scale-95 disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2',
          variants[variant],
          className
        )}
        {...props}
      />
    );
  }
);

const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        'w-full bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-2 text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-white/20 transition-all',
        className
      )}
      {...props}
    />
  )
);

const MODE_DETAILS: Record<AIModelMode, { title: string; description: string; icon: any }> = {
  'standard': {
    title: 'Standard',
    description: 'Balanced speed and intelligence for general research and quick answers.',
    icon: Sparkles
  },
  'think long': {
    title: 'Think Long',
    description: 'Extended processing time for creative brainstorming and complex idea generation.',
    icon: BrainCircuit
  },
  'reasoning': {
    title: 'Reasoning',
    description: 'Advanced logical processing for technical analysis and mathematical problems.',
    icon: Cpu
  },
  'deep research': {
    title: 'Deep Research',
    description: 'Comprehensive analysis with multi-step verification and detailed reporting.',
    icon: Microscope
  }
};

// --- Main App ---

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'community' | 'research' | 'build' | 'settings'>('community');
  const [isDarkMode, setIsDarkMode] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        try {
          const docRef = doc(db, 'users', u.uid);
          const docSnap = await getDoc(docRef);
          if (docSnap.exists()) {
            setProfile(docSnap.data() as UserProfile);
          } else {
            setProfile(null);
          }
        } catch (err) {
          console.error("Error fetching profile:", err);
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      console.error("Login error:", err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="w-8 h-8 border-2 border-white border-t-transparent rounded-full"
        />
      </div>
    );
  }

  if (!user) {
    return <Landing onLogin={handleLogin} />;
  }

  if (!profile) {
    return <ProfileSetup user={user} onComplete={(p) => setProfile(p)} />;
  }

  return (
    <div className={cn("min-h-screen flex transition-colors duration-300", isDarkMode ? "bg-black text-white" : "bg-zinc-50 text-zinc-900")}>
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        profile={profile}
        isDarkMode={isDarkMode}
        setIsDarkMode={setIsDarkMode}
      />
      
      <main className="flex-1 overflow-hidden flex flex-col">
        <AnimatePresence mode="wait">
          {activeTab === 'community' && <Community key="community" profile={profile} setProfile={setProfile} isDarkMode={isDarkMode} />}
          {activeTab === 'research' && <Research key="research" profile={profile} isDarkMode={isDarkMode} />}
          {activeTab === 'build' && <Build key="build" isDarkMode={isDarkMode} />}
          {activeTab === 'settings' && <SettingsPage key="settings" profile={profile} setProfile={setProfile} isDarkMode={isDarkMode} />}
        </AnimatePresence>
      </main>
    </div>
  );
}

// --- Sub-Pages ---

function Landing({ onLogin }: { onLogin: () => void }) {
  return (
    <div className="min-h-screen bg-black flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* Background elements */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-zinc-800/20 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-zinc-800/20 blur-[120px] rounded-full" />
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center z-10"
      >
        <div className="flex items-center justify-center mb-6">
          <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center shadow-2xl shadow-white/10">
            <Rocket className="text-black w-8 h-8" />
          </div>
        </div>
        <h1 className="text-6xl font-bold tracking-tighter mb-4 text-white">IdeaForge</h1>
        <p className="text-zinc-400 text-xl max-w-md mx-auto mb-10 leading-relaxed">
          The premium platform for students to generate, research, and build project ideas with AI and community collaboration.
        </p>
        <Button onClick={onLogin} className="px-8 py-4 text-lg rounded-xl">
          Get Started <ChevronRight className="w-5 h-5" />
        </Button>
      </motion.div>

      <div className="absolute bottom-10 text-zinc-600 text-sm font-mono tracking-widest uppercase">
        Professional • Sleek • Tech Oriented
      </div>
    </div>
  );
}

function ProfileSetup({ user, onComplete }: { user: any, onComplete: (p: UserProfile) => void }) {
  const [formData, setFormData] = useState({
    name: user.displayName || '',
    userId: '',
    contactNo: '',
    fieldOfInterest: '',
    previousProjects: '',
    gitProfile: '',
    linkedInProfile: ''
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const profile: UserProfile = {
      ...formData,
      uid: user.uid,
      email: user.email,
      createdAt: serverTimestamp()
    };
    try {
      await setDoc(doc(db, 'users', user.uid), profile);
      onComplete(profile);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-black flex items-center justify-center p-6">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-zinc-900 border border-zinc-800 p-8 rounded-2xl w-full max-w-2xl shadow-2xl"
      >
        <h2 className="text-3xl font-bold mb-2">Build Your Profile</h2>
        <p className="text-zinc-400 mb-8">Let's set up your identity in the IdeaForge community.</p>
        
        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-sm text-zinc-500 uppercase tracking-wider font-semibold">Full Name</label>
            <Input value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required />
          </div>
          <div className="space-y-2">
            <label className="text-sm text-zinc-500 uppercase tracking-wider font-semibold">User ID (Username)</label>
            <Input value={formData.userId} onChange={e => setFormData({...formData, userId: e.target.value})} required placeholder="@username" />
          </div>
          <div className="space-y-2">
            <label className="text-sm text-zinc-500 uppercase tracking-wider font-semibold">Contact No</label>
            <Input value={formData.contactNo} onChange={e => setFormData({...formData, contactNo: e.target.value})} required />
          </div>
          <div className="space-y-2">
            <label className="text-sm text-zinc-500 uppercase tracking-wider font-semibold">Field of Interest</label>
            <Input value={formData.fieldOfInterest} onChange={e => setFormData({...formData, fieldOfInterest: e.target.value})} required placeholder="e.g. AI, Web3, Robotics" />
          </div>
          <div className="space-y-2 md:col-span-2">
            <label className="text-sm text-zinc-500 uppercase tracking-wider font-semibold">Previous Projects (Optional)</label>
            <textarea 
              className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-2 text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-white/20 h-24"
              value={formData.previousProjects} 
              onChange={e => setFormData({...formData, previousProjects: e.target.value})}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm text-zinc-500 uppercase tracking-wider font-semibold">GitHub Profile Link</label>
            <Input value={formData.gitProfile} onChange={e => setFormData({...formData, gitProfile: e.target.value})} placeholder="https://github.com/..." />
          </div>
          <div className="space-y-2">
            <label className="text-sm text-zinc-500 uppercase tracking-wider font-semibold">LinkedIn Profile Link</label>
            <Input value={formData.linkedInProfile} onChange={e => setFormData({...formData, linkedInProfile: e.target.value})} placeholder="https://linkedin.com/in/..." />
          </div>
          <div className="md:col-span-2 pt-4">
            <Button type="submit" className="w-full py-3 text-lg" disabled={submitting}>
              {submitting ? 'Creating Profile...' : 'Complete Setup'}
            </Button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

function Sidebar({ activeTab, setActiveTab, profile, isDarkMode, setIsDarkMode }: any) {
  const tabs = [
    { id: 'community', icon: Users, label: 'Community' },
    { id: 'research', icon: Search, label: 'Research' },
    { id: 'build', icon: Layout, label: 'Build' },
    { id: 'settings', icon: Settings, label: 'Settings' },
  ];

  return (
    <aside className={cn("w-64 border-r flex flex-col", isDarkMode ? "bg-zinc-950 border-zinc-800" : "bg-white border-zinc-200")}>
      <div className="p-6 flex items-center gap-3">
        <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center", isDarkMode ? "bg-white text-black" : "bg-black text-white")}>
          <Rocket className="w-6 h-6" />
        </div>
        <span className="font-bold text-xl tracking-tight">IdeaForge</span>
      </div>

      <nav className="flex-1 px-4 py-4 space-y-2">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all",
              activeTab === tab.id 
                ? (isDarkMode ? "bg-zinc-900 text-white" : "bg-zinc-100 text-black")
                : (isDarkMode ? "text-zinc-500 hover:text-zinc-300 hover:bg-zinc-900/50" : "text-zinc-500 hover:text-zinc-900 hover:bg-zinc-50")
            )}
          >
            <tab.icon className="w-5 h-5" />
            <span className="font-medium">{tab.label}</span>
          </button>
        ))}
      </nav>

      <div className="p-4 border-t border-zinc-800/50 space-y-4">
        <div className="flex items-center gap-3 px-4 py-2">
          <div className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center overflow-hidden">
            <UserIcon className="w-5 h-5 text-zinc-500" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{profile.name}</p>
            <p className="text-xs text-zinc-500 truncate">{profile.userId}</p>
          </div>
        </div>
        
        <div className="flex items-center justify-between px-4">
          <button 
            onClick={() => setIsDarkMode(!isDarkMode)}
            className="p-2 rounded-lg hover:bg-zinc-800 transition-colors text-zinc-500"
          >
            {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>
          <button 
            onClick={() => signOut(auth)}
            className="p-2 rounded-lg hover:bg-red-900/20 transition-colors text-zinc-500 hover:text-red-400"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </div>
    </aside>
  );
}

function Community({ profile, setProfile, isDarkMode }: { profile: UserProfile, setProfile: (p: UserProfile) => void, isDarkMode: boolean }) {
  const [posts, setPosts] = useState<IdeaPost[]>([]);
  const [newPost, setNewPost] = useState({ title: '', content: '', domain: profile.fieldOfInterest });
  const [isPosting, setIsPosting] = useState(false);
  const [isEditingInterest, setIsEditingInterest] = useState(false);
  const [tempInterest, setTempInterest] = useState(profile.fieldOfInterest);
  const [isUpdatingInterest, setIsUpdatingInterest] = useState(false);

  useEffect(() => {
    setNewPost(prev => ({ ...prev, domain: profile.fieldOfInterest }));
    setTempInterest(profile.fieldOfInterest);
  }, [profile.fieldOfInterest]);

  const handleUpdateInterest = async () => {
    if (!tempInterest.trim() || tempInterest === profile.fieldOfInterest) {
      setIsEditingInterest(false);
      return;
    }
    setIsUpdatingInterest(true);
    try {
      const updatedProfile = { ...profile, fieldOfInterest: tempInterest };
      await setDoc(doc(db, 'users', profile.uid), updatedProfile);
      setProfile(updatedProfile);
      setIsEditingInterest(false);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${profile.uid}`);
    } finally {
      setIsUpdatingInterest(false);
    }
  };

  useEffect(() => {
    const q = query(
      collection(db, 'posts'), 
      where('domain', '==', profile.fieldOfInterest),
      orderBy('createdAt', 'desc'),
      limit(20)
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setPosts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as IdeaPost)));
    }, (err) => {
      console.error("Community feed error:", err);
    });
    return unsubscribe;
  }, [profile.fieldOfInterest]);

  const handlePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPost.title || !newPost.content) return;
    setIsPosting(true);
    try {
      await addDoc(collection(db, 'posts'), {
        ...newPost,
        authorUid: profile.uid,
        authorName: profile.name,
        createdAt: serverTimestamp(),
        collaboratorsCount: 0
      });
      setNewPost({ title: '', content: '', domain: profile.fieldOfInterest });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'posts');
    } finally {
      setIsPosting(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex-1 overflow-y-auto p-8 space-y-8"
    >
      <div className="max-w-4xl mx-auto space-y-8">
        <header className="flex justify-between items-start">
          <div>
            <h2 className="text-4xl font-bold tracking-tight mb-2">Community Feed</h2>
            <div className="flex items-center gap-2 group">
              <p className="text-zinc-500 flex items-center gap-2">
                Discover ideas and collaborators in 
                {isEditingInterest ? (
                  <div className="flex items-center gap-2">
                    <input 
                      autoFocus
                      className={cn(
                        "bg-zinc-900 border border-zinc-700 rounded px-2 py-0.5 text-white text-sm focus:outline-none focus:ring-1 focus:ring-white/30",
                        !isDarkMode && "bg-zinc-100 border-zinc-300 text-black"
                      )}
                      value={tempInterest}
                      onChange={e => setTempInterest(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && handleUpdateInterest()}
                      onBlur={() => !isUpdatingInterest && setIsEditingInterest(false)}
                    />
                    <button 
                      onClick={handleUpdateInterest}
                      disabled={isUpdatingInterest}
                      className="text-white hover:text-emerald-400 transition-colors"
                    >
                      <Sparkles className={cn("w-4 h-4", isUpdatingInterest && "animate-pulse")} />
                    </button>
                  </div>
                ) : (
                  <span className="text-white font-medium flex items-center gap-2">
                    {profile.fieldOfInterest}
                    <button 
                      onClick={() => setIsEditingInterest(true)}
                      className="opacity-0 group-hover:opacity-100 p-1 hover:bg-zinc-800 rounded transition-all text-zinc-500 hover:text-white"
                    >
                      <Settings className="w-3 h-3" />
                    </button>
                  </span>
                )}
              </p>
            </div>
          </div>
        </header>

        <section className={cn("p-6 rounded-2xl border", isDarkMode ? "bg-zinc-900/50 border-zinc-800" : "bg-white border-zinc-200")}>
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Plus className="w-5 h-5" /> Share an Idea
          </h3>
          <form onSubmit={handlePost} className="space-y-4">
            <Input 
              placeholder="Idea Title" 
              value={newPost.title} 
              onChange={e => setNewPost({...newPost, title: e.target.value})}
              className={isDarkMode ? "" : "bg-zinc-50 border-zinc-200 text-black"}
            />
            <textarea 
              placeholder="Describe your idea or what you're looking for..." 
              className={cn(
                "w-full border rounded-lg px-4 py-2 placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-white/20 h-32 transition-all",
                isDarkMode ? "bg-zinc-900 border-zinc-800 text-white" : "bg-zinc-50 border-zinc-200 text-black"
              )}
              value={newPost.content}
              onChange={e => setNewPost({...newPost, content: e.target.value})}
            />
            <div className="flex justify-between items-center">
              <span className="text-xs text-zinc-500 font-mono uppercase tracking-widest">Domain: {newPost.domain}</span>
              <Button type="submit" disabled={isPosting}>
                {isPosting ? 'Posting...' : 'Post to Community'}
              </Button>
            </div>
          </form>
        </section>

        <div className="space-y-6">
          {posts.map(post => (
            <motion.div 
              key={post.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={cn("p-6 rounded-2xl border group transition-all", isDarkMode ? "bg-zinc-900/30 border-zinc-800 hover:border-zinc-700" : "bg-white border-zinc-200 hover:border-zinc-300")}
            >
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h4 className="text-xl font-bold mb-1">{post.title}</h4>
                  <p className="text-xs text-zinc-500 font-medium">by {post.authorName} • {post.createdAt?.toDate ? format(post.createdAt.toDate(), 'MMM d, yyyy') : 'Just now'}</p>
                </div>
                <span className="px-3 py-1 bg-zinc-800 text-zinc-400 rounded-full text-[10px] font-bold uppercase tracking-wider">
                  {post.domain}
                </span>
              </div>
              <p className={cn("mb-6 leading-relaxed", isDarkMode ? "text-zinc-300" : "text-zinc-700")}>{post.content}</p>
              <div className="flex items-center gap-4">
                <Button variant="secondary" className="text-xs py-1.5 h-auto">
                  <MessageSquare className="w-4 h-4" /> Discuss
                </Button>
                <Button variant="ghost" className="text-xs py-1.5 h-auto">
                  <Users className="w-4 h-4" /> Collab ({post.collaboratorsCount})
                </Button>
              </div>
            </motion.div>
          ))}
          {posts.length === 0 && (
            <div className="text-center py-20 text-zinc-600">
              <Users className="w-12 h-12 mx-auto mb-4 opacity-20" />
              <p>No ideas in this domain yet. Be the first to share!</p>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}

function Research({ profile, isDarkMode }: { profile: UserProfile, isDarkMode: boolean }) {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [folders, setFolders] = useState<ProjectFolder[]>([]);
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [isSharingFolder, setIsSharingFolder] = useState(false);
  const [sharingFolder, setSharingFolder] = useState<ProjectFolder | null>(null);
  const [collaboratorEmail, setCollaboratorEmail] = useState('');
  const [isAddingCollaborator, setIsAddingCollaborator] = useState(false);
  const [movingChatId, setMovingChatId] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'today' | 'week'>('all');
  const [messageSearchQuery, setMessageSearchQuery] = useState('');
  const [isMessageSearchOpen, setIsMessageSearchOpen] = useState(false);
  const [showScrollToBottom, setShowScrollToBottom] = useState(false);
  const [editingChatId, setEditingChatId] = useState<string | null>(null);
  const [editingChatTitle, setEditingChatTitle] = useState('');
  const [activeSession, setActiveSession] = useState<ChatSession | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [mode, setMode] = useState<AIModelMode>('standard');
  const [isTemporary, setIsTemporary] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<{ file: File, preview: string, type: string }[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      const chunks: Blob[] = [];

      mediaRecorder.ondataavailable = (e) => chunks.push(e.data);
      mediaRecorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'audio/webm' });
        setAudioBlob(blob);
        // Add to selected files for preview
        const url = URL.createObjectURL(blob);
        setSelectedFiles(prev => [...prev, { file: new File([blob], "recording.webm", { type: 'audio/webm' }), preview: url, type: 'audio' }]);
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error("Error accessing microphone:", err);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const newFiles = files.map(file => ({
      file,
      preview: file.type.startsWith('image/') ? URL.createObjectURL(file) : '',
      type: file.type.startsWith('image/') ? 'image' : (file.type === 'application/pdf' ? 'pdf' : 'file')
    }));
    setSelectedFiles(prev => [...prev, ...newFiles]);
  };

  const removeFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const base64 = (reader.result as string).split(',')[1];
        resolve(base64);
      };
      reader.onerror = error => reject(error);
    });
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    setShowScrollToBottom(false);
  };

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const target = e.currentTarget;
    const isAtBottom = target.scrollHeight - target.scrollTop <= target.clientHeight + 100;
    setShowScrollToBottom(!isAtBottom);
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    const q = query(
      collection(db, 'chats'),
      or(
        where('uid', '==', profile.uid),
        where('folderId', 'in', folders.length > 0 ? folders.map(f => f.id).slice(0, 30) : ['__none__'])
      )
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setSessions(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ChatSession)));
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'chats');
    });
    return unsubscribe;
  }, [profile.uid, folders]);

  useEffect(() => {
    const q = query(
      collection(db, 'folders'),
      or(
        where('uid', '==', profile.uid),
        where('collaborators', 'array-contains', profile.email)
      )
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setFolders(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ProjectFolder)));
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'folders');
    });
    return unsubscribe;
  }, [profile.uid, profile.email]);

  useEffect(() => {
    if (!activeSession) {
      setMessages([]);
      return;
    }
    const q = query(
      collection(db, 'chats', activeSession.id, 'messages'),
      orderBy('createdAt', 'asc')
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setMessages(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ChatMessage)));
    });
    return unsubscribe;
  }, [activeSession]);

  const handleNewChat = async () => {
    const sessionData = {
      uid: profile.uid,
      title: 'New Research Session',
      createdAt: serverTimestamp(),
      isTemporary
    };
    if (isTemporary) {
      setActiveSession({ id: 'temp-' + Date.now(), ...sessionData } as ChatSession);
      setMessages([]);
    } else {
      const docRef = await addDoc(collection(db, 'chats'), sessionData);
      setActiveSession({ id: docRef.id, ...sessionData } as ChatSession);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    let currentSession = activeSession;
    if (!currentSession) {
      const sessionData = {
        uid: profile.uid,
        title: input.slice(0, 30) + '...',
        createdAt: serverTimestamp(),
        isTemporary
      };
      if (isTemporary) {
        currentSession = { id: 'temp-' + Date.now(), ...sessionData } as ChatSession;
        setActiveSession(currentSession);
      } else {
        const docRef = await addDoc(collection(db, 'chats'), sessionData);
        currentSession = { id: docRef.id, ...sessionData } as ChatSession;
        setActiveSession(currentSession);
      }
    }

    const userMsg = input;
    const currentFiles = [...selectedFiles];
    setInput('');
    setSelectedFiles([]);
    
    if (!currentSession.isTemporary) {
      await addDoc(collection(db, 'chats', currentSession.id, 'messages'), {
        sessionId: currentSession.id,
        role: 'user',
        content: userMsg,
        type: 'text',
        attachments: currentFiles.map(f => ({ name: f.file.name, type: f.type })),
        createdAt: serverTimestamp()
      });
    } else {
      setMessages(prev => [...prev, { id: Date.now().toString(), sessionId: currentSession!.id, role: 'user', content: userMsg, type: 'text', createdAt: new Date() }]);
    }

    setIsTyping(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
      const modelName = mode === 'deep research' ? 'gemini-3.1-pro-preview' : 'gemini-3-flash-preview';
      
      const parts: any[] = [{ text: userMsg }];

      // Process attachments
      for (const f of currentFiles) {
        const base64 = await fileToBase64(f.file);
        parts.push({
          inlineData: {
            data: base64,
            mimeType: f.file.type
          }
        });
      }

      const response = await ai.models.generateContent({
        model: modelName,
        contents: [{ role: 'user', parts }],
        config: {
          systemInstruction: `You are an expert research assistant for IdeaForge. 
          Help students brainstorm, research patents, and analyze research papers. 
          Mode: ${mode}. 
          
          RESPONSE GUIDELINES:
          1. Use clear headings (##, ###) for different sections.
          2. Use bold text for key terms and technical concepts.
          3. Use bullet points for lists and numbered lists for steps.
          4. Use tables for comparisons or data summaries.
          5. Use code blocks for technical snippets or formulas.
          6. Maintain a professional, analytical, and high-tech tone.
          7. If analyzing an image/PDF/audio, provide a structured summary of the findings.
          
          You can analyze images, PDFs, and audio recordings.`
        }
      });

      const aiMsg = response.text || "I'm sorry, I couldn't process that.";
      
      if (!currentSession.isTemporary) {
        await addDoc(collection(db, 'chats', currentSession.id, 'messages'), {
          sessionId: currentSession.id,
          role: 'model',
          content: aiMsg,
          type: 'text',
          createdAt: serverTimestamp()
        });
      } else {
        setMessages(prev => [...prev, { id: (Date.now()+1).toString(), sessionId: currentSession!.id, role: 'model', content: aiMsg, type: 'text', createdAt: new Date() }]);
      }
    } catch (err) {
      console.error("AI Error:", err);
    } finally {
      setIsTyping(false);
    }
  };

  const deleteChat = async (id: string) => {
    if (id.startsWith('temp-')) {
      setActiveSession(null);
      return;
    }
    try {
      await deleteDoc(doc(db, 'chats', id));
      if (activeSession?.id === id) setActiveSession(null);
    } catch (err) {
      console.error("Delete chat error:", err);
    }
  };

  const renameChat = async (id: string) => {
    if (!editingChatTitle.trim()) return;
    try {
      await updateDoc(doc(db, 'chats', id), { title: editingChatTitle.trim() });
      setEditingChatId(null);
    } catch (err) {
      console.error("Rename chat error:", err);
    }
  };

  const clearChat = async () => {
    if (!activeSession) return;
    if (!confirm("Are you sure you want to clear all messages in this chat?")) return;
    
    try {
      const q = query(collection(db, 'messages'), where('sessionId', '==', activeSession.id));
      const snapshot = await getDocs(q);
      const deletePromises = snapshot.docs.map(d => deleteDoc(d.ref));
      await Promise.all(deletePromises);
      setMessages([]);
    } catch (err) {
      console.error("Clear chat error:", err);
    }
  };

  const createFolder = async () => {
    if (!newFolderName.trim()) return;
    try {
      await addDoc(collection(db, 'folders'), {
        uid: profile.uid,
        name: newFolderName.trim(),
        description: '',
        createdAt: serverTimestamp()
      });
      setNewFolderName('');
      setIsCreatingFolder(false);
    } catch (err) {
      console.error("Create folder error:", err);
    }
  };

  const addCollaborator = async () => {
    if (!sharingFolder || !collaboratorEmail.trim()) return;
    setIsAddingCollaborator(true);
    try {
      await updateDoc(doc(db, 'folders', sharingFolder.id), {
        collaborators: arrayUnion(collaboratorEmail.trim())
      });
      setCollaboratorEmail('');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `folders/${sharingFolder.id}`);
    } finally {
      setIsAddingCollaborator(false);
    }
  };

  const removeCollaborator = async (email: string) => {
    if (!sharingFolder) return;
    try {
      await updateDoc(doc(db, 'folders', sharingFolder.id), {
        collaborators: arrayRemove(email)
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `folders/${sharingFolder.id}`);
    }
  };

  const moveChatToFolder = async (chatId: string, folderId: string | null) => {
    try {
      await setDoc(doc(db, 'chats', chatId), { folderId }, { merge: true });
      setMovingChatId(null);
    } catch (err) {
      console.error("Move chat error:", err);
    }
  };

  const analyzeProject = async () => {
    if (!selectedFolderId) return;
    setIsAnalyzing(true);
    try {
      const folderChats = sessions.filter(s => s.folderId === selectedFolderId);
      let allMessagesContent = "";
      
      for (const chat of folderChats) {
        const msgsQuery = query(
          collection(db, 'chats', chat.id, 'messages'), 
          orderBy('createdAt', 'asc')
        );
        const msgsSnap = await getDocs(msgsQuery);
        const msgs = msgsSnap.docs.map(d => d.data() as ChatMessage);
        allMessagesContent += `\n--- Chat: ${chat.title} ---\n`;
        allMessagesContent += msgs.map(m => `${m.role.toUpperCase()}: ${m.content}`).join('\n');
      }

      if (!allMessagesContent) {
        alert("No chat content found to analyze in this project.");
        setIsAnalyzing(false);
        return;
      }

      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Analyze the following project research chats and evaluate the project based on these criteria:
        1. Technical Feasibility
        2. Originality (Novelty)
        3. Economical Affordability
        4. Service and After Purchase Handling
        5. Potential Threats
        
        Provide a percentage score (0-100) for each, a brief summary, and a list of specific suggestions or feedback to mitigate the identified 'Potential Threats'.
        
        Project Content:
        ${allMessagesContent}`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              technicalFeasibility: { type: Type.NUMBER },
              originality: { type: Type.NUMBER },
              economicalAffordability: { type: Type.NUMBER },
              serviceHandling: { type: Type.NUMBER },
              potentialThreats: { type: Type.NUMBER },
              summary: { type: Type.STRING },
              threatSuggestions: { 
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "Specific suggestions to mitigate potential threats"
              }
            },
            required: ["technicalFeasibility", "originality", "economicalAffordability", "serviceHandling", "potentialThreats", "summary", "threatSuggestions"]
          }
        }
      });

      const result = JSON.parse(response.text);
      
      await setDoc(doc(db, 'folders', selectedFolderId), {
        lastAnalysis: {
          ...result,
          analyzedAt: serverTimestamp()
        }
      }, { merge: true });

    } catch (err) {
      console.error("Analysis error:", err);
      alert("Failed to analyze project. Please try again.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const filteredSessions = sessions.filter(s => {
    // Folder filter
    if (selectedFolderId && s.folderId !== selectedFolderId) return false;
    
    // Search filter
    if (searchQuery.trim() && !s.title.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    
    // Date filter
    if (filterType !== 'all') {
      const now = new Date();
      const chatDate = s.createdAt?.toDate ? s.createdAt.toDate() : new Date();
      if (filterType === 'today') {
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        if (chatDate < today) return false;
      } else if (filterType === 'week') {
        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        if (chatDate < weekAgo) return false;
      }
    }
    
    return true;
  });

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex-1 flex overflow-hidden"
    >
      {/* Sessions Sidebar */}
      <div className={cn("w-80 border-r flex flex-col", isDarkMode ? "bg-zinc-950/50 border-zinc-800" : "bg-zinc-50 border-zinc-200")}>
        <div className="p-4 space-y-4">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-lg font-bold tracking-tight">Research</h2>
            <Button onClick={handleNewChat} className="p-2 h-auto rounded-full">
              <Plus className="w-4 h-4" />
            </Button>
          </div>

          {/* Search and Filter */}
          <div className="space-y-2">
            <div className="relative group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-500" />
              <input 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search chats..."
                className={cn(
                  "w-full pl-9 pr-10 py-2 rounded-xl text-xs focus:outline-none focus:ring-2 transition-all",
                  isDarkMode ? "bg-zinc-900 border-zinc-800 text-white focus:ring-white/10" : "bg-white border-zinc-200 text-black focus:ring-black/5"
                )}
              />
              {searchQuery && (
                <button 
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-zinc-500 hover:text-white transition-colors"
                >
                  <Plus className="w-3 h-3 rotate-45" />
                </button>
              )}
            </div>
            <div className="flex gap-1 p-1 bg-zinc-900/50 rounded-lg border border-zinc-800/50">
              {(['all', 'today', 'week'] as const).map((t) => (
                <div key={t} className="flex-1 relative group/filter">
                  <button
                    onClick={() => setFilterType(t)}
                    className={cn(
                      "w-full py-1 text-[9px] font-bold uppercase tracking-wider rounded transition-all",
                      filterType === t ? "bg-zinc-800 text-white" : "text-zinc-500 hover:text-zinc-400"
                    )}
                  >
                    {t}
                  </button>
                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-zinc-800 text-[8px] text-white rounded opacity-0 invisible group-hover/filter:opacity-100 group-hover/filter:visible transition-all whitespace-nowrap z-50">
                    Filter by {t}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Projects Section */}
          <div className="space-y-2">
            <div className="flex items-center justify-between px-2">
              <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Projects</span>
              <button 
                onClick={() => setIsCreatingFolder(true)}
                className="text-zinc-500 hover:text-white transition-colors"
              >
                <FolderPlus className="w-3.5 h-3.5" />
              </button>
            </div>
            
            {isCreatingFolder && (
              <div className="px-2 pb-2">
                <input 
                  autoFocus
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && createFolder()}
                  onBlur={() => !newFolderName && setIsCreatingFolder(false)}
                  placeholder="Project name..."
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-zinc-600"
                />
              </div>
            )}

            <div className="space-y-1 max-h-40 overflow-y-auto pr-1 no-scrollbar">
              <button 
                onClick={() => setSelectedFolderId(null)}
                className={cn(
                  "w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs transition-all",
                  selectedFolderId === null ? "bg-zinc-900 text-white" : "text-zinc-500 hover:bg-zinc-900/50"
                )}
              >
                <Layout className="w-3.5 h-3.5" /> All Chats
              </button>
              {folders.map(f => (
                <div key={f.id} className="group relative">
                  <button 
                    onClick={() => setSelectedFolderId(f.id)}
                    className={cn(
                      "w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs transition-all pr-10",
                      selectedFolderId === f.id ? "bg-zinc-900 text-white" : "text-zinc-500 hover:bg-zinc-900/50"
                    )}
                  >
                    <Folder className="w-3.5 h-3.5 shrink-0" /> 
                    <span className="truncate">{f.name}</span>
                    {f.collaborators && f.collaborators.length > 0 && (
                      <Users className="w-2.5 h-2.5 text-zinc-600" />
                    )}
                  </button>
                  {f.uid === profile.uid && (
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        setSharingFolder(f);
                        setIsSharingFolder(true);
                      }}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-zinc-600 hover:text-white opacity-0 group-hover:opacity-100 transition-all"
                      title="Manage collaborators"
                    >
                      <Users className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between px-2 pt-2 border-t border-zinc-800/50">
            <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
              {selectedFolderId ? folders.find(f => f.id === selectedFolderId)?.name : 'Recent Sessions'}
            </span>
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-zinc-600">Temp</span>
              <button 
                onClick={() => setIsTemporary(!isTemporary)}
                className={cn("w-8 h-4 rounded-full transition-all relative", isTemporary ? "bg-white" : "bg-zinc-800")}
              >
                <div className={cn("absolute top-0.5 w-3 h-3 rounded-full transition-all", isTemporary ? "right-0.5 bg-black" : "left-0.5 bg-zinc-500")} />
              </button>
            </div>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-2 pb-4 space-y-1 scrollbar-thin scrollbar-thumb-zinc-800">
          {filteredSessions.length === 0 ? (
            <div className="text-center py-10">
              <p className="text-[10px] text-zinc-600 italic">No sessions found</p>
            </div>
          ) : filteredSessions.map(s => (
            <div key={s.id} className="group relative">
              {editingChatId === s.id ? (
                <div className="px-2 py-2">
                  <input 
                    autoFocus
                    value={editingChatTitle}
                    onChange={(e) => setEditingChatTitle(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && renameChat(s.id)}
                    onBlur={() => setEditingChatId(null)}
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-zinc-600"
                  />
                </div>
              ) : (
                <button
                  onClick={() => setActiveSession(s)}
                  className={cn(
                    "w-full text-left px-4 py-3 rounded-xl text-sm transition-all truncate pr-20",
                    activeSession?.id === s.id 
                      ? (isDarkMode ? "bg-zinc-900 text-white shadow-lg shadow-black/20" : "bg-white shadow-sm text-black")
                      : (isDarkMode ? "text-zinc-500 hover:bg-zinc-900/50" : "text-zinc-500 hover:bg-white")
                  )}
                >
                  <div className="flex items-center gap-2">
                    <MessageSquare className={cn("w-3.5 h-3.5 shrink-0", activeSession?.id === s.id ? "text-white" : "text-zinc-600")} />
                    <span className="truncate">{s.title}</span>
                  </div>
                  <div className="text-[9px] text-zinc-600 mt-1">
                    {s.createdAt?.toDate ? format(s.createdAt.toDate(), 'MMM d, HH:mm') : 'Just now'}
                  </div>
                </button>
              )}
              <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all">
                <button 
                  onClick={() => {
                    setEditingChatId(s.id);
                    setEditingChatTitle(s.title);
                  }}
                  className="p-1.5 text-zinc-600 hover:text-white transition-all"
                  title="Rename chat"
                >
                  <Plus className="w-3.5 h-3.5 rotate-45" />
                </button>
                <div className="relative">
                  <button 
                    onClick={() => setMovingChatId(movingChatId === s.id ? null : s.id)}
                    className="p-1.5 text-zinc-600 hover:text-white transition-all"
                    title="Move to project"
                  >
                    <FolderInput className="w-3.5 h-3.5" />
                  </button>
                  
                  {movingChatId === s.id && (
                    <div className="absolute right-0 top-full mt-1 w-40 bg-zinc-900 border border-zinc-800 rounded-xl shadow-2xl z-50 py-1">
                      <button 
                        onClick={() => moveChatToFolder(s.id, null)}
                        className="w-full text-left px-3 py-2 text-[10px] text-zinc-400 hover:bg-zinc-800 hover:text-white"
                      >
                        No Project
                      </button>
                      {folders.map(f => (
                        <button 
                          key={f.id}
                          onClick={() => moveChatToFolder(s.id, f.id)}
                          className="w-full text-left px-3 py-2 text-[10px] text-zinc-400 hover:bg-zinc-800 hover:text-white flex items-center gap-2"
                        >
                          <Folder className="w-3 h-3" /> {f.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <button 
                  onClick={() => deleteChat(s.id)}
                  className="p-1.5 text-zinc-600 hover:text-red-400 transition-all"
                  title="Delete chat"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 flex flex-col relative">
        {/* Mode Selector & Message Search */}
        <div className="absolute top-4 left-0 right-0 z-10 flex items-center justify-center gap-4 px-6">
          <div className="flex bg-zinc-900/80 backdrop-blur border border-zinc-800 p-1 rounded-xl shadow-2xl">
            {(['standard', 'think long', 'reasoning', 'deep research'] as AIModelMode[]).map(m => {
              const details = MODE_DETAILS[m];
              const Icon = details.icon;
              return (
                <div key={m} className="relative group">
                  <button
                    onClick={() => setMode(m)}
                    className={cn(
                      "px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all flex items-center gap-2",
                      mode === m ? "bg-white text-black" : "text-zinc-500 hover:text-zinc-300"
                    )}
                  >
                    <Icon className="w-3 h-3" />
                    <span className="hidden sm:inline">{m}</span>
                  </button>
                  
                  {/* Tooltip */}
                  <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 w-48 p-3 bg-zinc-900 border border-zinc-800 rounded-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50 pointer-events-none shadow-2xl">
                    <div className="text-[10px] font-bold text-white uppercase tracking-wider mb-1 flex items-center gap-2">
                      <Icon className="w-3 h-3 text-zinc-400" />
                      {details.title}
                    </div>
                    <p className="text-[9px] text-zinc-500 leading-relaxed">
                      {details.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {activeSession && (
            <div className="flex items-center gap-2">
              <AnimatePresence>
                {isMessageSearchOpen && (
                  <motion.div 
                    initial={{ width: 0, opacity: 0 }}
                    animate={{ width: 200, opacity: 1 }}
                    exit={{ width: 0, opacity: 0 }}
                    className="relative"
                  >
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3 h-3 text-zinc-500" />
                    <input 
                      autoFocus
                      value={messageSearchQuery}
                      onChange={(e) => setMessageSearchQuery(e.target.value)}
                      placeholder="Find in chat..."
                      className="w-full pl-8 pr-8 py-1.5 bg-zinc-900/80 backdrop-blur border border-zinc-800 rounded-lg text-[10px] text-white focus:outline-none focus:ring-1 focus:ring-white/20"
                    />
                    {messageSearchQuery && (
                      <button 
                        onClick={() => setMessageSearchQuery('')}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-zinc-500 hover:text-white"
                      >
                        <Plus className="w-2.5 h-2.5 rotate-45" />
                      </button>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
              <button 
                onClick={() => setIsMessageSearchOpen(!isMessageSearchOpen)}
                className={cn(
                  "p-2 rounded-xl border transition-all",
                  isMessageSearchOpen ? "bg-white text-black border-white" : "bg-zinc-900/80 backdrop-blur border-zinc-800 text-zinc-500 hover:text-white"
                )}
              >
                <Search className="w-4 h-4" />
              </button>
              <button 
                onClick={clearChat}
                className="p-2 rounded-xl bg-zinc-900/80 backdrop-blur border border-zinc-800 text-zinc-500 hover:text-red-400 transition-all"
                title="Clear chat"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        <div 
          className="flex-1 overflow-y-auto p-8 pt-20 space-y-8 scroll-smooth"
          onScroll={handleScroll}
        >
          {selectedFolderId && !activeSession ? (
            <ProjectAnalysisDashboard 
              folder={folders.find(f => f.id === selectedFolderId)!}
              onAnalyze={analyzeProject}
              isAnalyzing={isAnalyzing}
              isDarkMode={isDarkMode}
            />
          ) : (
            <div className="max-w-3xl mx-auto space-y-8">
              {messages.length === 0 && !activeSession && (
                <div className="text-center py-20 space-y-6">
                  <div className="w-20 h-20 bg-zinc-900 rounded-3xl flex items-center justify-center mx-auto border border-zinc-800">
                    <BrainCircuit className="w-10 h-10 text-zinc-400" />
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold mb-2">Research Assistant</h3>
                    <p className="text-zinc-500 max-w-sm mx-auto">Brainstorm ideas, research patents, and analyze papers with IdeaForge AI.</p>
                  </div>
                  <div className="grid grid-cols-2 gap-4 max-w-md mx-auto">
                    {['Brainstorm startup ideas', 'Analyze AI patents', 'Summarize research papers', 'Technical feasibility check'].map(q => (
                      <button 
                        key={q}
                        onClick={() => setInput(q)}
                        className="p-4 bg-zinc-900/50 border border-zinc-800 rounded-xl text-xs text-zinc-400 hover:border-zinc-600 hover:text-white transition-all text-left"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {messages
                .filter(m => !messageSearchQuery || m.content.toLowerCase().includes(messageSearchQuery.toLowerCase()))
                .map((m, idx, filteredArr) => {
                const prevMessage = idx > 0 ? filteredArr[idx - 1] : null;
                const isSameSender = prevMessage?.role === m.role;
                const isLast = idx === filteredArr.length - 1;
                
                return (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    key={m.id} 
                    className={cn(
                      "flex flex-col gap-1", 
                      m.role === 'user' ? "items-end" : "items-start",
                      isSameSender ? "-mt-6" : "mt-2"
                    )}
                  >
                    {!isSameSender && (
                      <div className="flex items-center gap-2 px-2 mb-1">
                        <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-600">
                          {m.role === 'user' ? profile.name : 'IdeaForge AI'}
                        </span>
                        {m.role === 'model' && (
                          <span className="text-[8px] bg-zinc-800 text-zinc-500 px-1.5 py-0.5 rounded border border-zinc-700 font-mono">
                            {mode.toUpperCase()}
                          </span>
                        )}
                      </div>
                    )}
                    <div className={cn(
                      "max-w-[90%] p-6 rounded-3xl text-sm leading-relaxed relative group transition-all duration-500 border",
                      m.role === 'user' 
                        ? "bg-white text-black border-zinc-200 shadow-xl shadow-black/5" 
                        : (isDarkMode 
                            ? "bg-zinc-900/40 text-zinc-300 border-zinc-800/50 backdrop-blur-md hover:border-zinc-700/50 shadow-2xl shadow-black/20" 
                            : "bg-zinc-100 text-zinc-800 border-zinc-200"),
                      isSameSender && (m.role === 'user' ? "rounded-tr-lg" : "rounded-tl-lg")
                    )}>
                      {m.role === 'model' && !isSameSender && (
                        <div className="absolute -left-[1px] top-6 w-1 h-12 bg-white/10 rounded-full" />
                      )}
                      <div className="markdown-body prose prose-invert prose-zinc max-w-none">
                        <ReactMarkdown>
                          {m.content}
                        </ReactMarkdown>
                      </div>
                      {m.role === 'model' && (
                        <div className="mt-4 pt-4 border-t border-zinc-800/50 flex items-center justify-between">
                          <div className="flex gap-3">
                            <button 
                              onClick={() => {
                                navigator.clipboard.writeText(m.content);
                              }}
                              className="text-zinc-600 hover:text-white transition-colors"
                              title="Copy to clipboard"
                            >
                              <Copy className="w-3 h-3" />
                            </button>
                            <button className="text-zinc-600 hover:text-white transition-colors" title="Regenerate"><RotateCcw className="w-3 h-3" /></button>
                          </div>
                          <span className="text-[9px] font-mono text-zinc-700">SECURE_CHANNEL_STABLE</span>
                        </div>
                      )}
                    </div>
                  </motion.div>
                );
              })}
              {isTyping && (
                <div className="flex flex-col gap-2 items-start">
                  <div className="flex items-center gap-2 px-2">
                    <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-600">IdeaForge AI</span>
                    <span className="text-[8px] bg-zinc-800 text-zinc-500 px-1.5 py-0.5 rounded border border-zinc-700 font-mono animate-pulse">THINKING...</span>
                  </div>
                  <div className="bg-zinc-900/30 border border-zinc-800/50 p-6 rounded-3xl flex gap-1.5 items-center">
                    <motion.div animate={{ scale: [1, 1.2, 1], opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1.5 }} className="w-2 h-2 bg-white rounded-full shadow-[0_0_10px_rgba(255,255,255,0.5)]" />
                    <motion.div animate={{ scale: [1, 1.2, 1], opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1.5, delay: 0.2 }} className="w-2 h-2 bg-white rounded-full shadow-[0_0_10px_rgba(255,255,255,0.5)]" />
                    <motion.div animate={{ scale: [1, 1.2, 1], opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1.5, delay: 0.4 }} className="w-2 h-2 bg-white rounded-full shadow-[0_0_10px_rgba(255,255,255,0.5)]" />
                    <span className="text-[10px] text-zinc-600 font-mono ml-2">Processing research data...</span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Scroll to Bottom Button */}
        <AnimatePresence>
          {showScrollToBottom && (
            <motion.button
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              onClick={scrollToBottom}
              className="absolute bottom-32 right-8 p-3 bg-white text-black rounded-full shadow-2xl hover:bg-zinc-200 transition-all z-20 active:scale-90"
            >
              <ChevronRight className="w-5 h-5 rotate-90" />
            </motion.button>
          )}
        </AnimatePresence>

        {/* Input Area */}
        <div className="p-6 border-t border-zinc-800/50">
          {selectedFiles.length > 0 && (
            <div className="max-w-3xl mx-auto mb-4 flex flex-wrap gap-2">
              {selectedFiles.map((f, i) => (
                <div key={i} className="relative group bg-zinc-900 border border-zinc-800 p-2 rounded-xl flex items-center gap-2">
                  {f.type === 'image' ? (
                    <img src={f.preview} alt="preview" className="w-8 h-8 rounded object-cover" />
                  ) : (
                    <div className="w-8 h-8 rounded bg-zinc-800 flex items-center justify-center">
                      {f.type === 'pdf' ? <FileText className="w-4 h-4 text-red-400" /> : <Plus className="w-4 h-4 text-zinc-500" />}
                    </div>
                  )}
                  <span className="text-[10px] text-zinc-400 truncate max-w-[100px]">{f.file.name}</span>
                  <button 
                    onClick={() => removeFile(i)}
                    className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-all"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
          <form onSubmit={handleSendMessage} className="max-w-3xl mx-auto relative">
            <input 
              type="file" 
              ref={fileInputRef} 
              className="hidden" 
              multiple 
              onChange={handleFileSelect}
              accept="image/*,application/pdf"
            />
            <div className="absolute left-4 top-1/2 -translate-y-1/2 flex items-center gap-2">
              <button 
                type="button" 
                onClick={isRecording ? stopRecording : startRecording}
                className={cn("p-2 transition-colors", isRecording ? "text-red-500 animate-pulse" : "text-zinc-500 hover:text-white")}
              >
                <Mic className="w-5 h-5" />
              </button>
              <button 
                type="button" 
                onClick={() => fileInputRef.current?.click()}
                className="p-2 text-zinc-500 hover:text-white transition-colors"
              >
                <ImageIcon className="w-5 h-5" />
              </button>
              <button 
                type="button" 
                onClick={() => fileInputRef.current?.click()}
                className="p-2 text-zinc-500 hover:text-white transition-colors"
              >
                <FileText className="w-5 h-5" />
              </button>
            </div>
            <input 
              className="w-full bg-zinc-900 border border-zinc-800 rounded-2xl pl-32 pr-16 py-4 text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-white/20 transition-all"
              placeholder="Ask anything about your project..."
              value={input}
              onChange={e => setInput(e.target.value)}
            />
            <button 
              type="submit"
              className="absolute right-4 top-1/2 -translate-y-1/2 p-2 bg-white text-black rounded-xl hover:bg-zinc-200 transition-all active:scale-95"
            >
              <Send className="w-5 h-5" />
            </button>
          </form>
          <div className="text-center mt-4 flex items-center justify-center gap-6">
            <span className="text-[10px] text-zinc-600 uppercase tracking-widest font-bold flex items-center gap-1"><Terminal className="w-3 h-3" /> Plugins: Enabled</span>
            <span className="text-[10px] text-zinc-600 uppercase tracking-widest font-bold flex items-center gap-1"><Globe className="w-3 h-3" /> Web Research: Active</span>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {isSharingFolder && sharingFolder && (
          <CollaboratorModal 
            folder={sharingFolder}
            onClose={() => {
              setIsSharingFolder(false);
              setSharingFolder(null);
            }}
            onAdd={addCollaborator}
            onRemove={removeCollaborator}
            isAdding={isAddingCollaborator}
            email={collaboratorEmail}
            setEmail={setCollaboratorEmail}
            isDarkMode={isDarkMode}
          />
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function Build({ isDarkMode }: { isDarkMode: boolean }) {
  const tools = [
    { name: 'Vercel', icon: Globe, url: 'https://vercel.com' },
    { name: 'Google Colab', icon: Terminal, url: 'https://colab.research.google.com' },
    { name: 'ChatGPT', icon: Sparkles, url: 'https://chat.openai.com' },
    { name: 'Claude', icon: BrainCircuit, url: 'https://claude.ai' },
    { name: 'Gemini', icon: Cpu, url: 'https://gemini.google.com' },
    { name: 'Google AI Studio', icon: Code2, url: 'https://aistudio.google.com' },
    { name: 'PyTorch', icon: Microscope, url: 'https://pytorch.org' },
  ];

  const [activeUrl, setActiveUrl] = useState<string | null>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const handleReload = () => {
    if (iframeRef.current && activeUrl) {
      iframeRef.current.src = activeUrl;
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex-1 flex flex-col overflow-hidden"
    >
      <div className="p-8 border-b border-zinc-800/50 flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Build Platform</h2>
          <p className="text-zinc-500">Access your favorite development tools within IdeaForge.</p>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-2 max-w-2xl no-scrollbar">
          {tools.map(tool => (
            <button
              key={tool.name}
              onClick={() => setActiveUrl(tool.url)}
              className={cn(
                "px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all border shrink-0",
                activeUrl === tool.url 
                  ? "bg-white text-black border-white" 
                  : "bg-zinc-900 text-zinc-500 border-zinc-800 hover:border-zinc-600 hover:text-white"
              )}
            >
              {tool.name}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 bg-zinc-950 relative flex flex-col">
        {activeUrl ? (
          <>
            <div className="bg-zinc-900/50 backdrop-blur-md border-b border-zinc-800 p-2 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <Button variant="ghost" className="p-2 h-auto" onClick={() => setActiveUrl(null)}>
                  <ArrowLeft className="w-4 h-4" />
                </Button>
                <div className="px-3 py-1.5 bg-zinc-950 rounded-lg border border-zinc-800 flex items-center gap-2 max-w-md overflow-hidden">
                  <Globe className="w-3 h-3 text-zinc-500 shrink-0" />
                  <span className="text-xs text-zinc-400 truncate">{activeUrl}</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button 
                  variant="ghost" 
                  className="p-2 h-auto text-zinc-400 hover:text-white"
                  onClick={handleReload}
                >
                  <RotateCcw className="w-4 h-4" />
                </Button>
                <Button 
                  variant="secondary" 
                  className="text-[10px] py-1.5 h-auto flex items-center gap-2"
                  onClick={() => window.open(activeUrl, '_blank')}
                >
                  <ExternalLink className="w-3 h-3" /> Open Externally
                </Button>
              </div>
            </div>
            <div className="flex-1 relative">
              <iframe 
                ref={iframeRef}
                src={activeUrl} 
                className="w-full h-full border-none bg-white" 
                title="External Tool"
                allow="camera; microphone; geolocation; clipboard-read; clipboard-write; fullscreen"
              />
              <div className="absolute bottom-4 right-4 pointer-events-none">
                <div className="bg-zinc-900/80 backdrop-blur-md border border-zinc-800 p-3 rounded-xl text-[10px] text-zinc-500 max-w-[200px] pointer-events-auto">
                  If the tool blocks embedding, use the "Open Externally" button above.
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center space-y-6 max-w-md">
              <div className="w-24 h-24 bg-zinc-900 rounded-[2.5rem] flex items-center justify-center mx-auto border border-zinc-800">
                <Terminal className="w-12 h-12 text-zinc-500" />
              </div>
              <div>
                <h3 className="text-2xl font-bold mb-2">Select a Tool</h3>
                <p className="text-zinc-500">Launch a third-party application to start building your software idea.</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {tools.map(tool => (
                  <button 
                    key={tool.name}
                    onClick={() => setActiveUrl(tool.url)}
                    className="p-4 bg-zinc-900/50 border border-zinc-800 rounded-2xl hover:border-zinc-600 transition-all flex items-center gap-3"
                  >
                    <tool.icon className="w-5 h-5 text-zinc-400" />
                    <span className="text-sm font-medium">{tool.name}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}

function SettingsPage({ profile, setProfile, isDarkMode }: { profile: UserProfile, setProfile: (p: UserProfile) => void, isDarkMode: boolean }) {
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({
    name: profile.name,
    contactNo: profile.contactNo,
    fieldOfInterest: profile.fieldOfInterest,
    gitProfile: profile.gitProfile || '',
    linkedInProfile: profile.linkedInProfile || '',
    previousProjects: profile.previousProjects || ''
  });
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    setIsSaving(true);
    const updatedProfile: UserProfile = {
      ...profile,
      ...editData
    };
    try {
      await setDoc(doc(db, 'users', profile.uid), updatedProfile);
      setProfile(updatedProfile);
      setIsEditing(false);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${profile.uid}`);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex-1 overflow-y-auto p-8"
    >
      <div className="max-w-2xl mx-auto space-y-12">
        <header className="flex justify-between items-end">
          <div>
            <h2 className="text-4xl font-bold tracking-tight mb-2">Settings</h2>
            <p className="text-zinc-500">Manage your profile and application preferences.</p>
          </div>
          {!isEditing ? (
            <Button variant="secondary" onClick={() => setIsEditing(true)}>
              Edit Profile
            </Button>
          ) : (
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => setIsEditing(false)}>Cancel</Button>
              <Button onClick={handleSave} disabled={isSaving}>
                {isSaving ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          )}
        </header>

        <section className="space-y-6">
          <h3 className="text-sm font-bold text-zinc-500 uppercase tracking-widest">User Profile</h3>
          <div className={cn("p-6 rounded-2xl border space-y-6", isDarkMode ? "bg-zinc-900/50 border-zinc-800" : "bg-white border-zinc-200")}>
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-zinc-800 flex items-center justify-center">
                <UserIcon className="w-8 h-8 text-zinc-500" />
              </div>
              <div className="flex-1">
                {isEditing ? (
                  <div className="space-y-2">
                    <label className="text-[10px] text-zinc-500 uppercase font-bold">Full Name</label>
                    <Input 
                      value={editData.name} 
                      onChange={e => setEditData({...editData, name: e.target.value})}
                      className={isDarkMode ? "" : "bg-zinc-50 border-zinc-200 text-black"}
                    />
                  </div>
                ) : (
                  <>
                    <h4 className="text-xl font-bold">{profile.name}</h4>
                    <p className="text-zinc-500">{profile.userId}</p>
                  </>
                )}
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-1">
                <p className="text-xs text-zinc-500 uppercase font-bold">Email</p>
                <p className="text-sm opacity-60">{profile.email}</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-zinc-500 uppercase font-bold">Contact</p>
                {isEditing ? (
                  <Input 
                    value={editData.contactNo} 
                    onChange={e => setEditData({...editData, contactNo: e.target.value})}
                    className={isDarkMode ? "" : "bg-zinc-50 border-zinc-200 text-black"}
                  />
                ) : (
                  <p className="text-sm">{profile.contactNo}</p>
                )}
              </div>
              <div className="space-y-1">
                <p className="text-xs text-zinc-500 uppercase font-bold">Interest</p>
                {isEditing ? (
                  <Input 
                    value={editData.fieldOfInterest} 
                    onChange={e => setEditData({...editData, fieldOfInterest: e.target.value})}
                    className={isDarkMode ? "" : "bg-zinc-50 border-zinc-200 text-black"}
                  />
                ) : (
                  <p className="text-sm">{profile.fieldOfInterest}</p>
                )}
              </div>
              <div className="space-y-1">
                <p className="text-xs text-zinc-500 uppercase font-bold">Joined</p>
                <p className="text-sm">{profile.createdAt?.toDate ? format(profile.createdAt.toDate(), 'MMM d, yyyy') : 'Recently'}</p>
              </div>
            </div>

            {isEditing && (
              <div className="space-y-2">
                <p className="text-xs text-zinc-500 uppercase font-bold">Previous Projects</p>
                <textarea 
                  className={cn(
                    "w-full border rounded-lg px-4 py-2 text-sm placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-white/20 h-24 transition-all",
                    isDarkMode ? "bg-zinc-900 border-zinc-800 text-white" : "bg-zinc-50 border-zinc-200 text-black"
                  )}
                  value={editData.previousProjects}
                  onChange={e => setEditData({...editData, previousProjects: e.target.value})}
                />
              </div>
            )}
          </div>
        </section>

        <section className="space-y-6">
          <h3 className="text-sm font-bold text-zinc-500 uppercase tracking-widest">Social Links</h3>
          {isEditing ? (
            <div className="grid grid-cols-1 gap-4">
              <div className="space-y-2">
                <label className="text-xs text-zinc-500 uppercase font-bold">GitHub Profile</label>
                <Input 
                  value={editData.gitProfile} 
                  onChange={e => setEditData({...editData, gitProfile: e.target.value})}
                  placeholder="https://github.com/..."
                  className={isDarkMode ? "" : "bg-zinc-50 border-zinc-200 text-black"}
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs text-zinc-500 uppercase font-bold">LinkedIn Profile</label>
                <Input 
                  value={editData.linkedInProfile} 
                  onChange={e => setEditData({...editData, linkedInProfile: e.target.value})}
                  placeholder="https://linkedin.com/in/..."
                  className={isDarkMode ? "" : "bg-zinc-50 border-zinc-200 text-black"}
                />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4">
              <a href={profile.gitProfile} target="_blank" rel="noreferrer" className={cn("p-4 rounded-xl border flex items-center gap-3 transition-all", isDarkMode ? "bg-zinc-900/50 border-zinc-800 hover:border-zinc-600" : "bg-white border-zinc-200 hover:border-zinc-300")}>
                <Github className="w-5 h-5" />
                <span className="text-sm font-medium">GitHub Profile</span>
                <ExternalLink className="w-3 h-3 ml-auto opacity-30" />
              </a>
              <a href={profile.linkedInProfile} target="_blank" rel="noreferrer" className={cn("p-4 rounded-xl border flex items-center gap-3 transition-all", isDarkMode ? "bg-zinc-900/50 border-zinc-800 hover:border-zinc-600" : "bg-white border-zinc-200 hover:border-zinc-300")}>
                <Linkedin className="w-5 h-5" />
                <span className="text-sm font-medium">LinkedIn Profile</span>
                <ExternalLink className="w-3 h-3 ml-auto opacity-30" />
              </a>
            </div>
          )}
        </section>

        <section className="space-y-6">
          <h3 className="text-sm font-bold text-zinc-500 uppercase tracking-widest">Danger Zone</h3>
          <Button variant="danger" className="w-full">
            Delete Account Data
          </Button>
        </section>
      </div>
    </motion.div>
  );
}
