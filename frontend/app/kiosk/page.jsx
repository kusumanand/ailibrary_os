'use client';
import React from 'react';
import KioskModule from '../../components/KioskModule';

export default function KioskPage() {
  return (
    <div className="min-h-screen bg-slate-900 text-white font-sans antialiased selection:bg-purple-500 selection:text-white">
      <KioskModule />
    </div>
  );
}
