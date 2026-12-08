/* ============================================
   PHOTO GALLERY DEVELOP — used by the photo gallery (photo-gallery.js)
   - createDevelop: a set of blank prints; shoot() develops the next one
     (class is-out), renderCount() writes how many are left
   - makeDraggable: a print follows the pointer; offset kept in --offset-x / --offset-y
============================================ */

export function createDevelop({ prints, count, onLast }) {
  let next = 0;
  let layer = 1;
  const toFront = (el) => (el.style.zIndex = String(++layer));

  const renderCount = () => {
    if (!count) return;
    const left = prints.length - next;
    count.innerHTML = left
      ? `<span class="en">${left} ${left > 1 ? 'prints' : 'print'} left</span>` +
        `<span class="fr">${left} ${left > 1 ? 'tirages restants' : 'tirage restant'}</span>`
      : '';
  };

  const shoot = () => {
    if (next >= prints.length) return;
    const print = prints[next++];
    print.classList.add('is-out');
    toFront(print);
    renderCount();
    if (next === prints.length) onLast?.();
  };

  // Only developed prints can be moved
  prints.forEach((print) => makeDraggable(print, toFront, () => print.classList.contains('is-out')));

  return { shoot, renderCount };
}

export function makeDraggable(el, toFront, canDrag = () => true) {
  let start = null;

  el.addEventListener('pointerdown', (e) => {
    if (!canDrag()) return;
    el.setPointerCapture(e.pointerId);
    const dx = parseFloat(el.style.getPropertyValue('--offset-x')) || 0;
    const dy = parseFloat(el.style.getPropertyValue('--offset-y')) || 0;
    start = { x: e.clientX - dx, y: e.clientY - dy };
    toFront(el);
  });

  el.addEventListener('pointermove', (e) => {
    if (!start) return;
    el.style.setProperty('--offset-x', `${e.clientX - start.x}px`);
    el.style.setProperty('--offset-y', `${e.clientY - start.y}px`);
  });

  const end = () => (start = null);
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
}
