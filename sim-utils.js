/* ==========================================================================
   ОБЩИЕ УТИЛИТЫ ДЛЯ ИНТЕРАКТИВНЫХ ХОЛСТОВ (Canvas)
   ========================================================================== */
(function (global) {
  'use strict';

  function fmt(num, digits = 1) {
    return Number(num).toFixed(digits).replace('.', ',');
  }

  function fitCanvas(canvas, aspect, minH = 200, maxH = 310) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const parentW = canvas.parentElement
      ? canvas.parentElement.getBoundingClientRect().width - 2
      : 300;
    const w = Math.max(240, Math.floor(parentW));
    const h = Math.max(minH, Math.min(maxH, Math.round(w * aspect)));
    if (canvas.style.width !== w + 'px') canvas.style.width = w + 'px';
    if (canvas.style.height !== h + 'px') canvas.style.height = h + 'px';
    const rw = Math.round(w * dpr);
    const rh = Math.round(h * dpr);
    if (canvas.width !== rw || canvas.height !== rh) {
      canvas.width = rw;
      canvas.height = rh;
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { w, h, ctx };
  }

  function drawArrow(ctx, x1, y1, x2, y2, color, width = 2.4, dashed = false) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 3) return;
    const a = Math.atan2(dy, dx);
    const hl = Math.min(10, Math.max(5.5, len * 0.27));
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    if (dashed) ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - hl * Math.cos(a - Math.PI / 6), y2 - hl * Math.sin(a - Math.PI / 6));
    ctx.lineTo(x2 - hl * Math.cos(a + Math.PI / 6), y2 - hl * Math.sin(a + Math.PI / 6));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawBall(ctx, x, y, r, label, fill, textColor = '#FFFFFF') {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();
    if (label) {
      ctx.fillStyle = textColor;
      ctx.font = '800 11.5px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, x, y + 0.5);
    }
    ctx.restore();
  }

  global.SIM = { fmt, fitCanvas, drawArrow, drawBall };
})(window);
