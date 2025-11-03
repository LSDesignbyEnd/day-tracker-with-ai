import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { useSpeechRecognition } from '../../hooks/useSpeechRecognition';
import { TodoItem } from '../../types';
import { formatISODate } from '../../utils/dateUtils';
import { resizeImage, fileToBase64 } from '../../utils/imageUtils';
import { PlusIcon, TrashIcon, MicrophoneIcon, StarIcon } from '../icons';
import Card from '../ui/Card';

interface TodoViewProps {
  isPremium: boolean;
  openPremiumModal: () => void;
}

const TodoView: React.FC<TodoViewProps> = ({ isPremium, openPremiumModal }) => {
  const [todos, setTodos] = useLocalStorage<TodoItem[]>('todos', []);
  const [newTodo, setNewTodo] = useState({ text: '', dueTime: '', photo: undefined as string | undefined });
  const [selectedDate, setSelectedDate] = useState(formatISODate(new Date()));
  const { transcript, isListening, startListening, stopListening, hasRecognitionSupport } = useSpeechRecognition();
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isListening && transcript) {
      setNewTodo(prev => ({...prev, text: transcript}));
    }
     // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [transcript, isListening]);
  
  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const base64 = await fileToBase64(e.target.files[0]);
      const resized = await resizeImage(base64);
      setNewTodo(prev => ({...prev, photo: resized}));
    }
  };

  const handleAddTodo = (e: React.FormEvent) => {
    e.preventDefault();
    if (newTodo.text.trim() === '') return;
    const newTodoItem: TodoItem = {
      id: crypto.randomUUID(),
      text: newTodo.text.trim(),
      completed: false,
      date: selectedDate,
      dueTime: newTodo.dueTime || undefined,
      photo: newTodo.photo,
    };
    setTodos([...todos, newTodoItem]);
    setNewTodo({ text: '', dueTime: '', photo: undefined });
    if(fileInputRef.current) fileInputRef.current.value = '';
  };

  const toggleTodo = (id: string) => {
    setTodos(todos.map(todo => todo.id === id ? { ...todo, completed: !todo.completed } : todo));
  };

  const deleteTodo = (id: string) => {
    if (window.confirm("Are you sure you want to delete this task?")) {
      setTodos(todos.filter(todo => todo.id !== id));
    }
  };

  const handleVoiceInput = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  }

  const filteredTodos = useMemo(() => {
    return todos
      .filter(todo => todo.date === selectedDate)
      .sort((a, b) => {
        if (a.dueTime && b.dueTime) return a.dueTime.localeCompare(b.dueTime);
        if (a.dueTime) return -1;
        if (b.dueTime) return 1;
        return 0;
      });
  }, [todos, selectedDate]);

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold mb-6 text-slate-800 dark:text-slate-100">To-Do List</h1>
      <Card title="Manage Your Tasks">
        <div className="mb-4">
          <label htmlFor="date-picker" className="block text-sm font-medium text-slate-600 dark:text-slate-400 mb-1">Select Date</label>
          <input
            id="date-picker"
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="w-full md:w-auto p-2 border rounded-md bg-slate-50 dark:bg-slate-700 dark:border-slate-600"
          />
        </div>

        <form onSubmit={handleAddTodo} className="space-y-2 mb-6">
          <div className="flex flex-col md:flex-row gap-2">
            <input
              type="text"
              value={newTodo.text}
              onChange={(e) => setNewTodo({...newTodo, text: e.target.value})}
              placeholder="Add a new task..."
              className="flex-grow p-2 border rounded-md bg-white dark:bg-slate-700 dark:border-slate-600"
            />
            <input
              type="time"
              value={newTodo.dueTime}
              onChange={(e) => setNewTodo({...newTodo, dueTime: e.target.value})}
              className="p-2 border rounded-md bg-white dark:bg-slate-700 dark:border-slate-600"
            />
            {hasRecognitionSupport && (
              <button type="button" onClick={handleVoiceInput} className="p-2 border rounded-md bg-slate-100 dark:bg-slate-600 hover:bg-slate-200 dark:hover:bg-slate-500">
                  <MicrophoneIcon isListening={isListening} />
              </button>
            )}
            <button type="submit" className="p-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 flex items-center justify-center">
              <PlusIcon /> <span className="hidden md:inline ml-2">Add</span>
            </button>
          </div>
           {isPremium ? (
             <div>
                <label className="text-sm font-medium text-slate-600 dark:text-slate-400">Attach Photo (Premium)</label>
                <input type="file" accept="image/*" ref={fileInputRef} onChange={handlePhotoUpload} className="w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 dark:file:bg-slate-600 dark:file:text-indigo-300 dark:hover:file:bg-slate-500"/>
             </div>
           ) : (
             <div className="p-2 text-center bg-amber-100 dark:bg-amber-900/50 rounded-md">
                <button onClick={openPremiumModal} className="text-sm font-semibold text-amber-700 dark:text-amber-400 hover:underline">
                  <StarIcon /> Upgrade to Premium to attach photos to tasks!
                </button>
             </div>
           )}
        </form>

        <ul className="space-y-3">
          {filteredTodos.length > 0 ? filteredTodos.map(todo => (
            <li
              key={todo.id}
              className="flex items-start justify-between p-3 bg-slate-100 dark:bg-slate-700 rounded-lg"
            >
              <div className="flex items-start">
                <input
                  type="checkbox"
                  checked={todo.completed}
                  onChange={() => toggleTodo(todo.id)}
                  className="h-5 w-5 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer mt-1"
                />
                <div className="ml-4">
                  <span className={`text-slate-800 dark:text-slate-200 ${todo.completed ? 'line-through text-slate-500' : ''}`}>
                    {todo.text}
                  </span>
                  {todo.dueTime && (
                    <span className={`ml-2 text-xs p-1 rounded ${todo.completed ? 'text-slate-400' : 'text-slate-500 bg-slate-200 dark:bg-slate-600'}`}>{todo.dueTime}</span>
                  )}
                  {todo.photo && <img src={todo.photo} alt="Task attachment" className="mt-2 rounded-md max-h-40"/>}
                </div>
              </div>
              <button
                onClick={() => deleteTodo(todo.id)}
                className="text-slate-400 hover:text-red-500 flex-shrink-0"
              >
                <TrashIcon />
              </button>
            </li>
          )) : <p className="text-center text-slate-500 dark:text-slate-400 py-4">No tasks for this day.</p>}
        </ul>
      </Card>
    </div>
  );
};

export default TodoView;
