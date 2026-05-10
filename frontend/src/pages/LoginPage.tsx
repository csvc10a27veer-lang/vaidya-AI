import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/use-toast";
import { Activity, Loader2, Lock, User, Heart, Shield, Eye, EyeOff, Stethoscope, Brain, MapPin, Biohazard } from "lucide-react";
import { motion, useScroll, useTransform } from "framer-motion";
import api from '../services/api';
import medicalBg from '@/assets/medical-bg.jpg';

const DNAAnimation = () => {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      <svg width="100%" height="100%" viewBox="0 0 800 1200" preserveAspectRatio="xMidYMid slice" className="opacity-50">
        <defs>
          <linearGradient id="dna-gradient-1" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="hsl(168, 80%, 45%)" />
            <stop offset="100%" stopColor="hsl(174, 60%, 35%)" />
          </linearGradient>
          <linearGradient id="dna-gradient-2" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="hsl(12, 80%, 62%)" />
            <stop offset="100%" stopColor="hsl(350, 70%, 50%)" />
          </linearGradient>
          <filter id="dna-glow">
            <feGaussianBlur stdDeviation="3" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        {[...Array(35)].map((_, i) => {
          const y = i * 35;
          const delay = i * 0.15;
          const duration = 6;
          
          return (
            <motion.g key={i} filter="url(#dna-glow)">
              {/* Connection line */}
              <motion.line
                y1={y}
                y2={y}
                stroke="white"
                strokeWidth="1.5"
                className="opacity-20"
                animate={{
                  x1: [400 + Math.sin(delay) * 140, 400 + Math.sin(delay + Math.PI) * 140, 400 + Math.sin(delay) * 140],
                  x2: [400 + Math.sin(delay + Math.PI) * 140, 400 + Math.sin(delay) * 140, 400 + Math.sin(delay + Math.PI) * 140],
                  opacity: [0.1, 0.3, 0.1]
                }}
                transition={{ duration, repeat: Infinity, ease: "easeInOut" }}
              />
              
              {/* Node 1 */}
              <motion.circle
                cy={y}
                r="6"
                fill="url(#dna-gradient-1)"
                animate={{
                  cx: [400 + Math.sin(delay) * 140, 400 + Math.sin(delay + Math.PI) * 140, 400 + Math.sin(delay) * 140],
                  scale: [1.1, 0.7, 1.1],
                  opacity: [1, 0.4, 1]
                }}
                transition={{ duration, repeat: Infinity, ease: "easeInOut" }}
              />
              
              {/* Node 2 */}
              <motion.circle
                cy={y}
                r="6"
                fill="url(#dna-gradient-2)"
                animate={{
                  cx: [400 + Math.sin(delay + Math.PI) * 140, 400 + Math.sin(delay) * 140, 400 + Math.sin(delay + Math.PI) * 140],
                  scale: [0.7, 1.1, 0.7],
                  opacity: [0.4, 1, 0.4]
                }}
                transition={{ duration, repeat: Infinity, ease: "easeInOut" }}
              />
            </motion.g>
          );
        })}
      </svg>
    </div>
  );
};

const VirusAnimation = () => {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {[...Array(10)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute"
          initial={{ 
            x: Math.random() * 100 + "%", 
            y: Math.random() * 100 + "%",
            scale: 0.4 + Math.random() * 0.8,
            opacity: 0.2 + Math.random() * 0.3
          }}
          animate={{
            x: [
              Math.random() * 100 + "%",
              Math.random() * 100 + "%",
              Math.random() * 100 + "%"
            ],
            y: [
              Math.random() * 100 + "%",
              Math.random() * 100 + "%",
              Math.random() * 100 + "%"
            ],
            rotate: [0, 360],
            filter: ["blur(1px)", "blur(4px)", "blur(1px)"]
          }}
          transition={{
            duration: 30 + Math.random() * 40,
            repeat: Infinity,
            ease: "linear"
          }}
        >
          <svg width="180" height="180" viewBox="0 0 100 100">
            <defs>
              <radialGradient id={`virus-grad-${i}`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="hsl(168, 70%, 55%)" />
                <stop offset="100%" stopColor="hsl(170, 80%, 25%)" />
              </radialGradient>
            </defs>
            <motion.circle 
              cx="50" cy="50" r="28" 
              fill={`url(#virus-grad-${i})`}
              animate={{ scale: [1, 1.15, 1] }}
              transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
            />
            {[...Array(14)].map((_, j) => (
              <motion.g key={j} transform={`rotate(${j * (360/14)} 50 50)`}>
                <motion.rect 
                  x="48" y="12" width="4" height="18" 
                  fill="hsl(168, 70%, 50%)" 
                  rx="2"
                  animate={{ y: [12, 8, 12] }}
                  transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut", delay: j * 0.15 }}
                />
                <motion.circle 
                  cx="50" cy="8" r="4" 
                  fill="hsl(12, 80%, 65%)"
                  animate={{ cy: [8, 4, 8] }}
                  transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut", delay: j * 0.15 }}
                />
              </motion.g>
            ))}
          </svg>
        </motion.div>
      ))}
    </div>
  );
};

const MicroscopicParticles = () => {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {[...Array(50)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute w-1.5 h-1.5 bg-white rounded-full opacity-20"
          initial={{ 
            x: Math.random() * 100 + "%", 
            y: Math.random() * 100 + "%",
          }}
          animate={{
            y: ["-10%", "110%"],
            x: (Math.random() * 100) + (Math.sin(i) * 8) + "%",
            opacity: [0, 0.4, 0]
          }}
          transition={{
            duration: 12 + Math.random() * 25,
            repeat: Infinity,
            ease: "linear",
            delay: Math.random() * 25
          }}
        />
      ))}
    </div>
  );
};

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const params = new URLSearchParams();
      params.append('username', username);
      params.append('password', password);

      const response = await api.post('/token', params, {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
      });

      localStorage.setItem('token', response.data.access_token);
      toast({
        title: "Login successful",
        description: "Welcome back to VaidyaAI!",
      });
      navigate('/');
    } catch (err: any) {
      toast({
        variant: "destructive",
        title: "Connection error",
        description: "Could not connect to the server. Please try again later.",
      });
    } finally {
      setLoading(false);
    }
  };

  const features = [
    { icon: Stethoscope, title: "Multi-organ Diagnostics", text: "AI-powered analysis for skin, eye, oral, bone & lung conditions" },
    { icon: Shield, title: "Risk Prediction", text: "Early detection for diabetes, hypertension & anemia" },
    { icon: Heart, title: "Wellness Dashboard", text: "Growth tracking, vitals monitoring & activity logging" },
    { icon: Brain, title: "AROMI AI Coach", text: "Personalized health guidance powered by advanced AI" },
    { icon: MapPin, title: "Nearby Hospitals", text: "Find healthcare facilities and specialists near you" },
  ];

  return (
    <div className="min-h-screen relative flex">
      {/* Full-page background image */}
      <img
        src={medicalBg}
        alt="Medical stethoscope on ECG background"
        className="absolute inset-0 w-full h-full object-cover"
        width={1920}
        height={1080}
      />
      <div className="absolute inset-0 bg-gradient-to-r from-[hsla(170,60%,5%,0.92)] via-[hsla(170,50%,8%,0.88)] to-[hsla(170,40%,10%,0.75)]" />

      {/* Dynamic Animations */}
      <MicroscopicParticles />
      <DNAAnimation />
      <VirusAnimation />

      {/* Left Panel – Login Form */}
      <div className="relative z-10 w-full lg:w-[45%] flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-md space-y-7">
          {/* Logo */}
          <div className="flex items-center gap-3 mb-2 animate-in slide-in-from-left duration-700">
            <div className="w-14 h-14 rounded-2xl bg-white flex items-center justify-center shadow-2xl shadow-primary/20 border border-primary/10 relative overflow-hidden group">
              <div className="absolute inset-0 bg-primary/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
              <img 
                src="/logo.png" 
                alt="VaidyaAI Logo" 
                className="w-full h-full object-contain relative z-10 p-1"
                onError={(e) => {
                  e.currentTarget.src = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyNCIgaGVpZ2h0PSIyNCIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyIiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiPjxwb2x5bGluZSBwb2ludHM9IjIyIDEyIDE4IDEyIDE1IDIxIDkgMyA2IDEyIDIgMTIiPjwvcG9seWxpbmU+PC9zdmc+';
                  e.currentTarget.className = 'w-8 h-8 text-primary relative z-10';
                }}
              />
            </div>
            <div>
              <span className="text-4xl font-black text-white block tracking-tighter" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
                VaidyaAI
              </span>
              <span className="text-[11px] uppercase tracking-[0.25em] text-emerald-400 font-extrabold">Health Intelligence</span>
            </div>
          </div>

          <div className="space-y-1">
            <h2 className="text-3xl font-bold text-primary-foreground" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
              Welcome back
            </h2>
            <p className="text-primary-foreground/60 text-sm">Sign in to your personal Health OS</p>
          </div>

          <Card className="border-0 shadow-2xl" style={{ background: 'hsla(0,0%,100%,0.08)', backdropFilter: 'blur(24px)', border: '1px solid hsla(168,40%,60%,0.15)' }}>
            <form onSubmit={handleLogin}>
              <CardContent className="space-y-5 pt-6">
                <div className="space-y-2">
                  <Label htmlFor="username" className="text-primary-foreground/80 font-medium text-sm">Username</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-primary-foreground/40" />
                    <Input
                      id="username"
                      placeholder="Enter your username"
                      className="pl-10 h-12 border-primary-foreground/10 text-primary-foreground placeholder:text-primary-foreground/30 focus:ring-2 focus:ring-primary/50"
                      style={{ background: 'hsla(0,0%,100%,0.06)' }}
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password" className="text-primary-foreground/80 font-medium text-sm">Password</Label>
                    <Link
                      to="/forgot-password"
                      className="text-xs font-medium text-accent hover:text-primary-foreground transition-colors"
                    >
                      Forgot password?
                    </Link>
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-primary-foreground/40" />
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter your password"
                      className="pl-10 pr-10 h-12 border-primary-foreground/10 text-primary-foreground placeholder:text-primary-foreground/30 focus:ring-2 focus:ring-primary/50"
                      style={{ background: 'hsla(0,0%,100%,0.06)' }}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-primary-foreground/40 hover:text-primary-foreground transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </CardContent>

              <CardFooter className="flex flex-col gap-4 pb-6">
                <Button
                  type="submit"
                  className="w-full h-12 text-base font-semibold gradient-medical-btn text-primary-foreground hover:opacity-90 transition-all duration-200 pulse-glow"
                  disabled={loading}
                >
                  {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Sign In"}
                </Button>

                <p className="text-sm text-center text-primary-foreground/50">
                  Don't have an account?{" "}
                  <Link to="/signup" className="font-semibold text-accent hover:text-primary-foreground transition-colors">
                    Sign up
                  </Link>
                </p>
              </CardFooter>
            </form>
          </Card>

          <p className="text-xs text-primary-foreground/30 text-center">© 2026 VaidyaAI. All rights reserved.</p>
        </div>
      </div>

      {/* Right Panel – Description */}
      <div className="relative z-10 hidden lg:flex lg:w-[55%] items-center justify-center p-12">
        <div className="max-w-lg space-y-10">
          <div className="space-y-4">
            <h1 className="text-5xl font-bold text-primary-foreground leading-tight" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
              Your Personal<br />
              <span className="text-gradient-medical">Health Operating System</span>
            </h1>
            <p className="text-lg text-primary-foreground/65 leading-relaxed">
              Track your health, analyze clinical scans, and get personalized guidance with AROMI — your AI-powered health coach built for the future of medicine.
            </p>
          </div>

          <div className="space-y-4">
            {features.map((f, i) => (
              <div
                key={i}
                className="flex items-start gap-4 p-4 rounded-xl transition-all duration-300 hover:scale-[1.02]"
                style={{ background: 'hsla(0,0%,100%,0.05)', border: '1px solid hsla(168,40%,60%,0.1)' }}
              >
                <div className="w-10 h-10 rounded-xl gradient-medical-btn flex items-center justify-center shrink-0">
                  <f.icon className="w-5 h-5 text-primary-foreground" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-primary-foreground">{f.title}</h3>
                  <p className="text-xs text-primary-foreground/55 mt-0.5">{f.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
