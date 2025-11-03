import React, { useState, useEffect } from 'react';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { useSpeechRecognition } from '../../hooks/useSpeechRecognition';
import { Contact } from '../../types';
import Card from '../ui/Card';
import Modal from '../ui/Modal';
import { PlusIcon, TrashIcon, EditIcon, MicrophoneIcon, StarIcon } from '../icons';
import { resizeImage, fileToBase64 } from '../../utils/imageUtils';

interface ContactsViewProps {
  isPremium: boolean;
  openPremiumModal: () => void;
}

const ContactsView: React.FC<ContactsViewProps> = ({ isPremium, openPremiumModal }) => {
  const [contacts, setContacts] = useLocalStorage<Contact[]>('contacts', []);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingContact, setEditingContact] = useState<Contact | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  const openModal = (contact: Contact | null = null) => {
    setEditingContact(contact);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setEditingContact(null);
    setIsModalOpen(false);
  };

  const handleSaveContact = (contactData: Omit<Contact, 'id'>) => {
    if (editingContact) {
      setContacts(contacts.map(c => c.id === editingContact.id ? { ...editingContact, ...contactData } : c));
    } else {
      setContacts([...contacts, { ...contactData, id: crypto.randomUUID() }]);
    }
    closeModal();
  };

  const deleteContact = (id: string) => {
    if (window.confirm("Are you sure you want to delete this contact?")) {
        setContacts(contacts.filter(c => c.id !== id));
    }
  };
  
  const filteredContacts = contacts.filter(contact => {
    const lowerTerm = searchTerm.toLowerCase();
    return (
      contact.name.toLowerCase().includes(lowerTerm) ||
      contact.phone.toLowerCase().includes(lowerTerm) ||
      contact.email.toLowerCase().includes(lowerTerm)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-100">Contacts</h1>
        <button onClick={() => openModal()} className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 flex items-center gap-2">
          <PlusIcon /> Add Contact
        </button>
      </div>
      
      <div className="mb-6">
          <input
            type="text"
            placeholder="Search contacts by name, phone, or email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full p-3 border rounded-lg bg-white dark:bg-slate-700 dark:border-slate-600"
          />
        </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredContacts.sort((a,b) => a.name.localeCompare(b.name)).map(contact => (
          <Card key={contact.id} title="" actions={
            <div className="flex gap-2">
              <button onClick={() => openModal(contact)} className="text-slate-400 hover:text-indigo-500"><EditIcon /></button>
              <button onClick={() => deleteContact(contact.id)} className="text-slate-400 hover:text-red-500"><TrashIcon /></button>
            </div>
          }>
            <div className="flex flex-col items-center text-center">
                <img 
                    src={contact.photo || `https://ui-avatars.com/api/?name=${encodeURIComponent(contact.name)}&background=random`} 
                    alt={contact.name}
                    className="w-24 h-24 rounded-full mb-4 object-cover"
                />
                <h2 className="text-xl font-bold text-slate-700 dark:text-slate-200">{contact.name}</h2>
            </div>
            <div className="space-y-2 text-sm mt-4">
              <p><strong>Phone:</strong> <a href={`tel:${contact.phone}`} className="text-indigo-500 hover:underline">{contact.phone}</a></p>
              <p><strong>Email:</strong> <a href={`mailto:${contact.email}`} className="text-indigo-500 hover:underline">{contact.email}</a></p>
              <p><strong>Address:</strong> {contact.address || 'N/A'}</p>
              {contact.birthday && <p><strong>Birthday:</strong> {new Date(contact.birthday).toLocaleDateString()}</p>}
            </div>
          </Card>
        ))}
        {contacts.length > 0 && filteredContacts.length === 0 && <p className="text-center text-slate-500 py-6 col-span-full">No contacts match your search.</p>}
        {contacts.length === 0 && <p className="text-center text-slate-500 py-6 col-span-full">Your contact list is empty.</p>}
      </div>

      {isModalOpen && (
        <ContactFormModal 
            contact={editingContact} 
            onClose={closeModal} 
            onSave={handleSaveContact} 
            isPremium={isPremium}
            openPremiumModal={openPremiumModal}
        />
      )}
    </div>
  );
};

interface ContactFormModalProps {
    contact: Contact | null;
    onClose: () => void;
    onSave: (contactData: Omit<Contact, 'id'>) => void;
    isPremium: boolean;
    openPremiumModal: () => void;
}

const ContactFormModal: React.FC<ContactFormModalProps> = ({ contact, onClose, onSave, isPremium, openPremiumModal }) => {
    const [formData, setFormData] = useState({
        name: contact?.name || '',
        phone: contact?.phone || '',
        email: contact?.email || '',
        address: contact?.address || '',
        birthday: contact?.birthday || '',
        photo: contact?.photo || '',
    });

    const { transcript, isListening, startListening, stopListening, hasRecognitionSupport } = useSpeechRecognition();
    const [voiceTarget, setVoiceTarget] = useState<keyof typeof formData | null>(null);
    
    useEffect(() => {
      if (!isListening && transcript && voiceTarget) {
        setFormData(prev => ({ ...prev, [voiceTarget]: transcript }));
        setVoiceTarget(null);
      }
    }, [transcript, isListening, voiceTarget]);

    const handleVoiceInput = (field: keyof typeof formData) => {
        if (isListening && voiceTarget === field) stopListening();
        else {
            setVoiceTarget(field);
            startListening();
        }
    };
    
    const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
          const base64 = await fileToBase64(e.target.files[0]);
          const resized = await resizeImage(base64, 200, 200);
          setFormData(prev => ({...prev, photo: resized}));
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave(formData);
    };

    const renderInputWithVoice = (name: keyof typeof formData, label: string, type: string, required: boolean) => (
         <div>
            <label className="block text-sm font-medium">{label}</label>
            <div className="flex items-center gap-2 mt-1">
                <input type={type} name={name} value={formData[name]} onChange={handleChange} className="w-full p-2 border rounded-md dark:bg-slate-700 dark:border-slate-600" required={required} />
                {hasRecognitionSupport && (
                  <button type="button" onClick={() => handleVoiceInput(name)} className="p-2 border rounded-md bg-slate-100 dark:bg-slate-600 hover:bg-slate-200 dark:hover:bg-slate-500">
                    <MicrophoneIcon isListening={isListening && voiceTarget === name} />
                  </button>
                )}
            </div>
        </div>
    );

    return (
        <Modal isOpen={true} onClose={onClose} title={contact ? 'Edit Contact' : 'Add New Contact'}>
            <form onSubmit={handleSubmit} className="space-y-4">
                {isPremium ? (
                  <div>
                    <label className="block text-sm font-medium">Contact Photo (Premium)</label>
                    <input type="file" accept="image/*" onChange={handlePhotoUpload} className="mt-1 w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 dark:file:bg-slate-600 dark:file:text-indigo-300 dark:hover:file:bg-slate-500"/>
                  </div>
                ) : (
                  <div className="p-2 text-center bg-amber-100 dark:bg-amber-900/50 rounded-md">
                    <button type="button" onClick={openPremiumModal} className="text-sm font-semibold text-amber-700 dark:text-amber-400 hover:underline">
                      <StarIcon /> Upgrade to add photos to contacts!
                    </button>
                  </div>
                )}
                
                {renderInputWithVoice('name', 'Name', 'text', true)}
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {renderInputWithVoice('phone', 'Phone', 'tel', false)}
                    {renderInputWithVoice('email', 'Email', 'email', false)}
                </div>
                {renderInputWithVoice('address', 'Address', 'text', false)}
                <div>
                    <label className="block text-sm font-medium">Birthday</label>
                    <input type="date" name="birthday" value={formData.birthday} onChange={handleChange} className="w-full p-2 border rounded-md mt-1 dark:bg-slate-700 dark:border-slate-600" />
                </div>
                <button type="submit" className="w-full p-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700">Save Contact</button>
            </form>
        </Modal>
    );
};

export default ContactsView;
