import React, { useState, useEffect, useRef } from 'react';
import { db } from '../db/db';
import { useAppStore } from '../store/useAppStore';

export const ImportModal = ({ languageId, onClose }: any) => {
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [progress, setProgress] = useState(0);
  const [isImporting, setIsImporting] = useState(false);
  const workerRef = useRef<Worker | null>(null);

  useEffect(() => {
    return () => workerRef.current?.terminate();
  }, []);

  const handleImport = async () => {
    if (!file || !title) return;
    setIsImporting(true);
    setProgress(0);

    // Create Path
    const pathId = crypto.randomUUID();
    await db.paths.add({
      id: pathId,
      languageId,
      title,
      totalSentences: 0,
      currentOrdinal: 0,
      createdAt: Date.now()
    });

    // Start Worker
    workerRef.current = new Worker(new URL('../workers/import.worker.ts', import.meta.url), { type: 'module' });
    
    workerRef.current.postMessage({ file, pathId });

    workerRef.current.onmessage = async (e) => {
      const { type, data, total, progress: p } = e.data;
      if (type === 'chunk') {
        await db.sentences.bulkAdd(data);
        setProgress(p);
      } else if (type === 'complete') {
        await db.paths.update(pathId, { totalSentences: total });
        setIsImporting(false);
        onClose();
      }
    };
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white p-6 rounded-xl w-96 shadow-xl">
        <h2 className="text-xl font-bold mb-4">Import Path</h2>
        
        {!isImporting ? (
          <>
            <input 
              className="w-full border p-2 mb-3 rounded"
              placeholder="Path Title (e.g. Harry Potter Ch 1)"
              value={title}
              onChange={e => setTitle(e.target.value)}
            />
            <input 
              type="file" 
              accept=".csv,.tsv,.txt"
              className="mb-4 block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
              onChange={e => setFile(e.target.files?.[0] || null)}
            />
            <div className="flex justify-end gap-2">
              <button onClick={onClose} className="px-4 py-2 text-gray-600">Cancel</button>
              <button 
                onClick={handleImport} 
                disabled={!file || !title}
                className="px-4 py-2 bg-blue-600 text-white rounded disabled:opacity-50"
              >
                Import
              </button>
            </div>
          </>
        ) : (
          <div className="text-center py-8">
            <div className="text-3xl font-bold text-blue-600 mb-2">{progress}</div>
            <div className="text-gray-500">Rows Imported</div>
          </div>
        )}
      </div>
    </div>
  );
};