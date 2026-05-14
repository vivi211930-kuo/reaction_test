import { useState, useEffect, useCallback } from 'react';
import { HistoryRecord, GameMode, Difficulty, ChallengeMode } from '../types';

const STORAGE_KEY = 'reaction_test_history_v1';

export function useGameHistory() {
  const [history, setHistory] = useState<HistoryRecord[]>([]);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        setHistory(JSON.parse(stored));
      }
    } catch (e) {
      console.error("Failed to load history from localStorage", e);
    }
  }, []);

  const addRecord = useCallback((record: Omit<HistoryRecord, 'id' | 'date'>) => {
    const newRecord: HistoryRecord = {
      ...record,
      id: crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2),
      date: Date.now(),
    };

    setHistory(prev => {
      const updated = [newRecord, ...prev];
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch (e) {
        console.error("Failed to save history to localStorage", e);
      }
      return updated;
    });
  }, []);

  const clearHistory = useCallback(() => {
    setHistory([]);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {}
  }, []);

  // Export functions
  const exportAsJSON = useCallback(() => {
    const dataStr = JSON.stringify(history, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);
    const exportFileDefaultName = `reaction_test_history_${new Date().toISOString().split('T')[0]}.json`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  }, [history]);

  const exportAsCSV = useCallback(() => {
    if (history.length === 0) return;
    
    const headers = ['date', 'time_ms', 'mode', 'difficulty', 'challenge'];
    const rows = history.map(h => [
      new Date(h.date).toLocaleString(),
      h.time,
      h.mode,
      h.difficulty,
      h.challenge
    ].join(','));
    
    const csvContent = headers.join(',') + '\\n' + rows.join('\\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', url);
    linkElement.setAttribute('download', `reaction_test_history_${new Date().toISOString().split('T')[0]}.csv`);
    linkElement.click();
  }, [history]);

  return {
    history,
    addRecord,
    clearHistory,
    exportAsJSON,
    exportAsCSV
  };
}
