import React, { useState } from 'react';
import { useAppStore } from './store/useAppStore';
import { usePlayback } from './hooks/usePlayback';
import { ReaderView } from './components/ReaderView';
import { ImportModal } from './components/ImportModal';
import { db } from './db/db';
import { useLiveQuery } from 'dexie-react-hooks';
import { 
  Play, Pause, ChevronLeft, Settings, Plus, Trash2, 
  RotateCcw, Languages, Download, Upload, Activity 
} from 'lucide-react';
import { RecipeType } from './types';

function App() {
  const { 
    currentPathId, currentLanguageId, isPlaying, settings, 
    setLanguage, setPath, updateSettings 
  } = useAppStore();
  
  const { togglePlay, goBack, jumpTo } = usePlayback();
  
  const [showLangMenu, setShowLangMenu] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [showStats, setShowStats] = useState(false);

  // Queries
  const languages = useLiveQuery(() => db.languages.toArray()) || [];
  const paths = useLiveQuery(
    () => currentLanguageId ? db.paths.where('languageId').equals(currentLanguageId).toArray() : [], 
    [currentLanguageId]
  );
  
  const currentLang = languages.find(l => l.id === currentLanguageId);
  const currentPath = paths?.find(p => p.id === currentPathId);

  // Add Language Handler
  const addLanguage = async () => {
    const name = prompt("Language Name:");
    const code = prompt("Locale Code (e.g. en-US, ja-JP):", "en-US");
    if (name && code) {
      await db.languages.add({
        id: crypto.randomUUID(),
        name,
        code,
        rtl: false // simplified
      });
    }
  };

  // Render Path Selector
  if (!currentPathId) {
    return (
      <div className="h-screen flex flex-col bg-slate-50">
        {/* Header */}
        <div className="bg-white border-b px-4 py-4 flex items-center justify-between shadow-sm sticky top-0 z-10">
          <button 
            onClick={() => setShowLangMenu(!showLangMenu)}
            className="flex items-center gap-2 font-bold text-lg text-slate-800"
          >
            {currentLang ? currentLang.name : "Select Language"}
            <Languages size={18} />
          </button>
          
          <button onClick={addLanguage} className="p-2 bg-slate-100 rounded-full hover:bg-slate-200">
            <Plus size={20} />
          </button>
        </div>

        {/* Language Menu Overlay */}
        {showLangMenu && (
          <div className="absolute top-16 left-4 bg-white shadow-xl border rounded-xl p-2 w-64 z-50 animate-in fade-in slide-in-from-top-4">
             {languages.map(l => (
               <button
                 key={l.id}
                 onClick={() => { setLanguage(l.id); setShowLangMenu(false); }}
                 className="block w-full text-left px-4 py-3 hover:bg-slate-50 rounded-lg"
               >
                 {l.name}
               </button>
             ))}
             <div className="border-t mt-2 pt-2">
                <button className="text-xs text-slate-400 w-full text-center">Manage Languages</button>
             </div>
          </div>
        )}

        {/* Path List */}
        <div className="flex-1 overflow-y-auto p-4 max-w-2xl mx-auto w-full">
          {!currentLanguageId ? (
            <div className="text-center text-slate-400 mt-20">Select or create a language to begin</div>
          ) : (
            <>
              <div className="flex justify-between items-center mb-4">
                <h2 className="font-semibold text-slate-500 uppercase text-sm tracking-wider">Library</h2>
                <button 
                  onClick={() => setShowImport(true)}
                  className="text-blue-600 text-sm font-medium flex items-center gap-1"
                >
                  <Upload size={14} /> Import Path
                </button>
              </div>
              
              <div className="space-y-3">
                {paths?.map(path => (
                  <div 
                    key={path.id}
                    onClick={() => setPath(path.id)}
                    className="bg-white p-4 rounded-xl border shadow-sm active:scale-[0.99] transition-transform cursor-pointer"
                  >
                    <h3 className="font-bold text-slate-800 text-lg mb-1">{path.title}</h3>
                    <div className="flex justify-between text-sm text-slate-400">
                      <span>{path.currentOrdinal} / {path.totalSentences}</span>
                      <span>{Math.round((path.currentOrdinal / (path.totalSentences || 1)) * 100)}%</span>
                    </div>
                    <div className="mt-2 h-1 bg-slate-100 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-blue-500" 
                        style={{ width: `${(path.currentOrdinal / (path.totalSentences || 1)) * 100}%` }} 
                      />
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {showImport && currentLanguageId && (
          <ImportModal 
            languageId={currentLanguageId} 
            onClose={() => setShowImport(false)} 
          />
        )}
      </div>
    );
  }

  // Render Reader Mode
  return (
    <div className="h-screen flex flex-col bg-white overflow-hidden">
      {/* Top Bar */}
      <div className="h-14 flex items-center justify-between px-4 border-b bg-white/95 backdrop-blur z-20">
        <button 
          onClick={() => setPath(null)}
          className="text-slate-500 hover:bg-slate-50 p-2 rounded-full -ml-2"
        >
          <ChevronLeft />
        </button>
        <h1 className="font-semibold truncate max-w-[200px] text-slate-800">
          {currentPath?.title}
        </h1>
        <button 
          onClick={() => setShowStats(true)}
          className="text-slate-500 hover:bg-slate-50 p-2 rounded-full -mr-2"
        >
          <Activity size={20} />
        </button>
      </div>

      {/* Reader Body */}
      <ReaderView 
        pathId={currentPathId} 
        jumpTo={jumpTo}
        rtl={currentLang?.rtl || false}
      />

      {/* Bottom Player Bar */}
      <div className="h-24 bg-white border-t px-6 pb-[env(safe-area-inset-bottom)] flex items-center justify-between shadow-[0_-4px_20px_rgba(0,0,0,0.03)] z-30">
        
        {/* Left: Back/Undo */}
        <button 
          onClick={goBack}
          className="w-12 h-12 flex items-center justify-center rounded-full bg-slate-100 text-slate-600 active:bg-slate-200"
          aria-label="Back"
        >
          <RotateCcw size={20} />
        </button>

        {/* Center: Play/Pause */}
        <button 
          onClick={togglePlay}
          className={`w-16 h-16 flex items-center justify-center rounded-full shadow-lg transition-all
            ${isPlaying ? 'bg-amber-400 text-amber-900 scale-100' : 'bg-blue-600 text-white hover:scale-105 active:scale-95'}
          `}
        >
          {isPlaying ? <Pause fill="currentColor" size={28} /> : <Play fill="currentColor" size={28} className="ml-1" />}
        </button>

        {/* Right: Controls */}
        <div className="flex flex-col items-center gap-1">
           {/* Recipe Selector */}
           <select 
             className="text-xs bg-slate-100 p-1 rounded font-mono font-bold text-slate-600 border-none outline-none"
             value={settings.activeRecipe}
             onChange={(e) => updateSettings({ activeRecipe: e.target.value as RecipeType })}
           >
             <option value="T">T</option>
             <option value="TT">T×2</option>
             <option value="NT">N→T</option>
             <option value="NTT">N→T×2</option>
             <option value="TN">T→N</option>
           </select>
           {/* Speed Toggle */}
           <button 
             className="text-xs text-slate-400 font-medium"
             onClick={() => {
                const next = settings.ttsSpeed >= 2.0 ? 0.75 : settings.ttsSpeed + 0.25;
                updateSettings({ ttsSpeed: next });
             }}
           >
             {settings.ttsSpeed}x
           </button>
        </div>
      </div>

      {/* Stats Modal (Simplified for space) */}
      {showStats && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-2xl p-6 shadow-2xl animate-in slide-in-from-bottom-8">
            <h2 className="text-xl font-bold mb-4">Today's Progress</h2>
            {/* Real data would query db.stats here */}
            <div className="grid grid-cols-3 gap-4 mb-6">
               <div className="bg-blue-50 p-3 rounded-xl text-center">
                 <div className="text-2xl font-bold text-blue-600">--</div>
                 <div className="text-xs text-blue-400 uppercase">Reps</div>
               </div>
               <div className="bg-purple-50 p-3 rounded-xl text-center">
                 <div className="text-2xl font-bold text-purple-600">--</div>
                 <div className="text-xs text-purple-400 uppercase">Tokens</div>
               </div>
               <div className="bg-emerald-50 p-3 rounded-xl text-center">
                 <div className="text-2xl font-bold text-emerald-600">--</div>
                 <div className="text-xs text-emerald-400 uppercase">New</div>
               </div>
            </div>
            <button 
              onClick={() => setShowStats(false)} 
              className="w-full py-3 bg-slate-100 rounded-xl font-semibold text-slate-700"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;