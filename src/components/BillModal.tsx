import { X, Download, Printer, Share2, Wallet } from 'lucide-react';
import { Transaction } from '../types';
import { formatCurrency, cn } from '../lib/utils';
import { motion } from 'motion/react';
import { format } from 'date-fns';
import { bn } from 'date-fns/locale';

interface BillModalProps {
  transaction: Transaction;
  businessName: string;
  onClose: () => void;
}

export default function BillModal({ transaction, businessName, onClose }: BillModalProps) {
  const handlePrint = () => {
    window.print();
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/60 backdrop-blur-md z-[100] flex items-center justify-center p-4 sm:p-8"
    >
      <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="px-8 py-4 border-b border-gray-100 flex items-center justify-between no-print">
          <h3 className="font-bold text-gray-500 uppercase tracking-widest text-xs">বিল প্রিভিউ</h3>
          <div className="flex items-center gap-2">
            <button onClick={handlePrint} className="p-2 hover:bg-indigo-50 text-indigo-600 rounded-xl transition-colors">
              <Printer size={20} />
            </button>
            <button onClick={onClose} className="p-2 hover:bg-gray-100 text-gray-400 rounded-xl transition-colors">
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Bill Content */}
        <div className="flex-1 p-8 sm:p-12 overflow-y-auto" id="printable-bill">
          <div className="space-y-12">
            {/* Business Header */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-xl rotate-3">
                  <Wallet size={32} />
                </div>
                <div>
                  <h2 className="text-2xl font-black text-[#1A1C1E]">{businessName}</h2>
                  <p className="text-sm text-gray-400 font-bold uppercase tracking-tighter">অফিসিয়াল পেমেন্ট স্লিপ</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-xs font-bold text-gray-400 uppercase">ইনভয়েস নম্বর</p>
                <p className="text-lg font-black text-gray-800">#{transaction.id.toUpperCase()}</p>
                <p className="text-xs text-gray-400">{format(new Date(), 'dd MMMM, yyyy', { locale: bn })}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-12 bg-gray-50/50 p-8 rounded-3xl border border-gray-100">
              <div className="space-y-4">
                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">বিলের বিবরণ</p>
                <div>
                  <h4 className="font-bold text-gray-500 text-xs">মূল ব্যক্তি</h4>
                  <p className="text-xl font-bold text-gray-900">{transaction.personName}</p>
                </div>
                <div>
                  <h4 className="font-bold text-gray-500 text-xs">তারিখ</h4>
                  <p className="text-sm font-medium">{format(new Date(transaction.date), 'dd MMMM, yyyy', { locale: bn })}</p>
                </div>
              </div>
              <div className="text-right space-y-4">
                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">বিলের ধরন</p>
                <div className={cn(
                  "inline-block px-4 py-1.5 rounded-full text-xs font-black uppercase",
                  transaction.type === 'paona' ? "bg-emerald-50 text-emerald-600 border border-emerald-100" : "bg-orange-50 text-orange-600 border border-orange-100"
                )}>
                  {transaction.type === 'paona' ? 'প্রাপ্য (Receivable)' : 'দেয় (Payable)'}
                </div>
                <div>
                   <h4 className="font-bold text-gray-500 text-xs">অবস্থা</h4>
                   <p className={cn("font-bold", transaction.status === 'paid' ? "text-blue-600" : "text-amber-600")}>
                    {transaction.status === 'paid' ? 'পরিশোধিত' : 'অপরিশোধিত / বাকি'}
                   </p>
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <table className="w-full">
                <thead>
                  <tr className="border-b-2 border-gray-900 text-left">
                    <th className="py-4 font-black uppercase text-xs">বিবরণ</th>
                    <th className="py-4 font-black uppercase text-xs text-right">পরিমাণ</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-gray-100">
                    <td className="py-6">
                      <p className="font-bold text-gray-800">{transaction.note || 'পণ্য বা সেবা সংক্রান্ত লেনদেন'}</p>
                      <p className="text-xs text-gray-400">লেনদেনের তারিখ: {format(new Date(transaction.date), 'PP', { locale: bn })}</p>
                    </td>
                    <td className="py-6 text-right">
                      <p className="font-black text-xl">{formatCurrency(transaction.amount)}</p>
                    </td>
                  </tr>
                </tbody>
                <tfoot>
                  <tr>
                    <td className="py-8 text-right pr-6">
                      <p className="font-bold text-gray-400 uppercase text-xs">মোট পরিমাণ</p>
                    </td>
                    <td className="py-8 text-right bg-gray-900 rounded-2xl">
                      <p className="text-2xl font-black text-white px-6">{formatCurrency(transaction.amount)}</p>
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Footer */}
            <div className="pt-12 border-t border-dashed border-gray-200 text-center space-y-4">
              <p className="text-xs font-medium text-gray-400 italic">ধন্যবাদ, আপনার সাথে ব্যবসা করতে পেরে আমরা আনন্দিত।</p>
              <div className="flex justify-center gap-2 no-print">
                <button className="flex items-center gap-2 px-4 py-2 bg-gray-50 text-gray-600 rounded-xl text-xs font-bold hover:bg-gray-100 transition-all border border-gray-200">
                  <Download size={14} /> ডাউনলোড PDF
                </button>
                <button className="flex items-center gap-2 px-4 py-2 bg-gray-50 text-gray-600 rounded-xl text-xs font-bold hover:bg-gray-100 transition-all border border-gray-200">
                  <Share2 size={14} /> শেয়ার করুন
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          .no-print { display: none !important; }
          body * { visibility: hidden; }
          #printable-bill, #printable-bill * { visibility: visible; }
          #printable-bill { 
            position: absolute; 
            left: 0; 
            top: 0; 
            width: 100%;
          }
        }
      `}} />
    </motion.div>
  );
}
