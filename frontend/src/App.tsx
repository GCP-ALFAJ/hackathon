import React, { useEffect, useState } from 'react';
import { api } from './api';
import type { Summary, Transaction } from './api';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line
} from 'recharts';
import { 
  ShieldAlert, 
  Search, 
  MessageSquare, 
  TrendingUp, 
  Users, 
  ArrowUpRight, 
  AlertTriangle,
  FileText,
  Activity,
  BarChart3,
  ChevronRight,
  X
} from 'lucide-react';

const COLORS = {
  CRITICAL: '#ef4444',
  HIGH: '#f97316',
  MEDIUM: '#eab308',
  LOW: '#22c55e'
};

const PIE_COLORS = ['#3b82f6', '#8b5cf6', '#ec4899', '#f43f5e', '#f97316', '#eab308'];

function App() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [prompt, setPrompt] = useState('');
  const [chatResponse, setChatResponse] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);
  const [deepAnalysis, setDeepAnalysis] = useState('');
  const [deepLoading, setDeepLoading] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [s, t] = await Promise.all([
        api.getSummary(),
        api.getTransactions(0) 
      ]);
      setSummary(s);
      setTransactions(t);
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAskAI = async (q?: string) => {
    const queryText = q || prompt;
    if (!queryText) return;
    setChatLoading(true);
    try {
      const res = await api.queryAI(queryText);
      setChatResponse(res.answer);
    } catch (error) {
      setChatResponse("Error: Could not connect to AI service.");
    } finally {
      setChatLoading(false);
    }
  };

  const handleDeepAudit = async () => {
    setDeepLoading(true);
    try {
      const res = await api.deepAnalyze("Analyze risks.");
      setDeepAnalysis(res.answer);
    } catch (error) {
      setDeepAnalysis("Forensic analysis failed.");
    } finally {
      setDeepLoading(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadLoading(true);
    try {
      const res = await api.uploadFile(file);
      if (res.error) alert(res.error);
      else {
        alert(res.message);
        fetchData();
      }
    } catch (error) {
      alert("Failed to upload file.");
    } finally {
      setUploadLoading(false);
    }
  };

  if (loading || !summary) return <div className="flex h-screen items-center justify-center text-white bg-slate-900 font-mono">INITIALIZING FORENSIC ENGINE...</div>;

  const deptData = Object.entries(summary.department_spending).map(([name, value]) => {
    const risk = summary.risk_by_department[name] || 0;
    return { name, value, risk };
  });

  const benfordData = Object.keys(summary.benford.expected).map(digit => ({
    digit,
    expected: summary.benford.expected[parseInt(digit)],
    observed: summary.benford.observed[parseInt(digit)]
  }));

  const riskDist = [
    { name: 'CRITICAL', value: transactions.filter(t => t.risk_score > 75).length },
    { name: 'HIGH', value: transactions.filter(t => t.risk_score > 50 && t.risk_score <= 75).length },
    { name: 'MEDIUM', value: transactions.filter(t => t.risk_score > 25 && t.risk_score <= 50).length },
    { name: 'LOW', value: transactions.filter(t => t.risk_score <= 25).length },
  ].filter(d => d.value > 0);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50 font-sans p-6 pb-20">
      {/* Header */}
      <header className="flex justify-between items-center mb-8 border-b border-slate-800 pb-6">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <ShieldAlert className="text-blue-500" size={32} />
            AI4OneEarth: Public Audit Engine
          </h1>
          <p className="text-slate-400 mt-1 flex items-center gap-2">
            <Activity size={16} className="text-green-500" /> 
            SDG 16: Transparency & Justice • Active Monitoring
          </p>
        </div>
        <div className="flex gap-4">
          <label className="bg-blue-600 hover:bg-blue-500 px-6 py-2.5 rounded-xl transition-all flex items-center gap-2 cursor-pointer font-bold shadow-lg shadow-blue-900/20">
            <FileText size={20} /> {uploadLoading ? "Analyzing..." : "Audit Custom Ledger (.csv)"}
            <input type="file" className="hidden" accept=".csv" onChange={handleFileUpload} />
          </label>
        </div>
      </header>

      {/* Primary Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <StatCard 
          icon={<TrendingUp className="text-blue-500" />} 
          label="Total Budget Monitored" 
          value={`$${(summary.total_budget / 1e6).toFixed(1)}M`} 
          sub="Global Procurement Data"
        />
        <StatCard 
          icon={<AlertTriangle className="text-orange-500" />} 
          label="Avg Risk Score" 
          value={`${summary.avg_risk.toFixed(1)}%`} 
          sub="Risk per transaction"
          color={summary.avg_risk > 50 ? 'text-red-500' : 'text-orange-500'}
        />
        <StatCard 
          icon={<ShieldAlert className="text-red-500" />} 
          label="High Risk Alerts" 
          value={summary.high_risk_count.toString()} 
          sub="Score > 70 requires audit"
        />
        <StatCard 
          icon={<Users className="text-purple-500" />} 
          label="Contractors Audited" 
          value={new Set(transactions.map(t => t.vendor)).size.toString()} 
          sub="Cross-sector analysis"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Column */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Charts Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-slate-900/50 p-6 rounded-2xl border border-slate-800 shadow-xl">
              <h3 className="text-lg font-bold mb-6 flex items-center gap-2 uppercase tracking-wider text-slate-400">
                <TrendingUp size={18} /> Spend by Department
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={deptData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                    <XAxis dataKey="name" stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} />
                    <YAxis stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} tickFormatter={(v) => `$${v/1e6}M`} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '12px' }}
                      formatter={(v: any) => [`$${(v/1e6).toFixed(2)}M`, 'Spending']}
                    />
                    <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                      {deptData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.risk > 60 ? COLORS.CRITICAL : entry.risk > 40 ? COLORS.HIGH : '#3b82f6'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-slate-900/50 p-6 rounded-2xl border border-slate-800 shadow-xl">
              <h3 className="text-lg font-bold mb-6 flex items-center gap-2 uppercase tracking-wider text-slate-400">
                <BarChart3 size={18} /> Risk Distribution
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={riskDist}
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {riskDist.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[entry.name as keyof typeof COLORS]} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '12px' }}
                    />
                    <Legend verticalAlign="bottom" height={36}/>
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Deep Audit Panel */}
          <div className="bg-gradient-to-br from-slate-900 to-blue-900/20 p-8 rounded-3xl border border-blue-500/30 shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-10">
              <ShieldAlert size={120} />
            </div>
            <div className="flex justify-between items-center mb-8 relative z-10">
              <div>
                <h3 className="text-2xl font-bold flex items-center gap-3">
                  <Activity className="text-blue-400" /> AI Forensic Deep Audit
                </h3>
                <p className="text-slate-400">Multimodal reasoning across high-risk transaction clusters</p>
              </div>
              <button 
                onClick={handleDeepAudit}
                disabled={deepLoading}
                className="bg-blue-600 hover:bg-blue-500 px-8 py-3 rounded-full font-bold transition-all flex items-center gap-2 disabled:opacity-50 shadow-lg shadow-blue-600/20"
              >
                {deepLoading ? "Forensic Core Active..." : "Run AI Deep Audit"}
              </button>
            </div>
            
            {deepAnalysis ? (
              <div className="bg-slate-950/80 p-8 rounded-2xl border border-slate-800 text-slate-300 leading-relaxed font-mono text-sm whitespace-pre-wrap relative z-10">
                {deepAnalysis}
              </div>
            ) : (
              <div className="text-center py-16 border-2 border-dashed border-slate-800 rounded-3xl text-slate-500 relative z-10 bg-slate-950/30">
                <p className="text-lg">Click "Run AI Deep Audit" to let Gemini 1.5 Flash perform forensic reasoning.</p>
              </div>
            )}
          </div>

          {/* Benford's Law Section */}
          <div className="bg-slate-900/50 p-8 rounded-3xl border border-slate-800">
            <div className="flex justify-between items-start mb-8">
              <div>
                <h3 className="text-xl font-bold flex items-center gap-2">
                  <Activity className="text-emerald-400" /> Mathematical Fraud Detection
                </h3>
                <p className="text-slate-400 text-sm mt-1">Benford's Law Analysis: Expected vs. Observed Digit Distribution</p>
              </div>
              <div className={`px-4 py-1.5 rounded-full text-xs font-bold ${summary.benford.suspicious ? 'bg-red-500/20 text-red-400 border border-red-500/30' : 'bg-green-500/20 text-green-400 border border-green-500/30'}`}>
                {summary.benford.suspicious ? '🔴 ANOMALY DETECTED' : '🟢 NORMAL DISTRIBUTION'}
              </div>
            </div>
            <div className="h-64 mb-6">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={benfordData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis dataKey="digit" stroke="#64748b" />
                  <YAxis stroke="#64748b" />
                  <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155' }} />
                  <Legend />
                  <Bar name="Natural (Expected)" dataKey="expected" fill="#334155" radius={[4,4,0,0]} />
                  <Bar name="Actual (Observed)" dataKey="observed" fill={summary.benford.suspicious ? COLORS.CRITICAL : COLORS.LOW} radius={[4,4,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed italic">
              * Benford's Law states that the digit 1 should appear as the leading digit ~30% of the time. Significant deviation (Chi²: {summary.benford.chi_squared.toFixed(2)}) suggests potential manual fabrication of invoice amounts.
            </p>
          </div>

          {/* Transactions Table */}
          <div className="bg-slate-900/50 p-8 rounded-3xl border border-slate-800 shadow-xl overflow-hidden">
            <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
              <ShieldAlert className="text-red-400" /> High-Risk Transaction Ledger
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="text-slate-400 border-b border-slate-800 text-xs uppercase tracking-widest font-bold">
                    <th className="py-4 px-4">ID</th>
                    <th className="py-4 px-4">Dept</th>
                    <th className="py-4 px-4">Vendor</th>
                    <th className="py-4 px-4 text-right">Amount</th>
                    <th className="py-4 px-4">Risk Index</th>
                    <th className="py-4 px-4">Detection Flags</th>
                  </tr>
                </thead>
                <tbody className="text-sm">
                  {transactions.slice(0, 20).map((t) => (
                    <tr 
                      key={t.id} 
                      className="border-b border-slate-800 hover:bg-slate-800/40 transition-colors cursor-pointer group"
                      onClick={() => setSelectedTx(t)}
                    >
                      <td className="py-4 px-4 text-slate-500 font-mono">{t.id}</td>
                      <td className="py-4 px-4">
                        <span className="bg-slate-800 px-2 py-1 rounded text-[10px] font-bold text-slate-300">{t.department}</span>
                      </td>
                      <td className="py-4 px-4 font-semibold group-hover:text-blue-400 transition-colors">{t.vendor}</td>
                      <td className="py-4 px-4 font-mono text-right">${t.amount.toLocaleString()}</td>
                      <td className="py-4 px-4">
                        <div className="w-24 h-2 bg-slate-800 rounded-full overflow-hidden">
                          <div 
                            className="h-full transition-all duration-1000" 
                            style={{ 
                              width: `${t.risk_score}%`, 
                              backgroundColor: t.risk_score > 75 ? COLORS.CRITICAL : t.risk_score > 50 ? COLORS.HIGH : COLORS.MEDIUM 
                            }} 
                          />
                        </div>
                        <span className="text-[10px] mt-1 block font-bold text-slate-500">{t.risk_score}% {t.risk_level}</span>
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex flex-wrap gap-1">
                          {t.risk_reasons.split(';').filter(r => r.trim()).map((reason, i) => (
                            <span key={i} className={`px-2 py-0.5 rounded-full text-[9px] font-bold border ${
                              reason.includes('CRITICAL') ? 'bg-red-500/10 text-red-400 border-red-500/20' : 
                              reason.includes('HIGH') ? 'bg-orange-500/10 text-orange-400 border-orange-500/20' : 
                              'bg-blue-500/10 text-blue-400 border-blue-500/20'
                            }`}>
                              {reason.split(':')[0]}
                            </span>
                          ))}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-8">
          {/* AI Assistant */}
          <div className="bg-slate-900/50 p-8 rounded-3xl border border-blue-500/20 shadow-2xl ring-1 ring-blue-500/10 flex flex-col h-[600px]">
            <h3 className="text-xl font-bold mb-2 flex items-center gap-2">
              <MessageSquare className="text-blue-400" /> Citizen AI Assistant
            </h3>
            <p className="text-xs text-slate-400 mb-6">Explain complex budget data in plain language.</p>
            
            <div className="flex-1 overflow-y-auto mb-6 space-y-4 pr-2 custom-scrollbar">
              <div className="bg-slate-800/50 p-4 rounded-2xl text-xs text-slate-300">
                Hello! I am your AI Auditor. I've scanned {transactions.length} transactions. Ask me anything!
              </div>
              <div className="flex flex-wrap gap-2">
                {['Highest Risk Dept?', 'Any Ghost Vendors?', 'Price Inflation?'].map(q => (
                  <button key={q} onClick={() => handleAskAI(q)} className="text-[10px] bg-slate-800 hover:bg-slate-700 px-3 py-1 rounded-full border border-slate-700 transition-colors">
                    {q}
                  </button>
                ))}
              </div>
              {chatResponse && (
                <div className="bg-blue-600/10 p-4 rounded-2xl text-xs leading-relaxed border border-blue-500/20 animate-in fade-in slide-in-from-bottom-2">
                  <div className="font-bold text-blue-400 mb-2 flex items-center gap-1"><ShieldAlert size={12}/> AI ANALYSIS:</div>
                  {chatResponse}
                </div>
              )}
            </div>

            <div className="mt-auto relative">
              <textarea 
                className="w-full bg-slate-950 border border-slate-800 rounded-2xl p-4 text-sm focus:ring-2 focus:ring-blue-500 outline-none h-24 resize-none pr-12"
                placeholder="Ask your question..."
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
              />
              <button 
                className="absolute bottom-3 right-3 bg-blue-600 hover:bg-blue-500 p-2 rounded-xl transition-all disabled:opacity-50"
                onClick={() => handleAskAI()}
                disabled={chatLoading}
              >
                <ArrowUpRight size={20} />
              </button>
            </div>
          </div>

          {/* SDG Impact Tracker */}
          <div className="bg-slate-900/50 p-8 rounded-3xl border border-slate-800 shadow-xl">
             <h3 className="text-lg font-bold mb-6 uppercase tracking-widest text-slate-400">SDG 16 Impact Monitor</h3>
             <div className="space-y-6">
                <Progress label="Transparency Index" value={summary.sdg_metrics.transparency} color="bg-blue-500" />
                <Progress label="Anti-Corruption Measures" value={summary.sdg_metrics.anti_corruption} color="bg-emerald-500" />
                <Progress label="Public Trust Score" value={summary.sdg_metrics.public_trust} color="bg-purple-500" />
             </div>
             <p className="mt-8 text-[10px] text-slate-500 italic leading-relaxed">
               * Scores are calculated dynamically based on competitive bidding ratios, risk mitigation across departments, and statistical data integrity.
             </p>
          </div>

          {/* Dept Ranking */}
          <div className="bg-slate-900/50 p-8 rounded-3xl border border-slate-800">
            <h3 className="text-lg font-bold mb-6">Department Risk Ranking</h3>
            <div className="space-y-4">
              {deptData.sort((a,b) => b.risk - a.risk).map((d, i) => (
                <div key={d.name} className="flex items-center justify-between group cursor-pointer">
                  <div className="flex items-center gap-3">
                    <span className="text-slate-600 font-mono text-xs">{i+1}</span>
                    <span className="text-sm font-medium group-hover:text-blue-400">{d.name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="text-xs font-bold" style={{ color: d.risk > 60 ? COLORS.CRITICAL : d.risk > 40 ? COLORS.HIGH : COLORS.LOW }}>
                      {d.risk.toFixed(0)}%
                    </div>
                    <ChevronRight size={14} className="text-slate-700" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Transaction Modal (X-AI) */}
      {selectedTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={() => setSelectedTx(null)} />
          <div className="bg-slate-900 border border-slate-800 w-full max-w-2xl rounded-3xl shadow-2xl relative z-10 overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-8 border-b border-slate-800 flex justify-between items-center">
              <div>
                <h4 className="text-xs font-bold text-blue-500 uppercase tracking-widest mb-1">Explainable AI (X-AI) Breakdown</h4>
                <h3 className="text-2xl font-bold">Transaction {selectedTx.id}</h3>
              </div>
              <button onClick={() => setSelectedTx(null)} className="p-2 hover:bg-slate-800 rounded-full transition-colors">
                <X size={24} />
              </button>
            </div>
            <div className="p-8">
              <div className="flex items-center justify-between mb-8 p-6 bg-slate-950 rounded-2xl border border-slate-800">
                <div>
                  <p className="text-slate-500 text-xs uppercase font-bold tracking-wider mb-1">Composite Risk Score</p>
                  <div className="text-4xl font-black" style={{ color: selectedTx.risk_score > 75 ? COLORS.CRITICAL : selectedTx.risk_score > 50 ? COLORS.HIGH : COLORS.MEDIUM }}>
                    {selectedTx.risk_score}/100
                  </div>
                </div>
                <div className={`px-6 py-2 rounded-full font-black text-sm tracking-tighter border ${
                  selectedTx.risk_level === 'CRITICAL' ? 'bg-red-500/20 text-red-400 border-red-500/30' : 
                  selectedTx.risk_level === 'HIGH' ? 'bg-orange-500/20 text-orange-400 border-orange-500/30' : 
                  'bg-yellow-500/20 text-yellow-400 border-yellow-500/30'
                }`}>
                  {selectedTx.risk_level} RISK
                </div>
              </div>

              <h5 className="text-sm font-bold text-slate-400 mb-4 uppercase tracking-widest">Risk Composition Analysis</h5>
              <div className="space-y-4">
                {selectedTx.risk_reasons.split(';').filter(r => r.trim()).map((reason, i) => (
                  <div key={i}>
                    <div className="flex justify-between text-xs mb-1.5 font-bold">
                      <span className="text-slate-300">{reason.trim()}</span>
                      <span className="text-slate-500">TRIGGERED</span>
                    </div>
                    <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div className="h-full bg-red-500 w-full" />
                    </div>
                  </div>
                ))}
                {/* Visualizing non-triggered rules for transparency */}
                {['Vendor Monopoly', 'Ghost Vendor', 'Price Inflation', 'Duplicate Payment']
                  .filter(rule => !selectedTx.risk_reasons.includes(rule))
                  .map(rule => (
                    <div key={rule} className="opacity-30">
                      <div className="flex justify-between text-xs mb-1.5 font-bold">
                        <span className="text-slate-500">{rule}</span>
                        <span className="text-slate-600">NOT FLAGGED</span>
                      </div>
                      <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                        <div className="h-full bg-green-500 w-0" />
                      </div>
                    </div>
                  ))
                }
              </div>

              <div className="mt-8 pt-8 border-t border-slate-800 grid grid-cols-2 gap-6 text-xs">
                <div>
                  <p className="text-slate-500 font-bold mb-1">VENDOR</p>
                  <p className="font-mono text-slate-200">{selectedTx.vendor}</p>
                </div>
                <div>
                  <p className="text-slate-500 font-bold mb-1">AWARD DATE</p>
                  <p className="font-mono text-slate-200">{selectedTx.date}</p>
                </div>
                <div>
                  <p className="text-slate-500 font-bold mb-1">MARKET REF</p>
                  <p className="font-mono text-slate-200">${selectedTx.market_reference_price.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-slate-500 font-bold mb-1">METHOD</p>
                  <p className="font-mono text-slate-200 uppercase">{selectedTx.procurement_method}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ icon, label, value, sub, color }: { icon: React.ReactNode, label: string, value: string, sub: string, color?: string }) {
  return (
    <div className="bg-slate-900/50 p-6 rounded-2xl border border-slate-800 shadow-xl hover:border-slate-700 transition-colors">
      <div className="flex justify-between items-start mb-4">
        <div className="bg-slate-800 p-2.5 rounded-xl">{icon}</div>
      </div>
      <p className="text-slate-400 text-xs font-bold uppercase tracking-wider">{label}</p>
      <h4 className={`text-3xl font-black my-1 ${color || 'text-slate-50'}`}>{value}</h4>
      <p className="text-[10px] text-slate-500 font-medium">{sub}</p>
    </div>
  );
}

function Progress({ label, value, color }: { label: string, value: number, color: string }) {
  return (
    <div>
      <div className="flex justify-between text-xs mb-2 font-bold">
        <span className="text-slate-400">{label}</span>
        <span className="text-slate-200">{value}%</span>
      </div>
      <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
        <div 
          className={`h-full ${color} transition-all duration-1000 ease-out`} 
          style={{ width: `${value}%` }} 
        />
      </div>
    </div>
  )
}

export default App;
