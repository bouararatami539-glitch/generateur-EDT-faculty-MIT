import React, { useState } from 'react';
import {
  ScheduledSlot,
  Day,
  TimeSlot,
  Department,
  Promotion,
  Teacher,
  Room,
  ScheduleConflict,
  TimetableFilterType,
} from '../types';
import { TimetableSlotCard } from './TimetableSlotCard';
import { MoveSlotModal } from './MoveSlotModal';
import { Filter, Users, Building2, BookOpen, Calendar, Plus } from 'lucide-react';

interface TimetableGridProps {
  slots: ScheduledSlot[];
  days: Day[];
  timeSlots: TimeSlot[];
  departments: Department[];
  promotions: Promotion[];
  teachers: Teacher[];
  rooms: Room[];
  conflicts: ScheduleConflict[];
  onSlotUpdate: (updatedSlot: ScheduledSlot) => void;
}

export const TimetableGrid: React.FC<TimetableGridProps> = ({
  slots,
  days,
  timeSlots,
  departments,
  promotions,
  teachers,
  rooms,
  conflicts,
  onSlotUpdate,
}) => {
  const [filterType, setFilterType] = useState<TimetableFilterType>('department');
  const [selectedDeptId, setSelectedDeptId] = useState<string>('all');
  const [selectedPromId, setSelectedPromId] = useState<string>('all');
  const [selectedGroup, setSelectedGroup] = useState<string>('all');
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>(teachers[0]?.id || '');
  const [selectedRoomId, setSelectedRoomId] = useState<string>(rooms[0]?.id || '');

  // Active slot for relocation modal
  const [activeSlotToMove, setActiveSlotToMove] = useState<ScheduledSlot | null>(null);

  // Filter promotions by department
  const filteredPromotions = selectedDeptId === 'all' 
    ? promotions 
    : promotions.filter((p) => p.departmentId === selectedDeptId);
  const selectedPromotionObj = promotions.find((p) => p.id === selectedPromId);
  const groupsList = selectedPromotionObj && selectedPromotionObj.groups && selectedPromotionObj.groups.length > 0
    ? ['all', ...selectedPromotionObj.groups]
    : ['all', 'G1', 'G2', 'G3', 'G4'];

  // Filter slots based on active view filters
  const visibleSlots = slots.filter((slot) => {
    if (filterType === 'department') {
      if (selectedDeptId !== 'all' && slot.departmentId !== selectedDeptId) return false;
      if (selectedPromId !== 'all' && slot.promotionId !== selectedPromId) return false;
      if (selectedGroup !== 'all') {
        const slotGrp = slot.group || 'Tous';
        // If a specific group is selected (e.g. G1), show slots for G1 AND slots for 'Tous' (full promotion lecture)
        if (slotGrp !== 'Tous' && slotGrp !== 'Toutes' && slotGrp !== 'all' && slotGrp !== selectedGroup) return false;
      }
      return true;
    }
    if (filterType === 'teacher') {
      return slot.teacherId === selectedTeacherId;
    }
    if (filterType === 'room') {
      return slot.roomId === selectedRoomId;
    }
    return true;
  });

  const conflictSlotIds = new Set(conflicts.flatMap((c) => c.slotIds));

  return (
    <div className="space-y-4">
      {/* 3 DEPARTMENTS QUICK BAR */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 bg-slate-900/90 border border-slate-800 rounded-2xl">
        <button
          onClick={() => {
            setFilterType('department');
            setSelectedDeptId('all');
            setSelectedPromId('all');
          }}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
            filterType === 'department' && selectedDeptId === 'all'
              ? 'bg-slate-700 text-white shadow-sm ring-1 ring-slate-500'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
          }`}
        >
          <BookOpen className="w-4 h-4 text-slate-300" />
          <span>Tous les Départements</span>
          <span className="text-[10px] bg-slate-800 px-1.5 py-0.5 rounded-full text-slate-400 font-mono">
            {slots.length}
          </span>
        </button>

        {departments.map((dept) => {
          const deptSlotsCount = slots.filter((s) => s.departmentId === dept.id).length;
          const isSelected = filterType === 'department' && selectedDeptId === dept.id;

          const isMath = dept.code === 'MATH' || dept.name.toLowerCase().includes('math');
          const isInfo = dept.code === 'INFO' || dept.name.toLowerCase().includes('info');
          const isTelecom = dept.code === 'TELECOM' || dept.name.toLowerCase().includes('telecom');

          let activeStyle = 'bg-indigo-600 text-white';
          let borderStyle = 'border-slate-800';
          let badgeBg = 'bg-slate-800 text-slate-300';
          let icon = '📚';

          if (isMath) {
            activeStyle = 'bg-emerald-600 text-white shadow-emerald-900/40 shadow-lg';
            borderStyle = isSelected ? 'border-emerald-500 ring-2 ring-emerald-500/50' : 'hover:border-emerald-700/50';
            badgeBg = isSelected ? 'bg-emerald-800/80 text-emerald-100' : 'bg-emerald-950/80 text-emerald-300 border border-emerald-800/40';
            icon = '📐';
          } else if (isInfo) {
            activeStyle = 'bg-blue-600 text-white shadow-blue-900/40 shadow-lg';
            borderStyle = isSelected ? 'border-blue-500 ring-2 ring-blue-500/50' : 'hover:border-blue-700/50';
            badgeBg = isSelected ? 'bg-blue-800/80 text-blue-100' : 'bg-blue-950/80 text-blue-300 border border-blue-800/40';
            icon = '💻';
          } else if (isTelecom) {
            activeStyle = 'bg-purple-600 text-white shadow-purple-900/40 shadow-lg';
            borderStyle = isSelected ? 'border-purple-500 ring-2 ring-purple-500/50' : 'hover:border-purple-700/50';
            badgeBg = isSelected ? 'bg-purple-800/80 text-purple-100' : 'bg-purple-950/80 text-purple-300 border border-purple-800/40';
            icon = '📡';
          }

          return (
            <button
              key={dept.id}
              onClick={() => {
                setFilterType('department');
                setSelectedDeptId(dept.id);
                setSelectedPromId('all');
              }}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all border ${
                isSelected
                  ? `${activeStyle} ${borderStyle}`
                  : `text-slate-300 bg-slate-850/60 hover:bg-slate-800 border-slate-800 ${borderStyle}`
              }`}
            >
              <span>{icon}</span>
              <span>Département {dept.name}</span>
              <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-bold ${badgeBg}`}>
                {deptSlotsCount} cours
              </span>
            </button>
          );
        })}
      </div>

      {/* FILTER CONTROL BAR */}
      <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl shadow-sm text-slate-100 flex flex-wrap items-center justify-between gap-4">
        {/* Filter Mode Selector */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-400 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5 text-indigo-400" /> Mode d'Affichage:
          </span>
          <div className="flex bg-slate-800 p-1 rounded-xl border border-slate-700/80">
            <button
              onClick={() => setFilterType('department')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                filterType === 'department'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" /> Promotion / Niveau
            </button>
            <button
              onClick={() => setFilterType('teacher')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                filterType === 'teacher'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Users className="w-3.5 h-3.5" /> Enseignant
            </button>
            <button
              onClick={() => setFilterType('room')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                filterType === 'room'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" /> Salle / Labo
            </button>
          </div>
        </div>

        {/* Dynamic Selectors depending on filter type */}
        <div className="flex flex-wrap items-center gap-3 text-xs">
          {filterType === 'department' && (
            <>
              {/* Department Select */}
              <div>
                <label className="block text-[10px] text-slate-400 font-medium mb-1">
                  Département
                </label>
                <select
                  value={selectedDeptId}
                  onChange={(e) => {
                    const dId = e.target.value;
                    setSelectedDeptId(dId);
                    setSelectedPromId('all');
                  }}
                  className="bg-slate-800 border border-slate-700 text-white rounded-xl px-3 py-1.5 font-medium outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="all">Tous les Départements</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.code})
                    </option>
                  ))}
                </select>
              </div>

              {/* Promotion Select */}
              <div>
                <label className="block text-[10px] text-slate-400 font-medium mb-1">
                  Promotion / Niveau
                </label>
                <select
                  value={selectedPromId}
                  onChange={(e) => setSelectedPromId(e.target.value)}
                  className="bg-slate-800 border border-slate-700 text-white rounded-xl px-3 py-1.5 font-medium outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="all">Toutes les Promotions</option>
                  {filteredPromotions.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Group Select */}
              <div>
                <label className="block text-[10px] text-slate-400 font-medium mb-1">
                  Groupe TD/TP
                </label>
                <select
                  value={selectedGroup}
                  onChange={(e) => setSelectedGroup(e.target.value)}
                  className="bg-slate-800 border border-slate-700 text-white rounded-xl px-3 py-1.5 font-medium outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {groupsList.map((grp) => (
                    <option key={grp} value={grp}>
                      {grp === 'all' ? 'Tous les Groupes' : `Groupe ${grp}`}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}

          {filterType === 'teacher' && (
            <div>
              <label className="block text-[10px] text-slate-400 font-medium mb-1">
                Sélectionner l'Enseignant
              </label>
              <select
                value={selectedTeacherId}
                onChange={(e) => setSelectedTeacherId(e.target.value)}
                className="bg-slate-800 border border-slate-700 text-white rounded-xl px-3 py-1.5 font-medium outline-none focus:ring-2 focus:ring-indigo-500 min-w-[220px]"
              >
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {filterType === 'room' && (
            <div>
              <label className="block text-[10px] text-slate-400 font-medium mb-1">
                Sélectionner la Salle
              </label>
              <select
                value={selectedRoomId}
                onChange={(e) => setSelectedRoomId(e.target.value)}
                className="bg-slate-800 border border-slate-700 text-white rounded-xl px-3 py-1.5 font-medium outline-none focus:ring-2 focus:ring-indigo-500 min-w-[220px]"
              >
                {rooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({r.type} - {r.capacity} places)
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* TIMETABLE WEEKLY GRID */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-md overflow-x-auto">
        <table className="w-full min-w-[800px] border-collapse">
          <thead>
            <tr>
              {/* Header Time Column */}
              <th className="p-3 text-left text-xs font-bold text-slate-400 border-b border-slate-800 w-32 bg-slate-900/50">
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-indigo-400" /> Créneaux
                </div>
              </th>

              {/* Day Columns */}
              {days.map((day) => (
                <th
                  key={day.id}
                  className="p-3 text-center text-xs font-bold text-white border-b border-slate-800 bg-slate-800/40 rounded-t-xl"
                >
                  <span className="block text-sm">{day.name}</span>
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-800/60">
            {timeSlots.map((ts) => (
              <tr key={ts.id} className="hover:bg-slate-800/20 transition-colors">
                {/* Time Slot Label Cell */}
                <td className="p-3 text-xs font-semibold text-slate-300 border-r border-slate-800 bg-slate-900/80 align-top">
                  <span className="block font-bold text-white">{ts.label}</span>
                  <span className="text-[10px] text-slate-400">
                    {ts.isMorning ? 'Matin' : 'Après-midi'}
                  </span>
                </td>

                {/* Day Grid Cells */}
                {days.map((day) => {
                  const cellSlots = visibleSlots.filter(
                    (s) => s.dayId === day.id && s.slotId === ts.id
                  );

                  const isTuesdayCell = day.id === 'tue' || day.id === 'tuesday' || day.name.toLowerCase().includes('mardi');
                  const isAfternoonCell = !ts.isMorning || ts.id === 'slot-4' || ts.id === 'slot-5';

                  return (
                    <td
                      key={`${day.id}-${ts.id}`}
                      className={`p-2 border-r border-slate-800/80 align-top min-h-[110px] w-[18%] ${
                        isTuesdayCell && isAfternoonCell ? 'bg-amber-950/10' : ''
                      }`}
                    >
                      {cellSlots.length > 0 ? (
                        <div className="space-y-2">
                          {cellSlots.map((slot) => (
                            <TimetableSlotCard
                              key={slot.id}
                              slot={slot}
                              hasConflict={conflictSlotIds.has(slot.id)}
                              onMoveClick={(s) => setActiveSlotToMove(s)}
                            />
                          ))}
                        </div>
                      ) : isTuesdayCell && isAfternoonCell ? (
                        <div className="h-full min-h-[90px] border border-dashed border-amber-800/40 bg-amber-950/20 rounded-xl flex flex-col items-center justify-center p-2 text-amber-400/90">
                          <span className="text-[11px] font-bold text-amber-300 text-center">
                            Mardi Après-Midi
                          </span>
                          <span className="text-[10px] text-amber-400/70 font-medium text-center mt-0.5">
                            Réservé / Libéré
                          </span>
                        </div>
                      ) : (
                        <div className="h-full min-h-[90px] border border-dashed border-slate-800 rounded-xl flex flex-col items-center justify-center p-2 text-slate-600 group hover:border-slate-700 transition-colors">
                          <span className="text-[11px] font-medium group-hover:text-slate-400">
                            Libre
                          </span>
                        </div>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Relocation Modal */}
      {activeSlotToMove && (
        <MoveSlotModal
          slot={activeSlotToMove}
          days={days}
          timeSlots={timeSlots}
          rooms={rooms}
          teachers={teachers}
          allSlots={slots}
          onClose={() => setActiveSlotToMove(null)}
          onSave={(updated) => {
            onSlotUpdate(updated);
            setActiveSlotToMove(null);
          }}
        />
      )}
    </div>
  );
};
