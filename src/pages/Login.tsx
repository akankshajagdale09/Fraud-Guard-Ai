import React from 'react';
import { useAuth } from '../components/AuthProvider';
import { Button } from '../components/ui/button';
import { ShieldCheck, Lock } from 'lucide-react';
import { motion } from 'motion/react';

export default function Login() {
  const { login } = useAuth();

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-white rounded-3xl p-10 shadow-xl shadow-indigo-100 border border-[#E2E8F0]"
      >
        <div className="flex flex-col items-center text-center mb-10">
          <div className="w-16 h-16 bg-indigo-600 rounded-2xl flex items-center justify-center text-white mb-6 shadow-lg shadow-indigo-200">
            <ShieldCheck size={36} />
          </div>
          <h1 className="text-3xl font-bold text-indigo-950 mb-2">FraudGuard AI</h1>
          <p className="text-slate-500">Advanced Financial Surveillance System</p>
        </div>

        <div className="space-y-6">
          <div className="bg-slate-50 p-6 rounded-2xl border border-dashed border-slate-200">
            <div className="flex items-center gap-3 text-indigo-600 font-semibold mb-2">
              <Lock size={18} />
              <span>Secure Access Required</span>
            </div>
            <p className="text-sm text-slate-500 leading-relaxed">
              Login with your corporate Google account to access the fraud detection dashboard and analytics.
            </p>
          </div>

          <Button 
            onClick={login}
            className="w-full h-14 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-lg font-semibold shadow-md transition-all active:scale-[0.98]"
          >
            Sign in with Google
          </Button>

          <p className="text-center text-xs text-slate-400">
            By signing in, you agree to our Security Policies and Data Privacy terms.
          </p>
        </div>
      </motion.div>
    </div>
  );
}
