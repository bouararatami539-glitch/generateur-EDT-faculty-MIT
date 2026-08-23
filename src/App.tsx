/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Day,
  TimeSlot,
  Department,
  Promotion,
  Room,
  Teacher,
  SolverOptions,
  SolverResult,
  ScheduledSlot,
  ViewMode,
} from './types';
import {
  DEFAULT_DAYS,
  DEFAULT_TIME_SLOTS,
  DEFAULT_DEPARTMENTS,
  DEFAULT_PROMOTIONS,
  DEFAULT_ROOMS,
  DEFAULT_TEACHERS,
  DEFAULT_SOLVER_OPTIONS,
} from './data/defaultFacultyData';
import { generateTimetable, detectConflicts } from './utils/schedulerEngine';
import { exportScheduleToCSV, exportFacultyJSON } from './utils/exportUtils';
import { Navbar } from './components/Navbar';
import { StatsOverview } from './components/StatsOverview';
import { TimetableGrid } from './components/TimetableGrid';
import { FacultyEditor } from './components/FacultyEditor';
import { ConflictDiagnostics } from './components/ConflictDiagnostics';
import { AiParseModal } from './components/AiParseModal';
import { AiAdvisorModal } from './components/AiAdvisorModal';
import { PrintPreviewModal } from './components/PrintPreviewModal';
import { SaveSnapshotsModal } from './components/SaveSnapshotsModal';
import { SavedSnapshot } from './types';
import { Sparkles, CheckCircle2, AlertCircle } from 'lucide-react';

const STORAGE_KEY_PREFIX = 'edt_planner_v5_';

const isPhysique = (str?: string) => Boolean(str && /physique|phys/i.test(str));

const loadSavedData = <T,>(key: string, fallback: T): T => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_PREFIX + key);
    if (saved) {
      const parsed = JSON.parse(saved);
      // Cleanse any old physics department entries if present
      if (Array.isArray(parsed)) {
        return parsed.filter((item: any) => {
          if (!item) return false;
          if (isPhysique(item.name) || isPhysique(item.code) || isPhysique(item.id)) return false;
          if (isPhysique(item.departmentId)) return false;
          return true;
        }) as unknown as T;
      }
      return parsed;
    }
  } catch (e) {
    console.error('Failed to load from localStorage:', e);
  }
  return fallback;
};

export default function App() {
  // Faculty State with LocalStorage Persistence
  const [days, setDays] = useState<Day[]>(() => {
    const saved = loadSavedData<Day[]>('days', DEFAULT_DAYS);
    return saved && Array.isArray(saved) && saved.length > 0 ? saved : DEFAULT_DAYS;
  });
  const [timeSlots, setTimeSlots] = useState<TimeSlot[]>(() => {
    const saved = loadSavedData<TimeSlot[]>('timeSlots', DEFAULT_TIME_SLOTS);
    return saved && Array.isArray(saved) && saved.length > 0 ? saved : DEFAULT_TIME_SLOTS;
  });
  const [departments, setDepartments] = useState<Department[]>(() => {
    const saved = loadSavedData<Department[]>('departments', DEFAULT_DEPARTMENTS);
    return saved && Array.isArray(saved) && saved.length > 0 ? saved : DEFAULT_DEPARTMENTS;
  });
  const [promotions, setPromotions] = useState<Promotion[]>(() => {
    const saved = loadSavedData<Promotion[]>('promotions', DEFAULT_PROMOTIONS);
    return saved && Array.isArray(saved) && saved.length > 0 ? saved : DEFAULT_PROMOTIONS;
  });
  const [rooms, setRooms] = useState<Room[]>(() => {
    const saved = loadSavedData<Room[]>('rooms', DEFAULT_ROOMS);
    return saved && Array.isArray(saved) && saved.length > 0 ? saved : DEFAULT_ROOMS;
  });
  const [teachers, setTeachers] = useState<Teacher[]>(() => {
    const saved = loadSavedData<Teacher[]>('teachers', DEFAULT_TEACHERS);
    return saved && Array.isArray(saved) && saved.length > 0 ? saved : DEFAULT_TEACHERS;
  });
  const [solverOptions, setSolverOptions] = useState<SolverOptions>(() => {
    const saved = loadSavedData<SolverOptions>('solverOptions', DEFAULT_SOLVER_OPTIONS);
    return { ...DEFAULT_SOLVER_OPTIONS, ...(saved || {}) };
  });

  // Solver Result State
  const [solverResult, setSolverResult] = useState<SolverResult | null>(() => loadSavedData('solverResult', null));

  // UI State
  const [currentView, setCurrentView] = useState<ViewMode>('timetable');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isAiParseOpen, setIsAiParseOpen] = useState(false);
  const [isPrintOpen, setIsPrintOpen] = useState(false);

  // Auto-save effects
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY_PREFIX + 'days', JSON.stringify(days)); } catch (e) { console.error(e); }
  }, [days]);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY_PREFIX + 'timeSlots', JSON.stringify(timeSlots)); } catch (e) { console.error(e); }
  }, [timeSlots]);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY_PREFIX + 'departments', JSON.stringify(departments)); } catch (e) { console.error(e); }
  }, [departments]);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY_PREFIX + 'promotions', JSON.stringify(promotions)); } catch (e) { console.error(e); }
  }, [promotions]);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY_PREFIX + 'rooms', JSON.stringify(rooms)); } catch (e) { console.error(e); }
  }, [rooms]);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY_PREFIX + 'teachers', JSON.stringify(teachers)); } catch (e) { console.error(e); }
  }, [teachers]);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY_PREFIX + 'solverOptions', JSON.stringify(solverOptions)); } catch (e) { console.error(e); }
  }, [solverOptions]);

  useEffect(() => {
    if (solverResult) {
      try { localStorage.setItem(STORAGE_KEY_PREFIX + 'solverResult', JSON.stringify(solverResult)); } catch (e) { console.error(e); }
    }
  }, [solverResult]);

  // Saved Snapshots State
  const [snapshots, setSnapshots] = useState<SavedSnapshot[]>(() =>
    loadSavedData<SavedSnapshot[]>('snapshots', [])
  );
  const [isSnapshotsOpen, setIsSnapshotsOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_PREFIX + 'snapshots', JSON.stringify(snapshots));
    } catch (e) {
      console.error(e);
    }
  }, [snapshots]);

  // Toast State
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'info' | 'error' } | null>(
    null
  );

  const showToast = (message: string, type: 'success' | 'info' | 'error' = 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  // Explicit Save All State
  const handleSaveAll = () => {
    try {
      localStorage.setItem(STORAGE_KEY_PREFIX + 'days', JSON.stringify(days));
      localStorage.setItem(STORAGE_KEY_PREFIX + 'timeSlots', JSON.stringify(timeSlots));
      localStorage.setItem(STORAGE_KEY_PREFIX + 'departments', JSON.stringify(departments));
      localStorage.setItem(STORAGE_KEY_PREFIX + 'promotions', JSON.stringify(promotions));
      localStorage.setItem(STORAGE_KEY_PREFIX + 'rooms', JSON.stringify(rooms));
      localStorage.setItem(STORAGE_KEY_PREFIX + 'teachers', JSON.stringify(teachers));
      localStorage.setItem(STORAGE_KEY_PREFIX + 'solverOptions', JSON.stringify(solverOptions));
      if (solverResult) {
        localStorage.setItem(STORAGE_KEY_PREFIX + 'solverResult', JSON.stringify(solverResult));
      }
      showToast('Enregistrement réussi ! Toutes les données et résultats sont sauvegardés.', 'success');
    } catch (e) {
      console.error('Erreur de sauvegarde:', e);
      showToast('Erreur lors de la sauvegarde.', 'error');
    }
  };

  const handleSaveNewSnapshot = (name: string) => {
    const newSnapshot: SavedSnapshot = {
      id: `snap-${Date.now()}`,
      name,
      createdAt: new Date().toLocaleDateString('fr-FR') + ' à ' + new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
      days,
      timeSlots,
      departments,
      promotions,
      rooms,
      teachers,
      solverOptions,
      solverResult,
    };
    const updated = [newSnapshot, ...snapshots];
    setSnapshots(updated);
    handleSaveAll();
    showToast(`Sauvegarde "${name}" enregistrée avec succès !`, 'success');
  };

  const handleRestoreSnapshot = (snap: SavedSnapshot) => {
    if (snap.days) setDays(snap.days);
    if (snap.timeSlots) setTimeSlots(snap.timeSlots);
    if (snap.departments) setDepartments(snap.departments);
    if (snap.promotions) setPromotions(snap.promotions);
    if (snap.rooms) setRooms(snap.rooms);
    if (snap.teachers) setTeachers(snap.teachers);
    if (snap.solverOptions) setSolverOptions(snap.solverOptions);
    if (snap.solverResult) setSolverResult(snap.solverResult);

    showToast(`Sauvegarde "${snap.name}" restaurée !`, 'success');
  };

  const handleDeleteSnapshot = (id: string) => {
    setSnapshots(snapshots.filter((s) => s.id !== id));
    showToast('Sauvegarde supprimée.', 'info');
  };

  // Run Solver
  const handleRunGenerator = () => {
    setIsGenerating(true);
    setTimeout(() => {
      const result = generateTimetable(
        days,
        timeSlots,
        departments,
        promotions,
        rooms,
        teachers,
        solverOptions
      );
      setSolverResult(result);
      setIsGenerating(false);

      if (result.unplacedAssignments.length > 0 || result.conflicts.length > 0) {
        showToast(
          `Génération terminée : ${result.stats.placedCount}/${result.stats.totalRequiredCount} créneaux placés.`,
          'info'
        );
      } else {
        showToast('Emploi du temps généré à 100% sans aucun conflit !', 'success');
      }
    }, 150);
  };

  // Initial Auto-Generation on Mount (if no saved result)
  useEffect(() => {
    if (!solverResult) {
      handleRunGenerator();
    }
  }, []);

  // Update a slot after manual relocation
  const handleSlotUpdate = (updatedSlot: ScheduledSlot) => {
    if (!solverResult) return;

    const newSlots = solverResult.scheduledSlots.map((s) =>
      s.id === updatedSlot.id ? updatedSlot : s
    );

    const newConflicts = detectConflicts(newSlots, teachers, rooms, solverOptions);

    setSolverResult({
      ...solverResult,
      scheduledSlots: newSlots,
      conflicts: newConflicts,
    });

    showToast(`Créneau ${updatedSlot.moduleName} déplacé le ${updatedSlot.dayName} (${updatedSlot.slotTime}).`, 'success');
  };

  // Reset to default dataset
  const handleReset = () => {
    try {
      Object.keys(localStorage).forEach((key) => {
        if (key.startsWith(STORAGE_KEY_PREFIX)) {
          localStorage.removeItem(key);
        }
      });
    } catch (e) {
      console.error(e);
    }

    setDays(DEFAULT_DAYS);
    setTimeSlots(DEFAULT_TIME_SLOTS);
    setDepartments(DEFAULT_DEPARTMENTS);
    setPromotions(DEFAULT_PROMOTIONS);
    setRooms(DEFAULT_ROOMS);
    setTeachers(DEFAULT_TEACHERS);
    setSolverOptions(DEFAULT_SOLVER_OPTIONS);

    setTimeout(() => {
      const result = generateTimetable(
        DEFAULT_DAYS,
        DEFAULT_TIME_SLOTS,
        DEFAULT_DEPARTMENTS,
        DEFAULT_PROMOTIONS,
        DEFAULT_ROOMS,
        DEFAULT_TEACHERS,
        DEFAULT_SOLVER_OPTIONS
      );
      setSolverResult(result);
      showToast('Faculté réinitialisée aux données d\'exemple.', 'info');
    }, 50);
  };

  // Export JSON
  const handleExportJSON = () => {
    const facultyData = {
      days,
      timeSlots,
      departments,
      promotions,
      rooms,
      teachers,
      solverOptions,
    };
    exportFacultyJSON(facultyData);
    showToast('Sauvegarde JSON de la faculté téléchargée.', 'success');
  };

  // Import JSON
  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        if (data.departments && data.teachers && data.rooms) {
          if (data.days) setDays(data.days);
          if (data.timeSlots) setTimeSlots(data.timeSlots);
          setDepartments(data.departments);
          if (data.promotions) setPromotions(data.promotions);
          setRooms(data.rooms);
          setTeachers(data.teachers);
          if (data.solverOptions) setSolverOptions(data.solverOptions);

          showToast('Données de la faculté importées avec succès.', 'success');
          setTimeout(handleRunGenerator, 100);
        }
      } catch {
        showToast('Fichier JSON invalide.', 'error');
      }
    };
    reader.readAsText(file);
  };

  // Import Data from AI Parse
  const handleAiImportData = (parsedData: any) => {
    if (parsedData.departments && parsedData.departments.length > 0) {
      setDepartments(parsedData.departments);
    }
    if (parsedData.promotions && parsedData.promotions.length > 0) {
      setPromotions(parsedData.promotions);
    }
    if (parsedData.rooms && parsedData.rooms.length > 0) {
      setRooms(parsedData.rooms);
    }
    if (parsedData.teachers && parsedData.teachers.length > 0) {
      setTeachers(parsedData.teachers);
    }

    showToast('Données importées depuis l\'analyse IA ! Génération en cours...', 'success');
    setTimeout(handleRunGenerator, 150);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-indigo-500 selection:text-white">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 border border-slate-700 shadow-2xl p-3.5 rounded-xl flex items-center gap-2.5 text-xs font-semibold text-white animate-bounce">
          {toast.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
          {toast.type === 'info' && <Sparkles className="w-4 h-4 text-indigo-400 shrink-0" />}
          {toast.type === 'error' && <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header */}
      <Navbar
        currentView={currentView}
        onViewChange={setCurrentView}
        onGenerate={handleRunGenerator}
        onSaveAll={handleSaveAll}
        onOpenSnapshots={() => setIsSnapshotsOpen(true)}
        onReset={handleReset}
        onOpenAiParse={() => setIsAiParseOpen(true)}
        onOpenPrint={() => setIsPrintOpen(true)}
        onExportCSV={() =>
          solverResult && exportScheduleToCSV(solverResult.scheduledSlots, days, timeSlots)
        }
        onExportJSON={handleExportJSON}
        onImportJSON={handleImportJSON}
        conflictCount={(solverResult?.conflicts.length || 0) + (solverResult?.unplacedAssignments.length || 0)}
        isGenerating={isGenerating}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* KPI Stats Bar */}
        <StatsOverview
          solverResult={solverResult}
          totalTeachersCount={teachers.length}
          totalRoomsCount={rooms.length}
        />

        {/* VIEW 1: TIMETABLE GRID */}
        {currentView === 'timetable' && solverResult && (
          <TimetableGrid
            slots={solverResult.scheduledSlots}
            days={days}
            timeSlots={timeSlots}
            departments={departments}
            promotions={promotions}
            teachers={teachers}
            rooms={rooms}
            conflicts={solverResult.conflicts}
            onSlotUpdate={handleSlotUpdate}
          />
        )}

        {/* VIEW 2: FACULTY EDITOR */}
        {currentView === 'editor' && (
          <FacultyEditor
            departments={departments}
            promotions={promotions}
            rooms={rooms}
            teachers={teachers}
            days={days}
            timeSlots={timeSlots}
            solverOptions={solverOptions}
            onUpdateDepartments={setDepartments}
            onUpdatePromotions={setPromotions}
            onUpdateRooms={setRooms}
            onUpdateTeachers={setTeachers}
            onUpdateSolverOptions={setSolverOptions}
            onRegenerateAndShowSchedule={() => {
              handleRunGenerator();
              setCurrentView('timetable');
            }}
          />
        )}

        {/* VIEW 3: DIAGNOSTICS */}
        {currentView === 'conflicts' && (
          <ConflictDiagnostics
            solverResult={solverResult}
            teachers={teachers}
            rooms={rooms}
            onReGenerate={handleRunGenerator}
            onGoToEditor={() => setCurrentView('editor')}
          />
        )}

        {/* VIEW 4: AI ADVISOR */}
        {currentView === 'ai-advisor' && <AiAdvisorModal solverResult={solverResult} />}
      </main>

      {/* Modals */}
      {isAiParseOpen && (
        <AiParseModal
          onClose={() => setIsAiParseOpen(false)}
          onImportData={handleAiImportData}
        />
      )}

      {isPrintOpen && solverResult && (
        <PrintPreviewModal
          slots={solverResult.scheduledSlots}
          days={days}
          timeSlots={timeSlots}
          departments={departments}
          promotions={promotions}
          onClose={() => setIsPrintOpen(false)}
        />
      )}

      {isSnapshotsOpen && (
        <SaveSnapshotsModal
          isOpen={isSnapshotsOpen}
          onClose={() => setIsSnapshotsOpen(false)}
          snapshots={snapshots}
          onSaveNewSnapshot={handleSaveNewSnapshot}
          onRestoreSnapshot={handleRestoreSnapshot}
          onDeleteSnapshot={handleDeleteSnapshot}
        />
      )}
    </div>
  );
}
