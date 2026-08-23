import React from 'react';
import { CheckCircle2, AlertTriangle, Clock, Layers, Building2, UserCheck, Home } from 'lucide-react';
import { SolverResult } from '../types';

interface StatsOverviewProps {
  solverResult: SolverResult | null;
  totalTeachersCount: number;
  totalRoomsCount: number;
}

export const StatsOverview: React.FC<StatsOverviewProps> = ({
  solverResult,
  totalTeachersCount,
  totalRoomsCount,
}) => {
  if (!solverResult) return null;

  const { stats, unplacedAssignments, conflicts } = solverResult;
  const isAllPlaced = unplacedAssignments.length === 0;

  return (
    <div className="space-y-3 my-4">
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {/* Sessions Placees */}
        <div className="bg-slate-900/90 border border-slate-800 p-3.5 rounded-xl shadow-sm flex items-center gap-3">
          <div className={`p-2.5 rounded-lg ${isAllPlaced ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'}`}>
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-400">Créneaux Placés</p>
            <p className="text-base font-bold text-white">
              {stats.placedCount} <span className="text-xs font-normal text-slate-400">/ {stats.totalRequiredCount}</span>
            </p>
          </div>
        </div>

        {/* Conflits / Non placés */}
        <div className="bg-slate-900/90 border border-slate-800 p-3.5 rounded-xl shadow-sm flex items-center gap-3">
          <div className={`p-2.5 rounded-lg ${conflicts.length === 0 && unplacedAssignments.length === 0 ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20' : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'}`}>
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-400">Conflits & Non Placés</p>
            <p className={`text-base font-bold ${conflicts.length > 0 || unplacedAssignments.length > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
              {conflicts.length + unplacedAssignments.length}
            </p>
          </div>
        </div>

        {/* Taux d'occupation Salles */}
        <div className="bg-slate-900/90 border border-slate-800 p-3.5 rounded-xl shadow-sm flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/20">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-400">Taux d'Occupation</p>
            <p className="text-base font-bold text-white">{stats.occupancyRatePercentage}%</p>
          </div>
        </div>

        {/* Enseignants & Salles */}
        <div className="bg-slate-900/90 border border-slate-800 p-3.5 rounded-xl shadow-sm flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-purple-500/10 text-purple-400 border border-purple-500/20">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-400">Ressources Total</p>
            <p className="text-base font-bold text-white">
              {totalTeachersCount} <span className="text-xs text-slate-400 font-normal">Prof.</span> / {totalRoomsCount} <span className="text-xs text-slate-400 font-normal">Salles</span>
            </p>
          </div>
        </div>

        {/* Temps de calcul */}
        <div className="bg-slate-900/90 border border-slate-800 p-3.5 rounded-xl shadow-sm flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-slate-800 text-slate-300 border border-slate-700">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-400">Temps de Calcul</p>
            <p className="text-base font-bold text-emerald-400">{stats.executionTimeMs} ms</p>
          </div>
        </div>
      </div>

      {/* Row 2: Nouvelles Règles d'Optimisation Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="bg-slate-900/80 border border-indigo-900/50 p-3 rounded-xl flex items-center justify-between text-xs">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              <UserCheck className="w-4 h-4" />
            </div>
            <div>
              <p className="font-bold text-slate-200">Optimisation Enseignants (Priorité Maximale)</p>
              <p className="text-[10px] text-slate-400">Emploi du temps compacté sur 2-3 jours max sans trous</p>
            </div>
          </div>
          <span className="font-mono font-bold text-indigo-300 bg-indigo-950/80 border border-indigo-800/60 px-2.5 py-1 rounded-lg text-xs">
            {stats.teacherCompactnessRatePercentage ?? 100}% Optimal
          </span>
        </div>

        <div className="bg-slate-900/80 border border-emerald-900/50 p-3 rounded-xl flex items-center justify-between text-xs">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <Home className="w-4 h-4" />
            </div>
            <div>
              <p className="font-bold text-slate-200">Salles Dédiées par Classe (Priorité Secondaire)</p>
              <p className="text-[10px] text-slate-400">Respect de la salle fixe attribuée par niveau/section</p>
            </div>
          </div>
          <span className="font-mono font-bold text-emerald-300 bg-emerald-950/80 border border-emerald-800/60 px-2.5 py-1 rounded-lg text-xs">
            {stats.homeRoomAdherenceRatePercentage ?? 100}% Respecté
          </span>
        </div>
      </div>
    </div>
  );
};
