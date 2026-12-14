import React from 'react';

interface LegalEaseLogoProps {
  className?: string;
  size?: number;
}

export const LegalEaseLogo: React.FC<LegalEaseLogoProps> = ({ className = '', size = 28 }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="8" fill="#0F1E3D" />
      {/* Center pillar */}
      <path d="M18 8V26" stroke="#E2E8F0" strokeWidth="1.8" strokeLinecap="round" />
      {/* Base pedestal */}
      <path d="M12.5 26H23.5" stroke="#E2E8F0" strokeWidth="1.8" strokeLinecap="round" />
      {/* Balance beam */}
      <path d="M9 12.5H27" stroke="#93C5FD" strokeWidth="1.8" strokeLinecap="round" />
      {/* Left scale */}
      <path d="M9 12.5L6.5 19.5H11.5L9 12.5Z" stroke="#E2E8F0" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M6 19.5C6 21.2 7.3 22.3 9 22.3C10.7 22.3 12 21.2 12 19.5" stroke="#93C5FD" strokeWidth="1.4" strokeLinecap="round" />
      {/* Right scale */}
      <path d="M27 12.5L24.5 19.5H29.5L27 12.5Z" stroke="#E2E8F0" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M24 19.5C24 21.2 25.3 22.3 27 22.3C28.7 22.3 30 21.2 30 19.5" stroke="#93C5FD" strokeWidth="1.4" strokeLinecap="round" />
      {/* AI neural node apex & links */}
      <circle cx="18" cy="8" r="2.2" fill="#3B82F6" stroke="#FFFFFF" strokeWidth="1.2" />
      <circle cx="9" cy="12.5" r="1.5" fill="#93C5FD" />
      <circle cx="27" cy="12.5" r="1.5" fill="#93C5FD" />
    </svg>
  );
};
