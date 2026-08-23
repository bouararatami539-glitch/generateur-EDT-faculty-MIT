import { ScheduledSlot, Day, TimeSlot } from '../types';

export function exportScheduleToCSV(slots: ScheduledSlot[], days: Day[], timeSlots: TimeSlot[]) {
  const headers = ['Jour', 'Créneau', 'Département', 'Promotion', 'Groupe', 'Module', 'Type', 'Enseignant', 'Salle', 'Type Salle'];
  const rows: string[][] = [headers];

  // Sort by Day, SlotTime, Department
  const sorted = [...slots].sort((a, b) => {
    if (a.dayId !== b.dayId) return a.dayId.localeCompare(b.dayId);
    if (a.slotId !== b.slotId) return a.slotId.localeCompare(b.slotId);
    return a.departmentName.localeCompare(b.departmentName);
  });

  for (const s of sorted) {
    rows.push([
      s.dayName,
      s.slotTime,
      s.departmentName,
      s.promotionName,
      s.group || 'Tous',
      s.moduleName,
      s.courseType,
      s.teacherName,
      s.roomName,
      s.roomType,
    ]);
  }

  const csvContent = rows
    .map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(','))
    .join('\n');

  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `emploi_du_temps_${new Date().toISOString().split('T')[0]}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function exportFacultyJSON(data: any) {
  const jsonStr = JSON.stringify(data, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `configuration_faculte_${new Date().toISOString().split('T')[0]}.json`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
