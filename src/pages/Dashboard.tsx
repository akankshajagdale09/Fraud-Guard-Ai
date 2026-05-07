import React, { useState, useEffect } from 'react';
import { 
  collection, 
  query, 
  orderBy, 
  limit, 
  onSnapshot, 
  addDoc, 
  serverTimestamp,
  getDocs,
  where
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { 
  TrendingUp, 
  AlertTriangle, 
  ShieldCheck, 
  ArrowUpRight, 
  ArrowDownRight,
  Upload,
  Search,
  Filter,
  CreditCard
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  PieChart,
  Pie
} from 'recharts';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';
import Papa from 'papaparse';
import { classifyTransaction } from '../lib/gemini';
import { motion } from 'motion/react';

export default function Dashboard() {
  const [recentTransactions, setRecentTransactions] = useState<any[]>([]);
  const [stats, setStats] = useState({
    total: 0,
    fraud: 0,
    suspicious: 0,
    volume: 0
  });
  const [chartData, setChartData] = useState<any[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    const q = query(collection(db, 'transactions'), orderBy('timestamp', 'desc'), limit(10));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const txs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setRecentTransactions(txs);
    });

    // Simple stat calculation for dashboard (in real app would be a separate cloud function or listener)
    const statsQuery = query(collection(db, 'transactions'));
    const unsubscribeStats = onSnapshot(statsQuery, (snapshot) => {
      const txs = snapshot.docs.map(doc => doc.data());
      const total = txs.length;
      const fraud = txs.filter((t: any) => t.status === 'fraudulent').length;
      const suspicious = txs.filter((t: any) => t.status === 'suspicious').length;
      const volume = txs.reduce((acc: number, t: any) => acc + (t.amount || 0), 0);
      
      setStats({ total, fraud, suspicious, volume });

      // Generate dummy chart data based on real data counts
      const dailyData = [
        { name: 'Mon', value: Math.floor(Math.random() * 100) },
        { name: 'Tue', value: Math.floor(Math.random() * 100) },
        { name: 'Wed', value: Math.floor(Math.random() * 100) },
        { name: 'Thu', value: Math.floor(Math.random() * 100) },
        { name: 'Fri', value: Math.floor(Math.random() * 100) },
        { name: 'Sat', value: total },
      ];
      setChartData(dailyData);
    });

    return () => {
      unsubscribe();
      unsubscribeStats();
    };
  }, []);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    Papa.parse(file, {
      header: true,
      dynamicTyping: true,
      complete: async (results) => {
        const data = results.data.slice(0, 10); // Limit to 10 for demo/safety
        for (const row of data as any[]) {
          if (!row.amount || !row.merchant) continue;
          
          // Use AI to classify
          const aiResult = await classifyTransaction(row);
          
          await addDoc(collection(db, 'transactions'), {
            ...row,
            timestamp: row.timestamp || new Date().toISOString(),
            status: aiResult.status,
            riskScore: aiResult.riskScore,
            fraudReason: aiResult.reason,
            createdAt: serverTimestamp()
          });

          if (aiResult.status === 'fraudulent' || aiResult.status === 'suspicious') {
             await addDoc(collection(db, 'alerts'), {
               transactionId: row.id || 'new',
               severity: aiResult.riskScore > 80 ? 'critical' : 'high',
               timestamp: new Date().toISOString(),
               resolved: false
             });
          }
        }
        setIsUploading(false);
      }
    });
  };

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Security Overview</h1>
          <p className="text-slate-500">Real-time fraud surveillance and analytics</p>
        </div>
        <div className="flex gap-3">
          <div className="relative">
            <input 
              type="file" 
              accept=".csv" 
              onChange={handleFileUpload} 
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
              disabled={isUploading}
            />
            <Button variant="outline" className="gap-2" disabled={isUploading}>
              <Upload size={18} />
              {isUploading ? 'Processing...' : 'Upload Transactions (CSV)'}
            </Button>
          </div>
          <Button className="bg-indigo-600 hover:bg-indigo-700 gap-2">
            <ShieldCheck size={18} />
            Generate Report
          </Button>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="Total Transactions" 
          value={stats.total.toString()} 
          subtitle="+12.5% from last month" 
          icon={<TrendingUp className="text-blue-600" size={20} />} 
          trend="up"
        />
        <StatCard 
          title="Fraudulent Detected" 
          value={stats.fraud.toString()} 
          subtitle="Critical security events" 
          icon={<AlertTriangle className="text-red-600" size={20} />} 
          trend="down"
          isAlert
        />
        <StatCard 
          title="Suspicious Activity" 
          value={stats.suspicious.toString()} 
          subtitle="Flagged for manual review" 
          icon={<ShieldCheck className="text-amber-600" size={20} />} 
          trend="up"
        />
        <StatCard 
          title="Total Volume" 
          value={`$${(stats.volume / 1000).toFixed(1)}k`} 
          subtitle="Secured transaction flow" 
          icon={<CreditCard className="text-indigo-600" size={20} />} 
          trend="neutral"
        />
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 border-none shadow-sm">
          <CardHeader>
            <CardTitle>Fraud Detection Patterns</CardTitle>
            <CardDescription>Daily trend of flagged transactions vs genuine</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#4F46E5" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94A3B8', fontSize: 12}} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#94A3B8', fontSize: 12}} />
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                />
                <Area type="monotone" dataKey="value" stroke="#4F46E5" strokeWidth={2} fillOpacity={1} fill="url(#colorValue)" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm">
          <CardHeader>
            <CardTitle>Risk Distribution</CardTitle>
            <CardDescription>Transactional risk levels</CardDescription>
          </CardHeader>
          <CardContent className="h-[200px] flex items-center justify-center">
             <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={[
                      { name: 'Low', value: stats.total - stats.suspicious - stats.fraud },
                      { name: 'Medium', value: stats.suspicious },
                      { name: 'High', value: stats.fraud },
                    ]}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    <Cell fill="#10B981" />
                    <Cell fill="#F59E0B" />
                    <Cell fill="#EF4444" />
                  </Pie>
                  <Tooltip />
                </PieChart>
             </ResponsiveContainer>
          </CardContent>
          <div className="px-6 pb-6 space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">Low Risk</span>
              <span className="font-semibold text-slate-900">{Math.round(((stats.total - stats.suspicious - stats.fraud) / (stats.total || 1)) * 100)}%</span>
            </div>
             <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full bg-emerald-500" style={{ width: `${((stats.total - stats.suspicious - stats.fraud) / (stats.total || 1)) * 100}%` }}></div>
            </div>
            <div className="flex justify-between text-xs mt-2">
              <span className="text-slate-500">High Risk</span>
              <span className="font-semibold text-slate-900">{Math.round((stats.fraud / (stats.total || 1)) * 100)}%</span>
            </div>
             <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full bg-red-500" style={{ width: `${(stats.fraud / (stats.total || 1)) * 100}%` }}></div>
            </div>
          </div>
        </Card>
      </div>

      {/* Recent Transactions Table */}
      <Card className="border-none shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Recent Transactions</CardTitle>
            <CardDescription>Live feed of system processed transactions</CardDescription>
          </div>
          <div className="flex gap-2">
             <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <Input placeholder="Search ID..." className="pl-9 w-[200px]" />
            </div>
            <Button variant="outline" size="icon"><Filter size={16} /></Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-left text-xs font-semibold text-slate-400 uppercase tracking-wider border-b border-slate-100">
                  <th className="px-4 py-3 pb-4">Transaction ID</th>
                  <th className="px-4 py-3 pb-4">Merchant</th>
                  <th className="px-4 py-3 pb-4">Amount</th>
                  <th className="px-4 py-3 pb-4">Status</th>
                  <th className="px-4 py-3 pb-4">Risk Score</th>
                  <th className="px-4 py-3 pb-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {recentTransactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-4 py-4 text-sm font-medium text-slate-900">#TX-{tx.id.slice(0,6)}</td>
                    <td className="px-4 py-4">
                      <div className="flex flex-col">
                        <span className="text-sm font-semibold">{tx.merchant}</span>
                        <span className="text-xs text-slate-400">{tx.category || 'Retail'} • {tx.location || 'Online'}</span>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-sm font-semibold">${tx.amount?.toLocaleString()}</td>
                    <td className="px-4 py-4">
                      <Badge className={
                        tx.status === 'fraudulent' ? 'bg-red-50 text-red-700 border-red-100' :
                        tx.status === 'suspicious' ? 'bg-amber-50 text-amber-700 border-amber-100' :
                        'bg-emerald-50 text-emerald-700 border-emerald-100'
                      }>
                        {tx.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-1.5 w-16 bg-slate-100 rounded-full">
                          <div 
                            className={`h-full rounded-full ${
                              tx.riskScore > 70 ? 'bg-red-500' : tx.riskScore > 30 ? 'bg-amber-500' : 'bg-emerald-500'
                            }`} 
                            style={{ width: `${tx.riskScore}%` }}
                          />
                        </div>
                        <span className="text-xs font-bold text-slate-600">{tx.riskScore}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-right">
                       <Button variant="ghost" size="sm" className="text-indigo-600 hover:text-indigo-700">Details</Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {recentTransactions.length === 0 && (
              <div className="text-center py-12 text-slate-400">
                <p>No transactions found. Upload a CSV to begin analysis.</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function StatCard({ title, value, subtitle, icon, trend, isAlert }: any) {
  return (
    <Card className={`border-none shadow-sm ${isAlert ? 'ring-1 ring-red-100' : ''}`}>
      <CardContent className="p-6">
        <div className="flex justify-between items-start">
          <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center">
            {icon}
          </div>
          {trend !== 'neutral' && (
            <div className={`flex items-center gap-1 text-xs font-semibold ${trend === 'up' ? 'text-emerald-600' : 'text-red-600'}`}>
              {trend === 'up' ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
              {trend === 'up' ? '12%' : '8%'}
            </div>
          )}
        </div>
        <div className="mt-4">
          <h3 className="text-slate-500 text-sm font-medium">{title}</h3>
          <p className="text-2xl font-bold text-slate-900 mt-1">{value}</p>
          <p className="text-xs text-slate-400 mt-1">{subtitle}</p>
        </div>
      </CardContent>
    </Card>
  );
}
