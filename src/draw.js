export function paint(canvas, base, marks) {
  const ctx = canvas.getContext("2d");
  ctx.drawImage(base, 0, 0);
  const size = Math.max(3, canvas.width / 360);
  // Redactions are always painted last, including in the flattened PNG.
  for (const { tool, color, points, text } of [...marks].sort(
    (a, b) => Number(a.tool === "Hide") - Number(b.tool === "Hide"),
  )) {
    const [x, y] = points[0],
      [u, v] = points.at(-1);
    ctx.strokeStyle = ctx.fillStyle = color;
    ctx.lineWidth = size;
    ctx.lineJoin = ctx.lineCap = "round";
    ctx.beginPath();
    if (tool === "Text") {
      const fontSize = Math.max(16, Math.round(canvas.width / 55));
      ctx.save();
      ctx.font = "600 " + fontSize + 'px "Segoe UI", sans-serif';
      ctx.textBaseline = "top";
      const rows = [""],
        maxWidth = canvas.width * 0.64;
      for (const char of text) {
        if (ctx.measureText(rows.at(-1) + char).width > maxWidth) rows.push("");
        rows[rows.length - 1] += char;
      }
      const w =
        Math.ceil(
          Math.max(...rows.map((line) => ctx.measureText(line).width)),
        ) + 24;
      const h = rows.length * (fontSize + 5) + 14;
      const left = Math.max(0, Math.min(x, canvas.width - w)),
        top = Math.max(0, Math.min(y, canvas.height - h));
      ctx.fillStyle = "#151828";
      ctx.fillRect(left, top, w, h);
      ctx.fillStyle = color;
      ctx.fillRect(left, top, 5, h);
      ctx.fillStyle = "white";
      rows.forEach((line, i) =>
        ctx.fillText(line, left + 13, top + 7 + i * (fontSize + 5)),
      );
      ctx.restore();
    } else if (tool === "Hide") {
      ctx.fillStyle = "#101828";
      ctx.fillRect(
        Math.floor(Math.min(x, u)),
        Math.floor(Math.min(y, v)),
        Math.ceil(Math.abs(u - x)) + 2,
        Math.ceil(Math.abs(v - y)) + 2,
      );
    } else if (tool === "Box") {
      ctx.strokeRect(x, y, u - x, v - y);
    } else if (tool === "Arrow") {
      const angle = Math.atan2(v - y, u - x);
      ctx.moveTo(x, y);
      ctx.lineTo(u, v);
      for (const delta of [-0.48, 0.48]) {
        ctx.moveTo(u, v);
        ctx.lineTo(
          u - size * 5 * Math.cos(angle + delta),
          v - size * 5 * Math.sin(angle + delta),
        );
      }
      ctx.stroke();
    } else {
      ctx.moveTo(x, y);
      for (const pt of points) ctx.lineTo(...pt);
      ctx.stroke();
    }
  }
}
