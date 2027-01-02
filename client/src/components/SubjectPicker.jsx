// Grade and subject choice for students (sign-up, Account page, admin forms).
// Grades 4–8 are added by the school (SIGN_UP leaves them out). Grade 9 takes Cambridge IGCSE, grades 10–12 take AS & A Level: only subjects at the grade's level are offered.
// A student can take several subjects, each with its own teacher.

export const GRADES = [4, 5, 6, 7, 8, 9, 10, 11, 12];
const SIGN_UP = [9, 10, 11, 12];
export const LEVEL_NAMES = { primary: 'Primary', lower: 'Lower Secondary', igcse: 'IGCSE', alevel: 'AS & A Level' };
export const levelForGrade = (grade) => {
  const g = Number(grade);
  return [4, 5, 6].includes(g) ? 'primary' : [7, 8].includes(g) ? 'lower' : g === 9 ? 'igcse' : [10, 11, 12].includes(g) ? 'alevel' : null;
};

// A subject's level. Older API versions do not send it: Cambridge IGCSE codes start with 0 (0478, 0620),
// AS & A Level codes with 9 (9618, 9701, 9700), the same rule the database uses.
export const levelOf = (s) => s?.level || (String(s?.code || '').startsWith('0') ? 'igcse' : 'alevel');

// Subject choices as the API expects them, from a user loaded from the API.
export const choicesOf = (user) => (user.subjects || []).map((s) => ({ subject_id: s.subject_id, teacher_id: s.teacher_id, class_id: s.class_id ?? null }));

// True when a chosen subject is joined through a teacher's class (so no school class has to be typed).
export const usesSubjectClass = (choices) => choices.some((c) => c.class_id !== undefined && c.class_id !== null);

// Business and Economics are A Level subjects that grade 9 takes as well.
export const fitsGrade = (s, grade) => (!!s?.all_grades && Number(grade) >= 9) || levelOf(s) === levelForGrade(grade);

// Keeps only the choices that fit the new grade's level.
function keepForGrade(choices, grade, subjects) {
  return choices.filter((c) => {
    const subject = subjects.find((s) => s.id === c.subject_id);
    return subject && fitsGrade(subject, grade);
  });
}

export function GradeSelect({ value, onChange, subjects, choices, onChoices }) {
  const change = (e) => {
    const grade = e.target.value;
    onChange(grade);
    onChoices(keepForGrade(choices, grade, subjects));
  };
  return (
    <label>
      Grade
      <select value={value} onChange={change} required>
        <option value="">Choose your grade</option>
        {GRADES.filter((g) => SIGN_UP.includes(g) || g === Number(value)).map((g) => <option key={g} value={g}>Grade {g} · {LEVEL_NAMES[levelForGrade(g)]}</option>)}
      </select>
    </label>
  );
}

// value: [{ subject_id, teacher_id, class_id? }]. A subject with classes is joined by choosing one, which also
// decides the teacher; class_id is '' until chosen. A subject with exactly one teacher gets that teacher straight away.
// A subject nobody teaches yet can still be chosen: teacher_id is null and an admin assigns a teacher later.
export default function SubjectPicker({ grade, subjects, teachers, classes = [], value, onChange }) {
  const level = levelForGrade(grade);
  if (!level) return <p className="muted small">Choose your grade first: it decides whether you see IGCSE or A Level subjects.</p>;
  const offered = subjects.filter((s) => fitsGrade(s, grade));
  if (!offered.length) return <p className="muted small">There are no {LEVEL_NAMES[level]} subjects yet.</p>;

  const teachersOf = (subjectId) => teachers.filter((t) => t.subject_ids.includes(subjectId));
  const chosen = (id) => value.find((c) => c.subject_id === id);
  const classesOf = (subjectId) => classes.filter((c) => c.subject_id === subjectId && c.teacher_id && (!c.grade || c.grade === Number(grade)));
  const isFull = (c) => c.capacity && c.taken >= c.capacity;
  const toggle = (s) => {
    if (chosen(s.id)) return onChange(value.filter((c) => c.subject_id !== s.id));
    const rooms = classesOf(s.id);
    if (rooms.length) {
      const open = rooms.filter((c) => !isFull(c));
      const only = open.length === 1 ? open[0] : null;
      return onChange([...value, { subject_id: s.id, teacher_id: only?.teacher_id ?? '', class_id: only?.id ?? '' }]);
    }
    const list = teachersOf(s.id);
    return onChange([...value, { subject_id: s.id, teacher_id: list.length === 1 ? list[0].id : list.length ? '' : null }]);
  };
  const setTeacher = (subjectId, teacherId) => onChange(value.map((c) => (c.subject_id === subjectId ? { ...c, teacher_id: Number(teacherId) || '', class_id: null } : c)));
  const setClass = (subjectId, classId) => {
    const room = classes.find((c) => c.id === Number(classId));
    onChange(value.map((c) => (c.subject_id === subjectId ? { ...c, class_id: room?.id ?? '', teacher_id: room?.teacher_id ?? '' } : c)));
  };

  return (
    <fieldset className="subject-pick">
      <legend>{LEVEL_NAMES[level]} subjects <span className="label-note">(choose one or more)</span></legend>
      {offered.map((s) => {
        const pick = chosen(s.id);
        const list = teachersOf(s.id);
        const rooms = classesOf(s.id);
        return (
          <div key={s.id} className={`subject-row${pick ? ' on' : ''}`}>
            <label className="subject-check">
              <input type="checkbox" checked={Boolean(pick)} onChange={() => toggle(s)} />
              <span>{s.name}{!list.length && !rooms.length && <span className="label-note"> · teacher assigned later</span>}</span>
            </label>
            {pick && rooms.length > 0 && (
              <select className="class-pick" value={pick.class_id ?? ''} onChange={(e) => setClass(s.id, e.target.value)} required={pick.class_id === ''} aria-label={`Class for ${s.name}`}>
                <option value="">Choose your class</option>
                {rooms.map((c) => (
                  <option key={c.id} value={c.id} disabled={isFull(c) && c.id !== pick.class_id}>
                    {c.name} · {c.teacher_name} · {!c.capacity ? 'open' : isFull(c) ? 'full' : `${c.capacity - c.taken} left`}
                  </option>
                ))}
              </select>
            )}
            {pick && !rooms.length && list.length > 0 && (
              <select value={pick.teacher_id} onChange={(e) => setTeacher(s.id, e.target.value)} required aria-label={`Teacher for ${s.name}`}>
                <option value="">Choose your teacher</option>
                {list.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            )}
          </div>
        );
      })}
    </fieldset>
  );
}

// Checked before sending, so the student sees the problem without a round trip.
export function choicesProblem(grade, choices) {
  if (!levelForGrade(grade)) return 'Choose your grade.';
  if (!choices.length) return 'Choose at least one subject.';
  if (choices.some((c) => c.class_id === '')) return 'Choose your class for every subject you ticked.';
  if (choices.some((c) => c.teacher_id === '')) return 'Choose your teacher for every subject you ticked.';
  return '';
}

// The student's class, from the school's class list (classes from /api/auth/options or /api/classes).
// Only classes for the chosen grade (or for any grade) are offered. While the school has no classes yet,
// or when talking to an older API that sends none, the class is typed in instead.
export function ClassSelect({ classes, grade, value, onChange, label = 'Class' }) {
  // Two subjects can each have an "11A": the school class is listed once.
  const list = (classes || []).filter((c, i, all) => (!c.grade || !grade || c.grade === Number(grade)) && all.findIndex((x) => x.name === c.name) === i);
  if (!classes?.length) {
    return <label>{label}<input value={value} onChange={(e) => onChange(e.target.value)} placeholder="e.g. 10B or 12A" required /></label>;
  }
  const known = list.some((c) => c.name === value);
  return (
    <label>
      {label}
      <select value={known ? value : ''} onChange={(e) => onChange(e.target.value)} required>
        <option value="">{list.length ? 'Choose a class' : 'No classes for this grade yet'}</option>
        {list.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
      </select>
    </label>
  );
}
