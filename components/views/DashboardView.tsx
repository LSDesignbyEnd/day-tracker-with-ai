
import React, { useMemo } from 'react';
import Card from '../ui/Card';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { TodoItem, CalendarEvent, Bill, Contact, View, JournalEntry } from '../../types';
import { formatISODate } from '../../utils/dateUtils';
import { BillsIcon, CalendarIcon, ContactsIcon, ExpensesIcon, JournalIcon, TodoIcon } from '../icons';
import Notification from '../ui/Notification';

interface DashboardViewProps {
  setView: (view: View) => void;
}

const DashboardView: React.FC<DashboardViewProps> = ({ setView }) => {
  const [todos] = useLocalStorage<TodoItem[]>('todos', []);
  const [events] = useLocalStorage<CalendarEvent[]>('events', []);
  const [bills] = useLocalStorage<Bill[]>('bills', []);
  const [contacts] = useLocalStorage<Contact[]>('contacts', []);
  const [journalEntries] = useLocalStorage<JournalEntry[]>('journal_entries', []);

  const today = new Date();
  const todayISO = formatISODate(today);
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  const tomorrowISO = formatISODate(tomorrow);

  const todaysTodos = useMemo(() => todos.filter(t => t.date === todayISO && !t.completed), [todos, todayISO]);
  const todaysEvents = useMemo(() => events.filter(e => e.date === todayISO).sort((a,b) => a.startTime.localeCompare(b.startTime)), [events, todayISO]);
  
  const upcomingBills = useMemo(() => {
    const next7Days = new Date();
    next7Days.setDate(today.getDate() + 7);
    return bills.filter(b => {
      const dueDate = new Date(b.dueDate);
      return dueDate >= today && dueDate <= next7Days;
    }).sort((a,b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());
  }, [bills, today]);
  
  const billsDueToday = useMemo(() => bills.filter(b => b.dueDate === todayISO), [bills, todayISO]);
  const billsDueTomorrow = useMemo(() => bills.filter(b => b.dueDate === tomorrowISO), [bills, tomorrowISO]);

  const upcomingBirthdays = useMemo(() => {
    const todayMonth = new Date().getMonth();
    const todayDate = new Date().getDate();
    return contacts.filter(c => {
        if (!c.birthday) return false;
        const bday = new Date(c.birthday);
        const bdayMonth = bday.getMonth();
        const bdayDate = bday.getDate();
        return bdayMonth === todayMonth && bdayDate >= todayDate && bdayDate <= todayDate + 7;
    });
  }, [contacts]);

  const latestJournalEntry = useMemo(() => journalEntries.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0], [journalEntries]);


  return (
    <div className="space-y-8">
      <h1 className="text-3xl md:text-4xl font-bold text-slate-800 dark:text-slate-100">Welcome Back!</h1>

      {billsDueToday.length > 0 && (
        <Notification 
          type="error"
          message={`You have ${billsDueToday.length} bill(s) due today: ${billsDueToday.map(b => b.name).join(', ')}.`}
        />
      )}
      {billsDueTomorrow.length > 0 && (
         <Notification 
          type="warning"
          message={`Reminder: ${billsDueTomorrow.length} bill(s) are due tomorrow: ${billsDueTomorrow.map(b => b.name).join(', ')}.`}
        />
      )}
      
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-6">
          <QuickLinkButton title="To-Do List" icon={<TodoIcon />} onClick={() => setView('todo')} />
          <QuickLinkButton title="Calendar" icon={<CalendarIcon />} onClick={() => setView('calendar')} />
          <QuickLinkButton title="Journal" icon={<JournalIcon />} onClick={() => setView('journal')} />
          <QuickLinkButton title="Expenses" icon={<ExpensesIcon />} onClick={() => setView('expenses')} />
          <QuickLinkButton title="Bills" icon={<BillsIcon />} onClick={() => setView('bills')} />
          <QuickLinkButton title="Contacts" icon={<ContactsIcon />} onClick={() => setView('contacts')} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <Card title="Today's Tasks" className="lg:col-span-1">
            {todaysTodos.length > 0 ? (
                <ul className="space-y-2">
                    {todaysTodos.slice(0, 5).map(todo => (
                        <li key={todo.id} className="flex items-center bg-slate-100 dark:bg-slate-700 p-2 rounded-md">
                            <span className="w-4 h-4 border-2 border-indigo-500 rounded-full mr-3"></span>
                            <div className="flex-grow">
                                <span>{todo.text}</span>
                                {todo.dueTime && <span className="text-xs text-slate-500 ml-2">{todo.dueTime}</span>}
                            </div>
                        </li>
                    ))}
                    {todaysTodos.length > 5 && <li className="text-sm text-slate-500 mt-2">...and {todaysTodos.length - 5} more.</li>}
                </ul>
            ) : <p className="text-slate-500 dark:text-slate-400">No tasks for today. Great job!</p>}
        </Card>

        <Card title="Today's Schedule" className="lg:col-span-1">
            {todaysEvents.length > 0 ? (
                <ul className="space-y-3">
                    {todaysEvents.map(event => (
                        <li key={event.id} className="flex items-start">
                            <div className="flex flex-col items-center mr-4">
                               <div className="text-sm font-semibold">{event.startTime}</div>
                                <div className="text-xs text-slate-500">to {event.endTime}</div>
                            </div>
                            <div className="flex-1 border-l-4 pl-3" style={{borderColor: event.color}}>
                                {event.title}
                            </div>
                        </li>
                    ))}
                </ul>
            ) : <p className="text-slate-500 dark:text-slate-400">Your schedule is clear for today.</p>}
        </Card>
        
        <Card title="Latest Journal Entry" className="lg:col-span-1">
            {latestJournalEntry ? (
                <div>
                    <h3 className="font-bold text-lg truncate">{latestJournalEntry.title}</h3>
                    <p className="text-sm text-slate-500 mb-2">{new Date(latestJournalEntry.date).toLocaleString()}</p>
                    <p className="text-slate-600 dark:text-slate-300 line-clamp-4">{latestJournalEntry.content}</p>
                </div>
            ) : <p className="text-slate-500 dark:text-slate-400">No journal entries yet.</p>}
        </Card>

        <Card title="Upcoming" className="lg:col-span-3">
             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                    <h3 className="font-semibold mb-2 text-lg flex items-center"><BillsIcon /> <span className="ml-2">Bills Due Soon</span></h3>
                    {upcomingBills.length > 0 ? (
                        <ul className="space-y-2">
                            {upcomingBills.map(bill => (
                                <li key={bill.id} className="flex justify-between items-center p-2 bg-slate-100 dark:bg-slate-700 rounded-md">
                                    <span>{bill.name}</span>
                                    <div className="text-right">
                                        <span className="font-mono text-sm">${bill.amount.toFixed(2)}</span>
                                        <p className="text-xs text-slate-500">Due: {new Date(bill.dueDate).toLocaleDateString()}</p>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    ) : <p className="text-slate-500 dark:text-slate-400">No bills due in the next 7 days.</p>}
                </div>
                 <div>
                    <h3 className="font-semibold mb-2 text-lg flex items-center"><CalendarIcon /> <span className="ml-2">Birthdays & Anniversaries</span></h3>
                     {upcomingBirthdays.length > 0 ? (
                        <ul className="space-y-2">
                            {upcomingBirthdays.map(contact => (
                                <li key={contact.id} className="flex justify-between items-center p-2 bg-slate-100 dark:bg-slate-700 rounded-md">
                                    <span>{contact.name}'s Birthday</span>
                                    <span className="text-sm text-slate-500">{new Date(contact.birthday!).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
                                </li>
                            ))}
                        </ul>
                    ) : <p className="text-slate-500 dark:text-slate-400">No upcoming birthdays in the next 7 days.</p>}
                </div>
             </div>
        </Card>
      </div>
    </div>
  );
};

const QuickLinkButton = ({ title, icon, onClick }: { title: string, icon: React.ReactNode, onClick: () => void }) => (
    <button 
        onClick={onClick}
        className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-md flex flex-col items-center justify-center space-y-2 hover:bg-indigo-50 dark:hover:bg-indigo-900/50 transition-colors"
    >
        <div className="text-indigo-500">{icon}</div>
        <span className="font-semibold text-slate-700 dark:text-slate-200">{title}</span>
    </button>
);


export default DashboardView;
