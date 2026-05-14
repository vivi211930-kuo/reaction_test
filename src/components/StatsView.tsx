import { useState, useMemo } from 'react';
import { HistoryRecord } from '../types';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Cell } from 'recharts';
import { Download, Trash2, ArrowLeft, TrendingDown } from 'lucide-react';
import { motion } from 'motion/react';

interface StatsViewProps {
  history: HistoryRecord[];
  onBack: () => void;
  onClear: () => void;
  onExportJSON: () => void;
  onExportCSV: () => void;
}

export default function StatsView({ history, onBack, onClear, onExportJSON, onExportCSV }: StatsViewProps) {
  const [filterMode, setFilterMode] = useState<string>('all');
  
  const filteredHistory = useMemo(() => {
    if (filterMode === 'all') return history;
    return history.filter(h => h.mode === filterMode);
  }, [history, filterMode]);

  // Statistics
  const stats = useMemo(() => {
    if (filteredHistory.length === 0) return null;
    const times = filteredHistory.map(h => h.time);
    times.sort((a, b) => a - b);
    
    const sum = times.reduce((a, b) => a + b, 0);
    const avg = sum / times.length;
    const median = times.length % 2 === 0 
      ? (times[times.length / 2 - 1] + times[times.length / 2]) / 2 
      : times[Math.floor(times.length / 2)];
    
    const variance = times.reduce((a, b) => a + Math.pow(b - avg, 2), 0) / times.length;
    const stdDev = Math.sqrt(variance);
    const min = times[0];
    const max = times[times.length - 1];

    return { avg: Math.round(avg), median: Math.round(median), stdDev: Math.round(stdDev), min, max, count: times.length };
  }, [filteredHistory]);

  // Trend Data (sorted by date ascending)
  const trendData = useMemo(() => {
    return [...filteredHistory].sort((a, b) => a.date - b.date).map((h, i) => ({
      index: i + 1,
      time: h.time,
      date: new Date(h.date).toLocaleDateString(),
      mode: h.mode
    }));
  }, [filteredHistory]);

  // Distribution Data (Histogram)
  const distributionData = useMemo(() => {
    if (filteredHistory.length === 0) return [];
    
    const buckets = new Array(15).fill(0);
    const maxVal = stats?.max ?? 1000;
    const minVal = Math.min(100, stats?.min ?? 100);
    const step = Math.max(50, Math.ceil((maxVal - minVal) / 10)); // ~10 buckets
    
    filteredHistory.forEach(h => {
      let bucketIdx = Math.floor((h.time - minVal) / step);
      if (bucketIdx < 0) bucketIdx = 0;
      if (bucketIdx >= 15) bucketIdx = 14;
      buckets[bucketIdx]++;
    });

    return buckets.map((count, i) => ({
      range: `${minVal + i * step}-${minVal + (i + 1) * step}`,
      count,
      mid: minVal + i * step + step / 2
    })).filter(b => b.count > 0 || (b.mid >= (stats?.min ?? 0) && b.mid <= (stats?.max ?? Infinity)));
  }, [filteredHistory, stats]);

  return (
    <div className="min-h-screen bg-slate-900 text-white p-6 md:p-12 selection:bg-indigo-500/30 overflow-y-auto">
      <div className="max-w-6xl mx-auto">
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <button 
              onClick={onBack}
              className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors mb-2"
            >
              <ArrowLeft size={16} /> 返回選單
            </button>
            <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-400">
              資料分析
            </h1>
          </div>

          <div className="flex gap-2">
            <button onClick={onExportCSV} className="px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-sm font-medium transition-colors flex items-center gap-2">
              <Download size={16} /> CSV
            </button>
            <button onClick={onExportJSON} className="px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-sm font-medium transition-colors flex items-center gap-2">
              <Download size={16} /> JSON
            </button>
            <button onClick={onClear} className="px-4 py-2 bg-red-900/50 hover:bg-red-900/80 text-red-300 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 border border-red-900">
              <Trash2 size={16} /> 清除
            </button>
          </div>
        </header>

        <div className="flex gap-2 mb-8 border-b border-slate-800 pb-4 overflow-x-auto">
          {['all', 'visual', 'audio', 'color'].map((m) => (
            <button
              key={m}
              onClick={() => setFilterMode(m)}
              className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${filterMode === m ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-400 hover:bg-slate-700/50'}`}
            >
              {m === 'all' ? '所有模式' : m === 'visual' ? '👁️ 視覺反應' : m === 'audio' ? '👂 聽覺反應' : '🎨 顏色反應'}
            </button>
          ))}
        </div>

        {filteredHistory.length === 0 ? (
          <div className="text-center py-20 text-slate-500">
            <p className="text-xl mb-2">尚無測試記錄</p>
            <p>請先進行一些測驗來收集資料</p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* 統計摘要 */}
            <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
               <StatCard label="總測試次數" value={`${stats!.count}`} color="text-white" />
               <StatCard label="平均反應時間" value={`${stats!.avg}ms`} color="text-blue-400" />
               <StatCard label="中位數" value={`${stats!.median}ms`} color="text-emerald-400" />
               <StatCard label="最佳記錄" value={`${stats!.min}ms`} color="text-yellow-400" />
               <StatCard label="最差記錄" value={`${stats!.max}ms`} color="text-orange-400" />
               <StatCard label="標準差" value={`${stats!.stdDev}ms`} color="text-purple-400" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* 趨勢圖 */}
              <div className="bg-slate-800/50 border border-slate-700/50 rounded-2xl p-6">
                <h3 className="text-lg font-bold mb-6 flex items-center gap-2"><TrendingDown className="text-blue-400" size={20}/> 反應時間趨勢</h3>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={trendData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                      <XAxis dataKey="index" stroke="#64748b" tick={{fontSize: 12}} />
                      <YAxis stroke="#64748b" tick={{fontSize: 12}} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                        itemStyle={{ color: '#60a5fa' }}
                      />
                      <Line type="monotone" dataKey="time" stroke="#3b82f6" strokeWidth={3} dot={{r: 3, fill: '#60a5fa'}} activeDot={{r: 6}} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* 分佈圖 */}
              <div className="bg-slate-800/50 border border-slate-700/50 rounded-2xl p-6">
                <h3 className="text-lg font-bold mb-6 flex items-center gap-2"><Activity className="text-emerald-400" size={20}/> 反應時間分佈</h3>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={distributionData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                      <XAxis dataKey="range" stroke="#64748b" tick={{fontSize: 12}} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                        cursor={{fill: '#334155', opacity: 0.4}}
                      />
                      <Bar dataKey="count" fill="#10b981" radius={[4, 4, 0, 0]}>
                        {distributionData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={index === Math.floor(distributionData.length / 2) ? '#34d399' : '#059669'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
            
            {/* 最近紀錄列表 */}
            <div className="bg-slate-800/50 border border-slate-700/50 rounded-2xl p-6">
               <h3 className="text-lg font-bold mb-4">詳細歷史紀錄</h3>
               <div className="overflow-x-auto">
                 <table className="w-full text-left text-sm">
                   <thead className="text-slate-400 border-b border-slate-700">
                     <tr>
                       <th className="pb-3 font-medium">時間</th>
                       <th className="pb-3 font-medium">反應 (ms)</th>
                       <th className="pb-3 font-medium">模式</th>
                       <th className="pb-3 font-medium">難度</th>
                       <th className="pb-3 font-medium">挑戰</th>
                     </tr>
                   </thead>
                   <tbody className="divide-y divide-slate-800">
                     {filteredHistory.slice(0, 100).map((h) => (
                       <tr key={h.id} className="hover:bg-slate-800/50">
                         <td className="py-3 text-slate-300">{new Date(h.date).toLocaleString()}</td>
                         <td className="py-3 font-bold text-blue-400">{h.time}</td>
                         <td className="py-3 text-slate-400 capitalize">{h.mode}</td>
                         <td className="py-3 text-slate-400 capitalize">{h.difficulty}</td>
                         <td className="py-3 text-slate-400 capitalize">{h.challenge}</td>
                       </tr>
                     ))}
                   </tbody>
                 </table>
                 {filteredHistory.length > 100 && (
                   <div className="text-center mt-4 text-slate-500 text-sm">僅顯示最近 100 筆紀錄</div>
                 )}
               </div>
            </div>

          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ label, value, color }: { label: string, value: string, color: string }) {
  return (
    <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4 text-center">
      <div className="text-slate-400 text-xs mb-1 font-medium">{label}</div>
      <div className={`text-xl md:text-2xl font-bold ${color}`}>{value}</div>
    </div>
  );
}
