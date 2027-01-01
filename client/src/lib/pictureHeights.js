import heights from './pictureHeights.json';

// Some pictures cut from exam papers end with a large empty area (the room for the answer on paper). The list holds
// those pictures as name:width:height, where height is the part with something on it. tools/igcse/picture-heights.mjs makes it.
const known = new Map();
for (const [folder, list] of Object.entries(heights)) {
  for (const item of list.split(' ')) {
    const [name, width, height] = item.split(':');
    known.set(`figures/${folder}/${name}.jpg`, `${width} / ${height}`);
  }
}

// What an <img> needs to show only the top part of such a picture; nothing for the other pictures.
export function withoutBlankEnd(src) {
  const aspectRatio = known.get(src);
  return aspectRatio ? { className: 'picture-top', style: { aspectRatio } } : {};
}
