import React from 'react';
import { Inbox } from 'lucide-react';

export default function EmptyState({ icon: Icon = Inbox, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#30363d] bg-[#161b22]/50 px-6 py-12 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-[#30363d] bg-[#0d1117] text-[#8b949e]">
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="text-base font-semibold text-[#e6edf3]">{title}</h3>
      {description && (
        <p className="mt-1.5 max-w-md text-sm text-[#8b949e] leading-relaxed">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
