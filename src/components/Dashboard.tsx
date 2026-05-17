import { ArrowUpCircle, ArrowDownCircle, TrendingUp, Users, AlertCircle, BrainCircuit, FileText, Edit2, Trash2 } from 'lucide-react';
import { Transaction } from '../types';
import { formatCurrency, cn } from '../lib/utils';
import { motion } from 'motion/react';
import React, { useState } from 'react';

interface DashboardProps {
  transactions: Transaction[];
  totals: {
    paona: number;
    dena: number;
    net: number;
    totalCount: number;
    pendingCount: number;
  };
  userName: string;
  onGenerateBill: (t: Transaction) => void;
  onEdit?: (t: Transaction) => void;
  onDelete?: (id: string) => void;
}

export default function Dashboard({ transactions, totals, onGenerateBill, onEdit, onDelete }: DashboardProps) {
  const [aiInsight, setAiInsight] = useState<string | null>(null);
  const [isLoadingAi, setIsLoadingAi] = useState(false);

  const stats = {
    totalPaona: totals.paona,
    totalDena: totals.dena,
    paidCount: transactions.filter(t => t.status === 'paid').length,
    pendingCount: totals.pendingCount,
  };

  const netBalance = totals.net;

  const fetchAiInsight = async () => {
    setIsLoadingAi(true);
    try {
      const response = await fetch('/api/gemini/insight', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transactions }),
      });
      const data = await response.json();
      setAiInsight(data.insight);
    } catch (error) {
      setAiInsight("দুঃখিত, এই মুহূর্তে পরামর্শ দেওয়া সম্ভব হচ্ছে না।");
    } finally {
      setIsLoadingAi(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard 
          title="মোট পাওনা (Receivable)" 
          amount={stats.totalPaona} 
          icon={<ArrowUpCircle size={24} className="text-emerald-500" />}
          color="border-emerald-100 bg-emerald-50/30"
          subtitle="বাকি টাকা যা আপনি পাবেন"
        />
        <StatCard 
          title="মোট দেনা (Payable)" 
          amount={stats.totalDena} 
          icon={<ArrowDownCircle size={24} className="text-orange-500" />}
          color="border-orange-100 bg-orange-50/30"
          subtitle="বাকি টাকা যা আপনাকে দিতে হবে"
        />
        <StatCard 
          title="নিট ব্যালেন্স" 
          amount={netBalance} 
          icon={<TrendingUp size={24} className={netBalance >= 0 ? "text-blue-500" : "text-rose-500"} />}
          color={netBalance >= 0 ? "border-blue-100 bg-blue-50/30" : "border-rose-100 bg-rose-50/30"}
          subtitle="আপনার বর্তমান আর্থিক অবস্থা"
          isNet
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Recent Pending Transactions */}
        <div className="lg:col-span-2 bg-white rounded-3xl border border-[#E1E3E8] p-6 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold text-lg flex items-center gap-2">
              <AlertCircle size={20} className="text-indigo-600" />
              জরুরী লেনদেনসমূহ (বকেয়া)
            </h3>
            <span className="text-[10px] font-black text-white bg-indigo-600 px-3 py-1 rounded-full uppercase tracking-tighter">
              {stats.pendingCount} টি পেন্ডিং
            </span>
          </div>
          
          <div className="space-y-3">
            {transactions.filter(t => t.status === 'pending').slice(0, 5).map((t) => (
              <div key={t.id} className="group flex items-center justify-between p-4 rounded-2xl border border-gray-50 hover:border-indigo-100 hover:bg-indigo-50/30 transition-all cursor-default">
                <div className="flex items-center gap-4">
                  <div className={cn(
                    "w-12 h-12 rounded-xl flex items-center justify-center shadow-sm",
                    t.type === 'paona' ? "bg-emerald-50 text-emerald-600" : "bg-orange-50 text-orange-600"
                  )}>
                    {t.type === 'paona' ? <ArrowUpCircle size={24} /> : <ArrowDownCircle size={24} />}
                  </div>
                  <div>
                    <p className="font-bold text-[#1A1C1E]">{t.personName}</p>
                    <p className="text-[10px] text-gray-400 font-medium">{new Date(t.date).toLocaleDateString('bn-BD', { day: 'numeric', month: 'long' })}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className={cn("font-black text-lg", t.type === 'paona' ? "text-emerald-600" : "text-orange-600")}>
                    {t.type === 'paona' ? '+' : '-'}{formatCurrency(t.amount)}
                  </p>
                  <div className="flex items-center justify-end gap-2 mt-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button 
                      onClick={() => onEdit && onEdit(t)}
                      className="text-[10px] font-bold text-blue-600 hover:underline"
                    >
                      এডিট
                    </button>
                    <span className="text-gray-300">|</span>
                    <button 
                      onClick={() => onGenerateBill(t)}
                      className="text-[10px] font-bold text-indigo-600 hover:underline"
                    >
                      ভাউচার
                    </button>
                    <span className="text-gray-300">|</span>
                    <button 
                      onClick={() => onDelete && onDelete(t.id)}
                      className="text-[10px] font-bold text-rose-600 hover:underline"
                    >
                      মুছুন
                    </button>
                  </div>
                </div>
              </div>
            ))}
            {transactions.filter(t => t.status === 'pending').length === 0 && (
              <div className="py-20 text-center border-2 border-dashed border-gray-100 rounded-3xl">
                <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4 text-gray-200">
                  <Users size={32} />
                </div>
                <p className="text-gray-400 font-bold">বর্তমানে কোনো বকেয়া লেনদেন নেই</p>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-8">
          {/* AI Insight Section */}
          <div className="bg-gradient-to-br from-indigo-700 via-indigo-600 to-indigo-800 rounded-3xl p-6 text-white shadow-xl relative overflow-hidden group">
            <BrainCircuit className="absolute -right-8 -bottom-8 w-40 h-40 text-white/5 group-hover:scale-110 transition-transform duration-700" />
            <div className="relative z-10 space-y-5">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-white/10 rounded-lg">
                  <BrainCircuit size={20} className="text-indigo-200" />
                </div>
                <h3 className="text-lg font-bold tracking-tight">AI আর্থিক সহকারী</h3>
              </div>
              
              <p className="text-indigo-100/80 text-xs leading-relaxed font-medium">
                আপনার লেনদেন ইতিহাস বিশ্লেষণ করে AI পাওনা আদায় এবং খরচ নিয়ন্ত্রণে বিশেষ পরামর্শ দিবে।
              </p>

              {aiInsight ? (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="bg-white/10 backdrop-blur-xl rounded-2xl p-4 border border-white/20 shadow-inner"
                >
                  <p className="text-sm font-bold leading-snug">{aiInsight}</p>
                </motion.div>
              ) : (
                <button 
                  onClick={fetchAiInsight}
                  disabled={isLoadingAi || transactions.length === 0}
                  className="w-full py-4 bg-white text-indigo-700 rounded-2xl font-black text-sm shadow-lg hover:shadow-white/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50 active:scale-95"
                >
                  {isLoadingAi ? (
                    <>
                      <div className="w-4 h-4 border-2 border-indigo-700 border-t-transparent rounded-full animate-spin" />
                      বিশ্লেষণ চলছে...
                    </>
                  ) : (
                    'বিশেষ পরামর্শ নিন'
                  )}
                </button>
              )}
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-[#E1E3E8] p-6 shadow-sm">
             <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
               <TrendingUp size={18} className="text-emerald-500" />
               দ্রুত পরিসংখ্যান
             </h3>
             <div className="grid grid-cols-2 gap-3">
                <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100">
                  <p className="text-[10px] font-bold text-gray-400 uppercase">মোট লেনদেন</p>
                  <p className="text-xl font-black text-gray-900">{transactions.length}</p>
                </div>
                <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100">
                  <p className="text-[10px] font-bold text-gray-400 uppercase">পরিশোধিত</p>
                  <p className="text-xl font-black text-blue-600">{stats.paidCount}</p>
                </div>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, amount, icon, color, subtitle, isNet = false }: { title: string, amount: number, icon: React.ReactNode, color: string, subtitle: string, isNet?: boolean }) {
  return (
    <div className={cn("p-5 md:p-6 rounded-[2rem] border transition-all hover:scale-[1.02] cursor-default flex md:flex-col items-center md:items-start justify-between md:justify-start gap-4", color)}>
      <div className="flex items-center justify-between md:w-full order-2 md:order-1">
        <div className="p-2 md:p-2.5 bg-white rounded-xl md:rounded-2xl shadow-sm border border-black/5">
          {icon}
        </div>
      </div>
      <div className="space-y-1 order-1 md:order-2 flex-1">
        <span className="text-[10px] md:text-xs font-black text-gray-500 uppercase tracking-widest block mb-0.5 md:mb-6">{title}</span>
        <h4 className={cn("text-xl md:text-3xl font-black tracking-tighter", isNet && amount < 0 ? "text-rose-600" : "text-[#1A1C1E]")}>
          {isNet && amount > 0 ? '+' : ''}{formatCurrency(amount)}
        </h4>
        <p className="hidden md:block text-[10px] text-gray-500 font-bold uppercase tracking-tight">{subtitle}</p>
      </div>
    </div>
  );
}
