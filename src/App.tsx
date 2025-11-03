import React, { useState, useEffect } from 'react';
import { useLocalStorage } from './hooks/useLocalStorage';
import { TodoItem, View, Bill } from './types';
import { DashboardIcon, TodoIcon, CalendarIcon, ExpensesIcon, BillsIcon, ContactsIcon, JournalIcon, StarIcon } from './components/icons';

import DashboardView from './components/views/DashboardView';
import TodoView from './components/views/TodoView';
import CalendarView from './components/views/CalendarView';
import ExpensesView from './components/views/ExpensesView';
import BillsView from './components/views/BillsView';
import ContactsView from './components/views/ContactsView';
import JournalView from './components/views/JournalView';
import PremiumModal from './components/ui/PremiumModal';
import { formatISODate } from './utils/dateUtils';

const App: React.FC = () => {
  const [view, setView] = useState<View>('dashboard');
  const [todos, setTodos] = useLocalStorage<TodoItem[]>('todos', []);
  const [bills, setBills] = useLocalStorage<Bill[]>('bills', []);
  const [lastVisit, setLastVisit] = useLocalStorage<string>('lastVisit', new Date().toISOString().split('T')[0]);
  const [isPremium, setIsPremium] = useLocalStorage<boolean>('isPremium', false);
  const [showPremiumModal, setShowPremiumModal] = useState(false);


  useEffect(() => {
    const today = new Date();
    const todayStr = formatISODate(today);

    if (lastVisit !== todayStr) {
      // Update overdue todos
      const updatedTodos = todos.map(todo => 
        !todo.completed && new Date(todo.date).getTime() < new Date(todayStr).getTime() 
          ? { ...todo, date: todayStr } 
          : todo
      );
      setTodos(updatedTodos);

      // Update recurring bills
      const todayDateOnly = new Date(todayStr);
      const updatedBills = bills.map(bill => {
        if (bill.repeats === 'none') return bill;
        
        const dueDate = new Date(bill.dueDate);
        const userTimezoneOffset = dueDate.getTimezoneOffset() * 60000;
        let localDueDate = new Date(dueDate.getTime() + userTimezoneOffset);

        if (localDueDate.getTime() >= todayDateOnly.getTime()) {
          return bill;
        }

        const newBill = { ...bill };
        let nextDueDate = localDueDate;

        while (nextDueDate.getTime() < todayDateOnly.getTime()) {
          switch (newBill.repeats) {
            case 'weekly':
              nextDueDate.setDate(nextDueDate.getDate() + 7);
              break;
            case 'monthly':
              nextDueDate.setMonth(nextDueDate.getMonth() + 1);
              break;
            case 'yearly':
              nextDueDate.setFullYear(nextDueDate.getFullYear() + 1);
              break;
          }
        }
        newBill.dueDate = formatISODate(nextDueDate);
        return newBill;
      });
      setBills(updatedBills);


      setLastVisit(todayStr);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  
  const handleUpgrade = () => {
    setIsPremium(true);
    setShowPremiumModal(false);
  };

  const renderView = () => {
    const commonProps = { isPremium, openPremiumModal: () => setShowPremiumModal(true) };
    switch (view) {
      case 'dashboard':
        return <DashboardView setView={setView} />;
      case 'todo':
        return <TodoView {...commonProps} />;
      case 'calendar':
        return <CalendarView />;
      case 'journal':
        return <JournalView {...commonProps} />;
      case 'expenses':
        return <ExpensesView />;
      case 'bills':
        return <BillsView />;
      case 'contacts':
        return <ContactsView {...commonProps} />;
      default:
        return <DashboardView setView={setView}/>;
    }
  };

  const navItems = [
    { name: 'dashboard', icon: <DashboardIcon />, label: 'Dashboard' },
    { name: 'todo', icon: <TodoIcon />, label: 'To-Do List' },
    { name: 'calendar', icon: <CalendarIcon />, label: 'Calendar' },
    { name: 'journal', icon: <JournalIcon />, label: 'Journal' },
    { name: 'expenses', icon: <ExpensesIcon />, label: 'Expenses' },
    { name: 'bills', icon: <BillsIcon />, label: 'Bills' },
    { name: 'contacts', icon: <ContactsIcon />, label: 'Contacts' },
  ];

  return (
    <div className="flex h-screen bg-slate-100 dark:bg-slate-900 text-slate-800 dark:text-slate-200 font-sans">
      <aside className="w-16 md:w-64 bg-white dark:bg-slate-800 p-2 md:p-4 flex flex-col transition-all duration-300">
        <h1 className="text-xl md:text-2xl font-bold text-indigo-600 dark:text-indigo-400 mb-8 hidden md:block">AI Planner</h1>
         <nav className="flex-grow">
          <ul>
            {navItems.map(item => (
              <li key={item.name} className="mb-2">
                <button
                  onClick={() => setView(item.name as View)}
                  className={`w-full flex items-center p-3 rounded-lg transition-colors ${
                    view === item.name
                      ? 'bg-indigo-100 dark:bg-indigo-900 text-indigo-600 dark:text-indigo-300'
                      : 'hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  <span className="shrink-0">{item.icon}</span>
                  <span className="ml-4 hidden md:inline">{item.label}</span>
                </button>
              </li>
            ))}
          </ul>
        </nav>
        
        {!isPremium && (
          <div className="mt-auto">
             <button
              onClick={() => setShowPremiumModal(true)}
              className="w-full flex items-center p-3 rounded-lg transition-colors bg-amber-400/20 text-amber-600 dark:bg-amber-400/10 dark:text-amber-400 hover:bg-amber-400/40"
            >
              <span className="shrink-0"><StarIcon /></span>
              <span className="ml-4 hidden md:inline font-bold">Go Premium</span>
            </button>
          </div>
        )}

      </aside>

      <main className="flex-1 p-4 md:p-8 overflow-y-auto">
        {renderView()}
      </main>

      <PremiumModal isOpen={showPremiumModal} onClose={() => setShowPremiumModal(false)} onUpgrade={handleUpgrade} />
    </div>
  );
};

export default App;
