function parkingSteps(inside, outside) {
  return [
    ["Maju dan sejajarkan bumper belakang", "Maju sampai bumper belakang sejajar dengan mobil depan. Sisakan jarak samping sekitar 0,5 m."],
    [`Masuk R, setir mentok ${inside}`, `Cek spion dan titik buta. Mundur pelan sampai ujung lampu ${inside} mobil belakang terlihat di spion ${outside}.`],
    ["Luruskan roda, mundur serong", `Sejajarkan spion ${inside} secara diagonal dengan lampu belakang ${outside} mobil depan. Cek jarak sudut depan ${inside} sebelum belok.`],
    [`Putar setir ke ${outside}, lalu rapikan posisi`, "Mundur pelan sampai sejajar. Berhenti, luruskan roda, lalu maju sedikit bila perlu agar ada ruang di depan dan belakang."]
  ];
}

function exitSteps(inside, outside) {
  return [
    ["Beri ruang di depan", "Cek sekitar. Jika perlu, mundur lurus sedikit sambil jaga jarak belakang."],
    [`Cek lajur, lalu maju ke ${outside}`, `Sein ${outside}, cek spion dan titik buta. Saat aman, setir ke ${outside} dan maju pelan.`],
    ["Luruskan roda dan maju serong", `Pastikan sisi ${inside} mobil cukup bebas untuk melewati mobil depan.`],
    [`Balas setir ke ${inside}, lalu lurus`, "Setelah sejajar dengan lajur, luruskan roda dan matikan sein."]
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

function baySteps(slotSide, aisleSide) {
  return [
    [`Sejajarkan spion ${slotSide}`, `Sisakan jarak samping sekitar 0,5 m. Maju sampai spion ${slotSide} sejajar dengan lampu belakang ${aisleSide} mobil di depan slot.`],
    [`Maju, setir mentok ${aisleSide}`, `Cek ruang di depan dan ${aisleSide}. Maju pelan untuk membentuk sudut. Gunakan lampu merah mobil di belakang slot jika terlihat di spion ${slotSide}.`],
    [`Masuk R, setir ke ${slotSide}`, "Cek kedua sisi dan belakang. Mundur pelan sampai sejajar dengan garis slot, lalu luruskan roda dan mundur sampai masuk."]
  ];
}

const baySideGap = 17;
const bayAlignY = 360;
const bayRadius = 100;
const bayTurn = 0.38;
const bayStraightenAt = 0.68;
const bayMouthX = 165;
const bayCarX = 95;
const bayLaneX = bayCarX + bumperOffset + bodyHalfWidth + baySideGap;
const bayLineY = bayAlignY - axleOffset - 20;
const bayNeighborY = bayLineY - 20;

function bayForward(t) {
  const angle = -bayTurn * t;
  return {
    x: bayLaneX + bayRadius * (1 - Math.cos(angle)),
    y: bayAlignY + bayRadius * Math.sin(angle),
    angle
  };
}

const bayTurnEnd = bayForward(1);
const bayAlignedX = bayTurnEnd.x - bayRadius * Math.cos(bayTurnEnd.angle);
const bayCenterY = bayTurnEnd.y + bayRadius * (Math.sin(bayTurnEnd.angle) + 1);
const bayHalfWidth = 45;
const bayRearNeighborY = bayCenterY + 96;

function bayPose(index, t) {
  if (index === 0) return { x: bayLaneX, y: bayAlignY + 92 * (1 - t), angle: 0 };
  if (index === 1) return bayForward(t);
  if (t >= bayStraightenAt) {
    const progress = (t - bayStraightenAt) / (1 - bayStraightenAt);
    return { x: bayAlignedX + (bayCarX - axleOffset - bayAlignedX) * progress, y: bayCenterY, angle: -Math.PI / 2 };
  }
  const angle = bayTurnEnd.angle + (-Math.PI / 2 - bayTurnEnd.angle) * t / bayStraightenAt;
  return {
    x: bayTurnEnd.x + bayRadius * (Math.cos(angle) - Math.cos(bayTurnEnd.angle)),
    y: bayTurnEnd.y + bayRadius * (Math.sin(bayTurnEnd.angle) - Math.sin(angle)),
    angle
  };
}

const bayExitShiftY = -95;
const bayExitRadius = 160;
const bayExitLampX = bayCarX + 55;
const bayExitStartTurnX = bayExitLampX - axleOffset - 20;

function bayExitSteps(turnLeft) {
  const turnSide = turnLeft ? "kiri" : "kanan";
  const outerSide = turnLeft ? "kanan" : "kiri";
  return [
    [`Sejajarkan spion ${turnSide} dengan lampu depan`, "Cek lorong, lalu maju lurus pelan. Gunakan lampu depan mobil di sisi belokan sebagai acuan."],
    [`Belok ${turnSide} pelan`, `Beri sein ${turnSide}. Belok saat lorong dan kedua sisi aman. Awasi sudut belakang ${outerSide}.`],
    ["Luruskan roda di lorong", "Saat mobil sejajar dengan lorong, luruskan roda dan lanjut maju."]
  ];
}

function bayExitPose(index, t, turnLeft) {
  const direction = turnLeft ? 1 : -1;
  const y = bayCenterY + bayExitShiftY;
  const parkedX = bayCarX - axleOffset;
  if (index === 0) {
    return { x: parkedX + (bayExitStartTurnX - parkedX) * t, y, angle: -Math.PI / 2 };
  }
  if (index === 2) {
    return { x: bayExitStartTurnX + bayExitRadius, y: y - direction * (bayExitRadius + 22 * t), angle: turnLeft ? 0 : -Math.PI };
  }
  const sweep = t * Math.PI / 2;
  return {
    x: bayExitStartTurnX + bayExitRadius * Math.sin(sweep),
    y: y - direction * bayExitRadius * (1 - Math.cos(sweep)),
    angle: -Math.PI / 2 + direction * sweep
  };
}

function forwardBaySteps(slotSide) {
  return [
    ["Siapkan ruang belok", `Cek sekitar, beri sein ${slotSide}, dan maju pelan. Beri ruang dari deretan mobil agar moncong dan roda belakang bisa melewati sudut slot.`],
    [`Belok ${slotSide} masuk slot`, `Lihat sudut depan lewat kaca depan. Saat masuk, cek spion ${slotSide} karena roda belakang ${slotSide} memotong ke dalam.`],
    ["Luruskan roda dan maju", "Cek kedua garis slot di spion. Saat bodi sejajar, luruskan roda dan maju pelan. Sisakan jarak dari pembatas depan."]
  ];
}
const forwardBayShiftY = -45;
const forwardBayRadius = 85;
const forwardBayTurnEndX = 220;

function forwardBayPose(index, t) {
  const centerY = bayCenterY + forwardBayShiftY;
  if (index === 0) {
    return { x: forwardBayTurnEndX + forwardBayRadius, y: centerY + forwardBayRadius + 53 * (1 - t), angle: 0 };
  }
  if (index === 2) {
    const endX = bayCarX + axleOffset;
    return { x: forwardBayTurnEndX + (endX - forwardBayTurnEndX) * t, y: centerY, angle: Math.PI / 2 };
  }
  const angle = t * Math.PI / 2;
  return {
    x: forwardBayTurnEndX + forwardBayRadius * Math.cos(angle),
    y: centerY + forwardBayRadius * (1 - Math.sin(angle)),
    angle
  };
}

function forwardBayExitSteps(noseLeft) {
  const noseSide = noseLeft ? "kiri" : "kanan";
  const steeringSide = noseLeft ? "kanan" : "kiri";
  return [
    ["Masuk R, mundur lurus", "Cek lorong di kedua arah, spion, dan titik buta. Mundur pelan."],
    [`Mundur dengan setir ke ${steeringSide}`, `Mulai putar setir saat moncong punya ruang. Awasi sudut depan ${noseSide} saat moncong mengayun ke ${noseSide}.`],
    ["Luruskan roda, lalu maju", "Saat sejajar dengan lorong, berhenti dan luruskan roda. Pindah ke gigi maju dan jalan saat aman."]
  ];
}

const forwardBayExitPause = 0.26;

function forwardBayExitPose(index, t, noseLeft) {
  if (index === 0) return forwardBayPose(2, 1 - t);
  const pose = forwardBayPose(1, index === 1 ? 1 - t : 0);
  if (index === 2) {
    pose.y -= 32 * Math.max(0, (t - forwardBayExitPause) / (1 - forwardBayExitPause));
  }
  if (!noseLeft) return pose;
  const centerY = bayCenterY + forwardBayShiftY;
  return { x: pose.x, y: 2 * centerY - pose.y, angle: Math.PI - pose.angle };
}

const angledTheta = Math.PI / 4;
const angledRadius = 110;
const angledLaneX = 237;
const angledStartY = 425;
const angledDepth = 158;
const angledReflectY = 310;
const angledPitch = 128;
const angledBendX = angledLaneX + angledRadius * (1 - Math.cos(angledTheta));
const angledBendY = angledStartY - angledRadius * Math.sin(angledTheta);
const angledCenterX = angledBendX + (angledDepth + axleOffset) * Math.sin(angledTheta);
const angledCenterY = angledBendY - (angledDepth + axleOffset) * Math.cos(angledTheta);

function angledEntryPose(step, t, rearIn) {
  if (step === 0) {
    return {
      x: angledLaneX,
      y: (rearIn ? 2 * angledReflectY - angledStartY : angledStartY) + (rearIn ? 215 : 82) * (1 - t),
      angle: 0
    };
  }
  const steer = angledTheta * (step === 1 ? t : 1);
  const x = step === 1 ? angledLaneX + angledRadius * (1 - Math.cos(steer))
    : angledBendX + t * angledDepth * Math.sin(steer);
  const y = step === 1 ? angledStartY - angledRadius * Math.sin(steer)
    : angledBendY - t * angledDepth * Math.cos(steer);
  return rearIn
    ? { x, y: 2 * angledReflectY - y, angle: steer }
    : { x, y, angle: -steer };
}

function angledExitPose(step, t, rearIn) {
  if (step < 2) return angledEntryPose(2 - step, 1 - t, rearIn);
  const end = angledEntryPose(1, 0, rearIn);
  const progress = rearIn ? t : Math.max(0, (t - 0.26) / 0.74);
  return { ...end, y: end.y - 45 * progress };
}

const angledLessons = [
  {
    id: "parkir-serong-maju",
    steps: [
      ["Dekati slot dari lorong", "Cek sekitar, ikuti panah lorong, lalu beri sein ke arah slot."],
      ["Arahkan moncong ke slot", "Belok kanan pelan mengikuti kemiringan marka. Awasi sudut depan dan cek sisi kanan."],
      ["Luruskan roda dan maju", "Saat bodi sejajar dengan garis slot, luruskan roda. Maju pelan dan sisakan jarak di depan."]
    ]
  },
  {
    id: "keluar-parkir-serong-maju",
    exit: true,
    steps: [
      ["Masuk R, mundur mengikuti garis slot", "Cek lorong, spion, dan titik buta. Beri jalan pada yang melintas, lalu mundur pelan."],
      ["Mundur sambil putar setir ke kanan", "Belok saat moncong punya ruang. Awasi sudut depan kiri saat mengayun."],
      ["Berhenti, lalu maju searah panah", "Saat sejajar dengan lorong, luruskan roda. Pindah ke gigi maju dan jalan saat aman."]
    ]
  },
  {
    id: "parkir-serong-mundur",
    rearIn: true,
    steps: [
      ["Lewati mulut slot", "Ikuti panah lorong. Beri isyarat dan maju pelan sampai cukup jauh untuk mengarahkan buritan."],
      ["Masuk R, setir ke kanan", "Cek sekitar dan mundur pelan. Arahkan buritan ke slot sambil awasi moncong yang mengayun ke kiri."],
      ["Luruskan roda dan mundur", "Cek kedua garis slot di spion. Saat sejajar, luruskan roda dan mundur pelan sampai masuk."]
    ]
  },
  {
    id: "keluar-parkir-serong-mundur",
    rearIn: true,
    exit: true,
    steps: [
      ["Cek lorong, lalu maju lurus", "Cek spion, titik buta, dan lalu lintas. Beri isyarat sebelum bergerak."],
      ["Belok kanan ke arah lorong", "Saat buritan punya ruang, belok pelan. Awasi sudut belakang kiri."],
      ["Luruskan roda dan ikuti panah", "Sejajarkan mobil dengan lorong, lalu lanjut maju saat aman."]
    ]
  }
];

const correctionSteps = [
  ["Berhenti dan cek ruang", "Kalau bodi masih serong atau terlalu dekat ke satu sisi, cek lorong dan kedua spion."],
  ["Mundur sedikit", "Masuk R. Mundur pelan untuk membuka ruang, lalu berhenti sebelum pindah ke gigi maju."],
  ["Masuk lagi dan luruskan roda", "Maju sambil rapikan sudut. Saat sejajar dengan kedua garis, luruskan roda dan maju ke tengah slot."]
];

function correctionPose(step, t) {
  if (step === 0) return forwardBayPose(1, 0.87);
  if (step === 1) return forwardBayPose(1, 0.87 - 0.25 * t);
  const straighten = 0.55;
  if (t < straighten) return forwardBayPose(1, 0.62 + 0.38 * t / straighten);
  return forwardBayPose(2, (t - straighten) / (1 - straighten));
}

const narrowTurn = 0.56;
const narrowWideRadius = 145;
const narrowStraightenAt = 0.63;

function narrowPose(step, t) {
  if (step === 2) {
    return t < narrowStraightenAt
      ? forwardBayPose(1, t / narrowStraightenAt)
      : forwardBayPose(2, (t - narrowStraightenAt) / (1 - narrowStraightenAt));
  }
  const start = forwardBayPose(1, 0);
  const angle = narrowTurn * (step === 0 ? t : 1 - t);
  return {
    x: start.x - narrowWideRadius * (1 - Math.cos(angle)),
    y: start.y - narrowWideRadius * Math.sin(angle),
    angle
  };
}

const blindStop = 0.28;

function blindExitPose(step, t) {
  if (step === 0) return forwardBayExitPose(0, t * blindStop, false);
  if (step === 1) return forwardBayExitPose(0, blindStop, false);
  if (step === 2) {
    return t < 0.36
      ? forwardBayExitPose(0, blindStop + (1 - blindStop) * t / 0.36, false)
      : forwardBayExitPose(1, (t - 0.36) / 0.64, false);
  }
  return forwardBayExitPose(2, t, false);
}

function garagePose(step, t) {
  const from = [520, 405, 195];
  const to = [405, 195, 160];
  return { x: 260, y: from[step] + (to[step] - from[step]) * t + axleOffset, angle: 0 };
}

function slopePose(step, t) {
  const y = step === 0 ? 380 - 95 * t : step === 3 ? 285 - 80 * Math.max(0, (t - 0.26) / 0.74) : 285;
  return { x: 173, y: y + axleOffset, angle: 0 };
}

function slopeSteps(choice) {
  const uphillWithCurb = choice === "up-curb";
  const withCurb = choice.endsWith("-curb");
  const wheels = uphillWithCurb ? "ke kanan, menjauh dari trotoar"
    : withCurb ? "ke kiri, mengarah ke trotoar" : "ke kiri, mengarah ke tepi jalan";
  return [
    ["Berhenti di tepi kiri", "Pilih tempat yang boleh dipakai parkir. Beri isyarat, lalu tahan mobil dengan rem kaki."],
    ["Atur arah roda depan", `Arahkan roda ${wheels}.`],
    ["Amankan mobil dengan rem parkir", "Sambil menahan rem kaki, aktifkan rem parkir. Matic: pilih P. Manual: pilih gigi sesuai petunjuk mobil."],
    ["Siap berangkat lagi", "Cek lalu lintas dan beri isyarat. Luruskan roda. Lepas rem parkir saat mobil siap bergerak dan terkendali."]
  ];
}

const practiceLessons = {
  blind: {
    id: "keluar-parkir-pandangan-tertutup",
    pose: blindExitPose,
    durations: [3000, 4300, 5900, 3100],
    steps: [
      ["Mundur sedikit, lalu berhenti", "Mobil besar di samping menutup pandangan. Cek spion dan titik buta, lalu mundur perlahan sebatas yang aman."],
      ["Berhenti dan beri jalan", "Motor melintas. Tahan mobil dan cek kedua arah lorong sebelum bergerak lagi."],
      ["Lanjut mundur saat lorong aman", "Mundur lurus sampai moncong punya ruang. Putar setir sambil awasi sudut depan yang mengayun."],
      ["Luruskan roda, lalu maju", "Saat sejajar dengan lorong, berhenti, pilih gigi maju, dan jalan saat aman."]
    ]
  },
  narrow: {
    id: "parkir-lorong-sempit",
    pose: narrowPose,
    durations: [3300, 3300, 5600],
    steps: [
      ["Berhenti saat sudut belum pas", "Maju pelan. Jika mobil belum bisa masuk dengan jarak yang cukup, berhenti sebelum menyentuh pembatas."],
      ["Mundur untuk ambil sudut baru", "Cek belakang. Mundur pelan sambil membuka ruang untuk belokan yang lebih rapat."],
      ["Belok lebih rapat, lalu luruskan", "Maju pelan sambil cek sudut depan dan sisi dalam. Luruskan roda saat bodi sejajar dengan garis slot."]
    ]
  },
  garage: {
    id: "masuk-garasi-sempit",
    pose: garagePose,
    durations: [3500, 4300, 3700],
    steps: [
      ["Sejajarkan mobil dengan bukaan", "Atur posisi sebelum pilar. Luruskan roda dan cek jarak kiri serta kanan."],
      ["Lewati pilar pelan", "Cek kedua spion dan sudut depan. Pertahankan arah lurus sampai bagian belakang melewati pilar."],
      ["Sisakan jarak di depan", "Maju pelan, lalu berhenti sebelum pembatas. Cek posisi sebelum membuka pintu."]
    ]
  },
  slope: {
    id: "parkir-tanjakan-turunan",
    pose: slopePose,
    durations: [3200, 2600, 2500, 3600]
  }
};

function setupLesson(section, { exiting = false, mirrored = false, bay = false, forwardBay = false, forwardBayExit = false, angled = null, correcting = false, practice = null } = {}) {
  const inside = mirrored ? "kiri" : "kanan";
  const outside = mirrored ? "kanan" : "kiri";
  const slopeChoice = section.querySelector("[data-slope-choice]");
  const turnChoice = section.querySelector("[data-exit-turn]");
  const turnLeft = () => turnChoice.value === "left";
  const directionSteps = forwardBayExit ? forwardBayExitSteps : bayExitSteps;
  const directionPose = forwardBayExit ? forwardBayExitPose : bayExitPose;
  const stepsForLesson = () => slopeChoice ? slopeSteps(slopeChoice.value) : practice ? practice.steps : angled ? angled.steps : correcting ? correctionSteps : turnChoice ? directionSteps(turnLeft()) : forwardBay ? forwardBaySteps(outside) : bay ? baySteps(outside, inside) : exiting ? exitSteps(inside, outside) : parkingSteps(inside, outside);
  let steps = stepsForLesson();
  const angledPose = angled?.exit ? angledExitPose : angledEntryPose;
  const pose = practice ? practice.pose : angled ? (step, t) => angledPose(step, t, angled.rearIn) : correcting ? correctionPose : turnChoice ? (step, t) => directionPose(step, t, turnLeft()) : forwardBay ? forwardBayPose : bay ? bayPose : exiting ? exitPose : parkingPose;
  const durations = practice ? practice.durations : angled ? [4200, 4300, 4200] : correcting ? [1800, 3400, 5300] : turnChoice ? (forwardBayExit ? [3500, 4800, 3100] : [4200, 4200, 2200]) : forwardBay ? [2700, 4800, 3500] : bay ? [3100, 3400, 6500] : exiting ? [2400, 3900, 3500, 4400] : [4800, 4100, 3900, 6200];
  const canvas = section.querySelector("[data-diagram]");
  const ctx = canvas.getContext("2d");
  const play = section.querySelector("[data-play]");
  const replay = section.querySelector("[data-replay]");
  const timeline = section.querySelector("[data-timeline]");
  const buttons = section.querySelector("[data-steps]");
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const lime = "#dcf477";
  let step = 0;
  let elapsed = 0;
  let playing = !reduceMotion.matches;
  let previousTime;

  const viewer = canvas.closest(".viewer");
  const choice = slopeChoice || turnChoice;
  if (choice) canvas.before(choice.closest(".turn-choice"));

  const stepControls = document.createElement("div");
  stepControls.className = "step-controls";
  stepControls.innerHTML = `
    <button type="button" data-prev-step aria-label="Langkah sebelumnya">← <span>Sebelumnya</span></button>
    <span class="step-progress" aria-live="polite"></span>
    <button type="button" data-next-step aria-label="Langkah berikutnya"><span>Berikutnya</span> →</button>
  `;
  const previousStep = stepControls.querySelector("[data-prev-step]");
  const nextStep = stepControls.querySelector("[data-next-step]");
  const stepProgress = stepControls.querySelector(".step-progress");
  const summary = document.createElement("p");
  summary.className = "active-instruction";
  viewer.append(stepControls, summary);

  function selectStep(index) {
    step = index;
    elapsed = 0;
    updateControls();
    render();
  }

  previousStep.addEventListener("click", () => selectStep(step - 1));
  nextStep.addEventListener("click", () => selectStep(step + 1));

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

  function drawTrail() {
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
  }

  function drawPracticeCar(progress, wheel = 0) {
    const car = pose(step, progress);
    const sine = Math.sin(car.angle);
    const cosine = Math.cos(car.angle);
    const x = car.x - axleOffset * sine;
    const y = car.y - axleOffset * cosine;
    drawCar(x, y, car.angle, true, wheel);
    return { x, y, sine, cosine };
  }

  function drawBlindExit(progress) {
    drawBayScene(forwardBayShiftY);
    const vanY = bayRearNeighborY + forwardBayShiftY;
    ctx.save();
    ctx.translate(bayCarX, vanY);
    ctx.scale(1.12, 1.19);
    drawCar(0, 0, -Math.PI / 2);
    ctx.restore();
    label("Mobil besar", 30, vanY + 52);
    drawTrail();
    const wheelsTurning = step === 2 && progress >= 0.36;
    const car = drawPracticeCar(progress, wheelsTurning ? -Math.atan((axleOffset + 34) / forwardBayRadius) : 0);
    if (step < 2) {
      ctx.fillStyle = "#ffcf8528";
      ctx.beginPath();
      ctx.moveTo(car.x + 20, car.y);
      ctx.lineTo(236, vanY);
      ctx.lineTo(320, 580);
      ctx.closePath();
      ctx.fill();
    }
    if (step < 2) {
      const y = step === 0 ? 650 - 75 * progress : 575 - 492 * progress;
      box(249, y - 14, 10, 29, 5, "#e9b272");
      box(251, y - 12, 6, 4, 2, "#fff7ca");
      ctx.beginPath();
      ctx.arc(254, y, 5, 0, Math.PI * 2);
      ctx.fillStyle = "#633f2e";
      ctx.fill();
      if (step === 1) label("Motor melintas", 268, Math.max(95, y + 4), "#ffcf85");
    }
    label(step === 1 ? "Berhenti · beri jalan" : steps[step][0], 174, 45, "#ffcf85", 16);
  }

  function drawNarrow(progress) {
    drawBayScene(forwardBayShiftY);
    ctx.fillStyle = "#354f44";
    ctx.fillRect(360, 0, canvas.width - 360, canvas.height);
    line(360, 0, 360, canvas.height, "#a6bcb0");
    label("Batas lorong", 371, 119);
    drawTrail();
    const radius = step === 2 ? forwardBayRadius : narrowWideRadius;
    const wheel = step === 2 && progress >= narrowStraightenAt ? 0 : -Math.atan((axleOffset + 34) / radius);
    drawPracticeCar(progress, wheel);
    label(steps[step][0], 26, 45, "#ffcf85", 16);
    if (step < 2) marker(bayMouthX, bayCenterY + forwardBayShiftY - bayHalfWidth);
  }

  function drawGarage(progress) {
    ctx.fillStyle = "#354f44";
    ctx.fillRect(169, 63, 182, 213);
    line(169, 63, 351, 63, "#a6bcb0");
    line(169, 63, 169, 276, "#a6bcb0");
    line(351, 63, 351, 276, "#a6bcb0");
    box(169, 258, 35, 36, 3, "#b2beb7");
    box(316, 258, 35, 36, 3, "#b2beb7");
    line(260, 85, 260, 557, "#819b8c", [6, 7]);
    label("Pilar", 125, 280);
    label("Pilar", 360, 280);
    label(steps[step][0], 24, 43, "#ffcf85", 16);
    drawTrail();
    const car = drawPracticeCar(progress);
    if (step === 1) {
      marker(car.x - 32, car.y - 20);
      marker(car.x + 32, car.y - 20);
    }
    if (step === 2 && progress > 0.9) line(260, 63, 260, car.y - bumperOffset, "#ffcf85");
  }

  function drawSlope(progress) {
    const setting = slopeChoice.value;
    const curb = setting.endsWith("-curb");
    const uphill = setting.startsWith("up");
    const direction = setting === "up-curb" ? 1 : -1;
    ctx.fillStyle = "#354f44";
    ctx.fillRect(0, 0, 125, canvas.height);
    line(125, 0, 125, canvas.height, curb ? "#c8d3c9" : "#9ab5a1", curb ? [] : [6, 7]);
    label(curb ? "Trotoar" : "Tepi jalan", 32, 112);
    label(uphill ? "↓  Arah menurun" : "↑  Arah menurun", 328, 165, "#ceded1");
    line(306, 0, 306, canvas.height, "#819b8c", [10, 9]);
    drawTrail();
    const wheel = step === 1 ? direction * 0.63 * progress : step === 2 ? direction * 0.63
      : step === 3 ? direction * 0.63 * Math.max(0, 1 - progress / 0.26) : 0;
    const car = drawPracticeCar(progress, wheel);
    label(steps[step][0], 28, 45, "#ffcf85", 16);
    if (step === 1) {
      ctx.save();
      ctx.translate(car.x, car.y - 38);
      ctx.rotate(wheel);
      line(0, 2, 0, -34, "#ffcf85");
      line(0, -34, -6, -25, "#ffcf85");
      line(0, -34, 6, -25, "#ffcf85");
      ctx.restore();
    }
    if (step === 2) {
      ctx.save();
      ctx.globalAlpha = 0.55 + 0.45 * Math.sin(Math.PI * progress);
      label("Rem parkir aktif", 249, car.y + 5, "#ffcf85");
      ctx.restore();
    }
  }

  function drawAngled(progress) {
    const rearIn = Boolean(angled.rearIn);
    const slotY = rearIn ? 2 * angledReflectY - angledCenterY : angledCenterY;
    const angle = rearIn ? angledTheta : -angledTheta;
    const slope = rearIn ? 1 : -1;
    ctx.fillStyle = "#354f44";
    ctx.fillRect(308, 0, canvas.width - 308, canvas.height);
    line(308, 0, 308, canvas.height, "#8ba494", [6, 6]);
    for (const offset of [-angledPitch, 0, angledPitch]) {
      const y = slotY + offset;
      ctx.save();
      ctx.translate(angledCenterX, y);
      ctx.rotate(slope * angledTheta);
      ctx.strokeStyle = offset === 0 ? "#c8dbba" : "#819b8c";
      ctx.lineWidth = 2;
      ctx.strokeRect(-80, -43, 160, 86);
      ctx.restore();
      if (offset !== 0) drawCar(angledCenterX, y, angle);
    }
    label("↑  Lorong satu arah", 29, 44);
    label(steps[step][0], 29, 78, "#ffcf85", 16);
    line(115, 370, 115, 275, "#a6bcb0");
    line(115, 275, 106, 289, "#a6bcb0");
    line(115, 275, 124, 289, "#a6bcb0");
    drawTrail();
    const current = pose(step, progress);
    const x = current.x - axleOffset * Math.sin(current.angle);
    const y = current.y - axleOffset * Math.cos(current.angle);
    const steering = Math.atan((axleOffset + 34) / angledRadius);
    drawCar(x, y, current.angle, true, step === 1 ? steering : 0);
    if (step === 1 && progress > 0.15) {
      const front = !angled.exit || !rearIn;
      const side = (rearIn && !angled.exit) || angled.exit ? -bodyHalfWidth : bodyHalfWidth;
      const end = front ? -bumperOffset : bumperOffset;
      marker(x + side * Math.cos(current.angle) + end * Math.sin(current.angle),
        y - side * Math.sin(current.angle) + end * Math.cos(current.angle));
    }
  }

  function drawCorrection(progress) {
    drawBayScene(forwardBayShiftY);
    drawTrail();
    const current = pose(step, progress);
    const x = current.x - axleOffset * Math.sin(current.angle);
    const y = current.y - axleOffset * Math.cos(current.angle);
    const steering = Math.atan((axleOffset + 34) / forwardBayRadius);
    drawCar(x, y, current.angle, true, step === 1 || step === 2 && progress < 0.55 ? -steering : 0);
    label(steps[step][0], 485, 48, "#ffcf85", 16);
    const center = bayCenterY + forwardBayShiftY;
    ctx.save();
    if (step === 0) ctx.globalAlpha = 0.55 + 0.45 * Math.sin(Math.PI * progress);
    for (const y of [center - bayHalfWidth, center + bayHalfWidth]) {
      line(26, y, bayMouthX, y, "#ffcf85");
    }
    ctx.restore();
  }

  function drawBayScene(offsetY = 0) {
    const top = bayCenterY + offsetY - bayHalfWidth;
    const bottom = top + 2 * bayHalfWidth;
    ctx.fillStyle = "#354f44";
    ctx.fillRect(26, 0, bayMouthX - 26, canvas.height);
    ctx.lineWidth = 2;
    line(26, 0, 26, canvas.height, "#8ba494");
    for (const y of [top - 102, top, bottom, bottom + 102]) {
      line(26, y, bayMouthX, y, "#b4c7ba");
    }
    line(bayMouthX, top, bayMouthX, bottom, "#809784", [5, 6]);
    drawCar(bayCarX, bayNeighborY + offsetY, -Math.PI / 2);
    drawCar(bayCarX, bayRearNeighborY + offsetY, -Math.PI / 2);
  }

  function drawBayExit(progress) {
    drawBayScene(bayExitShiftY);
    drawTrail();
    const current = pose(step, progress);
    const sine = Math.sin(current.angle);
    const cosine = Math.cos(current.angle);
    const x = current.x - axleOffset * sine;
    const y = current.y - axleOffset * cosine;
    const steering = Math.atan((axleOffset + 34) / bayExitRadius);
    drawCar(x, y, current.angle, true, step === 1 ? (turnLeft() ? -steering : steering) : 0);
    label(steps[step][0], 179, 48, "#ffcf85", 16);

    if (step === 0 && progress >= 0.98) {
      const left = turnLeft();
      const mirror = mirrorPosition(x, y, current.angle, left ? -1 : 1);
      const lampY = bayExitShiftY + (left ? bayNeighborY + 20 : bayRearNeighborY - 20);
      line(mirror.x, mirror.y, bayExitLampX, lampY, "#ffcf85", [6, 5]);
      marker(mirror.x, mirror.y);
      marker(bayExitLampX, lampY);
      label("Lampu depan", bayExitLampX + 16, lampY + 5, "#ffcf85");
    }
    if (step === 1) {
      const outerSide = turnLeft() ? bodyHalfWidth : -bodyHalfWidth;
      marker(x + outerSide * cosine + bumperOffset * sine, y - outerSide * sine + bumperOffset * cosine);
      label(turnLeft() ? "Awasi belakang kanan" : "Awasi belakang kiri", 179, 75, "#ffcf85");
    }
  }

  function drawForwardBayExit(progress) {
    drawBayScene(forwardBayShiftY);
    drawTrail();
    const current = pose(step, progress);
    const sine = Math.sin(current.angle);
    const cosine = Math.cos(current.angle);
    const x = current.x - axleOffset * sine;
    const y = current.y - axleOffset * cosine;
    const noseLeft = turnLeft();
    const steering = Math.atan((axleOffset + 34) / forwardBayRadius);
    drawCar(x, y, current.angle, true, step === 1 ? (noseLeft ? steering : -steering) : 0);
    const phase = step === 2 && progress < forwardBayExitPause ? "Berhenti dan luruskan roda" : steps[step][0];
    label(phase, 179, 48, "#ffcf85", 16);
    if (step === 1) {
      const side = noseLeft ? -bodyHalfWidth : bodyHalfWidth;
      marker(x + side * cosine - bumperOffset * sine, y - side * sine - bumperOffset * cosine);
      label(noseLeft ? "Awasi depan kiri" : "Awasi depan kanan", 179, 75, "#ffcf85");
    }
  }

  function drawForwardBay(progress) {
    drawBayScene(forwardBayShiftY);
    drawTrail();
    const current = pose(step, progress);
    const sine = Math.sin(current.angle);
    const cosine = Math.cos(current.angle);
    const x = current.x - axleOffset * sine;
    const y = current.y - axleOffset * cosine;
    const steering = Math.atan((axleOffset + 34) / forwardBayRadius);
    drawCar(x, y, current.angle, true, step === 1 ? -steering : 0);
    const labelX = mirrored ? 485 : 35;
    label(steps[step][0], labelX, 48, "#ffcf85", 16);

    const centerY = bayCenterY + forwardBayShiftY;
    if (step === 0) {
      const from = bayCarX + bumperOffset;
      const to = x - bodyHalfWidth;
      const measureY = bayRearNeighborY + forwardBayShiftY;
      line(from, measureY, to, measureY, "#ffcf85");
      line(from, measureY - 5, from, measureY + 5, "#ffcf85");
      line(to, measureY - 5, to, measureY + 5, "#ffcf85");
      label("±3,4 m", (from + to) / 2 - 23, measureY - 10, "#ffcf85");
    }
    if (step < 2) {
      marker(bayMouthX, centerY + bayHalfWidth);
      if (step === 1) {
        const mirror = mirrorPosition(x, y, current.angle, -1);
        marker(mirror.x, mirror.y);
        label(`Cek spion ${outside}`, labelX, 75, "#ffcf85");
      }
    } else {
      for (const lineY of [centerY - bayHalfWidth, centerY + bayHalfWidth]) {
        line(26, lineY, bayMouthX, lineY, "#ffcf85");
      }
      if (progress >= 0.98) {
        line(26, centerY, x - bumperOffset, centerY, "#ffcf85");
      }
    }
  }

  function drawBay(progress) {
    drawBayScene();
    if (step < 2) label("Slot kosong", 46, bayCenterY + 5);
    label("↑  Arah maju awal", 205, 38);
    drawTrail();

    const current = pose(step, progress);
    const x = current.x - axleOffset * Math.sin(current.angle);
    const y = current.y - axleOffset * Math.cos(current.angle);
    const steering = Math.atan((axleOffset + 34) / bayRadius);
    const wheel = step === 1 ? steering : step === 2 && progress < bayStraightenAt ? -steering : 0;
    drawCar(x, y, current.angle, true, wheel);
    const phase = step === 0 ? "Maju lurus" : step === 1 ? `Maju belok ${inside}`
      : progress < bayStraightenAt ? `Mundur belok ${outside}` : "Luruskan roda dan mundur";
    label(phase, 205, 74, "#ffcf85", 16);

    if (step < 2) {
      const target = step === 0
        ? { x: bayCarX - 54, y: bayLineY }
        : { x: bayCarX - 54, y: bayRearNeighborY - 20 };
      if (progress >= 0.98) {
        const mirror = mirrorPosition(x, y, current.angle, -1);
        line(mirror.x, mirror.y, target.x, target.y, "#ffcf85", [6, 5]);
        marker(mirror.x, mirror.y);
        if (step === 0) {
          const from = bayCarX + bumperOffset;
          const to = bayLaneX - bodyHalfWidth;
          const middle = (from + to) / 2;
          line(from, bayNeighborY, to, bayNeighborY, "#ffcf85");
          line(from, bayNeighborY - 4, from, bayNeighborY + 4, "#ffcf85");
          line(to, bayNeighborY - 4, to, bayNeighborY + 4, "#ffcf85");
          line(middle, bayNeighborY, middle, bayNeighborY - 33, "#ffcf85", [4, 5]);
          label("±0,5 m", middle - 22, bayNeighborY - 39, "#ffcf85");
        }
      }
      marker(target.x, target.y);
      if (step === 0) label(`Lampu belakang ${inside}`, 32, target.y + 21, "#ffcf85", 13);
      else label("Lampu belakang", target.x + 6, target.y - 17, "#ffcf85", 13);
    }
  }

  function draw(progress) {
    ctx.setTransform(mirrored ? -1 : 1, 0, 0, 1, mirrored ? canvas.width : 0, 0);
    ctx.fillStyle = "#2c453c";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (practice) {
      const drawScenario = {
        blind: drawBlindExit,
        narrow: drawNarrow,
        garage: drawGarage,
        slope: drawSlope
      }[practice.scene];
      drawScenario(progress);
      return;
    }
    if (angled) {
      drawAngled(progress);
      return;
    }
    if (correcting) {
      drawCorrection(progress);
      return;
    }
    if (forwardBayExit) {
      drawForwardBayExit(progress);
      return;
    }
    if (turnChoice) {
      drawBayExit(progress);
      return;
    }
    if (forwardBay) {
      drawForwardBay(progress);
      return;
    }
    if (bay) {
      drawBay(progress);
      return;
    }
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
    drawTrail();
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
      const mirror = mirrorPosition(x, y, current.angle, rearReference ? -1 : 1);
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

  function renderSteps() {
    buttons.replaceChildren();
    steps.forEach(([title, copy], index) => {
      const item = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.className = "step";
      button.innerHTML = `<span class="step-number">${index + 1}</span><span><span class="step-title">${title}</span><span class="step-copy">${copy}</span></span>`;
      button.addEventListener("click", () => selectStep(index));
      item.append(button);
      buttons.append(item);
    });
  }

  choice?.addEventListener("change", () => {
    steps = stepsForLesson();
    elapsed = 0;
    renderSteps();
    updateControls();
    render();
  });

  function updateControls() {
    play.textContent = playing ? "Jeda" : "Putar";
    previousStep.disabled = step === 0;
    nextStep.disabled = step === steps.length - 1;
    stepProgress.textContent = `Langkah ${step + 1} dari ${steps.length}`;
    summary.textContent = `${steps[step][0]}. ${steps[step][1]}`;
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
    if (previousTime !== undefined && playing && !section.hidden) {
      elapsed = (elapsed + Math.min(now - previousTime, 50)) % (durations[step] + (!exiting && step === 1 ? 2200 : 1100));
      render();
    }
    previousTime = now;
    requestAnimationFrame(animate);
  }

  renderSteps();
  updateControls();
  render();
  requestAnimationFrame(animate);
}

setupLesson(document.querySelector("#parkir-paralel-kanan"));
setupLesson(document.querySelector("#keluar-parkir-paralel-kanan"), { exiting: true });
setupLesson(document.querySelector("#parkir-paralel-kiri"), { mirrored: true });
setupLesson(document.querySelector("#keluar-parkir-paralel-kiri"), { exiting: true, mirrored: true });
setupLesson(document.querySelector("#parkir-mundur-kiri"), { bay: true });
setupLesson(document.querySelector("#parkir-mundur-kanan"), { bay: true, mirrored: true });
setupLesson(document.querySelector("#keluar-parkir-mundur"));
setupLesson(document.querySelector("#parkir-maju-kanan"), { forwardBay: true, mirrored: true });
setupLesson(document.querySelector("#parkir-maju-kiri"), { forwardBay: true });
setupLesson(document.querySelector("#keluar-parkir-maju"), { forwardBayExit: true });

for (const angled of angledLessons) {
  setupLesson(document.getElementById(angled.id), { angled });
}
setupLesson(document.querySelector("#koreksi-posisi-parkir"), { correcting: true, mirrored: true });

for (const [scene, practice] of Object.entries(practiceLessons)) {
  setupLesson(document.getElementById(practice.id), { practice: { ...practice, scene } });
}

const lessonSections = Array.from(document.querySelectorAll(".lesson"));
const lessonLinks = Array.from(document.querySelectorAll(".lesson-nav a"));
const lessonPicker = document.querySelector("#lesson-picker");

for (const group of document.querySelectorAll(".nav-group")) {
  const options = document.createElement("optgroup");
  options.label = group.querySelector("h2").textContent;
  for (const link of group.querySelectorAll("a")) {
    const title = document.querySelector(`${link.hash} .lesson-heading h2`);
    options.append(new Option(title.textContent, link.hash));
  }
  lessonPicker.append(options);
}

function showLesson() {
  const current = lessonSections.find(section => `#${section.id}` === location.hash) || lessonSections[0];
  for (const section of lessonSections) section.hidden = section !== current;
  for (const link of lessonLinks) {
    if (link.hash === `#${current.id}`) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
  lessonPicker.value = `#${current.id}`;
}

function navigateLesson(hash) {
  if (location.hash !== hash) history.pushState(null, "", hash);
  showLesson();
  window.scrollTo(0, 0);
}

for (const link of lessonLinks) {
  link.addEventListener("click", event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigateLesson(link.hash);
    document.querySelector(`${link.hash} .lesson-heading h2`).focus({ preventScroll: true });
  });
}
for (const heading of document.querySelectorAll(".lesson-heading h2")) heading.tabIndex = -1;
lessonPicker.addEventListener("change", () => navigateLesson(lessonPicker.value));
window.addEventListener("popstate", showLesson);
window.addEventListener("hashchange", showLesson);
showLesson();
if (location.hash) {
  window.addEventListener("load", () => requestAnimationFrame(() => window.scrollTo(0, 0)), { once: true });
}
