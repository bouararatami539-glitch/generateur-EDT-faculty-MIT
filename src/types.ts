export type RoomType = 'Amphi' | 'TD' | 'TP';
export type CourseType = 'Cours' | 'TD' | 'TP';

export interface Day {
  id: string; // e.g. 'sun', 'mon', 'tue', 'wed', 'thu'
  name: string; // e.g. 'Dimanche', 'Lundi'
  shortName: string; // e.g. 'Dim', 'Lun'
}

export interface TimeSlot {
  id: string; // e.g. 'slot-1', 'slot-2'
  startTime: string; // e.g. '08:30'
  endTime: string; // e.g. '10:00'
  label: string; // e.g. '08h30 - 10h00'
  isMorning: boolean;
}

export interface Department {
  id: string;
  name: string;
  code: string;
  color: string;
}

export interface Promotion {
  id: string;
  departmentId: string;
  name: string; // e.g., 'L1', 'L2', 'L3', 'M1', 'M2'
  sections?: string[]; // Optional backward compatibility
  groups?: string[]; // e.g., ['G1', 'G2', 'G3', 'G4']
}

export interface Room {
  id: string;
  name: string; // e.g., 'Amphi 1', 'Salle 102', 'Labo Réseaux'
  type: RoomType;
  capacity: number;
  departmentId?: string; // null means shared room
}

export interface CourseAssignment {
  id: string;
  teacherId: string;
  departmentId: string;
  promotionId: string;
  section?: string; // Kept optional for backward compatibility
  group?: string; // e.g., 'Tous', 'G1', 'G2', 'G3'
  module: string; // e.g., 'Algorithmique & Str. Données'
  type: CourseType;
  sessionsCount: number; // Number of 1h30 sessions needed per week
  preferredRoomType: RoomType;
}

export interface TeacherUnavailability {
  dayId: string;
  slotId: string;
}

export interface Teacher {
  id: string;
  name: string;
  departmentId: string;
  email?: string;
  assignments: CourseAssignment[];
  unavailabilities: TeacherUnavailability[];
}

export interface ScheduledSlot {
  id: string;
  assignmentId: string;
  teacherId: string;
  teacherName: string;
  moduleName: string;
  departmentId: string;
  departmentName: string;
  promotionId: string;
  promotionName: string;
  section?: string;
  group?: string; // e.g., 'Tous', 'G1', 'G2'
  courseType: CourseType;
  roomId: string;
  roomName: string;
  roomType: RoomType;
  dayId: string;
  dayName: string;
  slotId: string;
  slotTime: string;
  isManualOverride?: boolean;
}

export type ConflictType = 
  | 'teacher_double_booking'
  | 'room_double_booking'
  | 'student_double_booking'
  | 'room_type_mismatch'
  | 'unavailability_violated'
  | 'capacity_exceeded';

export interface ScheduleConflict {
  id: string;
  type: ConflictType;
  severity: 'error' | 'warning';
  title: string;
  description: string;
  slotIds: string[];
  teacherId?: string;
  roomId?: string;
  dayId?: string;
  slotId?: string;
}

export interface SolverOptions {
  preferMorningForLectures: boolean; // Place 'Cours' in morning slots
  avoidStudentGaps: boolean; // Avoid isolated free slots for students
  maxStudentSlotsPerDay: number; // e.g. 3 or 4
  allowCrossDepartmentRooms: boolean;
  avoidOverlaps: boolean; // Éviter strictement tout chevauchement (Enseignants, Salles, Étudiants)
  avoidTeacherOverlaps?: boolean; // Éviter le double-booking des enseignants
  avoidRoomOverlaps?: boolean; // Éviter la double réservation de salle
  avoidStudentOverlaps?: boolean; // Éviter la superposition de cours pour les étudiants
  
  // Nouvelles options d'optimisation
  compactTeacherSchedules?: boolean; // Compacter les enseignants sur 2-3 jours max sans trous (Priorité Maximale)
  maxTeacherDaysPerWeek?: number; // Nombre max de jours travaillés par enseignant (Défaut: 3)
  assignHomeRoomPerClass?: boolean; // Assigner une salle fixe dédiée par classe/niveau (Priorité Secondaire)
  blockTuesdayAfternoon?: boolean; // Bloquer l'utilisation du Mardi après-midi (Activités/Sport/Libéré)
}

export interface UnplacedAssignment {
  assignment: CourseAssignment;
  unplacedCount: number;
  reason: string;
}

export interface SolverResult {
  scheduledSlots: ScheduledSlot[];
  unplacedAssignments: UnplacedAssignment[];
  conflicts: ScheduleConflict[];
  stats: {
    executionTimeMs: number;
    placedCount: number;
    totalRequiredCount: number;
    occupancyRatePercentage: number;
    teacherCompactnessRatePercentage?: number;
    homeRoomAdherenceRatePercentage?: number;
  };
}

export type ViewMode = 'timetable' | 'editor' | 'conflicts' | 'ai-advisor';
export type TimetableFilterType = 'department' | 'teacher' | 'room';

export interface SavedSnapshot {
  id: string;
  name: string;
  createdAt: string;
  days: Day[];
  timeSlots: TimeSlot[];
  departments: Department[];
  promotions: Promotion[];
  rooms: Room[];
  teachers: Teacher[];
  solverOptions: SolverOptions;
  solverResult: SolverResult | null;
}
