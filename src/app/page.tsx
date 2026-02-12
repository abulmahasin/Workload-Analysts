"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { 
  Plus, Trash2, AlertCircle, Info, CheckCircle2, 
  Activity, Calendar, Sparkles, BrainCircuit,
  Clock, BarChart3, Loader2
} from 'lucide-react';
import { PieChart as RePie, Pie, Cell, ResponsiveContainer } from 'recharts';

type Periode = 'Harian' | 'Mingguan' | 'Bulanan' | 'Tahunan';

interface Tugas {
  id: number;
  nama: string;
  durasi: number;
  frekuensi: number;
}

export default function ABKPage() {
  const [tasks, setTasks] = useState<Tugas[]>([]);
  const [taskName, setTaskName] = useState('');
  const [duration, setDuration] = useState<string>('');
  const [frequency, setFrequency] = useState<string>('');
  const [period, setPeriod] = useState<Periode>('Bulanan');
  const [isClient, setIsClient] = useState(false);
  
  // AI State
  const [aiReview, setAiReview] = useState<string>('');
  const [isLoadingAI, setIsLoadingAI] = useState(false);

  // Konfigurasi WKE
  const WKE_CONFIG = useMemo(() => {
    const dailyWKE = 6.4; 
    switch (period) {
      case 'Harian': return dailyWKE;
      case 'Mingguan': return dailyWKE * 5;
      case 'Bulanan': return dailyWKE * 20;
      case 'Tahunan': return dailyWKE * 240;
      default: return 128;
    }
  }, [period]);

  useEffect(() => {
    setIsClient(true);
    const saved = localStorage.getItem('abk-tasks-v5');
    if (saved) setTasks(JSON.parse(saved));
  }, []);

  useEffect(() => {
    if (isClient) localStorage.setItem('abk-tasks-v5', JSON.stringify(tasks));
  }, [tasks, isClient]);

  const addTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskName.trim() || !duration || !frequency) return;

    const newTask = { 
      id: Date.now(), 
      nama: taskName.trim(), 
      durasi: parseFloat(duration), 
      frekuensi: parseInt(frequency) 
    };
    setTasks([newTask, ...tasks]);
    setTaskName(''); setDuration(''); setFrequency('');
    setAiReview('');
  };

  const totalBeban = useMemo(() => tasks.reduce((acc, t) => acc + t.durasi * t.frekuensi, 0), [tasks]);
  const fteNum = parseFloat((totalBeban / WKE_CONFIG).toFixed(2)) || 0;

  // FUNGSI PANGGIL AI
  const fetchAIReview = async () => {
    if (tasks.length === 0) return;
    setIsLoadingAI(true);
    setAiReview('');
    
    try {
      const response = await fetch('/api/ai-review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          tasks, 
          period, 
          fte: fteNum, 
          totalHours: totalBeban, 
          wke: WKE_CONFIG 
        }),
      });

      const data = await response.json();
      
      if (data.review) {
        setAiReview(data.review);
      } else {
        setAiReview(data.error || "Gagal mendapatkan respon AI.");
      }
    } catch (err) {
      setAiReview("Koneksi ke server bermasalah.");
    } finally {
      setIsLoadingAI(false);
    }
  };

  const getStatus = () => {
    if (fteNum > 1.1) return { label: "Overload", color: "text-red-600", bg: "bg-red-50", border: "border-red-200", icon: <AlertCircle size={14} className="text-red-600" /> };
    if (fteNum < 0.7) return { label: "Under Capacity", color: "text-yellow-600", bg: "bg-yellow-50", border: "border-yellow-200", icon: <BarChart3 size={14} className="text-yellow-600" /> };
    return { label: "Optimal", color: "text-green-600", bg: "bg-green-50", border: "border-green-200", icon: <CheckCircle2 size={14} className="text-green-600" /> };
  };

  if (!isClient) return null;

  return (
    <div className="min-h-screen bg-gray-100 font-sans text-gray-900">
      {/* NAVIGATION - SOLID COLORS */}
      <nav className="sticky top-0 z-10 bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-blue-600 p-1.5 rounded-lg text-white"><Activity size={20} /></div>
            <span className="font-bold text-lg tracking-tight">CheckYour<span className="text-blue-600">Work</span></span>
          </div>
          <div className="bg-gray-100 p-1 rounded-lg">
            {['Harian', 'Mingguan', 'Bulanan', 'Tahunan'].map((p) => (
              <button 
                key={p} 
                onClick={() => setPeriod(p as Periode)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-none ${
                  period === p 
                    ? 'bg-white text-blue-600 border border-gray-200' 
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 pt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* KOLOM KIRI: FORM & AI - SOLID COLORS */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h2 className="text-[11px] font-bold text-gray-500 uppercase tracking-widest mb-6 flex items-center gap-2">
                <Plus size={14} className="text-blue-600" /> Input Aktivitas
              </h2>
              <form onSubmit={addTask} className="space-y-4">
                <div>
                  <label className="text-[10px] font-bold text-gray-500 ml-1 mb-1 block">NAMA TUGAS</label>
                  <input 
                    placeholder="Contoh: Rapat Koordinasi" 
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-300 rounded-lg text-sm text-gray-900"
                    value={taskName} onChange={e => setTaskName(e.target.value)}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-bold text-gray-500 ml-1 mb-1 block">DURASI (JAM)</label>
                    <input 
                      type="number" step="0.5" placeholder="0.5"
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-300 rounded-lg text-sm text-gray-900"
                      value={duration} onChange={e => setDuration(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-gray-500 ml-1 mb-1 block">FREKUENSI</label>
                    <input 
                      type="number" placeholder="1"
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-300 rounded-lg text-sm text-gray-900"
                      value={frequency} onChange={e => setFrequency(e.target.value)}
                    />
                  </div>
                </div>
                <button 
                  type="submit" 
                  className="w-full bg-gray-900 hover:bg-gray-800 text-white py-3.5 rounded-lg font-bold flex justify-center items-center gap-2 mt-2"
                >
                  <Plus size={18} /> Simpan Data
                </button>
              </form>
            </div>

            {/* AI INSIGHTS CARD - SOLID DARK */}
            <div className="bg-gray-900 rounded-lg p-6 text-white border border-gray-800">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold tracking-widest text-blue-300 uppercase">AI Workload Analyst</span>
                </div>
                <button 
                  onClick={fetchAIReview}
                  disabled={isLoadingAI || tasks.length === 0}
                  className={`
                    p-2.5 rounded-lg font-bold flex items-center justify-center gap-2
                    ${isLoadingAI || tasks.length === 0 
                      ? 'bg-gray-800 text-gray-500 cursor-not-allowed' 
                      : 'bg-blue-600 text-white hover:bg-blue-700'}
                  `}
                >
                  {isLoadingAI ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      <span className="text-[10px] font-bold uppercase tracking-widest">Menganalisa...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles size={18} />
                      <span className="text-[10px] font-bold uppercase tracking-widest">Analisa AI</span>
                    </>
                  )}
                </button>
              </div>
              <div className="bg-gray-800 rounded-lg p-4 min-h-[100px] border border-gray-700">
                <p className="text-xs text-gray-300 leading-relaxed italic">
                  {aiReview ? `"${aiReview}"` : (tasks.length > 0 ? "Siap dianalisa. Klik tombol di atas." : "Tambahkan tugas untuk melihat analisa AI.")}
                </p>
              </div>
            </div>
          </div>

          {/* KOLOM KANAN: ANALISA & LIST - SOLID COLORS */}
          <div className="lg:col-span-8 space-y-6">
            
            {/* STATS OVERVIEW - SOLID COLORS */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* FTE CARD */}
              <div className="md:col-span-2 bg-white rounded-lg border border-gray-200 p-8">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-[11px] font-bold text-gray-500 uppercase tracking-widest mb-2">Analisa Kapasitas (FTE)</p>
                    <div className="flex items-baseline gap-2">
                      <h3 className={`text-6xl font-black tracking-tighter ${getStatus().color}`}>{fteNum}</h3>
                      <span className="text-gray-400 font-medium text-sm">/ 1.0 Indeks</span>
                    </div>
                    <div className={`mt-4 inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[10px] font-black border ${getStatus().bg} ${getStatus().color} ${getStatus().border}`}>
                      {getStatus().icon} {getStatus().label.toUpperCase()}
                    </div>
                  </div>
                  
                  {/* Legend */}
                  <div className="hidden sm:block border-l border-gray-200 pl-6 space-y-3">
                    <div className="flex items-start gap-3">
                      <div className="w-2 h-2 rounded-full bg-red-600 mt-1"></div>
                      <div>
                        <p className="text-[10px] font-black text-gray-900 leading-none">OVERLOAD (&gt;1.10)</p>
                        <p className="text-[9px] text-gray-500 leading-tight">Beban kerja berlebih.</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="w-2 h-2 rounded-full bg-green-600 mt-1"></div>
                      <div>
                        <p className="text-[10px] font-black text-gray-900 leading-none">OPTIMAL (0.7 - 1.1)</p>
                        <p className="text-[9px] text-gray-500 leading-tight">Kapasitas kerja sehat.</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="w-2 h-2 rounded-full bg-yellow-600 mt-1"></div>
                      <div>
                        <p className="text-[10px] font-black text-gray-900 leading-none">UNDERLOAD (&lt;0.70)</p>
                        <p className="text-[9px] text-gray-500 leading-tight">Kelebihan kapasitas.</p>
                      </div>
                    </div>
                  </div>
                </div>
                
                {/* FTE Explanation */}
                <div className="mt-8 pt-6 border-t border-gray-200">
                  <div className="flex items-center gap-2 text-gray-500 mb-2">
                    <AlertCircle size={12} />
                    <span className="text-[10px] font-bold uppercase tracking-wider">Apa itu FTE?</span>
                  </div>
                  <p className="text-[11px] text-gray-600 leading-relaxed italic">
                    Full-Time Equivalent (FTE) adalah metode ukur beban kerja. 
                    Angka <span className="font-bold">1.0</span> setara dengan satu orang bekerja penuh.
                  </p>
                </div>
              </div>

              {/* Jam Kerja Card */}
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <p className="text-[11px] font-bold text-gray-500 uppercase tracking-widest mb-3">Total Durasi</p>
                
                <div className="flex items-center gap-3 text-gray-900 mb-4">
                  <div className="bg-blue-100 p-2 rounded-lg text-blue-700">
                    <Clock size={20} />
                  </div>
                  <span className="text-2xl font-black">
                    {totalBeban.toFixed(1)} <span className="text-xs font-bold text-gray-500 uppercase">Jam</span>
                  </span>
                </div>

                <div className="w-full bg-gray-200 h-2 rounded-full overflow-hidden">
                  <div 
                    className={`h-full rounded-full ${fteNum > 1.1 ? 'bg-red-600' : 'bg-blue-600'}`} 
                    style={{ width: `${Math.min((totalBeban / WKE_CONFIG) * 100, 100)}%` }}
                  />
                </div>
                
                <div className="flex justify-between items-center mt-2 mb-6">
                  <span className="text-[9px] font-bold text-gray-500 uppercase">Progress</span>
                  <span className="text-[9px] font-bold text-gray-700 uppercase">Limit: {WKE_CONFIG}h</span>
                </div>

                {/* WKE Explanation */}
                <div className="pt-4 border-t border-gray-200">
                  <div className="flex items-center gap-2 text-gray-500 mb-1">
                    <Info size={12} />
                    <span className="text-[10px] font-bold uppercase tracking-wider">Info Kapasitas</span>
                  </div>
                  <p className="text-[10px] text-gray-600 leading-relaxed">
                    Limit dari 8 jam kerja - faktor istirahat 20% (Waktu Kerja Efektif).
                  </p>
                </div>
              </div>
            </div>

            {/* TASK LIST - SOLID COLORS */}
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <div className="px-6 py-5 border-b border-gray-200 flex justify-between items-center bg-gray-50">
                <h3 className="text-xs font-black text-gray-900 flex items-center gap-2 tracking-widest">
                  <Calendar size={16} className="text-blue-600" /> DAFTAR AKTIVITAS
                </h3>
                <button 
                  onClick={() => { if(confirm('Hapus semua data?')) setTasks([]) }}
                  className="text-[10px] font-bold text-gray-500 hover:text-red-600 transition-colors uppercase tracking-widest"
                >
                  Clear All
                </button>
              </div>
              
              <div className="divide-y divide-gray-100 max-h-[400px] overflow-y-auto">
                {tasks.length === 0 ? (
                  <div className="p-16 text-center">
                    <div className="bg-gray-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                      <BarChart3 className="text-gray-400" size={32} />
                    </div>
                    <p className="text-sm text-gray-500 font-medium">Belum ada aktivitas yang dicatat.</p>
                  </div>
                ) : (
                  tasks.map(t => (
                    <div key={t.id} className="group p-5 flex items-center justify-between hover:bg-blue-50">
                      <div className="flex items-center gap-5">
                        <div className="w-12 h-12 bg-white border border-gray-200 rounded-lg flex flex-col items-center justify-center">
                          <span className="text-xs font-black text-blue-700">{(t.durasi * t.frekuensi).toFixed(1)}</span>
                          <span className="text-[8px] font-bold text-gray-500 uppercase leading-none">Jam</span>
                        </div>
                        <div>
                          <h4 className="text-sm font-bold text-gray-900">{t.nama}</h4>
                          <p className="text-[10px] text-gray-500 font-bold uppercase tracking-tighter mt-0.5">
                            {t.durasi}h <span className="mx-1 text-gray-400">×</span> {t.frekuensi} Frekuensi
                          </p>
                        </div>
                      </div>
                      <button 
                        onClick={() => setTasks(tasks.filter(x => x.id !== t.id))}
                        className="p-2.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg opacity-0 group-hover:opacity-100"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}