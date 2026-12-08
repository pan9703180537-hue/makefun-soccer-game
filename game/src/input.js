// Keyboard + mouse input. snapshot() returns this step's move vector and the
// edge-triggered shoot / pass / click actions, then clears the edges.
export function createInput(canvas) {
  const keys = new Set();
  let shootEdge = false;
  let passEdge = false;
  let clickShoot = false;
  let clickX = 0;
  let clickY = 0;
  let enterEdge = false;
  let restartEdge = false;

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    if (e.repeat) return;
    keys.add(e.key.toLowerCase());
    if (e.key === ' ') shootEdge = true;
    if (e.key.toLowerCase() === 'x' || e.key === 'Shift') passEdge = true;
    if (e.key === 'Enter') enterEdge = true;
    if (e.key.toLowerCase() === 'r') restartEdge = true;
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    clickX = ((e.clientX - rect.left) / rect.width) * canvas.width;
    clickY = ((e.clientY - rect.top) / rect.height) * canvas.height;
    clickShoot = true;
  });

  return {
    snapshot() {
      let mx = 0;
      let my = 0;
      if (keys.has('a') || keys.has('arrowleft')) mx -= 1;
      if (keys.has('d') || keys.has('arrowright')) mx += 1;
      if (keys.has('w') || keys.has('arrowup')) my -= 1;
      if (keys.has('s') || keys.has('arrowdown')) my += 1;
      const out = {
        mx, my,
        shoot: shootEdge,
        pass: passEdge,
        clickShoot,
        clickX, clickY,
        enter: enterEdge,
        restart: restartEdge,
      };
      shootEdge = false; passEdge = false; clickShoot = false;
      enterEdge = false; restartEdge = false;
      return out;
    },
  };
}
