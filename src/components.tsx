import { motion } from 'motion/react';

export function Sparkline({ data, colorTheme }: { data: number[], colorTheme: any }) {
  if (data.length === 0) {
    return <div className="mt-4 pt-4 border-t border-slate-800/50 text-slate-500 text-sm text-center font-medium">尚無測試記錄</div>;
  }

  const max = Math.max(...data, 400);
  const min = Math.max(Math.min(...data), 100);
  const range = Math.max(max - min, 1);

  return (
    <div className="mt-4 pt-4 border-t border-slate-800/50">
      <div className="flex justify-between text-xs text-slate-500 mb-2 font-medium">
        <span>最近記錄</span>
        <span>平均: {Math.round(data.reduce((a, b) => a + b, 0) / data.length)}ms</span>
      </div>
      <div className="flex items-end h-12 w-full gap-1">
        {data.map((d, i) => {
          const heightPercent = 15 + ((d - min) / Math.max(range, 1)) * 85;
          return (
            <div key={i} className="flex-1 flex flex-col items-center justify-end h-full relative group">
              <div className="absolute -top-7 bg-slate-800 text-slate-200 text-[10px] px-2 py-1 rounded shadow-xl opacity-0 group-hover:opacity-100 transition-opacity z-10 pointer-events-none whitespace-nowrap border border-slate-700">
                {d}ms
              </div>
              <motion.div 
                initial={{ height: 0 }}
                animate={{ height: `${heightPercent}%` }}
                className={`w-full ${colorTheme.bar} rounded-t-sm transition-all duration-300 group-hover:brightness-125`}
                style={{ opacity: 0.3 + (1 - i / data.length) * 0.7 }}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ModeCard({ title, desc, icon, colorTheme, history, onClick, delay }: any) {
  return (
    <motion.div 
      initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay }}
      className="bg-slate-900/40 backdrop-blur border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col justify-between hover:bg-slate-800/60 transition-all duration-300 group"
    >
      <div>
        <div className="flex items-center gap-3 mb-4">
          <div className={`p-3 rounded-xl ${colorTheme.bgLight}`}>{icon}</div>
          <h2 className="text-2xl font-bold text-slate-100">{title}</h2>
        </div>
        <p className="text-slate-400 text-sm mb-6 leading-relaxed">{desc}</p>
      </div>
      <button
        onClick={onClick}
        className={`w-full py-3.5 ${colorTheme.bg} outline-none ${colorTheme.hover} text-white shadow-lg ${colorTheme.shadow} rounded-xl font-bold transition-all duration-200 mb-2 active:scale-[0.98]`}
      >開始測驗</button>
      <Sparkline data={history.map((h: any) => h.time)} colorTheme={colorTheme} />
    </motion.div>
  );
}
