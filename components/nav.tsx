"use client";
import * as React from 'react';
import { UserButton } from '@clerk/nextjs';

const NavBar: React.FC = () => {
  return (
    <nav className="bg-gray-400 flex justify-between items-center p-4">
      <div>
        <h1 className='font-bold'>S3 File Manager</h1>
      </div>
      <div className=''>
        <UserButton />
      </div>
    </nav>
  );
}

export default NavBar;
