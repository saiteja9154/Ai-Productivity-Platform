import React from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from '../components/Navbar';

export function RootLayout() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Navbar />
      <div className="flex-1 flex flex-col">
        <Outlet />
      </div>
    </div>
  );
}

export default RootLayout;
