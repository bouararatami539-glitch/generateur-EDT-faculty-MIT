import React from 'react';
import {
  Calendar,
  Sliders,
  AlertTriangle,
  Sparkles,
  Play,
  RotateCcw,
  Download,
  Upload,
  Printer,
  BookOpen,
  Save,
  CheckCircle2,
} from 'lucide-react';
import { ViewMode } from '../types';

interface NavbarProps {
  currentView: ViewMode;
  onViewChange: (view: ViewMode) => void;
  onGenerate: () => void;
  onSaveAll: () => void;
  onOpenSnapshots: () => void;
  onReset: () => void;
  onOpenAiParse: () => void;
  onOpenPrint: () => void;
  onExportCSV: () => void;
  onExportJSON: () => void;
  onImportJSON: (e: React.ChangeEvent<HTMLInputElement>) => void;
  conflictCount: number;
  isGenerating: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentView,
  onViewChange,
  onGenerate,
  onSaveAll,
  onOpenSnapshots,
  onReset,
  onOpenAiParse,
  onOpenPrint,
  onExportCSV,
  onExportJSON,
  onImportJSON,
  conflictCount,
  isGenerating,
}) => {
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  return (
    <header className="bg-slate-900 border-b border-slate-800 text-slate-100 sticky top-0 z-30 shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & App Title */}
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-600 rounded-lg text-white shadow-sm flex items-center justify-center">
              <Calendar className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-white flex items-center gap-2">
                Université de Saïda — Faculté MIT
                <span className="text-xs bg-indigo-500/20 text-indigo-300 font-medium px-2 py-0.5 rounded-full border border-indigo-500/30">
                  Opti-Scheduler
                </span>
              </h1>
              <p className="text-xs text-slate-400">
                Mathématiques, Informatique & Télécommunications — Génération & Optimisation des Salles
              </p>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav className="hidden md:flex items-center gap-1 bg-slate-800/80 p-1 rounded-xl border border-slate-700/60">
            <button
              onClick={() => onViewChange('timetable')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                currentView === 'timetable'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/60'
              }`}
            >
              <Calendar className="w-4 h-4" />
              Emploi du Temps
            </button>

            <button
              onClick={() => onViewChange('editor')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                currentView === 'editor'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/60'
              }`}
            >
              <Sliders className="w-4 h-4" />
              Éditeur & Charges
            </button>

            <button
              onClick={() => onViewChange('conflicts')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                currentView === 'conflicts'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/60'
              }`}
            >
              <AlertTriangle className="w-4 h-4" />
              Diagnostics
              {conflictCount > 0 && (
                <span className="bg-rose-500 text-white text-[10px] font-bold px-1.5 py-0.2 rounded-full">
                  {conflictCount}
                </span>
              )}
            </button>

            <button
              onClick={() => onViewChange('ai-advisor')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                currentView === 'ai-advisor'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/60'
              }`}
            >
              <Sparkles className="w-4 h-4 text-amber-400" />
              Conseil IA
            </button>
          </nav>

          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            {/* Quick AI Paste Button */}
            <button
              onClick={onOpenAiParse}
              className="hidden lg:flex items-center gap-1.5 text-xs font-medium bg-slate-800 text-amber-300 hover:bg-slate-700 border border-amber-500/30 px-3 py-1.5 rounded-lg transition-colors"
              title="Importer des données brut par IA"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Import Texte IA
            </button>

            {/* Save / Snapshots Button */}
            <button
              onClick={onSaveAll}
              className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white font-semibold text-xs px-3.5 py-2 rounded-lg shadow-sm transition-all"
              title="Enregistrer l'état actuel et l'emploi du temps"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Enregistrer</span>
            </button>

            {/* Print/Export Menu */}
            <div className="relative group">
              <button
                className="p-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors border border-slate-700/50 flex items-center gap-1"
                title="Options d'exportation et sauvegardes"
              >
                <Download className="w-4 h-4" />
              </button>
              <div className="absolute right-0 mt-1 w-52 bg-slate-800 border border-slate-700 rounded-xl shadow-xl py-2 hidden group-hover:block z-50">
                <button
                  onClick={onOpenSnapshots}
                  className="w-full text-left px-4 py-2 text-xs text-emerald-300 font-semibold hover:bg-slate-700 flex items-center gap-2 border-b border-slate-700/80 mb-1 pb-2"
                >
                  <Save className="w-3.5 h-3.5 text-emerald-400" />
                  Gérer les Sauvegardes
                </button>
                <button
                  onClick={onOpenPrint}
                  className="w-full text-left px-4 py-2 text-xs text-slate-200 hover:bg-slate-700 flex items-center gap-2"
                >
                  <Printer className="w-3.5 h-3.5 text-indigo-400" />
                  Imprimer / PDF
                </button>
                <button
                  onClick={onExportCSV}
                  className="w-full text-left px-4 py-2 text-xs text-slate-200 hover:bg-slate-700 flex items-center gap-2"
                >
                  <BookOpen className="w-3.5 h-3.5 text-emerald-400" />
                  Exporter au format CSV
                </button>
                <button
                  onClick={onExportJSON}
                  className="w-full text-left px-4 py-2 text-xs text-slate-200 hover:bg-slate-700 flex items-center gap-2"
                >
                  <Download className="w-3.5 h-3.5 text-amber-400" />
                  Télécharger Sauvegarde (JSON)
                </button>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full text-left px-4 py-2 text-xs text-slate-200 hover:bg-slate-700 flex items-center gap-2 border-t border-slate-700/80 mt-1 pt-2"
                >
                  <Upload className="w-3.5 h-3.5 text-blue-400" />
                  Restaurer Fichier (JSON)
                </button>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={onImportJSON}
                  accept=".json"
                  className="hidden"
                />
              </div>
            </div>

            {/* Reset */}
            <button
              onClick={onReset}
              className="p-2 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition-colors"
              title="Réinitialiser avec les données par défaut"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            {/* MAIN SOLVE BUTTON */}
            <button
              onClick={onGenerate}
              disabled={isGenerating}
              className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-white font-semibold text-xs px-4 py-2 rounded-lg shadow-md shadow-indigo-600/20 transition-all disabled:opacity-50"
            >
              <Play className={`w-3.5 h-3.5 ${isGenerating ? 'animate-spin' : 'fill-current'}`} />
              {isGenerating ? 'Optimisation...' : 'Générer l\'Emploi du Temps'}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
