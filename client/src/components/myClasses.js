import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import { isAdmin, useAuth } from '../auth.jsx';

// The classes a teacher teaches, one entry per class name, each with the subjects taught in it.
// A class shows up when the teacher made it (even while empty) or when one of their students is in it.
export function useMyClasses() {
  const { user } = useAuth();
  const [classes, setClasses] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    Promise.all([api('/classes'), api('/teacher/classes')])
      .then(([made, progress]) => {
        const byName = new Map();
        const entry = (name) => {
          const key = (name || '').toLowerCase();
          if (!byName.has(key)) byName.set(key, { name: name || '', grades: new Set(), subjects: new Map() });
          return byName.get(key);
        };
        const subjectOf = (cls, id, name) => {
          if (!cls.subjects.has(id)) cls.subjects.set(id, { id, name, room: null, progress: null });
          return cls.subjects.get(id);
        };
        for (const c of made.classes) {
          if (!isAdmin(user) && c.teacher_id !== user.id) continue;
          const cls = entry(c.name);
          if (c.grade) cls.grades.add(c.grade);
          if (c.subject_id) subjectOf(cls, c.subject_id, c.subject_name).room = c;
        }
        for (const p of progress.classes) {
          const cls = entry(p.class_name);
          (p.grades || []).forEach((g) => cls.grades.add(g));
          subjectOf(cls, p.subject_id, p.subject_name).progress = p;
        }
        setClasses([...byName.values()]
          .map((c) => ({ name: c.name, grades: [...c.grades].sort((a, b) => a - b), subjects: [...c.subjects.values()] }))
          .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })));
      })
      .catch((e) => setError(e.message));
  }, [user]);
  useEffect(load, [load]);

  return { classes, error, reload: load };
}

export const classPath = (name) => `/classes/view?name=${encodeURIComponent(name)}`;
export const studentsIn = (subject) => subject.room?.students ?? subject.progress?.students ?? 0;
