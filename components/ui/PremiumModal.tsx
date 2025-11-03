import React from 'react';
import Modal from './Modal';
import { StarIcon } from '../icons';

interface PremiumModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUpgrade: () => void;
}

const PremiumModal: React.FC<PremiumModalProps> = ({ isOpen, onClose, onUpgrade }) => {
  if (!isOpen) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Unlock Premium Features!">
      <div className="text-center">
        <div className="flex justify-center mb-4">
            <StarIcon />
        </div>
        <p className="text-slate-600 dark:text-slate-300 mb-6">
            Upgrade to AI Planner Premium to unlock powerful new features and take your productivity to the next level.
        </p>

        <div className="space-y-4 text-left bg-slate-100 dark:bg-slate-700 p-4 rounded-lg mb-6">
            <h4 className="font-bold text-lg">Premium Features Include:</h4>
            <ul className="list-disc list-inside space-y-2">
                <li>
                    <strong>Photo Uploads:</strong> Attach images to contacts, journal entries, and tasks for a more visual and personal experience.
                </li>
                 <li>
                    <strong>Advanced AI Tools:</strong> Get deeper insights and more powerful AI assistance. (Coming Soon!)
                </li>
                 <li>
                    <strong>Cloud Sync & Backup:</strong> Keep your data safe and synced across all your devices. (Coming Soon!)
                </li>
            </ul>
        </div>
        
        <button
          onClick={onUpgrade}
          className="w-full p-3 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 font-bold"
        >
          Upgrade Now & Unlock Photos
        </button>
        <p className="text-xs text-slate-500 mt-2">
            This is a simulation. Clicking will unlock premium features in this browser.
        </p>

      </div>
    </Modal>
  );
};

export default PremiumModal;
