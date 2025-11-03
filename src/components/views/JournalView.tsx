import React, { useState, useEffect } from 'react';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { useSpeechRecognition } from '../../hooks/useSpeechRecognition';
import { JournalEntry } from '../../types';
import { summarizeJournalEntry } from '../../services/geminiService';
import { resizeImage, fileToBase64 } from '../../utils/imageUtils';
import Card from '../ui/Card';
import Modal from '../ui/Modal';
import { PlusIcon, TrashIcon, EditIcon, SparklesIcon, MicrophoneIcon, StarIcon } from '../icons';

interface JournalViewProps {
  isPremium: boolean;
  openPremiumModal: () => void;
}

const JournalView: React.FC<JournalViewProps> = ({ isPremium, openPremiumModal }) => {
  const [entries, setEntries] = useLocalStorage<JournalEntry[]>('journal_entries', []);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<JournalEntry | null>(null);
  const [summaries, setSummaries] = useState<Record<string, string>>({});
  const [summarizingId, setSummarizingId] = useState<string | null>(null);

  const openModal = (entry: JournalEntry | null = null) => {
    setEditingEntry(entry);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setEditingEntry(null);
    setIsModalOpen(false);
  };

  const handleSaveEntry = (entryData: Omit<JournalEntry, 'id' | 'date'>) => {
    if (editingEntry) {
      setEntries(entries.map(e => e.id === editingEntry.id ? { ...editingEntry, ...entryData } : e));
    } else {
      setEntries([...entries, { ...entryData, id: crypto.randomUUID(), date: new Date().toISOString() }]);
    }
    closeModal();
  };

  const deleteEntry = (id: string) => {
    if (window.confirm("Are you sure you want to delete this journal entry?")) {
      setEntries(entries.filter(e => e.id !== id));
    }
  };

  const handleSummarize = async (id: string, content: string) => {
    if (summaries[id]) return; // Don't re-summarize
    setSummarizingId(id);
    const summary = await summarizeJournalEntry(content);
    setSummaries(prev => ({...prev, [id]: summary}));
    setSummarizingId(null);
  };

  const sortedEntries = entries.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-100">Journal</h1>
        <button onClick={() => openModal()} className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 flex items-center gap-2">
          <PlusIcon /> New Entry
        </button>
      </div>

      <div className="space-y-4">
        {sortedEntries.length > 0 ? sortedEntries.map(entry => (
          <Card key={entry.id} title={entry.title} actions={
            <div className="flex gap-2">
              <button onClick={() => handleSummarize(entry.id, entry.content)} className="text-slate-400 hover:text-indigo-500" title="Summarize with AI" disabled={summarizingId === entry.id}>
                {summarizingId === entry.id ? '...' : <SparklesIcon />}
              </button>
              <button onClick={() => openModal(entry)} className="text-slate-400 hover:text-indigo-500"><EditIcon /></button>
              <button onClick={() => deleteEntry(entry.id)} className="text-slate-400 hover:text-red-500"><TrashIcon /></button>
            </div>
          }>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-2">
              {new Date(entry.date).toLocaleString()}
            </p>
            {entry.photo && <img src={entry.photo} alt={entry.title} className="rounded-lg mb-4 max-h-80 w-full object-cover"/>}
            <p className="whitespace-pre-wrap dark:text-slate-300">{entry.content}</p>
            {summaries[entry.id] && (
                <div className="mt-4 p-3 bg-indigo-50 dark:bg-slate-700/50 rounded-lg">
                    <h4 className="font-semibold text-sm text-indigo-800 dark:text-indigo-300">AI Summary</h4>
                    <p className="text-sm text-indigo-700 dark:text-indigo-200 italic">{summaries[entry.id]}</p>
                </div>
            )}
          </Card>
        )) : (
          <Card title="Your journal is empty">
            <p className="text-center text-slate-500 py-6">Click "New Entry" to start writing.</p>
          </Card>
        )}
      </div>

      {isModalOpen && (
        <JournalFormModal 
          entry={editingEntry} 
          onClose={closeModal} 
          onSave={handleSaveEntry} 
          isPremium={isPremium}
          openPremiumModal={openPremiumModal}
        />
      )}
    </div>
  );
};

interface JournalFormModalProps {
  entry: JournalEntry | null;
  onClose: () => void;
  onSave: (entryData: Omit<JournalEntry, 'id' | 'date'>) => void;
  isPremium: boolean;
  openPremiumModal: () => void;
}

const JournalFormModal: React.FC<JournalFormModalProps> = ({ entry, onClose, onSave, isPremium, openPremiumModal }) => {
  const [formData, setFormData] = useState({
    title: entry?.title || '',
    content: entry?.content || '',
    photo: entry?.photo || '',
  });

  const { transcript, isListening, startListening, stopListening, hasRecognitionSupport } = useSpeechRecognition();
  const [voiceTarget, setVoiceTarget] = useState<'title' | 'content' | null>(null);
    
  useEffect(() => {
    if (!isListening && transcript && voiceTarget) {
      setFormData(prev => ({ ...prev, [voiceTarget]: (prev[voiceTarget] ? prev[voiceTarget] + ' ' : '') + transcript }));
      setVoiceTarget(null);
    }
  }, [transcript, isListening, voiceTarget]);

  const handleVoiceInput = (field: 'title' | 'content') => {
      if (isListening && voiceTarget === field) stopListening();
      else {
          setVoiceTarget(field);
          startListening();
      }
  };
  
   const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
          const base64 = await fileToBase64(e.target.files[0]);
          const resized = await resizeImage(base64);
          setFormData(prev => ({...prev, photo: resized}));
        }
    };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if(formData.title.trim() === '') return;
    onSave(formData);
  };

  return (
    <Modal isOpen={true} onClose={onClose} title={entry ? 'Edit Entry' : 'New Journal Entry'}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="title" className="block text-sm font-medium">Title</label>
          <div className="flex items-center gap-2 mt-1">
            <input 
              id="title"
              type="text" 
              name="title" 
              value={formData.title} 
              onChange={handleChange} 
              className="w-full p-2 border rounded-md dark:bg-slate-700 dark:border-slate-600" 
              required 
            />
            {hasRecognitionSupport && (
              <button type="button" onClick={() => handleVoiceInput('title')} className="p-2 border rounded-md bg-slate-100 dark:bg-slate-600 hover:bg-slate-200 dark:hover:bg-slate-500">
                <MicrophoneIcon isListening={isListening && voiceTarget === 'title'} />
              </button>
            )}
          </div>
        </div>
         <div>
          <label htmlFor="content" className="block text-sm font-medium">Content</label>
          <div className="flex items-start gap-2 mt-1">
            <textarea 
              id="content"
              name="content" 
              value={formData.content} 
              onChange={handleChange} 
              rows={8}
              className="w-full p-2 border rounded-md dark:bg-slate-700 dark:border-slate-600"
            />
            {hasRecognitionSupport && (
              <button type="button" onClick={() => handleVoiceInput('content')} className="p-2 border rounded-md bg-slate-100 dark:bg-slate-600 hover:bg-slate-200 dark:hover:bg-slate-500">
                <MicrophoneIcon isListening={isListening && voiceTarget === 'content'} />
              </button>
            )}
          </div>
        </div>
         {isPremium ? (
            <div>
                <label className="text-sm font-medium text-slate-600 dark:text-slate-400">Attach Photo (Premium)</label>
                <input type="file" accept="image/*" onChange={handlePhotoUpload} className="w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 dark:file:bg-slate-600 dark:file:text-indigo-300 dark:hover:file:bg-slate-500"/>
                {formData.photo && <img src={formData.photo} alt="Preview" className="mt-2 rounded-md max-h-40"/>}
            </div>
        ) : (
            <div className="p-2 text-center bg-amber-100 dark:bg-amber-900/50 rounded-md">
                <button type="button" onClick={openPremiumModal} className="text-sm font-semibold text-amber-700 dark:text-amber-400 hover:underline">
                    <StarIcon /> Upgrade to add photos to your journal!
                </button>
            </div>
        )}

        <button type="submit" className="w-full p-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700">Save Entry</button>
      </form>
    </Modal>
  );
};

export default JournalView;
