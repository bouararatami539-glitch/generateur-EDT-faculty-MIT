import React from 'react';
import { ScheduledSlot, Day, TimeSlot, Department, Promotion } from '../types';
import { X, Printer } from 'lucide-react';

interface PrintPreviewModalProps {
  slots: ScheduledSlot[];
  days: Day[];
  timeSlots: TimeSlot[];
  departments: Department[];
  promotions: Promotion[];
  onClose: () => void;
}

export const PrintPreviewModal: React.FC<PrintPreviewModalProps> = ({
  slots,
  days,
  timeSlots,
  departments,
  promotions,
  onClose,
}) => {
  const [selectedDeptId, setSelectedDeptId] = React.useState(departments[0]?.id || '');
  const [selectedPromId, setSelectedPromId] = React.useState(promotions[0]?.id || '');

  const filteredPromotions = promotions.filter((p) => p.departmentId === selectedDeptId);
  const activeProm = promotions.find((p) => p.id === selectedPromId);
  const activeDept = departments.find((d) => d.id === selectedDeptId);

  const printSlots = slots.filter(
    (s) => s.departmentId === selectedDeptId && s.promotionId === selectedPromId
  );

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white text-slate-900 rounded-2xl max-w-5xl w-full p-6 shadow-2xl overflow-y-auto max-h-[90vh] print:max-h-none print:shadow-none print:p-0 print:m-0 print:w-full">
        {/* Controls (Hidden during print) */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 print:hidden">
          <div className="flex items-center gap-3 text-xs">
            <span className="font-bold text-slate-700">Imprimer l'emploi du temps de :</span>
            <select
              value={selectedDeptId}
              onChange={(e) => {
                const dId = e.target.value;
                setSelectedDeptId(dId);
                const fp = promotions.find((p) => p.departmentId === dId);
                setSelectedPromId(fp?.id || '');
              }}
              className="bg-slate-100 border border-slate-300 rounded-lg p-2 font-semibold text-slate-800"
            >
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>

            <select
              value={selectedPromId}
              onChange={(e) => setSelectedPromId(e.target.value)}
              className="bg-slate-100 border border-slate-300 rounded-lg p-2 font-semibold text-slate-800"
            >
              {filteredPromotions.map((p) => (
                <option key={p.id} value={p.id}>
                  Promotion {p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-4 py-2 rounded-xl shadow-sm"
            >
              <Printer className="w-4 h-4" /> Lancer l'Impression / PDF
            </button>
            <button onClick={onClose} className="p-2 text-slate-500 hover:text-slate-800">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* PRINTABLE AREA */}
        <div className="py-4 space-y-4 print:py-0">
          <div className="text-center border-b pb-4">
            <h2 className="text-lg font-extrabold uppercase text-slate-900 tracking-wider">
              UNIVERSITÉ DE SAÏDA — FACULTÉ MIT
            </h2>
            <p className="text-xs font-medium text-slate-600 uppercase tracking-wide">
              (Mathématiques, Informatique & Télécommunications)
            </p>
            <p className="text-sm font-semibold text-slate-700">
              Département de {activeDept?.name} — Promotion {activeProm?.name}
            </p>
            <p className="text-xs text-slate-500">
              Emploi du temps officiel hebdomadaire (Année Universitaire 2026-2027)
            </p>
          </div>

          <table className="w-full border-collapse border border-slate-400 text-xs">
            <thead>
              <tr className="bg-slate-100">
                <th className="p-2 border border-slate-400 font-bold w-28 text-left">Créneau</th>
                {days.map((d) => (
                  <th key={d.id} className="p-2 border border-slate-400 font-bold text-center">
                    {d.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {timeSlots.map((ts) => (
                <tr key={ts.id}>
                  <td className="p-2 border border-slate-400 font-bold bg-slate-50 text-slate-800 align-top">
                    {ts.label}
                  </td>
                  {days.map((d) => {
                    const cellSlots = printSlots.filter(
                      (s) => s.dayId === d.id && s.slotId === ts.id
                    );

                    return (
                      <td
                        key={`${d.id}-${ts.id}`}
                        className="p-2 border border-slate-400 align-top min-h-[70px] w-[18%]"
                      >
                        {cellSlots.map((s) => (
                          <div
                            key={s.id}
                            className="p-1.5 mb-1 bg-slate-50 border border-slate-300 rounded text-[11px] space-y-0.5"
                          >
                            <span className="font-bold block text-slate-900">{s.moduleName}</span>
                            <span className="text-slate-700 block">
                              [{s.courseType}] • {s.teacherName}
                            </span>
                            <span className="text-indigo-700 font-semibold block">
                              Salle : {s.roomName} {s.group && s.group !== 'Tous' && s.group !== 'Toutes' ? `• Grp ${s.group}` : ''}
                            </span>
                          </div>
                        ))}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
