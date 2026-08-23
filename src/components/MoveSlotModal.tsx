import React, { useState } from 'react';
import { ScheduledSlot, Day, TimeSlot, Room, Teacher } from '../types';
import { isStudentOverlap } from '../utils/schedulerEngine';
import { X, Check, AlertTriangle, ArrowRight } from 'lucide-react';

interface MoveSlotModalProps {
  slot: ScheduledSlot;
  days: Day[];
  timeSlots: TimeSlot[];
  rooms: Room[];
  teachers: Teacher[];
  allSlots: ScheduledSlot[];
  onClose: () => void;
  onSave: (updatedSlot: ScheduledSlot) => void;
}

export const MoveSlotModal: React.FC<MoveSlotModalProps> = ({
  slot,
  days,
  timeSlots,
  rooms,
  teachers,
  allSlots,
  onClose,
  onSave,
}) => {
  const [selectedDayId, setSelectedDayId] = useState(slot.dayId);
  const [selectedSlotId, setSelectedSlotId] = useState(slot.slotId);
  const [selectedRoomId, setSelectedRoomId] = useState(slot.roomId);

  const selectedDay = days.find((d) => d.id === selectedDayId);
  const selectedTimeSlot = timeSlots.find((s) => s.id === selectedSlotId);
  const selectedRoom = rooms.find((r) => r.id === selectedRoomId);
  const teacher = teachers.find((t) => t.id === slot.teacherId);

  // Check live conflict
  const conflicts: string[] = [];

  // 1. Check teacher double booking
  const teacherBusy = allSlots.find(
    (s) =>
      s.id !== slot.id &&
      s.teacherId === slot.teacherId &&
      s.dayId === selectedDayId &&
      s.slotId === selectedSlotId
  );
  if (teacherBusy) {
    conflicts.push(
      `L'enseignant ${slot.teacherName} a déjà un cours (${teacherBusy.moduleName}) sur ce créneau.`
    );
  }

  // 2. Check teacher unavailability
  if (teacher) {
    const isUnavail = teacher.unavailabilities.some(
      (u) => u.dayId === selectedDayId && u.slotId === selectedSlotId
    );
    if (isUnavail) {
      conflicts.push(
        `L'enseignant ${slot.teacherName} a une indisponibilité enregistrée sur ce créneau.`
      );
    }
  }

  // 3. Check room double booking
  const roomBusy = allSlots.find(
    (s) =>
      s.id !== slot.id &&
      s.roomId === selectedRoomId &&
      s.dayId === selectedDayId &&
      s.slotId === selectedSlotId
  );
  if (roomBusy) {
    conflicts.push(
      `La salle "${selectedRoom?.name}" est déjà occupée par le cours "${roomBusy.moduleName}".`
    );
  }

  // 4. Check student double booking
  const studentBusy = allSlots.find(
    (s) =>
      s.id !== slot.id &&
      s.dayId === selectedDayId &&
      s.slotId === selectedSlotId &&
      isStudentOverlap(s, slot)
  );
  if (studentBusy) {
    const grpInfo = studentBusy.group && studentBusy.group !== 'Tous' ? ` (Groupe ${studentBusy.group})` : '';
    conflicts.push(
      `La promotion ${slot.promotionName} a déjà le cours "${studentBusy.moduleName}"${grpInfo} sur ce créneau.`
    );
  }

  const handleSave = () => {
    if (!selectedDay || !selectedTimeSlot || !selectedRoom) return;

    const updated: ScheduledSlot = {
      ...slot,
      dayId: selectedDay.id,
      dayName: selectedDay.name,
      slotId: selectedTimeSlot.id,
      slotTime: selectedTimeSlot.label,
      roomId: selectedRoom.id,
      roomName: selectedRoom.name,
      roomType: selectedRoom.type,
      isManualOverride: true,
    };

    onSave(updated);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl text-slate-100">
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div>
            <h3 className="text-base font-bold text-white">Déplacer le créneau</h3>
            <p className="text-xs text-indigo-400 font-medium">{slot.moduleName}</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4 py-4">
          {/* Current slot info */}
          <div className="p-3 bg-slate-800/60 rounded-xl border border-slate-700/50 text-xs flex items-center justify-between">
            <div>
              <span className="text-slate-400 block text-[10px]">Actuellement:</span>
              <span className="font-semibold text-slate-200">
                {slot.dayName} • {slot.slotTime} ({slot.roomName})
              </span>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-500" />
          </div>

          {/* New Day Select */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Nouveau Jour
            </label>
            <div className="grid grid-cols-5 gap-1.5">
              {days.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setSelectedDayId(d.id)}
                  className={`py-2 text-xs font-semibold rounded-lg border transition-all ${
                    selectedDayId === d.id
                      ? 'bg-indigo-600 text-white border-indigo-500 shadow-sm'
                      : 'bg-slate-800/80 text-slate-300 border-slate-700 hover:bg-slate-700'
                  }`}
                >
                  {d.shortName}
                </button>
              ))}
            </div>
          </div>

          {/* New Time Slot Select */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Nouveau Créneau Horaire
            </label>
            <div className="grid grid-cols-2 gap-2">
              {timeSlots.map((ts) => (
                <button
                  key={ts.id}
                  type="button"
                  onClick={() => setSelectedSlotId(ts.id)}
                  className={`p-2.5 text-xs font-medium rounded-xl border text-left transition-all ${
                    selectedSlotId === ts.id
                      ? 'bg-indigo-600 text-white border-indigo-500 shadow-sm'
                      : 'bg-slate-800/80 text-slate-300 border-slate-700 hover:bg-slate-700'
                  }`}
                >
                  <span className="block font-bold">{ts.label}</span>
                  <span className="text-[10px] text-slate-400">
                    {ts.isMorning ? 'Matin' : 'Après-midi'}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* New Room Select */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Nouvelle Salle
            </label>
            <select
              value={selectedRoomId}
              onChange={(e) => setSelectedRoomId(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 text-white text-xs rounded-xl p-2.5 focus:ring-2 focus:ring-indigo-500 outline-none"
            >
              {rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} ({r.type} - Capacité {r.capacity})
                </option>
              ))}
            </select>
          </div>

          {/* Conflict Live Warning */}
          {conflicts.length > 0 && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-bold text-rose-400">
                <AlertTriangle className="w-4 h-4" />
                Attention : Conflit de planification !
              </div>
              {conflicts.map((c, i) => (
                <p key={i} className="text-[11px] text-rose-300/90 pl-5">
                  • {c}
                </p>
              ))}
            </div>
          )}
        </div>

        {/* Modal Actions */}
        <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-800">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-300 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            Annuler
          </button>
          <button
            onClick={handleSave}
            className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold px-4 py-2 rounded-lg shadow-sm transition-colors"
          >
            <Check className="w-4 h-4" />
            Appliquer la Modification
          </button>
        </div>
      </div>
    </div>
  );
};
