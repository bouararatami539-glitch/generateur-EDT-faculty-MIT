import React from 'react';
import { SolverResult, Teacher, Room } from '../types';
import { AlertTriangle, CheckCircle2, User, MapPin, Sparkles, RefreshCw } from 'lucide-react';

interface ConflictDiagnosticsProps {
  solverResult: SolverResult | null;
  teachers: Teacher[];
  rooms: Room[];
  onReGenerate: () => void;
  onGoToEditor: () => void;
}

export const ConflictDiagnostics: React.FC<ConflictDiagnosticsProps> = ({
  solverResult,
  teachers,
  rooms,
  onReGenerate,
  onGoToEditor,
}) => {
  if (!solverResult) return null;

  const { conflicts, unplacedAssignments } = solverResult;
  const hasIssues = conflicts.length > 0 || unplacedAssignments.length > 0;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div
        className={`p-5 rounded-2xl border ${
          hasIssues
            ? 'bg-rose-950/30 border-rose-500/40'
            : 'bg-emerald-950/30 border-emerald-500/40'
        }`}
      >
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div
              className={`p-3 rounded-xl ${
                hasIssues
                  ? 'bg-rose-500/20 text-rose-400'
                  : 'bg-emerald-500/20 text-emerald-400'
              }`}
            >
              {hasIssues ? (
                <AlertTriangle className="w-6 h-6" />
              ) : (
                <CheckCircle2 className="w-6 h-6" />
              )}
            </div>
            <div>
              <h3 className="text-base font-bold text-white">
                {hasIssues
                  ? 'Anomalies ou Contraintes Non Respectées'
                  : 'Emploi du Temps Parfait ! Aucun Conflit Détecté'}
              </h3>
              <p className="text-xs text-slate-300 mt-1">
                {hasIssues
                  ? 'Certaines séances n\'ont pas pu être placées ou présentent des chevauchements.'
                  : 'Toutes les charges horaires ont été réparties sans aucun conflit d\'enseignant, de salle ou d\'étudiant.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onReGenerate}
              className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold px-3.5 py-2 rounded-xl transition-colors shadow-sm"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Ré-optimiser
            </button>
          </div>
        </div>
      </div>

      {/* Unplaced Assignments Section */}
      {unplacedAssignments.length > 0 && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
          <h4 className="text-sm font-bold text-amber-400 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" />
            Séances Non Placées ({unplacedAssignments.length})
          </h4>

          <div className="space-y-3">
            {unplacedAssignments.map((item, idx) => {
              const teacher = teachers.find((t) => t.id === item.assignment.teacherId);
              return (
                <div
                  key={idx}
                  className="p-4 bg-slate-800/80 border border-slate-700/80 rounded-xl space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white text-sm">
                      {item.assignment.module} ({item.assignment.type})
                    </span>
                    <span className="bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded-full font-bold">
                      {item.unplacedCount} créneau(x) manquant(s)
                    </span>
                  </div>

                  <div className="flex items-center gap-4 text-slate-300">
                    <span className="flex items-center gap-1">
                      <User className="w-3.5 h-3.5 text-indigo-400" />
                      {teacher?.name || 'Enseignant non spécifié'}
                    </span>
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                      Type salle requis: {item.assignment.preferredRoomType}
                    </span>
                  </div>

                  <p className="text-rose-300/90 text-xs bg-rose-500/10 p-2 rounded-lg border border-rose-500/20">
                    <strong>Raison du blocage :</strong> {item.reason}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="pt-2">
            <button
              onClick={onGoToEditor}
              className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
            >
              <Sparkles className="w-3.5 h-3.5" /> Ajuster les charges horaires ou les indisponibilités des enseignants →
            </button>
          </div>
        </div>
      )}

      {/* Hard Conflicts List */}
      {conflicts.length > 0 && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
          <h4 className="text-sm font-bold text-rose-400 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" />
            Conflits de Chevauchement ({conflicts.length})
          </h4>

          <div className="space-y-3">
            {conflicts.map((conflict) => (
              <div
                key={conflict.id}
                className="p-4 bg-rose-950/20 border border-rose-500/30 rounded-xl space-y-1 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-rose-300">{conflict.title}</span>
                  <span className="uppercase text-[10px] font-bold px-2 py-0.5 rounded bg-rose-500/20 text-rose-400 border border-rose-500/30">
                    {conflict.type}
                  </span>
                </div>
                <p className="text-slate-300">{conflict.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
