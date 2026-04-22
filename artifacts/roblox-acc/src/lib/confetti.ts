export function fireConfetti(): void {
  const colors = ["#ef4444", "#f59e0b", "#10b981", "#3b82f6", "#ec4899", "#facc15"];
  const count = 80;
  const container = document.createElement("div");
  container.style.cssText =
    "position:fixed;inset:0;pointer-events:none;z-index:9999;overflow:hidden";
  document.body.appendChild(container);
  for (let i = 0; i < count; i++) {
    const piece = document.createElement("div");
    const size = 6 + Math.random() * 8;
    const left = Math.random() * 100;
    const dur = 1500 + Math.random() * 1500;
    const delay = Math.random() * 200;
    const rot = Math.random() * 720;
    const color = colors[Math.floor(Math.random() * colors.length)];
    piece.style.cssText = `
      position:absolute;top:-20px;left:${left}vw;
      width:${size}px;height:${size * 0.4}px;background:${color};
      transform:rotate(${rot}deg);border-radius:2px;opacity:0;
      animation:confetti-fall ${dur}ms ${delay}ms ease-out forwards;
    `;
    container.appendChild(piece);
  }
  setTimeout(() => container.remove(), 4000);
}
