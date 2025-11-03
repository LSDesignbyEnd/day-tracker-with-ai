
import React from 'react';

interface CardProps {
  title: string;
  children: React.ReactNode;
  className?: string;
  actions?: React.ReactNode;
}

const Card: React.FC<CardProps> = ({ title, children, className = '', actions }) => {
  return (
    <div className={`bg-white dark:bg-slate-800 rounded-xl shadow-md p-6 ${className}`}>
        <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold text-slate-700 dark:text-slate-200">{title}</h2>
            {actions && <div>{actions}</div>}
        </div>
      <div>{children}</div>
    </div>
  );
};

export default Card;
