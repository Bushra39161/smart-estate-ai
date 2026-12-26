import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl bg-[#0E2B20] border border-[#C89B3C] px-3.5 py-2 text-xs font-semibold text-[#FBF8F1] shadow-lg">
      <WifiOff className="w-3.5 h-3.5 text-[#DFB75B]" />
      <span>Offline Mode — Sign in requires an active connection.</span>
    </div>
  );
};
