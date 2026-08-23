import React, { useState } from 'react';
import { SavedSnapshot } from '../types';
import { X, Save, Trash2, RotateCcw, Download, Calendar, Check, Clock } from 'lucide-react';

interface SaveSnapshotsModalProps {
  isOpen: boolean;
  onClose: () => void;
  snapshots: SavedSnapshot[];
  onSaveNewSnapshot: (name: string) => void;
  onRestoreSnapshot: (snapshot: SavedSnapshot) => void;
  onDeleteSnapshot: (id: string) => void;
}

export const SaveSnapshotsModal: React.FC<SaveSnapshotsModalProps> = ({
  isOpen,
  onClose,
  snapshots,
  onSaveNewSnapshot,
  onRestoreSnapshot,
  onDeleteSnapshot,
}) => {
  const [snapshotName, setSnapshotName] = useState('');

  if (!isOpen) return null;

  const handleSaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalName = snapshotName.trim() || `Emploi du temps - ${new Date().toLocaleDateString('fr-FR')} ${new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`;
    onSaveNewSnapshot(finalName);
    setSnapshotName('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-xl w-full p-6 shadow-2xl text-slate-100 space-y-5">
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 rounded-xl">
              <Save className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Gestion des Sauvegardes</h3>
              <p className="text-xs text-slate-400">
                Enregistrez vos versions d'emploi du temps ou restaurez un instantané précédent
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form: Create New Snapshot */}
        <form onSubmit={handleSaveSubmit} className="bg-slate-800/70 border border-slate-700/80 p-4 rounded-xl space-y-3">
          <label className="block text-xs font-bold text-slate-200 uppercase tracking-wider">
            Enregistrer la version actuelle
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder={`ex: Version Finale Semestre 1 (${new Date().toLocaleDateString('fr-FR')})`}
              value={snapshotName}
              onChange={(e) => setSnapshotName(e.target.value)}
              className="flex-1 bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-xs text-white outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <button
              type="submit"
              className="bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-md flex items-center gap-1.5 shrink-0 transition-all"
            >
              <Check className="w-4 h-4" /> Enregistrer
            </button>
          </div>
        </form>

        {/* Snapshots List */}
        <div className="space-y-3">
          <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center justify-between">
            <span>Versions Enregistrées ({snapshots.length})</span>
            <span className="text-[10px] text-emerald-400 font-normal">
              Stockées en sécurité dans votre navigateur
            </span>
          </h4>

          {snapshots.length === 0 ? (
            <div className="p-8 text-center bg-slate-900/50 border border-dashed border-slate-800 rounded-xl text-slate-500 text-xs">
              Aucune sauvegarde enregistrée pour le moment.
            </div>
          ) : (
            <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
              {snapshots.map((s) => (
                <div
                  key={s.id}
                  className="p-3 bg-slate-800/80 hover:bg-slate-800 border border-slate-700/70 rounded-xl flex items-center justify-between gap-3 text-xs transition-colors"
                >
                  <div className="space-y-1">
                    <p className="font-bold text-white text-xs flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 text-indigo-400" />
                      {s.name}
                    </p>
                    <div className="flex items-center gap-3 text-[10px] text-slate-400">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3 text-slate-500" /> {s.createdAt}
                      </span>
                      <span>• {s.teachers.length} Enseignants</span>
                      <span>• {s.solverResult?.scheduledSlots.length || 0} Créneaux placés</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => {
                        onRestoreSnapshot(s);
                        onClose();
                      }}
                      className="bg-indigo-600/90 hover:bg-indigo-600 text-white font-semibold text-[11px] px-3 py-1.5 rounded-lg flex items-center gap-1.5 shadow-sm transition-all"
                      title="Restaurer cet emploi du temps"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Restaurer
                    </button>
                    <button
                      onClick={() => onDeleteSnapshot(s.id)}
                      className="p-1.5 text-slate-500 hover:text-rose-400 hover:bg-slate-700/60 rounded-lg transition-colors"
                      title="Supprimer cette sauvegarde"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer info */}
        <div className="pt-2 border-t border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
          <span>Toutes vos modifications sont sauvegardées en temps réel.</span>
          <button
            onClick={onClose}
            className="text-slate-300 hover:text-white font-medium"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
};
