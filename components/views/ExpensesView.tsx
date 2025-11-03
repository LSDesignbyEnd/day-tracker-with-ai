
import React, { useState, useMemo, useEffect } from 'react';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { Expense, ExpenseCategory } from '../../types';
import { categorizeExpense } from '../../services/geminiService';
import { useSpeechRecognition } from '../../hooks/useSpeechRecognition';
import { PlusIcon, TrashIcon, MicrophoneIcon } from '../icons';
import Card from '../ui/Card';
import Modal from '../ui/Modal';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';

const ExpensesView: React.FC = () => {
  const [expenses, setExpenses] = useLocalStorage<Expense[]>('expenses', []);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newExpense, setNewExpense] = useState({ description: '', amount: '' });
  const [categorizingId, setCategorizingId] = useState<string | null>(null);
  const [filter, setFilter] = useState<'day' | 'month' | 'year'>('month');
  const [currentDate, setCurrentDate] = useState(new Date());

  const { transcript, isListening, startListening, stopListening, hasRecognitionSupport } = useSpeechRecognition();

  useEffect(() => {
    if (!isListening && transcript) {
      setNewExpense(prev => ({ ...prev, description: transcript }));
    }
     // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [transcript, isListening]);
  
  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (newExpense.description.trim() === '' || !newExpense.amount) return;
    const expense: Expense = {
      id: crypto.randomUUID(),
      description: newExpense.description.trim(),
      amount: parseFloat(newExpense.amount),
      date: new Date().toISOString().split('T')[0],
      category: ExpenseCategory.Uncategorized,
    };
    setExpenses([...expenses, expense]);
    setIsModalOpen(false);
    setNewExpense({ description: '', amount: '' });
  };

  const deleteExpense = (id: string) => {
    if (window.confirm("Are you sure you want to delete this expense?")) {
      setExpenses(expenses.filter(exp => exp.id !== id));
    }
  };
  
  const handleCategorize = async (id: string, description: string) => {
    setCategorizingId(id);
    try {
      const category = await categorizeExpense(description);
      setExpenses(prev => prev.map(exp => exp.id === id ? { ...exp, category } : exp));
    } catch (error) {
        console.error("Failed to categorize expense:", error);
        // Optionally show an error to the user
    } finally {
      setCategorizingId(null);
    }
  };

  const filteredExpenses = useMemo(() => {
    return expenses.filter(exp => {
      const expDate = new Date(exp.date);
      if (filter === 'day') {
        return expDate.toDateString() === currentDate.toDateString();
      }
      if (filter === 'month') {
        return expDate.getFullYear() === currentDate.getFullYear() && expDate.getMonth() === currentDate.getMonth();
      }
      if (filter === 'year') {
        return expDate.getFullYear() === currentDate.getFullYear();
      }
      return true;
    }).sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [expenses, filter, currentDate]);

  const totalSpent = useMemo(() => filteredExpenses.reduce((sum, exp) => sum + exp.amount, 0), [filteredExpenses]);

  const categoryTotals = useMemo(() => {
    const totals: { [key in ExpenseCategory]?: number } = {};
    for (const exp of filteredExpenses) {
      totals[exp.category] = (totals[exp.category] || 0) + exp.amount;
    }
    return Object.entries(totals)
      .map(([name, value]) => ({ name, value: value || 0 }))
      .sort((a, b) => b.value - a.value);
  }, [filteredExpenses]);

  const exportData = () => {
    const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(JSON.stringify(expenses, null, 2))}`;
    const link = document.createElement("a");
    link.href = jsonString;
    link.download = "expenses.json";
    link.click();
  };

  const handleVoiceInput = () => {
    if (isListening) stopListening();
    else startListening();
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-100">Expense Tracker</h1>
        <button onClick={() => setIsModalOpen(true)} className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 flex items-center gap-2">
            <PlusIcon /> Add Expense
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card title="Summary & Controls" className="lg:col-span-3">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="flex gap-2 p-1 bg-slate-200 dark:bg-slate-700 rounded-lg">
              {(['day', 'month', 'year'] as const).map(f => (
                <button key={f} onClick={() => setFilter(f)} className={`px-3 py-1 rounded-md capitalize transition-colors ${filter === f ? 'bg-white dark:bg-slate-800 shadow' : ''}`}>{f}</button>
              ))}
            </div>
            <div className="text-2xl font-bold">
              Total Spent: <span className="text-indigo-600 dark:text-indigo-400">${totalSpent.toFixed(2)}</span>
            </div>
             <button onClick={exportData} className="px-4 py-2 bg-slate-600 text-white rounded-md hover:bg-slate-700">Export Data</button>
          </div>
        </Card>
      </div>
      
       <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <Card title="Expenses List" className="lg:col-span-3">
          <ul className="space-y-3 max-h-96 overflow-y-auto pr-2">
            {filteredExpenses.map(exp => (
              <li key={exp.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-3 bg-slate-100 dark:bg-slate-700 rounded-lg">
                <div className="flex-grow">
                  <p className="font-semibold">{exp.description}</p>
                  <p className="text-sm text-slate-500">{new Date(exp.date).toLocaleDateString()}</p>
                </div>
                 <div className="flex items-center gap-4 mt-2 sm:mt-0">
                   <div className="text-right">
                       <p className="font-mono text-lg">${exp.amount.toFixed(2)}</p>
                       {exp.category === ExpenseCategory.Uncategorized ? (
                          <button onClick={() => handleCategorize(exp.id, exp.description)} className="text-xs text-indigo-500 hover:underline" disabled={categorizingId === exp.id}>
                            {categorizingId === exp.id ? 'Thinking...' : 'Categorize with AI'}
                          </button>
                       ) : (
                          <span className="text-xs px-2 py-1 bg-slate-200 dark:bg-slate-600 rounded-full">{exp.category}</span>
                       )}
                   </div>
                   <button onClick={() => deleteExpense(exp.id)} className="text-slate-400 hover:text-red-500"><TrashIcon /></button>
                </div>
              </li>
            ))}
             {filteredExpenses.length === 0 && <p className="text-center text-slate-500 py-4">No expenses for this period.</p>}
          </ul>
        </Card>
        
        <Card title="Spending by Category" className="lg:col-span-2">
             <div className="h-96">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={categoryTotals} layout="vertical" margin={{ top: 5, right: 20, left: 20, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(128, 128, 128, 0.2)"/>
                        <XAxis type="number" stroke="#94a3b8" />
                        <YAxis type="category" dataKey="name" width={80} stroke="#94a3b8" fontSize={12} />
                        <Tooltip contentStyle={{backgroundColor: '#1e293b', border: 'none'}} />
                        <Bar dataKey="value" fill="#4f46e5" />
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </Card>
       </div>
      
       <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Add Expense">
        <form onSubmit={handleAddExpense} className="space-y-4">
           <div>
              <label className="block text-sm font-medium">Description</label>
              <div className="flex gap-2 mt-1">
                <input type="text" value={newExpense.description} onChange={e => setNewExpense({...newExpense, description: e.target.value})} className="w-full p-2 border rounded-md dark:bg-slate-700 dark:border-slate-600" required />
                {hasRecognitionSupport && (
                  <button type="button" onClick={handleVoiceInput} className="p-2 border rounded-md bg-slate-100 dark:bg-slate-600 hover:bg-slate-200 dark:hover:bg-slate-500">
                    <MicrophoneIcon isListening={isListening} />
                  </button>
                )}
              </div>
            </div>
          <div>
            <label className="block text-sm font-medium">Amount ($)</label>
            <input type="number" step="0.01" value={newExpense.amount} onChange={e => setNewExpense({...newExpense, amount: e.target.value})} className="w-full p-2 border rounded-md mt-1 dark:bg-slate-700 dark:border-slate-600" required />
          </div>
          <button type="submit" className="w-full p-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700">Add Expense</button>
        </form>
       </Modal>
    </div>
  );
};

export default ExpensesView;
