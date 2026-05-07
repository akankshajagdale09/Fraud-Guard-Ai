import { AuthProvider, useAuth } from './components/AuthProvider';
import { Layout } from './components/Layout';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import React, { useState } from 'react';
import { TransactionsList } from './pages/TransactionsList';
import { AlertsPage } from './pages/Alerts';

function AppContent() {
  const { user, loading } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');

  if (loading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-white">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-indigo-900 font-medium font-mono animate-pulse">INIT_FRAUD_SHIELD...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Login />;
  }

  return (
    <Layout activeTab={activeTab} setActiveTab={setActiveTab}>
      {activeTab === 'dashboard' && <Dashboard />}
      {activeTab === 'transactions' && <TransactionsList />}
      {activeTab === 'alerts' && <AlertsPage />}
      {activeTab === 'analytics' && (
        <div className="flex items-center justify-center h-full">
          <div className="text-center space-y-4">
            <h2 className="text-2xl font-bold">Deep AI Analytics</h2>
            <p className="text-slate-500">Advanced pattern recognition and prediction engine is analyzing your datasets.</p>
            <div className="w-64 h-2 bg-slate-100 rounded-full mx-auto overflow-hidden">
              <div className="h-full bg-indigo-600 animate-[loading_2s_ease-in-out_infinite]" style={{ width: '40%' }}></div>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
