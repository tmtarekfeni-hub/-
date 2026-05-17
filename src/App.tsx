/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { Plus, Wallet, ArrowDownCircle, ArrowUpCircle, Search, FileText, LayoutDashboard, History, Settings, Menu, Users, X as CloseIcon, LogOut } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Transaction, AppState } from './types';
import { formatCurrency, cn } from './lib/utils';
import { format } from 'date-fns';
import { bn } from 'date-fns/locale';

// Components
import Dashboard from './components/Dashboard';
import TransactionList from './components/TransactionList';
import TransactionForm from './components/TransactionForm';
import BillModal from './components/BillModal';
import Login from './components/Login';
import SettingsModal from './components/SettingsModal';

import { collection, onSnapshot, doc, setDoc, deleteDoc, updateDoc, writeBatch, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './lib/firebase';

const STORAGE_KEY = 'hishab_nikash_data';
import { signInAnonymously } from 'firebase/auth';
import { auth } from './lib/firebase';

const AUTH_KEY = 'hishab_nikash_auth';

const initialData: AppState = {
  transactions: [],
  userName: '',
  businessName: 'আমার ব্যবসা',
};

export default function App() {
  const [data, setData] = useState<AppState>(initialData);

  const [isLoading, setIsLoading] = useState(true);

  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => {
    return localStorage.getItem(AUTH_KEY) === 'true';
  });

  const [activeTab, setActiveTab] = useState<'dashboard' | 'history'>('dashboard');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [selectedForBill, setSelectedForBill] = useState<Transaction | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [historyFilter, setHistoryFilter] = useState<'all' | 'loan' | 'paid' | 'pending'>('all');

  // Initial Load & Firestore Sync
  useEffect(() => {
    setIsLoading(true);
    
    // Subscribe to transactions
    const unsubscribeTransactions = onSnapshot(collection(db, 'transactions'), (snapshot) => {
      const transactions = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Transaction[];
      
      // Sort by date descending
      transactions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      
      setData(prev => ({ ...prev, transactions }));
      setIsLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'transactions');
    });

    // Subscribe to settings
    const unsubscribeSettings = onSnapshot(doc(db, 'settings', 'global'), (snapshot) => {
      if (snapshot.exists()) {
        const settings = snapshot.data();
        setData(prev => ({
          ...prev,
          userName: settings.userName || '',
          businessName: settings.businessName || 'আমার ব্যবসা',
        }));
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'settings/global');
    });

    return () => {
      unsubscribeTransactions();
      unsubscribeSettings();
    };
  }, []);

  // Migration from localStorage to Firestore (One-time)
  useEffect(() => {
    const migrateData = async () => {
      // We only run migration if we are logged in
      if (!isLoggedIn) return;
      
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const localData = JSON.parse(saved) as AppState;
        
        // Only migrate if local storage has data and we haven't migrated before
        const hasMigrated = localStorage.getItem('hishab_nikash_migrated') === 'true';
        
        if (!hasMigrated && localData.transactions.length > 0) {
          try {
            const batch = writeBatch(db);
            
            // Migrate transactions
            localData.transactions.forEach(t => {
              const transactionRef = doc(db, 'transactions', t.id);
              batch.set(transactionRef, t);
            });
            
            // Migrate settings
            const settingsRef = doc(db, 'settings', 'global');
            batch.set(settingsRef, {
              userName: localData.userName,
              businessName: localData.businessName,
              updatedAt: serverTimestamp()
            }, { merge: true });
            
            await batch.commit();
            localStorage.setItem('hishab_nikash_migrated', 'true');
            console.log('Migration to Firestore complete');
          } catch (error) {
            console.error('Migration failed:', error);
          }
        }
      }
    };
    migrateData();
  }, [isLoggedIn]);

  const handleLogin = async () => {
    try {
      await signInAnonymously(auth);
      setIsLoggedIn(true);
      localStorage.setItem(AUTH_KEY, 'true');
    } catch (error) {
      console.error('Firebase Auth failed:', error);
      // Fallback to simple state if auth fails for some reason
      setIsLoggedIn(true);
      localStorage.setItem(AUTH_KEY, 'true');
    }
  };

  const handleLogout = async () => {
    if (confirm('আপনি কি নিশ্চিত যে আপনি লগ আউট করতে চান?')) {
      try {
        await auth.signOut();
        setIsLoggedIn(false);
        localStorage.removeItem(AUTH_KEY);
      } catch (error) {
        console.error('Logout failed:', error);
      }
    }
  };

  const addOrUpdateTransaction = async (transaction: Transaction) => {
    const transactionId = transaction.id || doc(collection(db, 'transactions')).id;
    const cleanTransaction = { ...transaction, id: transactionId };
    
    try {
      await setDoc(doc(db, 'transactions', transactionId), cleanTransaction);
      setIsFormOpen(false);
      setEditingTransaction(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `transactions/${transactionId}`);
    }
  };

  const deleteTransaction = async (id: string) => {
    if (confirm('আপনি কি নিশ্চিত যে আপনি এটি মুছে ফেলতে চান?')) {
      try {
        await deleteDoc(doc(db, 'transactions', id));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `transactions/${id}`);
      }
    }
  };

  const toggleStatus = async (id: string) => {
    const transaction = data.transactions.find(t => t.id === id);
    if (!transaction) return;

    try {
      await updateDoc(doc(db, 'transactions', id), {
        status: transaction.status === 'paid' ? 'pending' : 'paid'
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `transactions/${id}`);
    }
  };

  const filteredTransactions = useMemo(() => {
    return data.transactions.filter(t => {
      const matchesSearch = t.personName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                           t.note.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesFilter = 
        historyFilter === 'all' ? true :
        historyFilter === 'paid' ? t.status === 'paid' :
        historyFilter === 'pending' ? t.status === 'pending' :
        historyFilter === 'loan' ? true : true; // 'loan' is currently treated as all since all are loans/credits

      return matchesSearch && matchesFilter;
    });
  }, [data.transactions, searchQuery, historyFilter]);

  const totals = useMemo(() => {
    const balances: Record<string, number> = {};
    data.transactions.forEach(t => {
      if (!balances[t.personName]) balances[t.personName] = 0;
      balances[t.personName] += (t.type === 'paona' ? t.amount : -t.amount);
    });

    let totalPaona = 0;
    let totalDena = 0;
    Object.values(balances).forEach(net => {
      if (net > 0) totalPaona += net;
      else if (net < 0) totalDena += Math.abs(net);
    });

    return { 
      paona: totalPaona, 
      dena: totalDena, 
      net: totalPaona - totalDena,
      totalCount: data.transactions.length,
      pendingCount: data.transactions.filter(t => t.status === 'pending').length
    };
  }, [data.transactions]);

  const personBalances = useMemo(() => {
    const balances: Record<string, { totalPaona: number, totalDena: number }> = {};
    
    data.transactions.forEach(t => {
      if (!balances[t.personName]) {
        balances[t.personName] = { totalPaona: 0, totalDena: 0 };
      }
      if (t.type === 'paona') {
        balances[t.personName].totalPaona += t.amount;
      } else {
        balances[t.personName].totalDena += t.amount;
      }
    });

    return Object.entries(balances)
      .map(([name, bal]) => ({
        name,
        totalPaona: bal.totalPaona,
        totalDena: bal.totalDena,
        net: bal.totalPaona - bal.totalDena,
      }))
      .sort((a, b) => Math.abs(b.net) - Math.abs(a.net));
  }, [data.transactions]);

  const navigation = (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between md:justify-start gap-3 p-6 border-b border-[#F1F3F5] mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-200">
            <Wallet size={24} />
          </div>
          <h1 className="font-bold text-xl tracking-tight text-gray-900">হিসাব নিকাশ</h1>
        </div>
        <button onClick={() => setIsSidebarOpen(false)} className="md:hidden p-2 text-gray-400 hover:bg-gray-100 rounded-lg">
          <CloseIcon size={20} />
        </button>
      </div>

      <div className="px-6 mb-6">
        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3">সাধারণ হিসাব</p>
        <div className="grid grid-cols-2 gap-2">
          <div className="bg-emerald-50/50 p-3 rounded-xl border border-emerald-100/50">
            <p className="text-[10px] font-bold text-emerald-600 uppercase">মোট পাওনা</p>
            <p className="text-xs font-black text-emerald-700">{formatCurrency(totals.paona)}</p>
          </div>
          <div className="bg-orange-50/50 p-3 rounded-xl border border-orange-100/50">
            <p className="text-[10px] font-bold text-orange-600 uppercase">মোট দেনা</p>
            <p className="text-xs font-black text-orange-700">{formatCurrency(totals.dena)}</p>
          </div>
        </div>
      </div>

      <div className="p-3 mx-4 mb-4 bg-indigo-50/30 border border-indigo-100/50 rounded-2xl">
        <p className="text-[10px] font-bold text-indigo-600 uppercase mb-2">নিট ব্যালেন্স</p>
        <p className={cn("text-lg font-black", totals.net >= 0 ? "text-emerald-700" : "text-orange-700")}>
          {totals.net >= 0 ? '+' : ''}{formatCurrency(totals.net)}
        </p>
      </div>

      <div className="flex-1 overflow-y-auto px-4 space-y-1 custom-scrollbar pb-6 text-gray-900">
        <NavButton 
          active={activeTab === 'dashboard'} 
          onClick={() => { setActiveTab('dashboard'); setIsSidebarOpen(false); }}
          icon={<LayoutDashboard size={20} />}
          label="ড্যাশবোর্ড"
        />
        <NavButton 
          active={activeTab === 'history'} 
          onClick={() => { setActiveTab('history'); setIsSidebarOpen(false); }}
          icon={<History size={20} />}
          label="লেনদেন ইতিহাস"
        />

        <button 
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-3 text-rose-500 hover:bg-rose-50 rounded-xl transition-all font-bold text-sm"
        >
          <div className="p-1.5 rounded-lg">
            <LogOut size={20} />
          </div>
          <span>লগ আউট</span>
        </button>

        <div className="pt-6 pb-2">
          <div className="px-2 mb-3 space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">ব্যক্তিভিত্তিক হিসাব (বকেয়া)</p>
              <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full">{personBalances.length} জন</span>
            </div>
            <div className="p-2.5 bg-indigo-50/50 rounded-xl border border-indigo-100/20 flex items-center justify-between shadow-sm">
              <div className="flex flex-col">
                <p className="text-[9px] font-bold text-indigo-500 uppercase">মোট বকেয়া ব্যালেন্স</p>
                <p className={cn("text-xs font-black", totals.net >= 0 ? "text-emerald-700" : "text-orange-700")}>
                  {totals.net >= 0 ? '+' : ''}{formatCurrency(totals.net)}
                </p>
              </div>
              <div className="flex flex-col text-right">
                <span className="text-[8px] font-bold text-gray-400">ব্যক্তিভিত্তিক মোট</span>
                <span className="text-[10px] font-black text-gray-700">{formatCurrency(totals.paona + totals.dena)}</span>
              </div>
            </div>
          </div>
          <div className="space-y-1">
            {personBalances.slice(0, 20).map((person) => (
              <div 
                key={person.name} 
                className="flex flex-col p-3 rounded-2xl hover:bg-gray-50 transition-all group border border-transparent hover:border-gray-100"
              >
                <div className="flex items-center justify-between mb-1">
                  <div 
                    className="flex-1 min-w-0 cursor-pointer"
                    onClick={() => {
                      setSearchQuery(person.name);
                      setActiveTab('history');
                      setIsSidebarOpen(false);
                    }}
                  >
                    <p className="text-xs font-bold text-gray-800 truncate group-hover:text-indigo-600 transition-colors uppercase tracking-tight">{person.name}</p>
                  </div>
                  <div className="text-right">
                    <p className={cn(
                      "text-sm font-black",
                      person.net > 0 ? "text-emerald-600" : person.net < 0 ? "text-orange-600" : "text-gray-400"
                    )}>
                      {formatCurrency(Math.abs(person.net))}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between mb-2">
                   <p className={cn(
                      "text-[9px] font-bold",
                      person.net > 0 ? "text-emerald-500" : person.net < 0 ? "text-orange-500" : "text-gray-400"
                    )}>
                      {person.net > 0 ? 'বাকি পাবেন' : person.net < 0 ? 'বাকি দিবেন' : 'হিসাব পরিষ্কার'}
                    </p>
                    <p className="text-[8px] font-medium text-gray-400">
                      ({formatCurrency(person.totalPaona)} - {formatCurrency(person.totalDena)})
                    </p>
                </div>
                
                <div className="flex items-center gap-1.5 mt-1">
                  <button 
                    onClick={() => {
                      setEditingTransaction({
                        id: '',
                        personName: person.name,
                        amount: 0,
                        date: new Date().toISOString(),
                        type: 'paona',
                        note: '',
                        status: 'pending'
                      });
                      setIsFormOpen(true);
                      setIsSidebarOpen(false);
                    }}
                    className="flex-1 py-1.5 px-2 bg-emerald-50 text-emerald-600 rounded-lg text-[10px] font-bold hover:bg-emerald-100 transition-colors flex items-center justify-center gap-1"
                  >
                    <Plus size={10} /> ধার দিন
                  </button>
                  <button 
                    onClick={() => {
                      setEditingTransaction({
                        id: '',
                        personName: person.name,
                        amount: 0,
                        date: new Date().toISOString(),
                        type: 'dena',
                        note: '',
                        status: 'pending'
                      });
                      setIsFormOpen(true);
                      setIsSidebarOpen(false);
                    }}
                    className="flex-1 py-1.5 px-2 bg-orange-50 text-orange-600 rounded-lg text-[10px] font-bold hover:bg-orange-100 transition-colors flex items-center justify-center gap-1"
                  >
                    <ArrowDownCircle size={10} /> পরিশোধ
                  </button>
                </div>
              </div>
            ))}
            {personBalances.length === 0 && (
              <p className="text-[10px] text-gray-400 italic px-2 py-4 text-center">কোনো লেনদেন পাওয়া যায়নি</p>
            )}
          </div>
        </div>
      </div>

      <div className="p-4 border-t border-gray-100">
        <NavButton 
          active={isSettingsOpen} 
          onClick={() => setIsSettingsOpen(true)}
          icon={<Settings size={20} />}
          label="সেটিংস"
        />
      </div>
    </div>
  );

  if (!isLoggedIn) {
    return <Login onLogin={handleLogin} />;
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] flex flex-col items-center justify-center space-y-6">
        <div className="w-16 h-16 border-4 border-indigo-100 border-t-indigo-600 rounded-full animate-spin shadow-lg shadow-indigo-100" />
        <div className="text-center space-y-2">
          <h2 className="text-xl font-black text-gray-900 tracking-tight">লোড হচ্ছে...</h2>
          <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">ডেটাবেস থেকে তথ্য আনা হচ্ছে</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#1A1C1E] font-sans">
      {/* Mobile Sidebar Overlay */}
      <AnimatePresence>
        {isSidebarOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsSidebarOpen(false)}
              className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[60] md:hidden"
            />
            <motion.nav 
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed top-0 bottom-0 left-0 w-72 bg-white z-[70] md:hidden flex flex-col shadow-2xl"
            >
              {navigation}
            </motion.nav>
          </>
        )}
      </AnimatePresence>

      {/* Desktop Sidebar Navigation */}
      <nav className="hidden md:flex fixed top-0 bottom-0 left-0 w-64 bg-white border-r border-[#E1E3E8] z-50 flex-col">
        {navigation}
      </nav>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-6 left-4 right-4 z-[50]">
        <div className="bg-white/90 backdrop-blur-xl border border-gray-100 rounded-3xl shadow-2xl p-2 flex items-center justify-around shadow-indigo-200/50">
          <NavButton 
            active={activeTab === 'dashboard'} 
            onClick={() => setActiveTab('dashboard')} 
            icon={<LayoutDashboard size={20} />} 
            label="ড্যাশবোর্ড" 
            mobile
          />
          <NavButton 
            active={activeTab === 'history'} 
            onClick={() => setActiveTab('history')} 
            icon={<History size={20} />} 
            label="ইতিহাস" 
            mobile
          />
          <button 
            onClick={() => {
              setEditingTransaction(null);
              setIsFormOpen(true);
            }}
            className="w-12 h-12 bg-indigo-600 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-600/30 active:scale-90 transition-transform"
          >
            <Plus size={24} />
          </button>
          <NavButton 
            active={false} 
            onClick={() => setIsSidebarOpen(true)} 
            icon={<Users size={20} />} 
            label="ব্যক্তি" 
            mobile
          />
          <NavButton 
            active={isSettingsOpen} 
            onClick={() => setIsSettingsOpen(true)} 
            icon={<Settings size={20} />} 
            label="সেটিং" 
            mobile
          />
        </div>
      </nav>

      {/* Main Content */}
      <main className={cn("transition-all duration-300 md:pl-64 pb-24 md:pb-0")}>
        {/* Mobile Header Bar */}
        <div className="md:hidden bg-white/80 backdrop-blur-md border-b border-gray-100 px-4 py-3 flex items-center justify-between sticky top-0 z-50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-indigo-600/20">
              HT
            </div>
            <div>
              <p className="text-[10px] font-black text-gray-400 tracking-widest uppercase leading-none mb-1">স্বাগতম</p>
              <h2 className="text-sm font-black text-gray-900 tracking-tight leading-none">{data.userName || 'ইউজার'}</h2>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setIsSidebarOpen(true)} className="p-2 text-gray-500 hover:bg-gray-100 rounded-xl transition-colors">
              <Menu size={24} />
            </button>
          </div>
        </div>

        {/* Header */}
        <header className="hidden md:flex bg-white/80 backdrop-blur-md border-b border-[#E1E3E8] z-40 px-6 py-4 items-center justify-between">
          <h2 className="text-lg font-semibold md:text-xl">
            {activeTab === 'dashboard' ? 'ড্যাশবোর্ড ওভারভিউ' : 'সকল লেনদেন'}
          </h2>
          <div className="flex items-center gap-3">
            <button 
              onClick={() => { setEditingTransaction(null); setIsFormOpen(true); }}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-all shadow-sm active:scale-95"
            >
              <Plus size={18} />
              <span className="hidden sm:inline">নতুন যোগ করুন</span>
            </button>
          </div>
        </header>

        <div className="max-w-6xl mx-auto p-4 md:p-8 space-y-6 md:space-y-8">
          {activeTab === 'dashboard' ? (
            <Dashboard 
              totals={totals}
              transactions={data.transactions} 
              userName={data.userName}
              onGenerateBill={(t) => setSelectedForBill(t)}
              onEdit={(t) => { setEditingTransaction(t); setIsFormOpen(true); }}
              onDelete={deleteTransaction}
            />
          ) : (
            <div className="space-y-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="relative max-w-md flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                  <input 
                    type="text" 
                    placeholder="খুঁজুন (নাম বা বর্ণনা)..."
                    className="w-full pl-10 pr-4 py-3 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all font-medium"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                
                <div className="flex p-1 bg-white border border-gray-100 rounded-xl shadow-sm self-start">
                  <FilterTab 
                    active={historyFilter === 'all'} 
                    onClick={() => setHistoryFilter('all')} 
                    label="সবই (All)" 
                  />
                  <FilterTab 
                    active={historyFilter === 'pending'} 
                    onClick={() => setHistoryFilter('pending')} 
                    label="বকেয়া (Due)" 
                  />
                  <FilterTab 
                    active={historyFilter === 'paid'} 
                    onClick={() => setHistoryFilter('paid')} 
                    label="পরিশোধ (Paid)" 
                  />
                </div>
              </div>

              <TransactionList 
                transactions={filteredTransactions}
                onEdit={(t) => { setEditingTransaction(t); setIsFormOpen(true); }}
                onDelete={deleteTransaction}
                onToggleStatus={toggleStatus}
                onGenerateBill={(t) => setSelectedForBill(t)}
              />
            </div>
          )}
        </div>
      </main>

      {/* Modal Overlays */}
      <AnimatePresence>
        {isFormOpen && (
          <TransactionForm 
            transaction={editingTransaction}
            allTransactions={data.transactions}
            onClose={() => setIsFormOpen(false)}
            onSave={addOrUpdateTransaction}
          />
        )}
        {selectedForBill && (
          <BillModal 
            transaction={selectedForBill}
            businessName={data.businessName}
            onClose={() => setSelectedForBill(null)}
          />
        )}
        {isSettingsOpen && (
          <SettingsModal 
            userName={data.userName}
            businessName={data.businessName}
            onClose={() => setIsSettingsOpen(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function FilterTab({ active, label, onClick }: { active: boolean, label: string, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "px-4 py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap",
        active 
          ? "bg-indigo-600 text-white shadow-md shadow-indigo-100" 
          : "text-gray-500 hover:bg-gray-50"
      )}
    >
      {label}
    </button>
  );
}

function NavButton({ active, icon, label, onClick, mobile = false }: { active: boolean, icon: React.ReactNode, label: string, onClick: () => void, mobile?: boolean }) {
  if (mobile) {
    return (
      <button 
        onClick={onClick}
        className={cn(
          "flex flex-col items-center gap-1 flex-1 py-1 transition-all rounded-xl",
          active ? "text-indigo-600" : "text-gray-400"
        )}
      >
        <div className={cn(
          "p-1.5 rounded-lg transition-all",
          active ? "bg-indigo-50" : ""
        )}>
          {icon}
        </div>
        <span className="text-[8px] font-black uppercase tracking-tighter">{label}</span>
      </button>
    );
  }

  return (
    <button 
      onClick={onClick}
      className={cn(
        "flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-200 w-full text-left",
        active 
          ? "bg-indigo-50 text-indigo-700 font-bold shadow-sm" 
          : "text-gray-500 hover:bg-gray-50"
      )}
    >
      <div className={cn(
        "p-1.5 rounded-lg transition-colors",
        active ? "bg-indigo-100 text-indigo-600" : "text-gray-400"
      )}>
        {icon}
      </div>
      <span className="text-sm">{label}</span>
      {active && <motion.div layoutId="nav-dot" className="ml-auto w-1.5 h-1.5 bg-indigo-600 rounded-full" />}
    </button>
  );
}

