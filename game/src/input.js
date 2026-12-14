// Keyboard and mouse, folded into one small input object per frame.
// SPACE (or a mouse hold) is cast, strike and reel; the rest is tackle.

export function makeInput(canvas) {
  const held = new Set();
  let pressQueued = false;
  let baitQueued = false;
  let rodQueued = false;
  let retrieveQueued = false;
  let confirmQueued = false;
  let spotQueued = -1;

  const down = (code) => {
    if (held.has(code)) return;
    held.add(code);
    if (code === 'Space') pressQueued = true;
    if (code === 'KeyB') baitQueued = true;
    if (code === 'KeyR') rodQueued = true;
    if (code === 'KeyQ') retrieveQueued = true;
    if (code === 'Enter') confirmQueued = true;
    if (code === 'Digit1') spotQueued = 0;
    if (code === 'Digit2') spotQueued = 1;
    if (code === 'Digit3') spotQueued = 2;
  };

  window.addEventListener('keydown', (e) => {
    if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
    down(e.code);
  });
  window.addEventListener('keyup', (e) => held.delete(e.code));
  window.addEventListener('blur', () => held.clear());

  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    // Clicks on the ledger rail work the tackle; clicks on the lake fish.
    if (x > 948 && y > 500 && y < 540) { baitQueued = true; return; }
    if (x > 948 && y >= 540 && y < 580) { rodQueued = true; return; }
    if (x > 948 && y >= 600 && y < 646) {
      spotQueued = Math.min(2, Math.max(0, Math.floor((x - 970) / 99)));
      return;
    }
    down('Space');
  });
  window.addEventListener('pointerup', () => held.delete('Space'));

  return {
    poll() {
      const input = {
        press: pressQueued,
        hold: held.has('Space'),
        up: held.has('ArrowUp') || held.has('KeyW'),
        down: held.has('ArrowDown') || held.has('KeyS'),
        bait: baitQueued,
        rod: rodQueued,
        retrieve: retrieveQueued,
        confirm: confirmQueued,
        spot: spotQueued,
      };
      pressQueued = baitQueued = rodQueued = retrieveQueued = confirmQueued = false;
      spotQueued = -1;
      return input;
    },
  };
}
