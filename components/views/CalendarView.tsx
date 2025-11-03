
import React, { useState, useMemo, useEffect } from 'react';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { useSpeechRecognition } from '../../hooks/useSpeechRecognition';
import { CalendarEvent } from '../../types';
import { getDaysInMonth, getFirstDayOfMonth, formatISODate, getMonthName, hoursOfDay } from '../../utils/dateUtils';
import Modal from '../ui/Modal';
import { PlusIcon, TrashIcon, MicrophoneIcon } from '../icons';

const eventColors = ['#4F46E5', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6'];

const CalendarView: React.FC = () => {
  const [events, setEvents] = useLocalStorage<CalendarEvent[]>('events', []);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newEvent, setNewEvent] = useState({ title: '', date: '', startTime: '09:00', endTime: '10:00', color: eventColors[0] });

  const { transcript, isListening, startListening, stopListening, hasRecognitionSupport } = useSpeechRecognition();

  useEffect(() => {
    if (!isListening && transcript) {
      setNewEvent(prev => ({...prev, title: transcript}));
    }
     // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [transcript, isListening]);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const daysInMonth = useMemo(() => getDaysInMonth(year, month), [year, month]);
  const firstDayOfMonth = useMemo(() => getFirstDayOfMonth(year, month), [year, month]);

  const changeMonth = (offset: number) => {
    setCurrentDate(new Date(year, month + offset, 1));
  };
  
  const openAddModal = (date: Date) => {
    setSelectedDate(date);
    setNewEvent({ title: '', date: formatISODate(date), startTime: '09:00', endTime: '10:00', color: eventColors[0] });
    setIsModalOpen(true);
  };
  
  const handleAddEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if(newEvent.title.trim() === '') return;
    setEvents([...events, { ...newEvent, id: crypto.randomUUID() }]);
    setIsModalOpen(false);
  };
  
  const deleteEvent = (id: string) => {
    if (window.confirm("Are you sure you want to delete this event?")) {
      setEvents(events.filter(event => event.id !== id));
    }
  }
  
  const handleVoiceInput = () => {
    if (isListening) stopListening();
    else startListening();
  }

  const eventsOnSelectedDate = useMemo(() => {
    const isoDate = formatISODate(selectedDate);
    return events.filter(e => e.date === isoDate).sort((a,b) => a.startTime.localeCompare(b.startTime));
  }, [events, selectedDate]);

  return (
    <div className="flex flex-col lg:flex-row gap-8 h-full">
      {/* Monthly Calendar */}
      <div className="lg:w-2/3 bg-white dark:bg-slate-800 p-6 rounded-xl shadow-md">
        <div className="flex justify-between items-center mb-4">
          <button onClick={() => changeMonth(-1)}>&lt;</button>
          <h2 className="text-xl font-bold">{getMonthName(month)} {year}</h2>
          <button onClick={() => changeMonth(1)}>&gt;</button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center font-semibold text-sm text-slate-500">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => <div key={day}>{day}</div>)}
        </div>
        <div className="grid grid-cols-7 gap-1 mt-2">
          {Array(firstDayOfMonth).fill(null).map((_, i) => <div key={`empty-${i}`} className="h-24"></div>)}
          {daysInMonth.map(day => {
            const isoDate = formatISODate(day);
            const isToday = isoDate === formatISODate(new Date());
            const isSelected = isoDate === formatISODate(selectedDate);
            const eventsForDay = events.filter(e => e.date === isoDate);
            return (
              <div
                key={day.toString()}
                className={`h-24 border dark:border-slate-700 p-2 rounded-md cursor-pointer transition-colors ${isSelected ? 'bg-indigo-100 dark:bg-indigo-900' : 'hover:bg-slate-100 dark:hover:bg-slate-700'}`}
                onClick={() => setSelectedDate(day)}
              >
                <div className={`text-sm font-semibold ${isToday ? 'text-indigo-600 dark:text-indigo-400' : ''}`}>{day.getDate()}</div>
                 <div className="text-xs overflow-y-auto max-h-16">
                    {eventsForDay.map(event => (
                        <div key={event.id} className="truncate p-1 rounded" style={{backgroundColor: event.color + '33', color: event.color}}>
                            {event.title}
                        </div>
                    ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Daily Schedule */}
      <div className="lg:w-1/3 bg-white dark:bg-slate-800 p-6 rounded-xl shadow-md overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold">Schedule for {selectedDate.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</h2>
            <button onClick={() => openAddModal(selectedDate)} className="p-2 bg-indigo-600 text-white rounded-full hover:bg-indigo-700">
                <PlusIcon />
            </button>
        </div>
        <div className="relative">
            {hoursOfDay.map(hour => (
                <div key={hour} className="h-12 border-t dark:border-slate-700 flex items-start">
                    <span className="text-xs text-slate-500 -mt-2 mr-2">{hour}</span>
                </div>
            ))}
             {eventsOnSelectedDate.map(event => {
                const [startH, startM] = event.startTime.split(':').map(Number);
                const [endH, endM] = event.endTime.split(':').map(Number);
                const top = (startH + startM / 60) * 3; // 3rem (h-12) per hour
                const height = ((endH + endM / 60) - (startH + startM / 60)) * 3;
                return (
                    <div 
                        key={event.id} 
                        className="absolute left-12 right-0 p-2 rounded-lg text-white text-sm flex justify-between items-start" 
                        style={{ top: `${top}rem`, height: `${height}rem`, backgroundColor: event.color }}
                    >
                        <span>{event.title}</span>
                         <button onClick={() => deleteEvent(event.id)} className="opacity-70 hover:opacity-100">
                           <TrashIcon />
                         </button>
                    </div>
                );
            })}
        </div>
        {eventsOnSelectedDate.length === 0 && <p className="text-center text-slate-500 mt-8">No events scheduled.</p>}
      </div>
      
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Add New Event">
        <form onSubmit={handleAddEvent} className="space-y-4">
          <div>
            <label className="block text-sm font-medium">Event Title</label>
            <div className="flex gap-2 mt-1">
                <input type="text" value={newEvent.title} onChange={e => setNewEvent({...newEvent, title: e.target.value})} className="w-full p-2 border rounded-md dark:bg-slate-700 dark:border-slate-600" required />
                {hasRecognitionSupport && (
                  <button type="button" onClick={handleVoiceInput} className="p-2 border rounded-md bg-slate-100 dark:bg-slate-600 hover:bg-slate-200 dark:hover:bg-slate-500">
                    <MicrophoneIcon isListening={isListening} />
                  </button>
                )}
            </div>
          </div>
           <div className="grid grid-cols-2 gap-4">
               <div>
                 <label className="block text-sm font-medium">Start Time</label>
                 <input type="time" value={newEvent.startTime} onChange={e => setNewEvent({...newEvent, startTime: e.target.value})} className="w-full p-2 border rounded-md mt-1 dark:bg-slate-700 dark:border-slate-600" required />
               </div>
                <div>
                 <label className="block text-sm font-medium">End Time</label>
                 <input type="time" value={newEvent.endTime} onChange={e => setNewEvent({...newEvent, endTime: e.target.value})} className="w-full p-2 border rounded-md mt-1 dark:bg-slate-700 dark:border-slate-600" required />
               </div>
           </div>
            <div>
               <label className="block text-sm font-medium">Color</label>
                <div className="flex gap-2 mt-1">
                    {eventColors.map(color => (
                        <button type="button" key={color} onClick={() => setNewEvent({...newEvent, color})} className={`w-8 h-8 rounded-full ${newEvent.color === color ? 'ring-2 ring-offset-2 dark:ring-offset-slate-800 ring-indigo-500' : ''}`} style={{backgroundColor: color}}></button>
                    ))}
                </div>
           </div>
          <button type="submit" className="w-full p-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700">Add Event</button>
        </form>
      </Modal>

    </div>
  );
};

export default CalendarView;
