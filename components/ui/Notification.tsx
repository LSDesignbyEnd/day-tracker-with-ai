
import React from 'react';

interface NotificationProps {
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  icon?: React.ReactNode;
}

const Notification: React.FC<NotificationProps> = ({ message, type, icon }) => {
  const baseClasses = "flex items-center p-4 rounded-lg";
  const typeClasses = {
    info: "bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300",
    success: "bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300",
    warning: "bg-yellow-100 dark:bg-yellow-900 text-yellow-700 dark:text-yellow-300",
    error: "bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-300",
  };

  return (
    <div className={`${baseClasses} ${typeClasses[type]}`}>
      {icon && <span className="mr-3">{icon}</span>}
      <p>{message}</p>
    </div>
  );
};

export default Notification;
