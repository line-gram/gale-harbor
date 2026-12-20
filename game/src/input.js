// Keyboard + mouse controls. Keys set intents; the flight model reads them each tick.
export function createInput(canvas) {
  const keys = new Set();
  const input = {
    keys, mouseX: 0, mouseY: 0, mouseActive: false,
    pressed: new Set(),
    axis(name) {
      const map = {
        roll: ["arrowright", "d", "arrowleft", "a"],
        pitch: ["arrowup", "w", "arrowdown", "s"],
        throttle: ["r", "shift", "f", "control"],
      }[name];
      let value = 0;
      if (keys.has(map[0]) || keys.has(map[1])) value += 1;
      if (keys.has(map[2]) || keys.has(map[3])) value -= 1;
      return value;
    },
    consume(key) {
      if (!input.pressed.has(key)) return false;
      input.pressed.delete(key);
      return true;
    },
  };
  window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) event.preventDefault();
    if (!keys.has(key)) input.pressed.add(key);
    keys.add(key);
  });
  window.addEventListener("keyup", (event) => keys.delete(event.key.toLowerCase()));
  window.addEventListener("blur", () => keys.clear());
  canvas.addEventListener("pointermove", (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    input.mouseY = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    input.mouseActive = true;
  });
  canvas.addEventListener("pointerleave", () => { input.mouseActive = false; });
  canvas.addEventListener("pointerdown", () => input.pressed.add("enter"));
  return input;
}
