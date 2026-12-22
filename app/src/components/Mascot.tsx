import React from 'react';

interface MascotProps {
  size?: number;
  className?: string;
  // boneco-estados-v461: parado / a trabalhar / gesto ao entregar resposta
  state?: 'idle' | 'working' | 'done';
}

export const Mascot: React.FC<MascotProps> = ({ size = 28, className = '', state = 'idle' }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`sm-mascot sm-mascot-${state} ${className}`}
      aria-hidden="true"
    >
      <circle cx="24" cy="24" r="22" fill="#0C1411" stroke="#38BDF8" strokeWidth="2.5" />
      <path d="M24 6 L25.6 10.2 L24 11.4 L22.4 10.2 Z" fill="#FACC15" />
      <path d="M12 20 C12 13 17 10 24 10 C31 10 36 13 36 20 Z" fill="#10B981" />
      <rect x="10" y="18.5" width="28" height="3.5" rx="1.75" fill="#34D399" />
      <circle cx="24" cy="27.5" r="8.5" fill="#F8FAFC" />
      <circle className="sm-mascot-eye" cx="21" cy="26.5" r="1.5" fill="#0F172A" />
      <circle className="sm-mascot-eye" cx="27" cy="26.5" r="1.5" fill="#0F172A" />
      <path
        d="M21.2 30.2 C22.3 31.8 25.7 31.8 26.8 30.2"
        stroke="#0F172A"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path d="M17 36.5 C19.5 39 28.5 39 31 36.5 L29.5 41 H18.5 Z" fill="#F97316" />
      {state === 'working' && (<>
        <rect x="15" y="35" width="18" height="11" rx="2" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.6" />
        <rect x="17.5" y="37.5" width="13" height="6" rx="1" fill="#164E63" />
        <circle className="sm-mascot-key" cx="20" cy="40.5" r="1.1" fill="#7DD3FC" />
        <circle className="sm-mascot-key sm-mascot-key-b" cx="24" cy="40.5" r="1.1" fill="#A7F3D0" />
        <circle className="sm-mascot-key sm-mascot-key-c" cx="28" cy="40.5" r="1.1" fill="#FDE68A" />
      </>)}
      {state === 'done' && (
        <path className="sm-mascot-wave" d="M35 30 C38 27 39.5 24 39 20.5" stroke="#F97316" strokeWidth="3" strokeLinecap="round" fill="none" />
      )}
    </svg>
  );
};
