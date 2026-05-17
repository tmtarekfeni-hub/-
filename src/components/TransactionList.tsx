import { CheckCircle2, Circle, Edit2, Trash2, FileText, Calendar, User } from 'lucide-react';
import { Transaction } from '../types';
import { formatCurrency, cn } from '../lib/utils';
import { format } from 'date-fns';
import { bn } from 'date-fns/locale';

interface TransactionListProps {
  transactions: Transaction[];
  onEdit: (t: Transaction) => void;
  onDelete: (id: string) => void;
  onToggleStatus: (id: string) => void;
  onGenerateBill: (t: Transaction) => void;
}

export default function TransactionList({ transactions, onEdit, onDelete, onToggleStatus, onGenerateBill }: TransactionListProps) {
  if (transactions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 bg-white rounded-3xl border border-dashed border-gray-200">
        <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center text-gray-300 mb-4">
          <History size={32} />
        </div>
        <p className="text-gray-500 font-medium">এখনও কোনো লেনদেন রেকর্ড করা হয়নি</p>
        <p className="text-sm text-gray-400">নতুন লেনদেন যোগ করতে উপরোক্ত বাটনে ক্লিক করুন</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100">
              <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">তারিখ ও ব্যক্তি</th>
              <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">ধরন ও বর্ণনা</th>
              <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">পরিমাণ</th>
              <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">অবস্থা</th>
              <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider text-right">অ্যাকশন</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {transactions.map((t) => (
              <tr key={t.id} className="hover:bg-gray-50/50 transition-colors group">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center text-gray-500">
                      <User size={16} />
                    </div>
                    <div>
                      <p className="font-bold text-sm text-[#1A1C1E]">{t.personName}</p>
                      <p className="text-[10px] text-gray-400 flex items-center gap-1">
                        <Calendar size={10} />
                        {format(new Date(t.date), 'dd MMMM, yyyy', { locale: bn })}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="flex flex-col gap-1">
                    <span className={cn(
                      "text-[10px] font-bold px-2 py-0.5 rounded-full w-fit uppercase",
                      t.type === 'paona' ? "bg-emerald-50 text-emerald-600" : "bg-orange-50 text-orange-600"
                    )}>
                      {t.type === 'paona' ? 'পাওনা' : 'দেনা'}
                    </span>
                    <p className="text-sm text-gray-600 line-clamp-1">{t.note || 'কোনো বর্ণনা নেই'}</p>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <p className={cn(
                    "font-black text-sm",
                    t.type === 'paona' ? "text-emerald-600" : "text-orange-600"
                  )}>
                    {t.type === 'paona' ? '+' : '-'}{formatCurrency(t.amount)}
                  </p>
                </td>
                <td className="px-6 py-4">
                  <button 
                    onClick={() => onToggleStatus(t.id)}
                    className={cn(
                      "flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all",
                      t.status === 'paid' 
                        ? "bg-blue-50 text-blue-600 border border-blue-100" 
                        : "bg-amber-50 text-amber-600 border border-amber-100"
                    )}
                  >
                    {t.status === 'paid' ? <CheckCircle2 size={14} /> : <Circle size={14} />}
                    {t.status === 'paid' ? 'পরিশোধিত' : 'বাকি'}
                  </button>
                </td>
                <td className="px-6 py-4 text-right">
                  <div className="flex items-center justify-end gap-1 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                    <button 
                      onClick={() => onGenerateBill(t)}
                      className="p-2 text-indigo-600 bg-indigo-50/50 md:bg-transparent md:text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                      title="বিল তৈরি করুন"
                    >
                      <FileText size={18} />
                    </button>
                    <button 
                      onClick={() => onEdit(t)}
                      className="p-2 text-blue-600 bg-blue-50/50 md:bg-transparent md:text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                      title="এডিট"
                    >
                      <Edit2 size={18} />
                    </button>
                    <button 
                      onClick={() => onDelete(t.id)}
                      className="p-2 text-rose-600 bg-rose-50/50 md:bg-transparent md:text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                      title="মুছুন"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function History({ size }: { size: number }) {
  return (
    <svg 
      xmlns="http://www.w3.org/2000/svg" 
      width={size} 
      height={size} 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round"
    >
      <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
      <path d="m12 7v5l4 2" />
    </svg>
  );
}
