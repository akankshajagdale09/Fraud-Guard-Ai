import React, { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, updateDoc, doc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { ShieldAlert, CheckCircle2, Clock, MapPin, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export function AlertsPage() {
  const [alerts, setAlerts] = useState<any[]>([]);

  useEffect(() => {
    const q = query(collection(db, 'alerts'), where('resolved', '==', false));
    return onSnapshot(q, (snapshot) => {
      setAlerts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
  }, []);

  const resolveAlert = async (id: string) => {
    const alertRef = doc(db, 'alerts', id);
    await updateDoc(alertRef, {
      resolved: true,
      resolvedAt: new Date().toISOString()
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Fraud Alerts</h1>
        <p className="text-slate-500">Action items requiring immediate investigator attention</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <AnimatePresence>
          {alerts.map((alert) => (
            <motion.div
              key={alert.id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, x: 100 }}
              layout
            >
              <Card className={`border-none shadow-sm overflow-hidden ring-1 ${
                alert.severity === 'critical' ? 'ring-red-200' : 'ring-amber-200'
              }`}>
                <div className={`h-1.5 w-full ${
                  alert.severity === 'critical' ? 'bg-red-500' : 'bg-amber-500'
                }`}></div>
                <CardContent className="p-6">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg ${
                        alert.severity === 'critical' ? 'bg-red-100 text-red-600' : 'bg-amber-100 text-amber-600'
                      }`}>
                        <ShieldAlert size={24} />
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-900 capitalize">{alert.severity} Alert Flagged</h3>
                        <p className="text-xs text-slate-400">Raised at: {new Date(alert.timestamp).toLocaleTimeString()}</p>
                      </div>
                    </div>
                    <Badge variant={alert.severity === 'critical' ? 'destructive' : 'default'} className="uppercase font-bold tracking-tight">
                      {alert.severity}
                    </Badge>
                  </div>

                  <div className="bg-slate-50 rounded-xl p-4 mb-6 space-y-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-slate-500 flex items-center gap-2"><Clock size={14}/> Transaction Match</span>
                      <span className="font-semibold text-slate-900">#TX-{alert.transactionId.slice(0,8)}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-slate-500 flex items-center gap-2"><AlertCircle size={14}/> Risk Type</span>
                      <span className="font-semibold text-red-600">Probable Account Takeover</span>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <Button 
                      className="flex-1 bg-indigo-600 hover:bg-indigo-700 h-10 rounded-lg gap-2"
                      onClick={() => resolveAlert(alert.id)}
                    >
                      <CheckCircle2 size={16} />
                      Mark Resolved
                    </Button>
                    <Button variant="outline" className="flex-1 h-10 rounded-lg">View Profile</Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {alerts.length === 0 && (
        <div className="h-[400px] flex flex-col items-center justify-center bg-white rounded-3xl border-2 border-dashed border-slate-100">
          <div className="w-16 h-16 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mb-4">
            <CheckCircle2 size={32} />
          </div>
          <h3 className="text-lg font-bold text-slate-900">All Clear</h3>
          <p className="text-slate-400 max-w-xs text-center mt-1">No active fraudulent patterns detected in the current transaction stream.</p>
        </div>
      )}
    </div>
  );
}
