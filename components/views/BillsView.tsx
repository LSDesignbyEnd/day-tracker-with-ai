
import React, { useState, useEffect } from 'react';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { useSpeechRecognition } from '../../hooks/useSpeechRecognition';
import { Bill, Recurrence } from '../../types';
import { formatISODate } from '../../utils/dateUtils';
import Card from '../ui/Card';
import Modal from '../ui/Modal';
import { PlusIcon, TrashIcon, MicrophoneIcon } from '../icons';

const BillsView: React.FC = () => {
  const [bills, setBills] = useLocalStorage<Bill[]>('bills', []);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newBill, setNewBill] = useState({ 
      name: '', 
      amount: '', 
      dueDate: formatISODate(new Date()),
      repeats: 'monthly' as Recurrence
    });
  
  const { transcript, isListening, startListening, stopListening, hasRecognitionSupport } = useSpeechRecognition();

  useEffect(() => {
    if (!isListening && transcript) {
      setNewBill(prev => ({...prev, name: transcript}));
    }
     // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [transcript, isListening]);
  
  const handleAddBill = (e: React.FormEvent) => {
    e.preventDefault();
    if (newBill.name.trim() === '' || !newBill.amount) return;
    const bill: Bill = {
      id: crypto.randomUUID(),
      name: newBill.name.trim(),
      amount: parseFloat(newBill.amount),
      dueDate: newBill.dueDate,
      repeats: newBill.repeats,
    };
    setBills([...bills, bill].sort((a,b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()));
    setIsModalOpen(false);
    setNewBill({ name: '', amount: '', dueDate: formatISODate(new Date()), repeats: 'monthly' });
  };
  
  const deleteBill = (id: string) => {
    if (window.confirm("Are you sure you want to delete this bill?")) {
      setBills(bills.filter(bill => bill.id !== id));
    }
  };

  const handleVoiceInput = () => {
    if (isListening) stopListening();
    else startListening();
  }

  const sortedBills = [...bills].sort((a,b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());
  
  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-100">Bill Tracker</h1>
        <button onClick={() => setIsModalOpen(true)} className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 flex items-center gap-2">
          <PlusIcon /> Add Bill
        </button>
      </div>

      <Card title="Your Bills">
        <ul className="space-y-4">
          {sortedBills.length > 0 ? sortedBills.map(bill => (
            <li key={bill.id} className="flex items-center justify-between p-4 bg-slate-100 dark:bg-slate-700 rounded-lg">
              <div>
                <p className="font-semibold text-lg">{bill.name}</p>
                <p className="text-sm text-slate-500">
                  Next due date: {new Date(bill.dueDate).toLocaleDateString()}
                  {bill.repeats !== 'none' && <span className="capitalize ml-2">({bill.repeats})</span>}
                </p>
              </div>
              <div className="flex items-center gap-4">
                <span className="font-mono text-xl">${bill.amount.toFixed(2)}</span>
                <button onClick={() => deleteBill(bill.id)} className="text-slate-400 hover:text-red-500">
                  <TrashIcon />
                </button>
              </div>
            </li>
          )) : <p className="text-center text-slate-500 py-6">You haven't added any bills yet.</p>}
        </ul>
      </Card>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Add New Bill">
        <form onSubmit={handleAddBill} className="space-y-4">
          <div>
            <label className="block text-sm font-medium">Bill Name</label>
            <div className="flex gap-2 mt-1">
                <input type="text" value={newBill.name} onChange={e => setNewBill({...newBill, name: e.target.value})} className="w-full p-2 border rounded-md dark:bg-slate-700 dark:border-slate-600" required />
                {hasRecognitionSupport && (
                  <button type="button" onClick={handleVoiceInput} className="p-2 border rounded-md bg-slate-100 dark:bg-slate-600 hover:bg-slate-200 dark:hover:bg-slate-500">
                    <MicrophoneIcon isListening={isListening} />
                  </button>
                )}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium">Amount ($)</label>
              <input type="number" step="0.01" value={newBill.amount} onChange={e => setNewBill({...newBill, amount: e.target.value})} className="w-full p-2 border rounded-md mt-1 dark:bg-slate-700 dark:border-slate-600" required />
            </div>
            <div>
              <label className="block text-sm font-medium">Next Due Date</label>
              <input type="date" value={newBill.dueDate} onChange={e => setNewBill({...newBill, dueDate: e.target.value})} className="w-full p-2 border rounded-md mt-1 dark:bg-slate-700 dark:border-slate-600" required />
            </div>
          </div>
           <div>
              <label className="block text-sm font-medium">Repeats</label>
              <select value={newBill.repeats} onChange={e => setNewBill({...newBill, repeats: e.target.value as Recurrence})} className="w-full p-2 border rounded-md mt-1 dark:bg-slate-700 dark:border-slate-600">
                <option value="none">None</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="yearly">Yearly</option>
              </select>
            </div>
          <button type="submit" className="w-full p-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700">Add Bill</button>
        </form>
      </Modal>
    </div>
  );
};

export default BillsView;
