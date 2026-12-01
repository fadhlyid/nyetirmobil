function parkingSteps(inside, outside) {
  return [
    ["Maju dan sejajarkan bumper belakang", "Dari dekat mobil belakang, maju lurus di samping ruang parkir. Saat sejajar dengan mobil depan, sisakan jarak samping sekitar 0,5 m sesuai patokan latihan. Berhenti saat bumper belakang mobilmu sejajar dengan bumper belakang mobil yang parkir di depan."],
    [`Masuk R, setir mentok ${inside}`, `Cek spion, titik buta, dan sekitar mobil sebelum mundur pelan. Buritan masuk ke ${inside} dan moncong mengayun ke ${outside}. Berhenti saat ujung lampu ${inside} mobil belakang terlihat di spion sesuai patokan instruktur.`],
    ["Luruskan roda, mundur serong", `Mundur sampai spion ${inside} segaris secara diagonal dengan lampu belakang ${outside} mobil depan. Cek ruang di sudut depan ${inside} sebelum belok.`],
    [`Putar setir ke ${outside}, lalu rapikan posisi`, "Mundur pelan sampai sejajar sambil cek jarak ke mobil belakang. Berhenti, luruskan roda, lalu maju sedikit jika masih terlalu dekat ke belakang. Sisakan ruang di kedua ujung."]
  ];
}

function exitSteps(inside, outside) {
  return [
    ["Beri ruang di depan", "Cek spion dan sekitar mobil. Jika perlu ruang tambahan di depan, mundur lurus sedikit sambil menjaga jarak dari mobil belakang, lalu berhenti."],
    [`Cek lajur, lalu maju ke ${outside}`, `Nyalakan sein ${outside}. Cek spion ${outside}, titik buta, dan lalu lintas. Saat lajur kosong, putar setir ke ${outside} dan maju pelan. Awasi sudut depan ${inside} mobilmu.`],
    ["Luruskan roda dan maju serong", `Saat moncong sudah mengarah ke lajur di sebelah ${outside}, luruskan roda. Maju pelan sampai sisi ${inside} mobil punya ruang untuk melewati mobil yang parkir di depan.`],
    [`Balas setir ke ${inside}, lalu lurus`, `Putar setir ke ${inside} secukupnya sampai mobil mengikuti arah lajur. Kembalikan roda ke posisi lurus, lanjutkan maju, lalu matikan sein.`]
  ];
}

const carX = 328;
const parkX = 407;
const frontCarY = 140;
const rearCarY = 450;
const bumperOffset = 62;
const bodyHalfWidth = 31;
const axleOffset = 33;
const radius = 80;
const turn = 0.55;
const diagonal = (parkX - carX - 2 * radius * (1 - Math.cos(turn))) / Math.sin(turn);
const straightX = carX + radius * (1 - Math.cos(turn));
const straightY = frontCarY + axleOffset + radius * Math.sin(turn);
const lastX = straightX + diagonal * Math.sin(turn);
const lastY = straightY + diagonal * Math.cos(turn);
const reverseEnd = 0.56;
const forwardStart = 0.69;
const alignedY = lastY + radius * Math.sin(turn);
const centeredY = (frontCarY + rearCarY) / 2 + axleOffset;

function parkingPose(index, t) {
  if (index === 0) return { x: carX, y: rearCarY + (frontCarY - rearCarY) * t + axleOffset, angle: 0 };
  if (index === 1) {
    const angle = turn * t;
    return { x: carX + radius * (1 - Math.cos(angle)), y: frontCarY + axleOffset + radius * Math.sin(angle), angle };
  }
  if (index === 2) {
    return {
      x: straightX + t * diagonal * Math.sin(turn),
      y: straightY + t * diagonal * Math.cos(turn),
      angle: turn
    };
  }
  if (t >= reverseEnd) {
    const forwardProgress = Math.max(0, (t - forwardStart) / (1 - forwardStart));
    return { x: parkX, y: alignedY + (centeredY - alignedY) * forwardProgress, angle: 0 };
  }
  const angle = turn * (1 - t / reverseEnd);
  return {
    x: lastX + radius * (Math.cos(angle) - Math.cos(turn)),
    y: lastY + radius * (Math.sin(turn) - Math.sin(angle)),
    angle
  };
}

function exitPose(index, t) {
  if (index === 0) return parkingPose(3, 1 - t * (1 - forwardStart));
  if (index === 1) return parkingPose(3, reverseEnd * (1 - t));
  if (index === 2) return parkingPose(2, 1 - t);
  if (t <= 0.7) return parkingPose(1, 1 - t / 0.7);

  const straight = parkingPose(1, 0);
  return { ...straight, y: straight.y - 55 * (t - 0.7) / 0.3 };
}

function setupLesson(section, { exiting = false, mirrored = false } = {}) {
  const inside = mirrored ? "kiri" : "kanan";
  const outside = mirrored ? "kanan" : "kiri";
  const steps = exiting ? exitSteps(inside, outside) : parkingSteps(inside, outside);
  const pose = exiting ? exitPose : parkingPose;
  const durations = exiting ? [2400, 3900, 3500, 4400] : [4800, 4100, 3900, 6200];
  const canvas = section.querySelector("[data-diagram]");
  const ctx = canvas.getContext("2d");
  const play = section.querySelector("[data-play]");
  const replay = section.querySelector("[data-replay]");
  const timeline = section.querySelector("[data-timeline]");
  const buttons = section.querySelector("[data-steps]");
  const mirrorControl = section.querySelector("[data-mirror-control]");
  const mirrorSide = section.querySelector("[data-mirror-side]");
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const lime = "#dcf477";
  let step = 0;
  let elapsed = 0;
  let playing = !reduceMotion.matches;
  let previousTime;

  function box(x, y, width, height, r, color) {
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, r);
    ctx.fillStyle = color;
    ctx.fill();
  }

  function line(x, y, endX, endY, color, dash = []) {
    ctx.strokeStyle = color;
    ctx.setLineDash(dash);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(endX, endY);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function label(message, x, y, color = "#d1ded6", size = 14) {
    ctx.fillStyle = color;
    ctx.font = `600 ${size}px system-ui`;
    if (mirrored) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(-1, 1);
      ctx.textAlign = "right";
      ctx.fillText(message, 0, 0);
      ctx.restore();
      return;
    }
    ctx.fillText(message, x, y);
  }

  function drawCar(x, y, angle, own = false, wheel = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-angle);
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * 30, -34);
      ctx.rotate(wheel);
      box(-5, -11, 10, 22, 3, "#182a25");
      ctx.restore();
      box(side * 30 - 5, 23, 10, 22, 3, "#182a25");
      box(side * 32 - 5, -24, 10, 8, 3, own ? lime : "#a5b8ac");
    }
    box(-bodyHalfWidth, -bumperOffset, 2 * bodyHalfWidth, 2 * bumperOffset, 15, own ? lime : "#a5b8ac");
    box(-24, -32, 48, 24, 8, "#344f48");
    box(-23, 20, 46, 18, 6, "#344f48");
    box(-22, -6, 44, 24, 5, own ? "#afcc55" : "#849c90");
    for (const side of [-1, 1]) {
      box(side * 20 - 6, -58, 12, 5, 2, "#fff7ca");
      box(side * 20 - 6, 52, 12, 5, 2, "#9c4740");
    }
    if (own) {
      ctx.strokeStyle = "#233c31";
      ctx.lineWidth = 2;
      ctx.beginPath();
      const driverX = mirrored ? -13 : 13;
      ctx.arc(driverX, -20, 5, 0, Math.PI * 2);
      ctx.stroke();
      line(driverX - 5, -20, driverX + 5, -20, "#233c31");
      label("↑", -6, 12, "#233c31", 15);
    }
    ctx.restore();
  }

  function marker(x, y) {
    ctx.beginPath();
    ctx.arc(x, y, 10, 0, Math.PI * 2);
    ctx.strokeStyle = "#ffcf85";
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  function mirrorPosition(x, y, angle, side) {
    const lateral = 32 * side;
    return {
      x: x + lateral * Math.cos(angle) - 20 * Math.sin(angle),
      y: y - lateral * Math.sin(angle) - 20 * Math.cos(angle)
    };
  }

  function draw(progress) {
    ctx.setTransform(mirrored ? -1 : 1, 0, 0, 1, mirrored ? canvas.width : 0, 0);
    ctx.fillStyle = "#2c453c";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#354f44";
    ctx.fillRect(468, 0, 52, canvas.height);
    ctx.lineWidth = 2;
    line(468, 0, 468, canvas.height, "#8ba494");
    line(117, 0, 117, canvas.height, "#708d7e", [18, 17]);
    ctx.strokeStyle = "#809784";
    ctx.setLineDash([6, 8]);
    const spaceTop = frontCarY + bumperOffset;
    const spaceBottom = rearCarY - bumperOffset;
    ctx.strokeRect(360, spaceTop, 94, spaceBottom - spaceTop);
    ctx.setLineDash([]);
    ctx.save();
    ctx.translate(490, 26);
    ctx.rotate(Math.PI / 2);
    label("TEPI JALAN", 0, 0, "#c0d2c6", 13);
    ctx.restore();
    label("↑  Arah depan", 134, 38);
    label("Mobil depan", 366, 62, "#d1ded6", 13);
    label("Mobil belakang", 354, rearCarY + bumperOffset + 25, "#d1ded6", 13);
    if (!exiting && step === 0) label("Ruang parkir", 366, (spaceTop + spaceBottom) / 2, "#d1ded6", 13);

    const current = pose(step, progress);
    const x = current.x - axleOffset * Math.sin(current.angle);
    const y = current.y - axleOffset * Math.cos(current.angle);
    ctx.strokeStyle = "#b2cc83";
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    for (let i = 0; i <= 40; i++) {
      const point = pose(step, i / 40);
      if (i === 0) ctx.moveTo(point.x, point.y);
      else ctx.lineTo(point.x, point.y);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    if (!exiting && step === 0) line(carX - 46, spaceTop, parkX + 34, spaceTop, "#ffcf85", [5, 6]);
    drawCar(parkX, frontCarY, 0);
    drawCar(parkX, rearCarY, 0);
    const steering = Math.atan((axleOffset + 34) / radius);
    const leftTurn = exiting ? step === 1 : step === 3 && progress < reverseEnd;
    const rightTurn = exiting ? step === 3 && progress < 0.7 : step === 1;
    const direction = leftTurn ? -steering : rightTurn ? steering : 0;
    drawCar(x, y, current.angle, true, direction);
    if (exiting) {
      const phase = ["Mundur lurus", `Maju ke ${outside}`, "Maju serong", progress < 0.7 ? `Balas setir ke ${inside}` : "Maju lurus di lajur"];
      label(phase[step], 134, 74, "#ffcf85", 16);
      return;
    }
    if (step === 0 && progress >= 0.98) {
      const nearEdge = carX + bodyHalfWidth;
      const farEdge = parkX - bodyHalfWidth;
      const middle = (nearEdge + farEdge) / 2;
      const measureY = frontCarY + 19;
      ctx.lineWidth = 2;
      line(nearEdge, measureY, farEdge, measureY, "#ffcf85");
      line(nearEdge, measureY - 4, nearEdge, measureY + 4, "#ffcf85");
      line(farEdge, measureY - 4, farEdge, measureY + 4, "#ffcf85");
      line(middle, measureY, middle, spaceTop + 14, "#ffcf85", [4, 5]);
      box(middle - 32, spaceTop + 14, 64, 25, 7, "#ffcf85");
      label("±0,5 m", middle - 23, spaceTop + 31, "#20322e", 14);
    }
    if (step === 3) {
      const phase = progress < reverseEnd ? "Mundur pelan"
        : progress < forwardStart ? "Berhenti dan luruskan roda"
        : progress < 1 ? "Maju sedikit"
        : "Berhenti di tengah ruang";
      label(phase, 134, 74, "#ffcf85", 16);
      if (progress === 1) {
        const gapX = parkX + bodyHalfWidth + 10;
        for (const [fromY, toY] of [[spaceTop, y - bumperOffset], [y + bumperOffset, spaceBottom]]) {
          line(gapX, fromY, gapX, toY, "#ffcf85");
          line(gapX - 4, fromY, gapX + 4, fromY, "#ffcf85");
          line(gapX - 4, toY, gapX + 4, toY, "#ffcf85");
        }
      }
    }
    if (step === 1 || step === 2) {
      const rearReference = step === 1;
      const lampX = parkX + (rearReference ? 20 : -20);
      const lampY = rearReference ? rearCarY - 55 : frontCarY + 54;
      const side = rearReference ? Number(mirrorSide.value) * (mirrored ? -1 : 1) : 1;
      const mirror = mirrorPosition(x, y, current.angle, side);
      if (!rearReference || progress >= 0.98) {
        ctx.lineWidth = 2.5;
        line(mirror.x, mirror.y, lampX, lampY, "#ffcf85", [6, 5]);
        marker(mirror.x, mirror.y);
      }
      marker(lampX, lampY);
      if (rearReference) {
        label(mirrored ? "Lampu kiri" : "Lampu kanan", 244, lampY + 4, "#ffcf85");
        line(342, lampY, lampX - 11, lampY, "#ffcf85");
      }
    }
  }

  steps.forEach(([title, copy], index) => {
    const item = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "step";
    button.innerHTML = `<span class="step-number">${index + 1}</span><span><span class="step-title">${title}</span><span class="step-copy">${copy}</span></span>`;
    button.addEventListener("click", () => {
      step = index;
      elapsed = 0;
      updateControls();
      render();
    });
    item.append(button);
    buttons.append(item);
  });

  function updateControls() {
    if (mirrorControl) mirrorControl.hidden = step !== 1;
    play.textContent = playing ? "Jeda" : "Putar";
    buttons.querySelectorAll("button").forEach((button, index) => {
      button.setAttribute("aria-pressed", String(index === step));
    });
    canvas.setAttribute("aria-label", `Tampak atas. Langkah ${step + 1}. ${steps[step][0]}.`);
  }

  function render() {
    const progress = Math.min(elapsed / durations[step], 1);
    timeline.value = Math.round(progress * 100);
    draw(progress);
  }

  play.addEventListener("click", () => {
    playing = !playing;
    updateControls();
  });
  replay.addEventListener("click", () => {
    elapsed = 0;
    playing = true;
    updateControls();
    render();
  });
  mirrorSide?.addEventListener("change", render);
  timeline.addEventListener("input", () => {
    elapsed = Number(timeline.value) / 100 * durations[step];
    playing = false;
    updateControls();
    render();
  });
  reduceMotion.addEventListener("change", () => {
    if (reduceMotion.matches) {
      playing = false;
      updateControls();
    }
  });

  function animate(now) {
    if (previousTime !== undefined && playing) {
      elapsed = (elapsed + Math.min(now - previousTime, 50)) % (durations[step] + (!exiting && step === 1 ? 2200 : 1100));
      render();
    }
    previousTime = now;
    requestAnimationFrame(animate);
  }

  updateControls();
  render();
  requestAnimationFrame(animate);
}

setupLesson(document.querySelector("#parkir-paralel-kanan"));
setupLesson(document.querySelector("#keluar-parkir-paralel-kanan"), { exiting: true });
setupLesson(document.querySelector("#parkir-paralel-kiri"), { mirrored: true });
setupLesson(document.querySelector("#keluar-parkir-paralel-kiri"), { exiting: true, mirrored: true });
