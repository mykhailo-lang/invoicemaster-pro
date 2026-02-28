
import React from 'react';
import { PhotoIcon, BuildingOfficeIcon, XMarkIcon } from '@heroicons/react/24/outline';

interface LogoChoiceDialogProps {
  companyLogoUrl: string;
  detectedLogoDescription: string;
  onChoice: (useDetected: boolean) => void;
}

const LogoChoiceDialog: React.FC<LogoChoiceDialogProps> = ({ companyLogoUrl, detectedLogoDescription, onChoice }) => {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg mx-4 overflow-hidden animate-in zoom-in-95 duration-300">
        <div className="bg-gradient-to-br from-amber-600 to-orange-800 p-6 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <PhotoIcon className="w-6 h-6" />
              <h3 className="text-lg font-bold">Вибір логотипу</h3>
            </div>
            <button onClick={() => onChoice(false)} className="p-1.5 bg-white/10 rounded-xl hover:bg-white/20 transition-colors">
              <XMarkIcon className="w-5 h-5" />
            </button>
          </div>
          <p className="text-sm text-orange-100 mt-2">AI виявив логотип у завантаженому документі. Який логотип використовувати?</p>
        </div>
        <div className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <button
              onClick={() => onChoice(false)}
              className="p-5 bg-gray-50 border-2 border-gray-200 rounded-2xl hover:border-blue-400 hover:bg-blue-50/50 transition-all group text-center space-y-3"
            >
              <div className="w-16 h-16 mx-auto bg-white rounded-xl border border-gray-200 flex items-center justify-center overflow-hidden">
                <img src={companyLogoUrl} alt="Company" className="w-14 h-14 object-contain" onError={(e) => {
                  (e.target as HTMLImageElement).style.display = 'none';
                  (e.target as HTMLImageElement).parentElement!.innerHTML = '<svg class="w-8 h-8 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M3.75 21h16.5M4.5 3h15M5.25 3v18m13.5-18v18M9 6.75h1.5m-1.5 3h1.5m-1.5 3h1.5m3-6H15m-1.5 3H15m-1.5 3H15M9 21v-3.375c0-.621.504-1.125 1.125-1.125h3.75c.621 0 1.125.504 1.125 1.125V21" /></svg>';
                }} />
              </div>
              <div>
                <p className="text-sm font-bold text-gray-800">Мій логотип</p>
                <p className="text-[10px] text-gray-400 uppercase tracking-wider mt-0.5">З профілю компанії</p>
              </div>
            </button>

            <button
              onClick={() => onChoice(true)}
              className="p-5 bg-gray-50 border-2 border-gray-200 rounded-2xl hover:border-amber-400 hover:bg-amber-50/50 transition-all group text-center space-y-3"
            >
              <div className="w-16 h-16 mx-auto bg-white rounded-xl border border-gray-200 flex items-center justify-center">
                <PhotoIcon className="w-8 h-8 text-amber-400" />
              </div>
              <div>
                <p className="text-sm font-bold text-gray-800">З документа</p>
                <p className="text-[10px] text-gray-400 uppercase tracking-wider mt-0.5">Клонований логотип</p>
              </div>
            </button>
          </div>

          {detectedLogoDescription && (
            <p className="text-[10px] text-gray-400 text-center">AI виявив: {detectedLogoDescription}</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default LogoChoiceDialog;
