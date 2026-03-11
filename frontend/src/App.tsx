import React, { useEffect, useState } from 'react';
import { api } from './api';
import type { Summary, Transaction } from './api';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell 
} from 'recharts';
import { 
  ShieldAlert, 
  Search, 
  MessageSquare, 
  TrendingUp, 
  Users, 
  ArrowUpRight, 
  AlertTriangle 
} from 'lucide-react';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d'];

function App() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [prompt, setPrompt] = useState('');
  const [chatResponse, setChatResponse] = useState('');
  const [chatLoading, setChatLoading] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [s, t] = await Promise.all([
        api.getSummary(),
        api.getTransactions(50) // Only high risk by default
      ]);
      setSummary(s);
      setTransactions(t);
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAskAI = async () => {
    if (!prompt) return;
    setChatLoading(true);
    try {
      const res = await api.queryAI(prompt);
      setChatResponse(res.answer);
    } catch (error) {
      setChatResponse("Error: Could not connect to AI service.");
    } finally {
      setChatLoading(false);
    }
  };

  if (loading || !summary) return <div className="flex h-screen items-center justify-center text-white bg-slate-900">Loading...</div>;

  const deptData = Object.entries(summary.department_spending).map(([name, value]) => ({ name, value }));
  const riskData = Object.entries(summary.risk_by_department).map(([name, value]) => ({ name, value }));

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50 font-sans p-6">
      {/* Header */}
      <header className="flex justify-between items-center mb-8 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <ShieldAlert className="text-blue-500" />
            AI4OneEarth: Budget Transparency Engine
          </h1>
          <p className="text-slate-400 mt-1">SDG 16: Monitoring Public Spending & Corruption Risks</p>
        </div>
        <div className="flex gap-4">
          <button className="bg-slate-800 hover:bg-slate-700 px-4 py-2 rounded-lg transition-colors flex items-center gap-2">
            <Search size={18} /> Search Records
          </button>
        </div>
      </header>

      {/* Main Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <StatCard 
          icon={<TrendingUp className="text-green-500" />} 
          label="Total Budget Monitored" 
          value={`$${(summary.total_budget / 1000000).toFixed(2)}M`} 
          sub="Current Fiscal Year"
        />
        <StatCard 
          icon={<AlertTriangle className="text-orange-500" />} 
          label="Avg Risk Score" 
          value={`${summary.avg_risk.toFixed(1)}%`} 
          sub="Across all departments"
        />
        <StatCard 
          icon={<ShieldAlert className="text-red-500" />} 
          label="High Risk Alerts" 
          value={summary.high_risk_count.toString()} 
          sub="Requires immediate audit"
        />
        <StatCard 
          icon={<Users className="text-blue-500" />} 
          label="Vendors Analyzed" 
          value="156" 
          sub="Cross-departmental tracking"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Charts Section */}
        <div className="md:col-span-2 space-y-8">
          <div className="bg-slate-900/50 p-6 rounded-2xl border border-slate-800 shadow-xl">
            <h3 className="text-xl font-semibold mb-6 flex items-center gap-2">
              <TrendingUp className="text-blue-400" /> Spending by Department
            </h3>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={deptData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="name" stroke="#94a3b8" />
                  <YAxis stroke="#94a3b8" />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155' }}
                    formatter={(value: any) => [`$${(value / 1000).toFixed(1)}k`, 'Spending']}
                  />
                  <Bar dataKey="value" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-slate-900/50 p-6 rounded-2xl border border-slate-800 shadow-xl">
            <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <ShieldAlert className="text-red-400" /> High-Risk Transactions
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="text-slate-400 border-b border-slate-800">
                    <th className="py-3 px-2">ID</th>
                    <th className="py-3 px-2">Vendor</th>
                    <th className="py-3 px-2">Amount</th>
                    <th className="py-3 px-2">Risk</th>
                    <th className="py-3 px-2">Reason</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.slice(0, 10).map((t) => (
                    <tr key={t.id} className="border-b border-slate-800 hover:bg-slate-800/50 transition-colors">
                      <td className="py-3 px-2 text-sm text-slate-500">{t.id}</td>
                      <td className="py-3 px-2 font-medium">{t.vendor}</td>
                      <td className="py-3 px-2 font-mono">${t.amount.toLocaleString()}</td>
                      <td className="py-3 px-2">
                        <span className={`px-2 py-1 rounded text-xs font-bold ${t.risk_score > 75 ? 'bg-red-500/20 text-red-400' : 'bg-orange-500/20 text-orange-400'}`}>
                          {t.risk_score}%
                        </span>
                      </td>
                      <td className="py-3 px-2 text-xs text-slate-400 max-w-xs truncate">{t.risk_reasons}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Sidebar: AI Audit Assistant */}
        <div className="space-y-8">
          <div className="bg-slate-900/50 p-6 rounded-2xl border border-blue-500/20 shadow-xl ring-1 ring-blue-500/10">
            <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <MessageSquare className="text-blue-400" /> Citizen AI Assistant
            </h3>
            <p className="text-sm text-slate-400 mb-6">Ask questions about the budget in plain language. Example: "Is there any suspicious spending in Education?"</p>
            
            <div className="space-y-4">
              <textarea 
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-sm focus:ring-2 focus:ring-blue-500 outline-none h-24"
                placeholder="Ask your question here..."
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
              />
              <button 
                className="w-full bg-blue-600 hover:bg-blue-500 py-3 rounded-xl font-semibold flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                onClick={handleAskAI}
                disabled={chatLoading}
              >
                {chatLoading ? "Analyzing..." : "Ask AI Auditor"}
                <ArrowUpRight size={18} />
              </button>
              
              {chatResponse && (
                <div className="mt-6 p-4 bg-slate-800/50 rounded-xl border border-slate-700 text-sm leading-relaxed whitespace-pre-wrap">
                  {chatResponse}
                </div>
              )}
            </div>
          </div>

          <div className="bg-slate-900/50 p-6 rounded-2xl border border-slate-800">
             <h3 className="text-lg font-semibold mb-4">SDG Impact Tracker</h3>
             <div className="space-y-4">
                <Progress label="Transparency Index" value={82} color="bg-blue-500" />
                <Progress label="Anti-Corruption Measures" value={65} color="bg-green-500" />
                <Progress label="Public Trust Score" value={45} color="bg-red-500" />
             </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, sub }: { icon: React.ReactNode, label: string, value: string, sub: string }) {
  return (
    <div className="bg-slate-900/50 p-6 rounded-2xl border border-slate-800 shadow-xl">
      <div className="flex justify-between items-start mb-4">
        <div className="bg-slate-800 p-2 rounded-lg">{icon}</div>
      </div>
      <p className="text-slate-400 text-sm font-medium">{label}</p>
      <h4 className="text-2xl font-bold my-1">{value}</h4>
      <p className="text-xs text-slate-500">{sub}</p>
    </div>
  );
}

function Progress({ label, value, color }: { label: string, value: number, color: string }) {
  return (
    <div>
      <div className="flex justify-between text-xs mb-1">
        <span className="text-slate-400">{label}</span>
        <span className="font-bold">{value}%</span>
      </div>
      <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
        <div className={`h-full ${color}`} style={{ width: `${value}%` }} />
      </div>
    </div>
  )
}

export default App;
