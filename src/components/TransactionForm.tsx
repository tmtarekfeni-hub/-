import React, { useState, useEffect, useMemo } from 'react';
import { X, Save, AlertCircle } from 'lucide-react';
import { Transaction, TransactionType } from '../types';
import { motion } from 'motion/react';
import { cn, formatCurrency } from '../lib/utils';

interface TransactionFormProps {
  transaction: Transaction | null;
  allTransactions: Transaction[];
  onClose: () => void;
  onSave: (t: Transaction) => void;
}

export default function TransactionForm({ transaction, allTransactions, onClose, onSave }: TransactionFormProps) {
  const [formData, setFormData] = useState<Omit<Transaction, 'id'>>({
    type: 'paona',
    personName: '',
    amount: 0,
    date: new Date().toISOString().split('T')[0],
    note: '',
    status: 'pending',
  });

  const existingNames = Array.from(new Set(allTransactions.map(t => t.personName)));

  const currentPersonBalance = useMemo(() => {
    if (!formData.personName) return null;
    const personTransactions = allTransactions.filter(t => 
      t.personName.toLowerCase() === formData.personName.toLowerCase()
    );
    
    const paona = personTransactions.filter(t => t.type === 'paona').reduce((sum, t) => sum + t.amount, 0);
    const dena = personTransactions.filter(t => t.type === 'dena').reduce((sum, t) => sum + t.amount, 0);
    
    return paona - dena;
  }, [formData.personName, allTransactions]);

  useEffect(() => {
    if (transaction) {
      setFormData({
        type: transaction.type,
        personName: transaction.personName,
        amount: transaction.amount,
        date: new Date(transaction.date).toISOString().split('T')[0],
        note: transaction.note,
        status: transaction.status,
      });
    }
  }, [transaction]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.personName || formData.amount <= 0) return;

    onSave({
      id: transaction?.id || Math.random().toString(36).substr(2, 9),
      ...formData,
      date: new Date(formData.date).toISOString(),
    });
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/60 backdrop-blur-md z-[60] flex items-center justify-center p-0 md:p-4"
    >
      <motion.div 
        initial={{ scale: 0.95, opacity: 0, y: 100 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0, y: 100 }}
        className="bg-white w-full h-full md:h-auto md:max-w-lg md:rounded-[2.5rem] shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="p-6 md:p-8 border-b border-gray-100 flex items-center justify-between bg-white sticky top-0 z-10">
          <h3 className="text-xl md:text-2xl font-black text-[#1A1C1E] tracking-tight">
            {transaction ? 'লেনদেন এডিট করুন' : 'নতুন লেনদেন'}
          </h3>
          <button onClick={onClose} className="p-2.5 hover:bg-gray-100 rounded-xl transition-all text-gray-400 active:scale-90">
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6 custom-scrollbar pb-32 md:pb-8">
          {/* Type Selector */}
          <div className="flex p-1 bg-gray-100 rounded-2xl">
            <button
              type="button"
              onClick={() => setFormData(prev => ({ ...prev, type: 'paona' }))}
              className={cn(
                "flex-1 py-3 rounded-xl text-sm font-bold transition-all",
                formData.type === 'paona' 
                  ? "bg-white text-emerald-600 shadow-sm" 
                  : "text-gray-500 hover:text-gray-700"
              )}
            >
              আমি পাব (পাওনা)
            </button>
            <button
              type="button"
              onClick={() => setFormData(prev => ({ ...prev, type: 'dena' }))}
              className={cn(
                "flex-1 py-3 rounded-xl text-sm font-bold transition-all",
                formData.type === 'dena' 
                  ? "bg-white text-orange-600 shadow-sm" 
                  : "text-gray-500 hover:text-gray-700"
              )}
            >
              আমি দিব (দেনা)
            </button>
          </div>

          <div className="space-y-5">
            {/* Person Name */}
            <div className="space-y-2">
              <div className="flex items-center justify-between ml-1">
                <label className="text-xs font-bold text-gray-500 uppercase">ব্যক্তির নাম</label>
                {currentPersonBalance !== null && (
                  <span className={cn(
                    "text-[10px] font-bold px-2 py-0.5 rounded-full ring-1",
                    currentPersonBalance > 0 ? "bg-emerald-50 text-emerald-600 ring-emerald-100" : 
                    currentPersonBalance < 0 ? "bg-orange-50 text-orange-600 ring-orange-100" : "bg-gray-100 text-gray-500 ring-gray-200"
                  )}>
                    বর্তমান হিসেব: {formatCurrency(Math.abs(currentPersonBalance))} 
                    {currentPersonBalance > 0 ? ' (পাবেন)' : currentPersonBalance < 0 ? ' (দিবেন)' : ''}
                  </span>
                )}
              </div>
              <input 
                type="text" 
                required
                list="person-names"
                placeholder="যেমন: রহিম সাহেব"
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all outline-none font-medium"
                value={formData.personName}
                onChange={(e) => setFormData(prev => ({ ...prev, personName: e.target.value }))}
              />
              <datalist id="person-names">
                {existingNames.map(name => (
                  <option key={name} value={name} />
                ))}
              </datalist>
            </div>

            {/* Quick Settle */}
            {currentPersonBalance !== null && currentPersonBalance !== 0 && (
              <div className="p-4 bg-indigo-50/50 rounded-2xl border border-indigo-100/50 flex flex-col gap-3">
                <div className="flex items-center gap-2">
                  <AlertCircle size={14} className="text-indigo-500" />
                  <span className="text-xs font-bold text-indigo-700">দ্রুত সেটেলমেন্ট (Quick Settle)</span>
                </div>
                <div className="flex gap-2">
                  <button 
                    type="button"
                    onClick={() => {
                      setFormData(prev => ({ 
                        ...prev, 
                        amount: Math.abs(currentPersonBalance),
                        type: currentPersonBalance > 0 ? 'dena' : 'paona',
                        note: `পুরো হিসাব সমন্বয় (${prev.personName})`,
                        status: 'paid'
                      }));
                    }}
                    className="flex-1 bg-white text-indigo-600 border border-indigo-200 py-2 rounded-lg text-[10px] font-bold hover:bg-indigo-50 transition-colors"
                  >
                    সবটুকু পরিশোধ
                  </button>
                  <button 
                    type="button"
                    onClick={() => {
                      const half = Math.abs(currentPersonBalance) / 2;
                      setFormData(prev => ({ 
                        ...prev, 
                        amount: half,
                        type: currentPersonBalance > 0 ? 'dena' : 'paona',
                        note: `অর্ধেক হিসাব সমন্বয় (${prev.personName})`,
                        status: 'pending'
                      }));
                    }}
                    className="flex-1 bg-white text-indigo-600 border border-indigo-200 py-2 rounded-lg text-[10px] font-bold hover:bg-indigo-50 transition-colors"
                  >
                    অর্ধেক পরিশোধ
                  </button>
                </div>
              </div>
            )}

            {/* Amount */}
            <div className="space-y-2">
              <div className="flex items-center justify-between ml-1">
                <label className="text-xs font-bold text-gray-500 uppercase">টাকার পরিমাণ (BDT)</label>
                {formData.amount > 0 && currentPersonBalance !== null && (
                   <span className="text-[10px] font-bold text-gray-400">
                     নতুন ব্যালেন্স হবে: {formatCurrency(Math.abs(currentPersonBalance + (formData.type === 'paona' ? formData.amount : -formData.amount)))}
                   </span>
                )}
              </div>
              <input 
                type="number" 
                required
                min="0.1"
                step="any"
                placeholder="0.00"
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all outline-none font-black text-lg"
                value={formData.amount || ''}
                onChange={(e) => setFormData(prev => ({ ...prev, amount: Number(e.target.value) }))}
              />
            </div>

            {/* Date & Status */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-bold text-gray-500 uppercase ml-1">তারিখ</label>
                <input 
                  type="date" 
                  required
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all outline-none font-medium"
                  value={formData.date}
                  onChange={(e) => setFormData(prev => ({ ...prev, date: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-gray-500 uppercase ml-1">অবস্থা</label>
                <select 
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all outline-none font-medium appearance-none"
                  value={formData.status}
                  onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value as any }))}
                >
                  <option value="pending">বাকি</option>
                  <option value="paid">পরিশোধিত</option>
                </select>
              </div>
            </div>

            {/* Note */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-500 uppercase ml-1">বর্ণনা (ঐচ্ছিক)</label>
              <textarea 
                rows={3}
                placeholder="লেনদেনের কোনো বিশেষ তথ্য থাকলে দিন..."
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all outline-none font-medium"
                value={formData.note}
                onChange={(e) => setFormData(prev => ({ ...prev, note: e.target.value }))}
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-4 pt-4">
            <button 
              type="button"
              onClick={onClose}
              className="flex-1 py-4 px-6 border border-gray-200 rounded-2xl font-bold text-gray-500 hover:bg-gray-50 transition-colors"
            >
              বাতিল করুন
            </button>
            <button 
              type="submit"
              className="flex-3 py-4 px-6 bg-indigo-600 text-white rounded-2xl font-bold hover:bg-indigo-700 transition-all flex items-center justify-center gap-2 active:scale-95 shadow-lg shadow-indigo-600/20"
            >
              <Save size={18} />
              সংরক্ষণ করুন
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}
