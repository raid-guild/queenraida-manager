import './index.css';

import { context, requestExpandedMode } from '@devvit/web/client';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

export const Splash = () => {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-950 px-6 text-white">
      <div className="rounded-full bg-emerald-400/15 px-3 py-1 text-sm font-semibold text-emerald-300">
        Agent gateway configured
      </div>
      <div className="flex max-w-xl flex-col items-center gap-2 text-center">
        <h1 className="text-3xl font-bold">Queen Raida Manager</h1>
        <p className="text-base text-slate-300">
          Restricted to r/Veydrift · posting, commenting, and moderation
        </p>
        <p className="text-sm text-slate-400">
          Viewing as u/{context.username ?? 'anonymous'}
        </p>
      </div>
      <div className="flex items-center justify-center">
        <button
          className="flex h-10 cursor-pointer items-center justify-center rounded-full bg-violet-600 px-5 font-semibold text-white transition-colors hover:bg-violet-500"
          onClick={(e) => requestExpandedMode(e.nativeEvent, 'game')}
        >
          View gateway details
        </button>
      </div>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);
