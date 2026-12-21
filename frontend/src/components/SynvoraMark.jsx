import React from 'react';

export function SynvoraMark({ className = 'h-8 w-8' }) {
  return <img src="/synvora-ribbon.svg" alt="" aria-hidden="true" className={className} style={{ objectFit: 'contain' }} />;
}
