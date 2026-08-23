import React from 'react';
import { ScheduledSlot, CourseType } from '../types';
import { User, MapPin, AlertCircle, MoveHorizontal } from 'lucide-react';

interface TimetableSlotCardProps {
  slot: ScheduledSlot;
  hasConflict?: boolean;
  onMoveClick: (slot: ScheduledSlot) => void;
}

export const TimetableSlotCard: React.FC<TimetableSlotCardProps> = ({
  slot,
  hasConflict,
  onMoveClick,
}) => {
  const getBadgeStyle = (type: CourseType) => {
    switch (type) {
      case 'Cours':
        return 'bg-blue-500/15 text-blue-300 border-blue-500/30';
      case 'TD':
        return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
      case 'TP':
        return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
      default:
        return 'bg-slate-700 text-slate-300 border-slate-600';
    }
  };

  return (
    <div
      className={`relative group p-2.5 rounded-xl border transition-all duration-200 hover:shadow-lg ${
        hasConflict
          ? 'bg-rose-950/40 border-rose-500/60 ring-1 ring-rose-500/50'
          : 'bg-slate-800/90 hover:bg-slate-800 border-slate-700/80 shadow-sm'
      }`}
    >
      {/* Type badge & move trigger */}
      <div className="flex items-center justify-between mb-1.5">
        <span
          className={`text-[10px] font-bold px-2 py-0.5 rounded-md border uppercase tracking-wider ${getBadgeStyle(
            slot.courseType
          )}`}
        >
          {slot.courseType}
        </span>

        <div className="flex items-center gap-1">
          {hasConflict && (
            <span className="text-rose-400 animate-pulse" title="Conflit détecté">
              <AlertCircle className="w-3.5 h-3.5" />
            </span>
          )}
          <button
            onClick={() => onMoveClick(slot)}
            className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-white hover:bg-slate-700 rounded transition-opacity"
            title="Déplacer le créneau"
          >
            <MoveHorizontal className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Module Title */}
      <h4 className="text-xs font-bold text-white line-clamp-2 leading-tight mb-1.5">
        {slot.moduleName}
      </h4>

      {/* Info Rows */}
      <div className="space-y-1 text-[11px] text-slate-300">
        {/* Enseignant */}
        <div className="flex items-center gap-1.5 truncate text-slate-300">
          <User className="w-3 h-3 text-indigo-400 shrink-0" />
          <span className="truncate font-medium">{slot.teacherName}</span>
        </div>

        {/* Salle */}
        <div className="flex items-center gap-1.5 truncate text-slate-300">
          <MapPin className="w-3 h-3 text-amber-400 shrink-0" />
          <span className="truncate font-medium">{slot.roomName}</span>
        </div>

        {/* Promotion / Groupe */}
        <div className="pt-1 mt-1 border-t border-slate-700/50 flex items-center justify-between text-[10px] text-slate-400">
          <span className="truncate font-semibold text-indigo-300">
            {slot.promotionName}
            {slot.group && slot.group !== 'Tous' && slot.group !== 'Toutes' ? ` • Groupe ${slot.group}` : ''}
          </span>
        </div>
      </div>
    </div>
  );
};
