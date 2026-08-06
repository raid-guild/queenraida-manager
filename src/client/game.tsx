import './index.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

export const App = () => {
  return (
    <div className="min-h-screen bg-slate-950 px-6 py-10 text-white">
      <div className="mx-auto flex max-w-2xl flex-col gap-6">
        <div>
          <p className="text-sm font-semibold uppercase tracking-widest text-violet-300">
            r/Veydrift
          </p>
          <h1 className="mt-2 text-3xl font-bold">Agent gateway</h1>
          <p className="mt-2 text-slate-400">
            External requests are authenticated by Devvit and validated against
            the Veydrift installation context.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            ['Create posts', '/external/post'],
            ['Create comments', '/external/comment'],
            ['Moderate posts', '/external/moderate/post'],
            ['Moderate comments', '/external/moderate/comment'],
          ].map(([label, endpoint]) => (
            <div
              className="rounded-xl border border-slate-800 bg-slate-900 p-4"
              key={endpoint}
            >
              <p className="font-semibold">{label}</p>
              <code className="mt-1 block text-xs text-emerald-300">
                {endpoint}
              </code>
            </div>
          ))}
        </div>
        <div className="rounded-xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-amber-100">
          Managed endpoint calls execute as the Devvit app account. The gateway
          does not vote, send private messages, or scrape Reddit.
        </div>
      </div>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
