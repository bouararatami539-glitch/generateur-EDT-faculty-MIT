import React, { useState } from 'react';
import {
  Department,
  Promotion,
  Room,
  Teacher,
  CourseAssignment,
  SolverOptions,
  Day,
  TimeSlot,
  RoomType,
  CourseType,
} from '../types';
import {
  Building2,
  Users,
  Sliders,
  Plus,
  Trash2,
  PlusCircle,
  Clock,
  Ban,
  Check,
  BookOpen,
  X,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';

interface FacultyEditorProps {
  departments: Department[];
  promotions: Promotion[];
  rooms: Room[];
  teachers: Teacher[];
  days: Day[];
  timeSlots: TimeSlot[];
  solverOptions: SolverOptions;
  onUpdateDepartments: (depts: Department[]) => void;
  onUpdatePromotions: (proms: Promotion[]) => void;
  onUpdateRooms: (rooms: Room[]) => void;
  onUpdateTeachers: (teachers: Teacher[]) => void;
  onUpdateSolverOptions: (options: SolverOptions) => void;
  onRegenerateAndShowSchedule?: () => void;
}

export const FacultyEditor: React.FC<FacultyEditorProps> = ({
  departments,
  promotions,
  rooms,
  teachers,
  days,
  timeSlots,
  solverOptions,
  onUpdateDepartments,
  onUpdatePromotions,
  onUpdateRooms,
  onUpdateTeachers,
  onUpdateSolverOptions,
  onRegenerateAndShowSchedule,
}) => {
  const [activeTab, setActiveTab] = useState<
    'teachers' | 'rooms' | 'departments' | 'settings'
  >('teachers');

  // Teacher modal / form state
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>(teachers[0]?.id || '');
  const activeTeacher = teachers.find((t) => t.id === selectedTeacherId) || teachers[0];

  // New Teacher form
  const [newTeacherName, setNewTeacherName] = useState('');
  const [newTeacherDeptId, setNewTeacherDeptId] = useState(departments[0]?.id || '');

  // New Course Assignment form state for active teacher
  const [newModule, setNewModule] = useState('');
  const [newPromId, setNewPromId] = useState(promotions[0]?.id || '');
  const [newGroup, setNewGroup] = useState('Tous');
  const [newCourseType, setNewCourseType] = useState<CourseType>('Cours');
  const [newSessionsCount, setNewSessionsCount] = useState<number>(2); // 3h = 2 créneaux
  const [newPreferredRoomType, setNewPreferredRoomType] = useState<RoomType>('Amphi');

  // New Room Form
  const [newRoomName, setNewRoomName] = useState('');
  const [newRoomType, setNewRoomType] = useState<RoomType>('TD');
  const [newRoomCapacity, setNewRoomCapacity] = useState<number>(40);
  const [newRoomDeptId, setNewRoomDeptId] = useState<string>('');

  // New Dept Form
  const [newDeptName, setNewDeptName] = useState('');
  const [newDeptCode, setNewDeptCode] = useState('');

  // New Promotion form
  const [newPromName, setNewPromName] = useState('');
  const [newPromDeptId, setNewPromDeptId] = useState(departments[0]?.id || '');
  const [newPromGroupCount, setNewPromGroupCount] = useState<number>(4);

  // Add Promotion / Level
  const handleAddPromotion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPromName.trim()) return;

    const count = Math.max(1, Math.min(20, newPromGroupCount || 1));
    const groupsArray = Array.from({ length: count }, (_, i) => `G${i + 1}`);

    const newProm: Promotion = {
      id: `prom-${Date.now()}`,
      departmentId: newPromDeptId || departments[0]?.id || 'dept-info',
      name: newPromName.trim(),
      groups: groupsArray,
    };

    onUpdatePromotions([...promotions, newProm]);
    setNewPromName('');
    setNewPromGroupCount(4);
  };

  // Update Group Count for an existing promotion
  const handleUpdateGroupCount = (promId: string, count: number) => {
    const validCount = Math.max(1, Math.min(20, count));
    const updated = promotions.map((p) => {
      if (p.id !== promId) return p;
      const currentGroups = p.groups || [];
      let newGroups: string[] = [];
      if (validCount > currentGroups.length) {
        newGroups = [
          ...currentGroups,
          ...Array.from(
            { length: validCount - currentGroups.length },
            (_, i) => `G${currentGroups.length + i + 1}`
          ),
        ];
      } else {
        newGroups = currentGroups.slice(0, validCount);
      }
      return { ...p, groups: newGroups };
    });
    onUpdatePromotions(updated);
  };

  // Delete Promotion
  const handleDeletePromotion = (promId: string) => {
    onUpdatePromotions(promotions.filter((p) => p.id !== promId));
  };

  // Add Teacher
  const handleAddTeacher = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTeacherName.trim()) return;

    const newTeacher: Teacher = {
      id: `t-${Date.now()}`,
      name: newTeacherName.trim(),
      departmentId: newTeacherDeptId,
      assignments: [],
      unavailabilities: [],
    };

    const updated = [...teachers, newTeacher];
    onUpdateTeachers(updated);
    setSelectedTeacherId(newTeacher.id);
    setNewTeacherName('');
  };

  // Add Course Assignment to active teacher
  const handleAddAssignment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTeacher || !newModule.trim()) return;

    const newAsgn: CourseAssignment = {
      id: `asgn-${Date.now()}`,
      teacherId: activeTeacher.id,
      departmentId: activeTeacher.departmentId,
      promotionId: newPromId,
      group: newGroup,
      module: newModule.trim(),
      type: newCourseType,
      sessionsCount: Number(newSessionsCount),
      preferredRoomType: newPreferredRoomType,
    };

    const updatedTeacher: Teacher = {
      ...activeTeacher,
      assignments: [...activeTeacher.assignments, newAsgn],
    };

    const updatedTeachers = teachers.map((t) =>
      t.id === activeTeacher.id ? updatedTeacher : t
    );
    onUpdateTeachers(updatedTeachers);
    setNewModule('');
  };

  // Delete Assignment
  const handleDeleteAssignment = (asgnId: string) => {
    if (!activeTeacher) return;
    const updatedTeacher: Teacher = {
      ...activeTeacher,
      assignments: activeTeacher.assignments.filter((a) => a.id !== asgnId),
    };
    onUpdateTeachers(teachers.map((t) => (t.id === activeTeacher.id ? updatedTeacher : t)));
  };

  // Toggle Teacher Unavailability slot
  const handleToggleUnavailability = (dayId: string, slotId: string) => {
    if (!activeTeacher) return;
    const exists = activeTeacher.unavailabilities.some(
      (u) => u.dayId === dayId && u.slotId === slotId
    );

    let newUnavail = [...activeTeacher.unavailabilities];
    if (exists) {
      newUnavail = newUnavail.filter((u) => !(u.dayId === dayId && u.slotId === slotId));
    } else {
      newUnavail.push({ dayId, slotId });
    }

    const updatedTeacher = { ...activeTeacher, unavailabilities: newUnavail };
    onUpdateTeachers(teachers.map((t) => (t.id === activeTeacher.id ? updatedTeacher : t)));
  };

  // Delete Teacher
  const handleDeleteTeacher = (tId: string) => {
    const updated = teachers.filter((t) => t.id !== tId);
    onUpdateTeachers(updated);
    if (selectedTeacherId === tId && updated.length > 0) {
      setSelectedTeacherId(updated[0].id);
    }
  };

  // Add Room
  const handleAddRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoomName.trim()) return;

    const newRoom: Room = {
      id: `room-${Date.now()}`,
      name: newRoomName.trim(),
      type: newRoomType,
      capacity: Number(newRoomCapacity),
      departmentId: newRoomDeptId || undefined,
    };

    onUpdateRooms([...rooms, newRoom]);
    setNewRoomName('');
  };

  // Delete Room
  const handleDeleteRoom = (rId: string) => {
    onUpdateRooms(rooms.filter((r) => r.id !== rId));
  };

  // Add Department
  const handleAddDepartment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDeptName.trim() || !newDeptCode.trim()) return;

    const newDept: Department = {
      id: `dept-${Date.now()}`,
      name: newDeptName.trim(),
      code: newDeptCode.trim().toUpperCase(),
      color: 'indigo',
    };

    onUpdateDepartments([...departments, newDept]);
    setNewDeptName('');
    setNewDeptCode('');
  };

  // Delete Department
  const handleDeleteDepartment = (deptId: string) => {
    if (departments.length <= 1) return;
    onUpdateDepartments(departments.filter((d) => d.id !== deptId));
    onUpdatePromotions(promotions.filter((p) => p.departmentId !== deptId));
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-sm text-slate-100 p-6 space-y-6">
      {/* Auto-Save & Regenerate Header Bar */}
      <div className="bg-slate-800/80 border border-slate-700/80 p-3.5 rounded-xl flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
          <span className="font-semibold text-emerald-400">
            Sauvegarde automatique activée
          </span>
          <span className="text-slate-400 hidden sm:inline">
            — Vos modifications (enseignants, groupes, niveaux, salles) sont enregistrées instantanément.
          </span>
        </div>

        {onRegenerateAndShowSchedule && (
          <button
            onClick={onRegenerateAndShowSchedule}
            className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-4 py-2 rounded-lg flex items-center gap-2 shadow-lg shadow-indigo-600/20 transition-all active:scale-95 ml-auto"
          >
            <Check className="w-4 h-4" />
            Régénérer l'emploi du temps avec ces données
          </button>
        )}
      </div>

      {/* Sub tabs */}
      <div className="flex border-b border-slate-800 gap-4">
        <button
          onClick={() => setActiveTab('teachers')}
          className={`pb-3 text-xs font-bold flex items-center gap-2 border-b-2 transition-all ${
            activeTab === 'teachers'
              ? 'border-indigo-500 text-indigo-400'
              : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          <Users className="w-4 h-4" /> Enseignants & Charges Horaires
        </button>

        <button
          onClick={() => setActiveTab('rooms')}
          className={`pb-3 text-xs font-bold flex items-center gap-2 border-b-2 transition-all ${
            activeTab === 'rooms'
              ? 'border-indigo-500 text-indigo-400'
              : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          <Building2 className="w-4 h-4" /> Salles & Laboratoires ({rooms.length})
        </button>

        <button
          onClick={() => setActiveTab('departments')}
          className={`pb-3 text-xs font-bold flex items-center gap-2 border-b-2 transition-all ${
            activeTab === 'departments'
              ? 'border-indigo-500 text-indigo-400'
              : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          <BookOpen className="w-4 h-4" /> Départements, Niveaux & Groupes
        </button>

        <button
          onClick={() => setActiveTab('settings')}
          className={`pb-3 text-xs font-bold flex items-center gap-2 border-b-2 transition-all ${
            activeTab === 'settings'
              ? 'border-indigo-500 text-indigo-400'
              : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          <Sliders className="w-4 h-4" /> Options du Générateur
        </button>
      </div>

      {/* TAB 1: TEACHERS & WORKLOAD */}
      {activeTab === 'teachers' && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          {/* Teacher Selector Sidebar */}
          <div className="md:col-span-4 bg-slate-800/50 border border-slate-700/60 rounded-xl p-4 space-y-4">
            <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center justify-between">
              Enseignants ({teachers.length})
            </h3>

            {/* Quick Add Teacher Form */}
            <form onSubmit={handleAddTeacher} className="space-y-2">
              <input
                type="text"
                placeholder="Nom de l'enseignant (ex: Dr. Benali)"
                value={newTeacherName}
                onChange={(e) => setNewTeacherName(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-xs text-white outline-none focus:border-indigo-500"
              />
              <div className="flex gap-2">
                <select
                  value={newTeacherDeptId}
                  onChange={(e) => setNewTeacherDeptId(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-xs text-white outline-none"
                >
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs px-3 py-2 rounded-lg shrink-0 flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Ajouter
                </button>
              </div>
            </form>

            {/* Teacher List */}
            <div className="space-y-1.5 max-h-[400px] overflow-y-auto pr-1">
              {teachers.map((t) => {
                const totalSessions = t.assignments.reduce(
                  (sum, a) => sum + a.sessionsCount,
                  0
                );
                const isSelected = t.id === selectedTeacherId;

                return (
                  <div
                    key={t.id}
                    onClick={() => setSelectedTeacherId(t.id)}
                    className={`p-2.5 rounded-xl border cursor-pointer flex items-center justify-between transition-all ${
                      isSelected
                        ? 'bg-indigo-600 text-white border-indigo-500 shadow-sm'
                        : 'bg-slate-800 hover:bg-slate-700/80 border-slate-700/60 text-slate-200'
                    }`}
                  >
                    <div>
                      <p className="text-xs font-bold leading-tight">{t.name}</p>
                      <p className="text-[10px] opacity-80 mt-0.5">
                        {totalSessions} créneau(x) ({totalSessions * 1.5}h)
                      </p>
                    </div>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteTeacher(t.id);
                      }}
                      className="p-1 hover:text-rose-300 opacity-60 hover:opacity-100"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Active Teacher Details & Assignments */}
          {activeTeacher && (
            <div className="md:col-span-8 space-y-6">
              <div className="bg-slate-800/40 border border-slate-700/60 p-4 rounded-xl space-y-4">
                <div className="flex items-center justify-between border-b border-slate-700/60 pb-3">
                  <div>
                    <h3 className="text-base font-bold text-white">
                      {activeTeacher.name}
                    </h3>
                    <p className="text-xs text-indigo-400">
                      Charge Horaire & Assignments de Modules
                    </p>
                  </div>
                </div>

                {/* Assignments List */}
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-slate-300 uppercase">
                    Modules Assignés ({activeTeacher.assignments.length})
                  </h4>

                  {activeTeacher.assignments.map((asgn) => {
                    const prom = promotions.find((p) => p.id === asgn.promotionId);

                    return (
                      <div
                        key={asgn.id}
                        className="p-3 bg-slate-800 border border-slate-700 rounded-xl flex items-center justify-between text-xs"
                      >
                        <div>
                          <p className="font-bold text-white">{asgn.module}</p>
                          <p className="text-[11px] text-slate-400">
                            {prom?.name || 'Promotion'}{' '}
                            {asgn.group && asgn.group !== 'Tous' && asgn.group !== 'Toutes' ? `(Groupe ${asgn.group})` : '(Toute la promotion)'}{' '}
                            • Type: {asgn.type} • Salle: {asgn.preferredRoomType}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 px-2 py-1 rounded-md font-bold text-[11px]">
                            {asgn.sessionsCount} séance(s) / sem ({asgn.sessionsCount * 1.5}h)
                          </span>
                          <button
                            onClick={() => handleDeleteAssignment(asgn.id)}
                            className="text-slate-400 hover:text-rose-400 p-1"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Add New Module Form */}
                <form
                  onSubmit={handleAddAssignment}
                  className="p-3 bg-slate-900/90 border border-slate-700 rounded-xl space-y-3"
                >
                  <h5 className="text-xs font-bold text-indigo-400 flex items-center gap-1">
                    <PlusCircle className="w-3.5 h-3.5" /> Ajouter une Charge Horaire (Module)
                  </h5>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    <div>
                      <label className="block text-[10px] text-slate-400 mb-1">
                        Nom du Module
                      </label>
                      <input
                        type="text"
                        placeholder="ex: Algorithmique 1"
                        value={newModule}
                        onChange={(e) => setNewModule(e.target.value)}
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] text-slate-400 mb-1">
                        Promotion / Niveau
                      </label>
                      <select
                        value={newPromId}
                        onChange={(e) => setNewPromId(e.target.value)}
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white outline-none"
                      >
                        {promotions.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] text-slate-400 mb-1">Groupe / Cible</label>
                      <select
                        value={newGroup}
                        onChange={(e) => setNewGroup(e.target.value)}
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white outline-none"
                      >
                        <option value="Tous">Tous (Toute la promotion)</option>
                        {(
                          promotions.find((p) => p.id === newPromId)?.groups || ['G1', 'G2', 'G3', 'G4']
                        ).map((g) => (
                          <option key={g} value={g}>
                            Groupe {g}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] text-slate-400 mb-1">
                        Type d'Enseignement
                      </label>
                      <select
                        value={newCourseType}
                        onChange={(e) => {
                          const t = e.target.value as CourseType;
                          setNewCourseType(t);
                          if (t === 'Cours') setNewPreferredRoomType('Amphi');
                          else if (t === 'TD') setNewPreferredRoomType('TD');
                          else if (t === 'TP') setNewPreferredRoomType('TP');
                        }}
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white outline-none"
                      >
                        <option value="Cours">Cours Magistral</option>
                        <option value="TD">Travaux Dirigés (TD)</option>
                        <option value="TP">Travaux Pratiques (TP)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] text-slate-400 mb-1">
                        Séances par semaine (1h30 chacune)
                      </label>
                      <select
                        value={newSessionsCount}
                        onChange={(e) => setNewSessionsCount(Number(e.target.value))}
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white outline-none"
                      >
                        <option value={1}>1 séance (1h30 / sem)</option>
                        <option value={2}>2 séances (3h00 / sem)</option>
                        <option value={3}>3 séances (4h30 / sem)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] text-slate-400 mb-1">
                        Type de Salle Préféré
                      </label>
                      <select
                        value={newPreferredRoomType}
                        onChange={(e) => setNewPreferredRoomType(e.target.value as RoomType)}
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white outline-none"
                      >
                        <option value="Amphi">Amphithéâtre</option>
                        <option value="TD">Salle TD</option>
                        <option value="TP">Laboratoire (TP)</option>
                      </select>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs py-2 rounded-lg shadow-sm"
                  >
                    Enregistrer la Charge Horaires
                  </button>
                </form>
              </div>

              {/* Teacher Indisponibilités Grid */}
              <div className="bg-slate-800/40 border border-slate-700/60 p-4 rounded-xl space-y-3">
                <h4 className="text-xs font-bold text-slate-300 uppercase flex items-center gap-2">
                  <Ban className="w-4 h-4 text-rose-400" />
                  Grille d'Indisponibilités de {activeTeacher.name}
                </h4>
                <p className="text-[11px] text-slate-400">
                  Cliquez sur un créneau pour marquer l'enseignant indisponible (en rouge). Le
                  générateur évitera strictement ces créneaux.
                </p>

                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-xs">
                    <thead>
                      <tr>
                        <th className="p-2 border border-slate-700 bg-slate-800 text-left">
                          Créneau
                        </th>
                        {days.map((d) => (
                          <th
                            key={d.id}
                            className="p-2 border border-slate-700 bg-slate-800 text-center font-bold"
                          >
                            {d.shortName}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {timeSlots.map((ts) => (
                        <tr key={ts.id}>
                          <td className="p-2 border border-slate-700 bg-slate-900 font-medium text-slate-300">
                            {ts.label}
                          </td>
                          {days.map((d) => {
                            const isUnavail = activeTeacher.unavailabilities.some(
                              (u) => u.dayId === d.id && u.slotId === ts.id
                            );

                            return (
                              <td
                                key={`${d.id}-${ts.id}`}
                                onClick={() => handleToggleUnavailability(d.id, ts.id)}
                                className={`p-2 border border-slate-700 text-center cursor-pointer transition-all ${
                                  isUnavail
                                    ? 'bg-rose-500/20 text-rose-300 font-bold border-rose-500/50'
                                    : 'bg-slate-900/40 hover:bg-slate-800 text-slate-500'
                                }`}
                              >
                                {isUnavail ? 'Indisponible' : 'Disponible'}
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
          )}
        </div>
      )}

      {/* TAB 2: ROOMS */}
      {activeTab === 'rooms' && (
        <div className="space-y-6">
          <form
            onSubmit={handleAddRoom}
            className="p-4 bg-slate-800/60 border border-slate-700 rounded-xl space-y-3"
          >
            <h4 className="text-xs font-bold text-white uppercase">
              Ajouter une Nouvelle Salle
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
              <input
                type="text"
                placeholder="Nom de la salle (ex: Amphi 6)"
                value={newRoomName}
                onChange={(e) => setNewRoomName(e.target.value)}
                className="bg-slate-900 border border-slate-700 rounded-lg p-2 text-white outline-none"
              />

              <select
                value={newRoomType}
                onChange={(e) => setNewRoomType(e.target.value as RoomType)}
                className="bg-slate-900 border border-slate-700 rounded-lg p-2 text-white outline-none"
              >
                <option value="Amphi">Amphithéâtre</option>
                <option value="TD">Salle de TD</option>
                <option value="TP">Laboratoire (TP)</option>
              </select>

              <input
                type="number"
                placeholder="Capacité (ex: 40)"
                value={newRoomCapacity}
                onChange={(e) => setNewRoomCapacity(Number(e.target.value))}
                className="bg-slate-900 border border-slate-700 rounded-lg p-2 text-white outline-none"
              />

              <button
                type="submit"
                className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-lg p-2"
              >
                Ajouter Salle
              </button>
            </div>
          </form>

          {/* Rooms Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {rooms.map((room) => (
              <div
                key={room.id}
                className="p-3.5 bg-slate-800 border border-slate-700 rounded-xl flex items-center justify-between text-xs"
              >
                <div>
                  <span className="font-bold text-white block">{room.name}</span>
                  <span className="text-[10px] text-slate-400">
                    Type: {room.type} • Capacité: {room.capacity}
                  </span>
                </div>
                <button
                  onClick={() => handleDeleteRoom(room.id)}
                  className="text-slate-500 hover:text-rose-400"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: DEPARTMENTS, LEVELS & GROUPS */}
      {activeTab === 'departments' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Form 1: Add Department */}
            <form
              onSubmit={handleAddDepartment}
              className="p-4 bg-slate-800/60 border border-slate-700 rounded-xl space-y-3 text-xs"
            >
              <h4 className="font-bold text-white uppercase flex items-center gap-1.5">
                <PlusCircle className="w-4 h-4 text-indigo-400" /> Ajouter un Département
              </h4>

              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Nom (ex: Informatique)"
                  value={newDeptName}
                  onChange={(e) => setNewDeptName(e.target.value)}
                  className="flex-1 bg-slate-900 border border-slate-700 rounded-lg p-2 text-white outline-none focus:border-indigo-500"
                />
                <input
                  type="text"
                  placeholder="Code (ex: INFO)"
                  value={newDeptCode}
                  onChange={(e) => setNewDeptCode(e.target.value)}
                  className="w-24 bg-slate-900 border border-slate-700 rounded-lg p-2 text-white outline-none focus:border-indigo-500"
                />
                <button
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-lg px-3 py-2"
                >
                  Ajouter
                </button>
              </div>
            </form>

            {/* Form 2: Add Level / Specialty (Promotion) */}
            <form
              onSubmit={handleAddPromotion}
              className="p-4 bg-slate-800/60 border border-slate-700 rounded-xl space-y-3 text-xs"
            >
              <h4 className="font-bold text-white uppercase flex items-center gap-1.5">
                <PlusCircle className="w-4 h-4 text-emerald-400" /> Ajouter un Niveau / Spécialité
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Département</label>
                  <select
                    value={newPromDeptId}
                    onChange={(e) => setNewPromDeptId(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white outline-none"
                  >
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({d.code})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Nom du Niveau (ex: L1, M1 Cyber)</label>
                  <input
                    type="text"
                    placeholder="ex: L1, M1 IA"
                    value={newPromName}
                    onChange={(e) => setNewPromName(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Nombre de Groupes (TD/TP)</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min="1"
                      max="20"
                      value={newPromGroupCount}
                      onChange={(e) => setNewPromGroupCount(Number(e.target.value))}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white outline-none font-bold text-center"
                    />
                    <button
                      type="submit"
                      className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg px-3 py-2 shrink-0"
                    >
                      Ajouter
                    </button>
                  </div>
                </div>
              </div>
            </form>
          </div>

          {/* Department & Promotion Levels List */}
          <div className="space-y-4">
            <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
              Structure Académique & Nombre de Groupes par Niveau
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {departments.map((dept) => {
                const deptProms = promotions.filter((p) => p.departmentId === dept.id);

                return (
                  <div
                    key={dept.id}
                    className="p-4 bg-slate-800 border border-slate-700/80 rounded-2xl space-y-3 text-xs"
                  >
                    <div className="flex items-center justify-between border-b border-slate-700/60 pb-2">
                      <h4 className="font-bold text-indigo-400 text-sm flex items-center gap-2">
                        <BookOpen className="w-4 h-4" /> {dept.name} ({dept.code})
                      </h4>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] bg-slate-700 text-slate-300 px-2 py-0.5 rounded-full font-medium">
                          {deptProms.length} niveau(x)
                        </span>
                        {departments.length > 1 && (
                          <button
                            onClick={() => handleDeleteDepartment(dept.id)}
                            className="text-slate-500 hover:text-rose-400 p-1 transition-colors"
                            title={`Supprimer le département ${dept.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {deptProms.length === 0 ? (
                      <p className="text-slate-500 text-xs italic py-2">
                        Aucun niveau configuré pour ce département.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {deptProms.map((prom) => {
                          const groups = prom.groups || ['G1', 'G2'];
                          return (
                            <div
                              key={prom.id}
                              className="bg-slate-900/80 border border-slate-700/60 p-3 rounded-xl space-y-2.5"
                            >
                              <div className="flex items-center justify-between">
                                <div>
                                  <span className="font-bold text-white text-sm">
                                    {prom.name}
                                  </span>
                                </div>

                                <button
                                  onClick={() => handleDeletePromotion(prom.id)}
                                  className="text-slate-500 hover:text-rose-400 p-1 transition-colors"
                                  title="Supprimer ce niveau"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>

                              {/* Group Count Option Controller */}
                              <div className="bg-slate-800/80 border border-slate-700/50 p-2 rounded-lg flex items-center justify-between">
                                <span className="text-slate-300 font-medium text-[11px] flex items-center gap-1.5">
                                  <Users className="w-3.5 h-3.5 text-indigo-400" /> Nombre de Groupes (TD/TP) :
                                </span>

                                <div className="flex items-center gap-1.5">
                                  <button
                                    onClick={() => handleUpdateGroupCount(prom.id, groups.length - 1)}
                                    disabled={groups.length <= 1}
                                    className="w-6 h-6 rounded bg-slate-700 hover:bg-slate-600 disabled:opacity-40 text-white font-bold flex items-center justify-center text-xs"
                                  >
                                    -
                                  </button>
                                  <span className="font-bold text-indigo-300 bg-slate-900 px-2.5 py-0.5 rounded border border-slate-700 text-xs">
                                    {groups.length}
                                  </span>
                                  <button
                                    onClick={() => handleUpdateGroupCount(prom.id, groups.length + 1)}
                                    className="w-6 h-6 rounded bg-slate-700 hover:bg-slate-600 text-white font-bold flex items-center justify-center text-xs"
                                  >
                                    +
                                  </button>
                                </div>
                              </div>

                              {/* Group Badges Preview */}
                              <div className="flex flex-wrap gap-1 items-center pt-0.5">
                                <span className="text-[10px] text-slate-400 mr-1">Groupes installés:</span>
                                {groups.map((grp) => (
                                  <span
                                    key={grp}
                                    className="text-[10px] bg-slate-800 text-emerald-400 border border-emerald-900/60 px-2 py-0.5 rounded-md font-mono font-medium"
                                  >
                                    {grp}
                                  </span>
                                ))}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: SOLVER OPTIONS */}
      {activeTab === 'settings' && (
        <div className="space-y-6 max-w-2xl">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <h4 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <Sliders className="w-4 h-4 text-indigo-400" />
                Règles & Préférences de Génération
              </h4>
              <p className="text-xs text-slate-400 mt-1">
                Configurez les contraintes strictes d'anti-chevauchement et les règles d'optimisation horaire.
              </p>
            </div>
          </div>

          {/* SECTION 1: ANTI-CHEVAUCHEMENT (STRICT ZERO OVERLAP) */}
          <div className="bg-slate-800/80 border border-slate-700/80 p-5 rounded-2xl space-y-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div>
                  <h5 className="font-bold text-white text-xs uppercase tracking-wide">
                    Prévention Stricte des Chevauchements
                  </h5>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Garantit qu'aucun conflit physique ou temporel ne se produise lors de la génération.
                  </p>
                </div>
              </div>

              <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full border ${
                solverOptions.avoidOverlaps !== false
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                  : 'bg-amber-500/20 text-amber-300 border-amber-500/30'
              }`}>
                {solverOptions.avoidOverlaps !== false ? 'Actif (0 Conflit)' : 'Tolérance Activée'}
              </span>
            </div>

            <div className="space-y-3 pt-2">
              {/* Master Toggle */}
              <label className="p-3 bg-slate-900/90 border border-slate-700 rounded-xl flex items-center justify-between cursor-pointer hover:border-slate-600 transition-all">
                <div>
                  <span className="font-bold text-white text-xs block">Éviter strictement tous les chevauchements</span>
                  <span className="text-[11px] text-slate-400 block mt-0.5">
                    Interdire le double-booking des enseignants, des salles et des groupes d'étudiants.
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={solverOptions.avoidOverlaps !== false}
                  onChange={(e) =>
                    onUpdateSolverOptions({
                      ...solverOptions,
                      avoidOverlaps: e.target.checked,
                      avoidTeacherOverlaps: e.target.checked,
                      avoidRoomOverlaps: e.target.checked,
                      avoidStudentOverlaps: e.target.checked,
                    })
                  }
                  className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 bg-slate-900 border-slate-700"
                />
              </label>

              {/* Granular Overlap Rules */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                <label className={`p-3 rounded-xl border text-xs cursor-pointer transition-all ${
                  solverOptions.avoidTeacherOverlaps !== false && solverOptions.avoidOverlaps !== false
                    ? 'bg-slate-900 border-indigo-500/60 text-white'
                    : 'bg-slate-900/40 border-slate-800 text-slate-400'
                }`}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-[11px]">Enseignants</span>
                    <input
                      type="checkbox"
                      checked={solverOptions.avoidTeacherOverlaps !== false && solverOptions.avoidOverlaps !== false}
                      onChange={(e) =>
                        onUpdateSolverOptions({
                          ...solverOptions,
                          avoidTeacherOverlaps: e.target.checked,
                          avoidOverlaps: e.target.checked || (solverOptions.avoidRoomOverlaps !== false) || (solverOptions.avoidStudentOverlaps !== false),
                        })
                      }
                      className="w-3.5 h-3.5 rounded text-indigo-600 focus:ring-indigo-500 bg-slate-900 border-slate-700"
                    />
                  </div>
                  <p className="text-[10px] text-slate-400 leading-tight">
                    Pas de double cours simultané pour un enseignant.
                  </p>
                </label>

                <label className={`p-3 rounded-xl border text-xs cursor-pointer transition-all ${
                  solverOptions.avoidRoomOverlaps !== false && solverOptions.avoidOverlaps !== false
                    ? 'bg-slate-900 border-indigo-500/60 text-white'
                    : 'bg-slate-900/40 border-slate-800 text-slate-400'
                }`}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-[11px]">Salles</span>
                    <input
                      type="checkbox"
                      checked={solverOptions.avoidRoomOverlaps !== false && solverOptions.avoidOverlaps !== false}
                      onChange={(e) =>
                        onUpdateSolverOptions({
                          ...solverOptions,
                          avoidRoomOverlaps: e.target.checked,
                          avoidOverlaps: e.target.checked || (solverOptions.avoidTeacherOverlaps !== false) || (solverOptions.avoidStudentOverlaps !== false),
                        })
                      }
                      className="w-3.5 h-3.5 rounded text-indigo-600 focus:ring-indigo-500 bg-slate-900 border-slate-700"
                    />
                  </div>
                  <p className="text-[10px] text-slate-400 leading-tight">
                    Une salle ne peut héberger qu'un seul cours à la fois.
                  </p>
                </label>

                <label className={`p-3 rounded-xl border text-xs cursor-pointer transition-all ${
                  solverOptions.avoidStudentOverlaps !== false && solverOptions.avoidOverlaps !== false
                    ? 'bg-slate-900 border-indigo-500/60 text-white'
                    : 'bg-slate-900/40 border-slate-800 text-slate-400'
                }`}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-[11px]">Étudiants</span>
                    <input
                      type="checkbox"
                      checked={solverOptions.avoidStudentOverlaps !== false && solverOptions.avoidOverlaps !== false}
                      onChange={(e) =>
                        onUpdateSolverOptions({
                          ...solverOptions,
                          avoidStudentOverlaps: e.target.checked,
                          avoidOverlaps: e.target.checked || (solverOptions.avoidTeacherOverlaps !== false) || (solverOptions.avoidRoomOverlaps !== false),
                        })
                      }
                      className="w-3.5 h-3.5 rounded text-indigo-600 focus:ring-indigo-500 bg-slate-900 border-slate-700"
                    />
                  </div>
                  <p className="text-[10px] text-slate-400 leading-tight">
                    Aucune superposition de cours pour un groupe/section.
                  </p>
                </label>
              </div>
            </div>
          </div>

          {/* SECTION 2: NOUVELLES RÈGLES D'OPTIMISATION DU REGROUPEMENT */}
          <div className="bg-slate-800/80 border border-indigo-900/60 p-5 rounded-2xl space-y-4 text-xs">
            <h5 className="font-bold text-indigo-300 text-xs uppercase tracking-wide flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-400" />
              Nouvelles Règles d'Optimisation du Regroupement
            </h5>

            <div className="space-y-4">
              {/* Teacher Compactness Toggle */}
              <div className="p-3.5 bg-slate-900/90 border border-slate-700/80 rounded-xl space-y-3">
                <label className="flex items-start justify-between cursor-pointer gap-3">
                  <div>
                    <span className="font-bold text-white text-xs block">
                      Optimisation des Enseignants (Priorité Maximale)
                    </span>
                    <span className="text-[11px] text-slate-300 block mt-0.5 leading-relaxed">
                      Compacter la charge horaire de chaque enseignant sur 2 à 3 jours maximum par semaine et éliminer drastiquement les heures creuses (trous) dans la même journée.
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={solverOptions.compactTeacherSchedules !== false}
                    onChange={(e) =>
                      onUpdateSolverOptions({
                        ...solverOptions,
                        compactTeacherSchedules: e.target.checked,
                      })
                    }
                    className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 bg-slate-900 border-slate-700 shrink-0 mt-1"
                  />
                </label>

                {solverOptions.compactTeacherSchedules !== false && (
                  <div className="pt-2 border-t border-slate-800 flex items-center justify-between">
                    <span className="text-slate-300 text-[11px] font-medium">
                      Jours max travaillés par enseignant / semaine :
                    </span>
                    <select
                      value={solverOptions.maxTeacherDaysPerWeek || 3}
                      onChange={(e) =>
                        onUpdateSolverOptions({
                          ...solverOptions,
                          maxTeacherDaysPerWeek: Number(e.target.value),
                        })
                      }
                      className="bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1 text-white text-xs font-bold outline-none"
                    >
                      <option value={2}>2 jours maximum par semaine</option>
                      <option value={3}>3 jours maximum par semaine</option>
                    </select>
                  </div>
                )}
              </div>

              {/* Home Room Toggle */}
              <div className="p-3.5 bg-slate-900/90 border border-slate-700/80 rounded-xl">
                <label className="flex items-start justify-between cursor-pointer gap-3">
                  <div>
                    <span className="font-bold text-white text-xs block">
                      Attribution d'une Salle Fixe par Classe (Priorité Secondaire)
                    </span>
                    <span className="text-[11px] text-slate-300 block mt-0.5 leading-relaxed">
                      Assigner une salle fixe dédiée par niveau/classe (ex: Salle 101 pour L1 Section A). N'utiliser d'autres salles qu'en cas de besoin absolu (TP labo, Amphi magistral, ou conflit d'horaire).
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={solverOptions.assignHomeRoomPerClass !== false}
                    onChange={(e) =>
                      onUpdateSolverOptions({
                        ...solverOptions,
                        assignHomeRoomPerClass: e.target.checked,
                      })
                    }
                    className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 bg-slate-900 border-slate-700 shrink-0 mt-1"
                  />
                </label>
              </div>

              {/* Tuesday Afternoon Block Toggle */}
              <div className="p-3.5 bg-slate-900/90 border border-amber-900/50 rounded-xl">
                <label className="flex items-start justify-between cursor-pointer gap-3">
                  <div>
                    <span className="font-bold text-amber-300 text-xs block flex items-center gap-1.5">
                      Libérer le Mardi Après-Midi (Contrainte Absolue)
                    </span>
                    <span className="text-[11px] text-slate-300 block mt-0.5 leading-relaxed">
                      Ne programmer aucun cours ni TP le Mardi après-midi (période réservée aux activités pédagogiques, réunions et activités sportives).
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={solverOptions.blockTuesdayAfternoon !== false}
                    onChange={(e) =>
                      onUpdateSolverOptions({
                        ...solverOptions,
                        blockTuesdayAfternoon: e.target.checked,
                      })
                    }
                    className="w-4 h-4 rounded text-amber-600 focus:ring-amber-500 bg-slate-900 border-slate-700 shrink-0 mt-1"
                  />
                </label>
              </div>
            </div>
          </div>

          {/* SECTION 3: OTHER PEDAGOGICAL PREFERENCES */}
          <div className="bg-slate-800/80 border border-slate-700/80 p-5 rounded-2xl space-y-4 text-xs">
            <h5 className="font-bold text-white text-xs uppercase tracking-wide">
              Préférences Pédagogiques Complémentaires
            </h5>

            <div className="space-y-3">
              <label className="flex items-center justify-between cursor-pointer p-2 rounded-lg hover:bg-slate-700/40 transition-colors">
                <div>
                  <span className="font-semibold text-slate-200 block">Placer les Cours Magistraux le matin en priorité</span>
                  <span className="text-[10px] text-slate-400">Favorise l'attention des étudiants pour les amphithéâtres.</span>
                </div>
                <input
                  type="checkbox"
                  checked={solverOptions.preferMorningForLectures}
                  onChange={(e) =>
                    onUpdateSolverOptions({
                      ...solverOptions,
                      preferMorningForLectures: e.target.checked,
                    })
                  }
                  className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 bg-slate-900 border-slate-700"
                />
              </label>

              <label className="flex items-center justify-between cursor-pointer border-t border-slate-700/60 pt-3 p-2 rounded-lg hover:bg-slate-700/40 transition-colors">
                <div>
                  <span className="font-semibold text-slate-200 block">Éviter les trous (créneaux vides isolés) pour les étudiants</span>
                  <span className="text-[10px] text-slate-400">Rapproche les cours de la même journée pour éviter les longues attentes.</span>
                </div>
                <input
                  type="checkbox"
                  checked={solverOptions.avoidStudentGaps}
                  onChange={(e) =>
                    onUpdateSolverOptions({
                      ...solverOptions,
                      avoidStudentGaps: e.target.checked,
                    })
                  }
                  className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 bg-slate-900 border-slate-700"
                />
              </label>

              <label className="flex items-center justify-between cursor-pointer border-t border-slate-700/60 pt-3 p-2 rounded-lg hover:bg-slate-700/40 transition-colors">
                <div>
                  <span className="font-semibold text-slate-200 block">Autoriser le partage des salles entre départements</span>
                  <span className="text-[10px] text-slate-400">Permet d'utiliser des amphis ou salles TD libres d'autres facultés.</span>
                </div>
                <input
                  type="checkbox"
                  checked={solverOptions.allowCrossDepartmentRooms}
                  onChange={(e) =>
                    onUpdateSolverOptions({
                      ...solverOptions,
                      allowCrossDepartmentRooms: e.target.checked,
                    })
                  }
                  className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 bg-slate-900 border-slate-700"
                />
              </label>

              <div className="border-t border-slate-700/60 pt-3 p-2 space-y-1.5">
                <label className="block text-slate-200 font-semibold">
                  Nombre max de séances par jour par étudiant :
                </label>
                <select
                  value={solverOptions.maxStudentSlotsPerDay || 5}
                  onChange={(e) =>
                    onUpdateSolverOptions({
                      ...solverOptions,
                      maxStudentSlotsPerDay: Number(e.target.value),
                    })
                  }
                  className="bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-white w-full outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value={3}>3 créneaux max (4h30 de cours / jour)</option>
                  <option value={4}>4 créneaux max (6h00 de cours / jour)</option>
                  <option value={5}>5 créneaux max (7h30 de cours / jour — Journée complète)</option>
                </select>
                <p className="text-[10px] text-slate-400">
                  Permet de planifier jusqu'à 5 créneaux par jour pour les étudiants sans contrainte artificielle de surcharge journalière.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
