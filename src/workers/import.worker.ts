import Papa from 'papaparse';

/* eslint-disable no-restricted-globals */
self.onmessage = (e) => {
  const { file, pathId } = e.data;
  const CHUNK_SIZE = 1000;
  let rowsBuffer: any[] = [];
  let count = 0;

  Papa.parse(file, {
    header: true,
    skipEmptyLines: true,
    step: (results) => {
      const row = results.data as any;
      // Map common CSV headers to our schema
      const target = row.target || row.Target || row.sentence || row.Sentence || '';
      const native = row.native || row.Native || row.english || row.English || row.translation || '';
      const translit = row.translit || row.reading || '';
      
      if (target) {
        rowsBuffer.push({
          pathId,
          ordinal: count, // Assign sequential ordinal
          target,
          native,
          translit,
          tokens: target.split(' ').length // Naive token count
        });
        count++;
      }

      if (rowsBuffer.length >= CHUNK_SIZE) {
        self.postMessage({ type: 'chunk', data: rowsBuffer, progress: count });
        rowsBuffer = [];
      }
    },
    complete: () => {
      if (rowsBuffer.length > 0) {
        self.postMessage({ type: 'chunk', data: rowsBuffer, progress: count });
      }
      self.postMessage({ type: 'complete', total: count });
    },
    error: (err) => {
      self.postMessage({ type: 'error', error: err });
    }
  });
};