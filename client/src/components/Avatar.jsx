import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { initials } from '../lib/names.js';

// A person's picture, or the first letters of their name. Pictures need the login, so they are fetched, and all the
// people on a page are asked for in one request. They are kept until the page is closed.
const known = new Map(); // id → address, or null when there is none
const unsure = new Set(); // the server could not be asked, so nobody may say there is no picture
const waiting = new Map(); // id → functions to call when it arrives
let timer = null;

const arrived = (id, url) => {
  known.set(id, url);
  window.dispatchEvent(new CustomEvent('nl-picture', { detail: id }));
};

function ask(id) {
  waiting.set(id, true);
  timer ||= setTimeout(async () => {
    timer = null;
    const ids = [...waiting.keys()];
    waiting.clear();
    for (let i = 0; i < ids.length; i += 100) {
      const some = ids.slice(i, i + 100);
      // An older server has no pictures: everybody keeps their letters.
      const { pictures = {} } = await api(`/profiles/pictures?ids=${some.join(',')}`).then((d) => { some.forEach((x) => unsure.delete(x)); return d; }, () => { some.forEach((x) => unsure.add(x)); return {}; });
      some.forEach((x) => arrived(x, pictures[x] ? `data:image/jpeg;base64,${pictures[x]}` : null));
    }
  }, 30);
}

// After the picture was changed here.
export const forgetPicture = (id) => { known.delete(Number(id)); ask(Number(id)); };

export function usePicture(id) {
  const [url, setUrl] = useState(known.get(id) || null);
  const [, again] = useState(0); // also when the answer is that there is none
  useEffect(() => {
    if (!id) return undefined;
    const take = (e) => { if (e.detail === id) { setUrl(known.get(id)); again((n) => n + 1); } };
    window.addEventListener('nl-picture', take);
    setUrl(known.get(id) || null);
    if (!known.has(id)) ask(id);
    return () => window.removeEventListener('nl-picture', take);
  }, [id]);
  return url;
}

// True only when it is certain that this person has no picture. id 0: nobody is asked about.
export function useNoPicture(id) {
  const url = usePicture(id);
  return Boolean(id) && !url && known.has(id) && !known.get(id) && !unsure.has(id);
}

export default function Avatar({ id, name, size = '' }) {
  const url = usePicture(id);
  return <span className={`avatar ${size}`} aria-hidden="true">{url ? <img src={url} alt="" /> : initials(name)}</span>;
}
