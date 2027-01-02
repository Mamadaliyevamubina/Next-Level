import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { useAuth } from '../../lib/auth.jsx';
import Launch, { Lines, Tiles, Widget } from '../../components/Launch.jsx';
import { dueStatus } from './MyAssignments.jsx';

// The start page of a student in grades 4 to 8: what there is to do, their class and their teacher.
export default function YoungHome() {
  const { user } = useAuth();
  const { pages } = useOutletContext();
  const [todo, setTodo] = useState([]);
  useEffect(() => { api('/assignments').then((d) => setTodo(d.assignments.filter((a) => !a.submitted_at))).catch(() => {}); }, []);
  const teacher = user.subjects[0]?.teacher_name;
  return (
    <Launch name={user.name}>
      <Widget size="tall" icon="list" c="sky" title="To do" note={todo.length || null}>
        <Lines items={todo.slice(0, 4).map((a) => ({ key: a.id, when: a.questions ? `${a.answered}/${a.questions}` : 'New', to: `/assignments/${a.id}`, text: a.title, more: a.due_at && dueStatus(a).text, late: a.due_at && dueStatus(a).tone === 'bad' }))}
          none="There is nothing to do right now. When your teacher gives you work, it shows here." />
      </Widget>
      <Widget size="full" icon="school" c="violet" title={`Class ${user.class_name}`} note={`Grade ${user.grade}`}>
        <p><b>Computer Science</b>{teacher && <><br />Your teacher is {teacher}.</>}</p>
      </Widget>
      <Tiles pages={pages} />
    </Launch>
  );
}
