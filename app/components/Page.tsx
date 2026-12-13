"use client";

import { SignIn } from "@clerk/nextjs";

export default function Page() {
  return (
    <div className="min-h-screen bg-[#050505] flex items-center justify-center p-4 animate-fade-in">
      <SignIn 
        appearance={{
          variables: {
            colorPrimary: '#10b981',
            borderRadius: '0.75rem',
          },
          elements: {
            card: 'bg-[#141414] border border-neutral-700/60 shadow-2xl text-white',
            headerTitle: 'text-white font-bold text-xl',
            headerSubtitle: 'text-neutral-400',
            socialButtonsBlockButton: 'bg-[#1e1e1e] border border-neutral-700 text-white hover:bg-neutral-800',
            formButtonPrimary: 'bg-emerald-600 hover:bg-emerald-500 text-white font-medium',
            footerActionLink: 'text-emerald-400 hover:text-emerald-300',
            formFieldInput: 'bg-[#1e1e1e] border-neutral-700 text-white focus:border-emerald-500',
            dividerLine: 'bg-neutral-800',
            dividerText: 'text-neutral-400',
          },
        }}
      />
    </div>
  );
}