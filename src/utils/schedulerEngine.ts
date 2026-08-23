import {
  Day,
  TimeSlot,
  Department,
  Promotion,
  Room,
  Teacher,
  CourseAssignment,
  ScheduledSlot,
  ScheduleConflict,
  SolverOptions,
  SolverResult,
  UnplacedAssignment,
  RoomType,
} from '../types';

interface PlacementOption {
  day: Day;
  slot: TimeSlot;
  room: Room;
  score: number;
}

// Helper to check if two slots conflict from a student cohort perspective
export function isStudentOverlap(
  slotA: { promotionId: string; group?: string; section?: string },
  slotB: { promotionId: string; group?: string; section?: string }
): boolean {
  if (slotA.promotionId !== slotB.promotionId) return false;

  const grpA = (slotA.group || 'Tous').trim().toLowerCase();
  const grpB = (slotB.group || 'Tous').trim().toLowerCase();

  const isGlobalGrpA =
    grpA === 'tous' || grpA === 'toutes' || grpA === 'all' || grpA === '';
  const isGlobalGrpB =
    grpB === 'tous' || grpB === 'toutes' || grpB === 'all' || grpB === '';

  // If either is the entire promotion, any other slot in the same promotion causes a conflict
  if (isGlobalGrpA || isGlobalGrpB) {
    return true;
  }

  // Otherwise, only conflict if they are in the exact same subgroup (e.g. G1 vs G1)
  return grpA === grpB;
}

export function generateTimetable(
  days: Day[],
  timeSlots: TimeSlot[],
  departments: Department[],
  promotions: Promotion[],
  rooms: Room[],
  teachers: Teacher[],
  options: SolverOptions
): SolverResult {
  const startTime = performance.now();
  const scheduledSlots: ScheduledSlot[] = [];
  const unplacedAssignments: UnplacedAssignment[] = [];

  const deptMap = new Map(departments.map((d) => [d.id, d]));
  const promMap = new Map(promotions.map((p) => [p.id, p]));
  const teacherMap = new Map(teachers.map((t) => [t.id, t]));

  // 1. Assign dedicated Home Room per Promotion (1 fixed room per level)
  const homeRoomMap = new Map<string, Room>();
  const tdRooms = rooms.filter((r) => r.type === 'TD');
  const generalRooms = tdRooms.length > 0 ? tdRooms : rooms.filter((r) => r.type !== 'TP');

  let roomIndexCounter = 0;
  for (const prom of promotions) {
    if (generalRooms.length > 0) {
      const assignedRoom = generalRooms[roomIndexCounter % generalRooms.length];
      homeRoomMap.set(prom.id, assignedRoom);
      roomIndexCounter++;
    }
  }

  // 2. Build & Group Session Queue Hierarchically
  // Strategy:
  // - Phase 1: All 'Cours' (Lectures) across faculty placed first -> Anchors large whole-cohort blocks into Amphis.
  // - Phase 2: All 'TP' (Laboratories) placed second -> Secures limited specialized lab rooms.
  // - Phase 3: All 'TD' (Tutorials) placed third -> Fills in parallel group slots across standard TD rooms.
  // Within each phase, group by teacher and prioritize high workloads to maintain compactness (2-3 days, zero holes).
  const sessionQueue: { assignment: CourseAssignment; sessionIndex: number }[] = [];
  let totalRequiredCount = 0;

  // Compute total sessions per teacher to prioritize teachers with heavy workloads
  const teacherWorkload = new Map<string, number>();
  for (const teacher of teachers) {
    let count = 0;
    for (const assignment of teacher.assignments) {
      count += assignment.sessionsCount;
    }
    teacherWorkload.set(teacher.id, count);
  }

  // Sort teachers by workload descending
  const sortedTeachers = [...teachers].sort((a, b) => {
    const wA = teacherWorkload.get(a.id) || 0;
    const wB = teacherWorkload.get(b.id) || 0;
    return wB - wA;
  });

  const phases: ('Cours' | 'TP' | 'TD')[] = ['Cours', 'TP', 'TD'];
  for (const phaseType of phases) {
    for (const teacher of sortedTeachers) {
      const matchingAssignments = teacher.assignments.filter((a) => a.type === phaseType);
      for (const assignment of matchingAssignments) {
        totalRequiredCount += assignment.sessionsCount;
        for (let s = 0; s < assignment.sessionsCount; s++) {
          sessionQueue.push({ assignment, sessionIndex: s });
        }
      }
    }
  }

  // 3. Track Occupancies & Teacher Days/Slots
  const teacherOccupancy = new Set<string>(); // `${teacherId}_${dayId}_${slotId}`
  const roomOccupancy = new Set<string>(); // `${roomId}_${dayId}_${slotId}`
  const studentDayCount = new Map<string, number>(); // `${promotionId}_${group}_${dayId}`

  // Teacher Schedule Tracking for Compactness (2-3 days max + No Holes)
  const teacherActiveDays = new Map<string, Set<string>>(); // teacherId -> Set<dayId>
  const teacherDaySlots = new Map<string, Map<string, number[]>>(); // teacherId -> Map<dayId, slotIndex[]>

  const maxTeacherDays = options.maxTeacherDaysPerWeek || 3;
  const isCompactTeacher = options.compactTeacherSchedules !== false;
  const isAssignHomeRoom = options.assignHomeRoomPerClass !== false;

  for (const { assignment } of sessionQueue) {
    const teacher = teacherMap.get(assignment.teacherId);
    if (!teacher) continue;

    const dept = deptMap.get(assignment.departmentId);
    const prom = promMap.get(assignment.promotionId);

    // Identify candidate compatible rooms
    let compatibleRooms: Room[] = [];
    if (assignment.type === 'Cours') {
      // Cours strictly placed in Amphi
      const amphis = rooms.filter((r) => r.type === 'Amphi');
      if (amphis.length > 0) {
        // Prioritize dedicated departmental amphi, then central amphi, but keep all amphis candidate
        const deptAmphis = amphis.filter(
          (r) => !r.departmentId || r.departmentId === assignment.departmentId
        );
        const otherAmphis = amphis.filter(
          (r) => r.departmentId && r.departmentId !== assignment.departmentId
        );
        compatibleRooms = [...deptAmphis, ...otherAmphis];
      } else {
        compatibleRooms = rooms.filter((r) => r.type !== 'TP' && r.capacity >= 50);
      }
    } else if (assignment.type === 'TP') {
      // TP strictly in TP laboratories
      const tpLabs = rooms.filter((r) => r.type === 'TP');
      if (tpLabs.length > 0) {
        const deptLabs = tpLabs.filter(
          (r) => !r.departmentId || r.departmentId === assignment.departmentId
        );
        const otherLabs = tpLabs.filter(
          (r) => r.departmentId && r.departmentId !== assignment.departmentId
        );
        compatibleRooms = [...deptLabs, ...otherLabs];
      } else {
        compatibleRooms = [...rooms];
      }
    } else {
      // TD strictly in TD classrooms (enables multiple parallel group sessions across rooms)
      const tdClassrooms = rooms.filter((r) => r.type === 'TD');
      if (tdClassrooms.length > 0) {
        compatibleRooms = tdClassrooms;
      } else {
        compatibleRooms = rooms.filter((r) => r.type !== 'TP' && r.type !== 'Amphi');
        if (compatibleRooms.length === 0) {
          compatibleRooms = rooms.filter((r) => r.type !== 'TP');
        }
      }
    }

    if (compatibleRooms.length === 0) {
      compatibleRooms = [...rooms];
    }

    // Teacher days and slots state
    const teacherDays = teacherActiveDays.get(teacher.id) || new Set<string>();
    const teacherSlotsMap = teacherDaySlots.get(teacher.id) || new Map<string, number[]>();

    // Function to search for candidate options given relaxed or strict constraint parameters
    const findCandidateOptions = (strictTeacherDays: boolean) => {
      const optionsList: PlacementOption[] = [];

      for (const day of days) {
        for (let slotIdx = 0; slotIdx < timeSlots.length; slotIdx++) {
          const slot = timeSlots[slotIdx];

          // 0. Contrainte Mardi après-midi (Réservé / Libéré)
          const isTuesday = day.id === 'tue' || day.id === 'tuesday' || day.name.toLowerCase().includes('mardi');
          const isAfternoon = !slot.isMorning || slot.id === 'slot-4' || slot.id === 'slot-5' || slot.startTime >= '13:00';
          if (options.blockTuesdayAfternoon !== false && isTuesday && isAfternoon) {
            continue; // Bloquer strictement le Mardi après-midi
          }

          // 1. Teacher Availability & Overlap
          const tKey = `${teacher.id}_${day.id}_${slot.id}`;
          const preventTeacherOverlap = options.avoidOverlaps !== false && options.avoidTeacherOverlaps !== false;
          if (preventTeacherOverlap && teacherOccupancy.has(tKey)) continue;

          const isTeacherUnavailable = teacher.unavailabilities.some(
            (u) => u.dayId === day.id && u.slotId === slot.id
          );
          if (isTeacherUnavailable) continue;

          // 2. Student Availability & Overlap
          const preventStudentOverlap = options.avoidOverlaps !== false && options.avoidStudentOverlaps !== false;
          const hasStudentOverlapConflict = scheduledSlots.some(
            (s) => s.dayId === day.id && s.slotId === slot.id && isStudentOverlap(s, assignment)
          );
          if (preventStudentOverlap && hasStudentOverlapConflict) continue;

          // Student daily load count (max slots per day for cohort)
          const maxDailySlots = options.maxStudentSlotsPerDay || 5;
          const slotsOnDayForCohort = scheduledSlots.filter(
            (s) => s.dayId === day.id && isStudentOverlap(s, assignment)
          ).length;
          if (slotsOnDayForCohort >= maxDailySlots) continue;

          // Check strict max days per teacher if requested in this pass
          const isAlreadyActiveDay = teacherDays.has(day.id);
          const activeDaysCount = teacherDays.size;
          if (strictTeacherDays && !isAlreadyActiveDay && activeDaysCount >= maxTeacherDays) {
            continue;
          }

          // 3. Evaluate Available Rooms for this slot
          for (const room of compatibleRooms) {
            const rKey = `${room.id}_${day.id}_${slot.id}`;
            const preventRoomOverlap = options.avoidOverlaps !== false && options.avoidRoomOverlaps !== false;
            if (preventRoomOverlap && roomOccupancy.has(rKey)) continue;

            let score = 1000; // Base score

            // Soft penalties if overlap is allowed by toggle
            if (!preventTeacherOverlap && teacherOccupancy.has(tKey)) score -= 300;
            if (!preventStudentOverlap && hasStudentOverlapConflict) score -= 300;
            if (!preventRoomOverlap && roomOccupancy.has(rKey)) score -= 300;

            // --- RULE 1: TEACHER COMPACTNESS & ZERO HOLES (PRIORITÉ HAUTE) ---
            if (isCompactTeacher) {
              if (isAlreadyActiveDay) {
                // Huge bonus for reusing an already active working day
                score += 2000;

                // Check gap/hole penalty or adjacency bonus on this day
                const existingSlotsOnDay = teacherSlotsMap.get(day.id) || [];
                if (existingSlotsOnDay.length > 0) {
                  const minDist = Math.min(...existingSlotsOnDay.map((idx) => Math.abs(idx - slotIdx)));
                  if (minDist === 1) {
                    // Contiguous slot -> MAXIMUM BONUS (Zero Holes!)
                    score += 2500;
                  } else if (minDist === 2) {
                    // 1-slot hole (1h30 empty)
                    score -= 500;
                  } else if (minDist >= 3) {
                    // Large gap
                    score -= 1000;
                  }
                }
              } else {
                // Opening a new day for this teacher
                if (activeDaysCount < maxTeacherDays) {
                  score += 100;
                } else {
                  score -= 800; // Small soft penalty in fallback pass to guarantee placement
                }
              }
            }

            // --- RULE 2: COURS IN AMPHI PRIORITIZATION ---
            if (assignment.type === 'Cours') {
              if (room.type === 'Amphi') {
                score += 3500; // Strong bonus for Amphi
                if (room.departmentId === assignment.departmentId) {
                  score += 600; // Dedicated departmental amphi bonus
                } else if (!room.departmentId) {
                  score += 400; // Central amphi bonus
                }
              } else {
                score -= 1500; // Penalize non-amphi for lectures
              }
            }

            // --- RULE 3: PARALLEL TD SESSIONS FOR GROUPS IN TD ROOMS ---
            if (assignment.type === 'TD') {
              if (room.type === 'TD') {
                score += 1500; // Prioritize TD rooms
              }
              // Bonus if another group of the same promotion is also in TD at this exact slot (synchronization)
              const isParallelWithOtherGroup = scheduledSlots.some(
                (s) =>
                  s.dayId === day.id &&
                  s.slotId === slot.id &&
                  s.promotionId === assignment.promotionId &&
                  s.courseType === 'TD' &&
                  s.group !== assignment.group
              );
              if (isParallelWithOtherGroup) {
                score += 1200; // Bonus for parallel group scheduling
              }
            }

            // --- RULE 4: TP LABORATORIES ---
            if (assignment.type === 'TP') {
              if (room.type === 'TP') {
                score += 2500;
                if (room.departmentId === assignment.departmentId) {
                  score += 600;
                }
              }
            }

            // General Soft Preferences
            if (options.preferMorningForLectures && assignment.type === 'Cours') {
              if (slot.isMorning) score += 200;
              else score -= 100;
            }

            // Spread multiple sessions of the same assignment across different days
            const alreadyOnDay = scheduledSlots.some(
              (s) => s.assignmentId === assignment.id && s.dayId === day.id
            );
            if (alreadyOnDay) score -= 800;

            optionsList.push({ day, slot, room, score });
          }
        }
      }
      return optionsList;
    };

    // First pass: try placing within strict teacher compact days
    let candidateOptions = findCandidateOptions(true);

    // Fallback pass: if no slot found under strict compactness, expand search to all open days with amphi/room availability
    if (candidateOptions.length === 0) {
      candidateOptions = findCandidateOptions(false);
    }

    // Sort placement options by highest score
    candidateOptions.sort((a, b) => b.score - a.score);

    if (candidateOptions.length > 0) {
      const best = candidateOptions[0];

      // Reserve slot
      const tKey = `${teacher.id}_${best.day.id}_${best.slot.id}`;
      const rKey = `${best.room.id}_${best.day.id}_${best.slot.id}`;
      const groupLabel = assignment.group || 'Tous';
      const dayCountKey = `${assignment.promotionId}_${groupLabel}_${best.day.id}`;

      teacherOccupancy.add(tKey);
      roomOccupancy.add(rKey);
      studentDayCount.set(dayCountKey, (studentDayCount.get(dayCountKey) || 0) + 1);

      // Update teacher's active days & slots
      if (!teacherActiveDays.has(teacher.id)) {
        teacherActiveDays.set(teacher.id, new Set<string>());
      }
      teacherActiveDays.get(teacher.id)!.add(best.day.id);

      if (!teacherDaySlots.has(teacher.id)) {
        teacherDaySlots.set(teacher.id, new Map<string, number[]>());
      }
      const tSlotsMap = teacherDaySlots.get(teacher.id)!;
      if (!tSlotsMap.has(best.day.id)) {
        tSlotsMap.set(best.day.id, []);
      }
      const bestSlotIdx = timeSlots.findIndex((s) => s.id === best.slot.id);
      tSlotsMap.get(best.day.id)!.push(bestSlotIdx);

      const scheduledSlot: ScheduledSlot = {
        id: `slot-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
        assignmentId: assignment.id,
        teacherId: teacher.id,
        teacherName: teacher.name,
        moduleName: assignment.module,
        departmentId: assignment.departmentId,
        departmentName: dept?.name || 'Département',
        promotionId: assignment.promotionId,
        promotionName: prom?.name || 'Promotion',
        group: groupLabel,
        courseType: assignment.type,
        roomId: best.room.id,
        roomName: best.room.name,
        roomType: best.room.type,
        dayId: best.day.id,
        dayName: best.day.name,
        slotId: best.slot.id,
        slotTime: best.slot.label,
      };

      scheduledSlots.push(scheduledSlot);
    } else {
      let reason = "Impossible de trouver un créneau/salle libre sans conflit.";
      if (teacher.unavailabilities.length > 0) {
        reason += " (L'enseignant a des indisponibilités définies).";
      }
      unplacedAssignments.push({
        assignment,
        unplacedCount: 1,
        reason,
      });
    }
  }

  // Calculate Conflicts & Metrics
  const conflicts = detectConflicts(scheduledSlots, teachers, rooms, options);
  const endTime = performance.now();

  const totalPossibleRoomSlots = days.length * timeSlots.length * rooms.length;
  const occupancyRate = Math.round((scheduledSlots.length / totalPossibleRoomSlots) * 100);

  // Compute Optimization Quality Stats
  let compactTeachersCount = 0;
  for (const [, daysSet] of teacherActiveDays.entries()) {
    if (daysSet.size <= maxTeacherDays) {
      compactTeachersCount++;
    }
  }
  const teacherCompactnessRatePercentage = teachers.length > 0
    ? Math.round((compactTeachersCount / teachers.length) * 100)
    : 100;

  // Compute Home Room Adherence
  let homeRoomMatches = 0;
  let homeRoomCandidates = 0;
  for (const slot of scheduledSlots) {
    if (slot.courseType === 'TD') {
      homeRoomCandidates++;
      const homeR = homeRoomMap.get(slot.promotionId);
      if (homeR && slot.roomId === homeR.id) {
        homeRoomMatches++;
      }
    }
  }
  const homeRoomAdherenceRatePercentage = homeRoomCandidates > 0
    ? Math.round((homeRoomMatches / homeRoomCandidates) * 100)
    : 100;

  return {
    scheduledSlots,
    unplacedAssignments,
    conflicts,
    stats: {
      executionTimeMs: Math.round(endTime - startTime),
      placedCount: scheduledSlots.length,
      totalRequiredCount,
      occupancyRatePercentage: occupancyRate,
      teacherCompactnessRatePercentage,
      homeRoomAdherenceRatePercentage,
    },
  };
}

export function detectConflicts(
  slots: ScheduledSlot[],
  teachers: Teacher[],
  rooms: Room[],
  options?: SolverOptions
): ScheduleConflict[] {
  const conflicts: ScheduleConflict[] = [];
  const teacherMap = new Map(teachers.map((t) => [t.id, t]));
  const roomMap = new Map(rooms.map((r) => [r.id, r]));

  const teacherSlotMap = new Map<string, ScheduledSlot[]>();
  const roomSlotMap = new Map<string, ScheduledSlot[]>();

  for (const slot of slots) {
    const tKey = `${slot.teacherId}_${slot.dayId}_${slot.slotId}`;
    if (!teacherSlotMap.has(tKey)) teacherSlotMap.set(tKey, []);
    teacherSlotMap.get(tKey)!.push(slot);

    const rKey = `${slot.roomId}_${slot.dayId}_${slot.slotId}`;
    if (!roomSlotMap.has(rKey)) roomSlotMap.set(rKey, []);
    roomSlotMap.get(rKey)!.push(slot);

    // Check Teacher Unavailability violation
    const teacher = teacherMap.get(slot.teacherId);
    if (teacher) {
      const isUnavail = teacher.unavailabilities.some(
        (u) => u.dayId === slot.dayId && u.slotId === slot.slotId
      );
      if (isUnavail) {
        conflicts.push({
          id: `c-unavail-${slot.id}`,
          type: 'unavailability_violated',
          severity: 'error',
          title: `Indisponibilité d'enseignant non respectée`,
          description: `${slot.teacherName} est marqué indisponible le ${slot.dayName} (${slot.slotTime}), mais y a le cours ${slot.moduleName}.`,
          slotIds: [slot.id],
          teacherId: slot.teacherId,
          dayId: slot.dayId,
          slotId: slot.slotId,
        });
      }
    }

    // Check Tuesday afternoon violation (if option is enabled)
    const shouldBlockTuesday = !options || options.blockTuesdayAfternoon !== false;
    const isTuesdaySlot = slot.dayId === 'tue' || slot.dayId === 'tuesday' || slot.dayName.toLowerCase().includes('mardi');
    const isAfternoonSlot = slot.slotId === 'slot-4' || slot.slotId === 'slot-5' || slot.slotTime.includes('14h') || slot.slotTime.includes('15h');
    if (shouldBlockTuesday && isTuesdaySlot && isAfternoonSlot) {
      conflicts.push({
        id: `c-tue-pm-${slot.id}`,
        type: 'unavailability_violated',
        severity: 'warning',
        title: `Créneau de Mardi après-midi occupé`,
        description: `Le cours ${slot.moduleName} (${slot.teacherName}) est plannifié le Mardi après-midi (${slot.slotTime}), alors que cet après-midi est réservé/libéré.`,
        slotIds: [slot.id],
        teacherId: slot.teacherId,
        dayId: slot.dayId,
        slotId: slot.slotId,
      });
    }

    // Check Room Type mismatch
    const room = roomMap.get(slot.roomId);
    if (room) {
      if (slot.courseType === 'TP' && room.type !== 'TP') {
        conflicts.push({
          id: `c-roomtype-${slot.id}`,
          type: 'room_type_mismatch',
          severity: 'error',
          title: `Incompatibilité de type de salle`,
          description: `Le TP ${slot.moduleName} est plannifié dans la salle "${room.name}" qui est une salle de type ${room.type} (TP requis).`,
          slotIds: [slot.id],
          roomId: slot.roomId,
        });
      }
    }
  }

  // Teacher Double bookings check
  teacherSlotMap.forEach((overlappingSlots, key) => {
    if (overlappingSlots.length > 1) {
      const first = overlappingSlots[0];
      conflicts.push({
        id: `c-t-double-${key}`,
        type: 'teacher_double_booking',
        severity: 'error',
        title: `Chevauchement d'enseignant`,
        description: `${first.teacherName} a ${overlappingSlots.length} cours programmés en même temps le ${first.dayName} à ${first.slotTime} (${overlappingSlots.map((s) => s.moduleName).join(', ')}).`,
        slotIds: overlappingSlots.map((s) => s.id),
        teacherId: first.teacherId,
        dayId: first.dayName,
        slotId: first.slotId,
      });
    }
  });

  // Room Double bookings check
  roomSlotMap.forEach((overlappingSlots, key) => {
    if (overlappingSlots.length > 1) {
      const first = overlappingSlots[0];
      conflicts.push({
        id: `c-r-double-${key}`,
        type: 'room_double_booking',
        severity: 'error',
        title: `Réservation double de salle`,
        description: `La salle "${first.roomName}" est attribuée à ${overlappingSlots.length} cours simultanés le ${first.dayName} à ${first.slotTime}.`,
        slotIds: overlappingSlots.map((s) => s.id),
        roomId: first.roomId,
        dayId: first.dayName,
        slotId: first.slotId,
      });
    }
  });

  // Student Section / Group Double Booking check
  const checkedPairs = new Set<string>();
  for (let i = 0; i < slots.length; i++) {
    for (let j = i + 1; j < slots.length; j++) {
      const s1 = slots[i];
      const s2 = slots[j];

      if (s1.dayId === s2.dayId && s1.slotId === s2.slotId) {
        if (isStudentOverlap(s1, s2)) {
          const pairKey = [s1.id, s2.id].sort().join('_');
          if (!checkedPairs.has(pairKey)) {
            checkedPairs.add(pairKey);
            const grpDetail1 = s1.group && s1.group !== 'Tous' ? `(${s1.group})` : '(Promotion)';
            const grpDetail2 = s2.group && s2.group !== 'Tous' ? `(${s2.group})` : '(Promotion)';

            conflicts.push({
              id: `c-s-double-${pairKey}`,
              type: 'student_double_booking',
              severity: 'error',
              title: `Chevauchement d'étudiants`,
              description: `${s1.promotionName}: le cours "${s1.moduleName}" ${grpDetail1} chevauche "${s2.moduleName}" ${grpDetail2} le ${s1.dayName} à ${s1.slotTime}.`,
              slotIds: [s1.id, s2.id],
              dayId: s1.dayName,
              slotId: s1.slotId,
            });
          }
        }
      }
    }
  }

  return conflicts;
}
