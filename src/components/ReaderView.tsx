import React, { useEffect, useRef } from 'react';
import { VariableSizeList as List } from 'react-window';
import AutoSizer from 'react-virtualized-auto-sizer';
import { Sentence } from '../types';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { useAppStore } from '../store/useAppStore';

interface ReaderProps {
  pathId: string;
  jumpTo: (ord: number) => void;
  rtl: boolean;
}

const Row = ({ index, style, data }: any) => {
  const { sentences, currentOrdinal, jumpTo, rtl } = data;
  const sentence = sentences[index];
  const isCurrent = index === currentOrdinal;

  if (!sentence) return <div style={style}>Loading...</div>;

  return (
    <div 
      style={style} 
      className={`px-4 py-3 border-b border-gray-100 cursor-pointer transition-colors
        ${isCurrent ? 'bg-blue-50 border-l-4 border-l-blue-500' : 'hover:bg-gray-50'}
      `}
      onClick={() => jumpTo(index)}
    >
      <div className={`text-lg font-medium mb-1 ${rtl ? 'text-right' : 'text-left'}`} dir={rtl ? 'rtl' : 'ltr'}>
        {sentence.target}
      </div>
      {sentence.translit && (
        <div className="text-xs text-gray-500 mb-0.5 font-mono opacity-80">{sentence.translit}</div>
      )}
      {sentence.native && (
        <div className="text-sm text-gray-600">{sentence.native}</div>
      )}
    </div>
  );
};

export const ReaderView: React.FC<ReaderProps> = ({ pathId, jumpTo, rtl }) => {
  const listRef = useRef<List>(null);
  
  // Observe current ordinal to scroll
  const currentPath = useLiveQuery(() => db.paths.get(pathId), [pathId]);
  
  // Improved Approach for 300k:
  const WINDOW_SIZE = 200; // Keep +/- 100 sentences in memory
  const center = currentPath?.currentOrdinal || 0;
  
  const visibleRange = useLiveQuery(async () => {
    if (!currentPath) return [];
    const start = Math.max(0, center - WINDOW_SIZE);
    const end = center + WINDOW_SIZE;
    return db.sentences
      .where('[pathId+ordinal]')
      .between([pathId, start], [pathId, end], true, true)
      .toArray();
  }, [pathId, center]);

  // Convert array to map for O(1) access in Row
  const sentenceMap = React.useMemo(() => {
    const map: Record<number, Sentence> = {};
    visibleRange?.forEach(s => map[s.ordinal] = s);
    return map;
  }, [visibleRange]);

  // Auto-scroll when ordinal changes
  useEffect(() => {
    if (listRef.current && currentPath) {
      listRef.current.scrollToItem(currentPath.currentOrdinal, 'center');
    }
  }, [currentPath?.currentOrdinal]);

  if (!currentPath) return null;

  return (
    <div className="flex-1 w-full h-full bg-white">
      <AutoSizer>
        {({ height, width }) => (
          <List
            ref={listRef}
            height={height}
            width={width}
            itemCount={currentPath.totalSentences}
            itemSize={(index) => 100}
            itemData={{
              sentences: sentenceMap,
              currentOrdinal: currentPath.currentOrdinal,
              jumpTo,
              rtl
            }}
          >
            {Row}
          </List>
        )}
      </AutoSizer>
    </div>
  );
};