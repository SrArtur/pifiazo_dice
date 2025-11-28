import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  fullWidth?: boolean;
}

export const Button: React.FC<ButtonProps> = ({ 
  children, 
  variant = 'primary', 
  fullWidth = false, 
  className = '', 
  type = 'button',
  ...props 
}) => {
  const baseStyles = "px-4 py-3 rounded-xl font-semibold transition-all duration-200 active:scale-95 flex items-center justify-center gap-2 shadow-lg disabled:opacity-50 disabled:cursor-not-allowed";
  
  const variants = {
    primary: "bg-white hover:bg-neutral-200 text-black shadow-white/10",
    secondary: "bg-neutral-800 hover:bg-neutral-700 text-neutral-100 shadow-neutral-900/20",
    danger: "bg-red-900/80 hover:bg-red-800 text-red-100 shadow-red-900/20",
    ghost: "bg-transparent hover:bg-neutral-800 text-neutral-400 shadow-none border border-neutral-800",
  };

  return (
    <button 
      type={type}
      className={`${baseStyles} ${variants[variant]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};