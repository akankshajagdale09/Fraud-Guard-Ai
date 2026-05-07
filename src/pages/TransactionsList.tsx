import React, { useState, useEffect, useMemo } from 'react';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../components/ui/dialog';
import { explainFraud } from '../lib/gemini';
import { BrainCircuit, Info, MapPin, Calendar, CreditCard, User, Filter, X } from 'lucide-react';
import { ScrollArea } from '../components/ui/scroll-area';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';

export function TransactionsList() {
  const [transactions, setTransactions] = useState<any[]>([]);
  const [selectedTx, setSelectedTx] = useState<any>(null);
  const [explanation, setExplanation] = useState<string>('');
  const [isExplaining, setIsExplaining] = useState(false);
  const [isFilterVisible, setIsFilterVisible] = useState(false);

  // Filter States
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [minAmount, setMinAmount] = useState<string>('');
  const [maxAmount, setMaxAmount] = useState<string>('');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');

  useEffect(() => {
    const q = query(collection(db, 'transactions'), orderBy('timestamp', 'desc'));
    return onSnapshot(q, (snapshot) => {
      setTransactions(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
  }, []);

  const filteredTransactions = useMemo(() => {
    return transactions.filter(tx => {
      // Status Filter
      if (statusFilter !== 'all' && tx.status !== statusFilter) return false;

      // Amount Filter
      const amount = tx.amount || 0;
      if (minAmount && amount < parseFloat(minAmount)) return false;
      if (maxAmount && amount > parseFloat(maxAmount)) return false;

      // Date Filter
      const txDate = new Date(tx.timestamp);
      if (startDate && txDate < new Date(startDate)) return false;
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        if (txDate > end) return false;
      }

      return true;
    });
  }, [transactions, statusFilter, minAmount, maxAmount, startDate, endDate]);

  const resetFilters = () => {
    setStatusFilter('all');
    setMinAmount('');
    setMaxAmount('');
    setStartDate('');
    setEndDate('');
  };

  const handleExplain = async (tx: any) => {
    setSelectedTx(tx);
    setIsExplaining(true);
    setExplanation('Analyzing transaction patterns and historical data...');
    const result = await explainFraud(tx);
    setExplanation(result || 'Analysis complete. No significant data points found.');
    setIsExplaining(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold font-display">Transaction History</h1>
          <p className="text-slate-500">Full audit log of all monitored activities</p>
        </div>
        <Button 
          variant={isFilterVisible ? "secondary" : "outline"} 
          className="gap-2"
          onClick={() => setIsFilterVisible(!isFilterVisible)}
        >
          {isFilterVisible ? <X size={18} /> : <Filter size={18} />}
          {isFilterVisible ? "Close Filters" : "Filter List"}
        </Button>
      </div>

      {isFilterVisible && (
        <Card className="border-none shadow-sm bg-indigo-50/30">
          <CardContent className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="space-y-2">
              <Label>Status</Label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="bg-white">
                  <SelectValue placeholder="Select Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Transactions</SelectItem>
                  <SelectItem value="genuine">Genuine</SelectItem>
                  <SelectItem value="suspicious">Suspicious</SelectItem>
                  <SelectItem value="fraudulent">Fraudulent</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Min Amount ($)</Label>
              <Input 
                type="number" 
                placeholder="0.00" 
                className="bg-white"
                value={minAmount}
                onChange={(e) => setMinAmount(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label>Max Amount ($)</Label>
              <Input 
                type="number" 
                placeholder="10000" 
                className="bg-white"
                value={maxAmount}
                onChange={(e) => setMaxAmount(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label>From Date</Label>
              <Input 
                type="date" 
                className="bg-white"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label>To Date</Label>
              <div className="flex gap-2">
                <Input 
                  type="date" 
                  className="bg-white flex-1"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
                <Button variant="ghost" size="icon" onClick={resetFilters} title="Reset Filters">
                  <X size={16} />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Card className="border-none shadow-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Merchant</TableHead>
              <TableHead>Location</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Risk</TableHead>
              <TableHead className="text-right">AI Insights</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredTransactions.map((tx) => (
              <TableRow key={tx.id}>
                <TableCell className="font-medium text-xs text-slate-500">
                  {new Date(tx.timestamp).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                </TableCell>
                <TableCell>
                  <div className="font-semibold">{tx.merchant}</div>
                  <div className="text-xs text-slate-400 font-mono tracking-tighter">#{tx.id.slice(0,8)}</div>
                </TableCell>
                <TableCell className="text-slate-600">{tx.location || 'N/A'}</TableCell>
                <TableCell className="font-bold">${tx.amount}</TableCell>
                <TableCell>
                   <Badge className={
                    tx.status === 'fraudulent' ? 'bg-red-50 text-red-700 hover:bg-red-100' :
                    tx.status === 'suspicious' ? 'bg-amber-50 text-amber-700 hover:bg-amber-100' :
                    'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                   }>
                    {tx.status}
                   </Badge>
                </TableCell>
                <TableCell>
                  <span className={`text-xs font-bold ${tx.riskScore > 70 ? 'text-red-500' : 'text-slate-600'}`}>
                    {tx.riskScore}%
                  </span>
                </TableCell>
                <TableCell className="text-right">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="gap-2 border-indigo-100 hover:bg-indigo-50"
                    onClick={() => handleExplain(tx)}
                  >
                    <BrainCircuit size={14} className="text-indigo-600" />
                    Explain
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {filteredTransactions.length === 0 && (
          <div className="p-12 text-center text-slate-400">
            <Filter size={48} className="mx-auto mb-4 opacity-20" />
            <p>No transactions match your current filters.</p>
            <Button variant="link" onClick={resetFilters} className="mt-2 text-indigo-600">Clear all filters</Button>
          </div>
        )}
      </Card>

      <Dialog open={!!selectedTx} onOpenChange={() => setSelectedTx(null)}>
        <DialogContent className="sm:max-w-[500px] border-none shadow-2xl rounded-3xl p-0 overflow-hidden">
          {selectedTx && (
            <div>
              <div className="bg-indigo-600 p-8 text-white">
                <div className="flex justify-between items-start mb-6">
                  <div className="p-3 bg-white/10 rounded-2xl backdrop-blur-md">
                    <BrainCircuit size={32} />
                  </div>
                  <Badge className="bg-white/20 text-white border-white/20 capitalize px-4 py-1">
                    {selectedTx.status}
                  </Badge>
                </div>
                <h3 className="text-sm font-medium opacity-80 uppercase tracking-widest mb-1 font-display">Transaction Logic</h3>
                <p className="text-2xl font-bold">AI Reasoner: Feature Extraction</p>
              </div>

              <div className="p-8 space-y-6 bg-white">
                <div className="grid grid-cols-2 gap-4">
                   <div className="flex items-center gap-3">
                      <CreditCard size={18} className="text-slate-400" />
                      <div>
                        <p className="text-[10px] text-slate-400 uppercase font-bold tracking-tight">Amount</p>
                        <p className="text-sm font-bold text-slate-900">${selectedTx.amount}</p>
                      </div>
                   </div>
                   <div className="flex items-center gap-3">
                      <MapPin size={18} className="text-slate-400" />
                      <div>
                        <p className="text-[10px] text-slate-400 uppercase font-bold tracking-tight">Location</p>
                        <p className="text-sm font-bold text-slate-900">{selectedTx.location}</p>
                      </div>
                   </div>
                </div>

                <div className="bg-slate-50 rounded-2xl p-6 border border-slate-100">
                  <div className="flex items-center gap-2 mb-3 text-indigo-700 font-semibold text-sm">
                    <Info size={16} />
                    Explainable AI Insight
                  </div>
                  <div className="text-sm text-slate-600 leading-relaxed font-medium italic">
                    "{explanation}"
                  </div>
                  {isExplaining && (
                    <div className="w-full h-1 bg-slate-200 rounded-full mt-4 overflow-hidden">
                      <div className="h-full bg-indigo-500 animate-[loading_1s_linear_infinite]"></div>
                    </div>
                  )}
                </div>

                <Button className="w-full h-12 bg-indigo-600 hover:bg-indigo-700 rounded-xl" onClick={() => setSelectedTx(null)}>
                  Close Analysis
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
