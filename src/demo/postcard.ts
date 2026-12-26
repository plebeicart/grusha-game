export const crystal =
  '<svg class="crystal" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M11 1h2v3l3-2 1 2-4 3v3l3-2 1-4 2 1-1 3 3-2 1 2-3 2 3 1-1 2-5-2-2 1 2 1 5-2 1 2-3 1 3 2-1 2-3-2 1 3-2 1-1-4-3-2v3l4 3-1 2-3-2v3h-2v-3l-3 2-1-2 4-3v-3l-3 2-1 4-2-1 1-3-3 2-1-2 3-2-3-1 1-2 5 2 2-1-2-1-5 2-1-2 3-1-3-2 1-2 3 2-1-3 2-1 1 4 3 2V7L7 4l1-2 3 2Z"/></svg>';

function paintGlade(canvas: HTMLCanvasElement) {
  const c = canvas.getContext("2d")!;
  const { width, height } = canvas;
  const sky = c.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, "#09102f");
  sky.addColorStop(0.7, "#32375f");
  sky.addColorStop(1, "#765968");
  c.fillStyle = sky;
  c.fillRect(0, 0, width, height);
  const moonX = Math.floor(width * 0.79);
  const moonY = Math.floor(height * 0.16);
  const moon = c.createRadialGradient(moonX, moonY, 5, moonX, moonY, 32);
  moon.addColorStop(0, "#fff4c4a0");
  moon.addColorStop(1, "#fff4c400");
  c.fillStyle = moon;
  c.fillRect(moonX - 32, moonY - 32, 64, 64);
  for (let y = -9; y <= 9; y++) {
    const radius = Math.floor(Math.sqrt(100 - y * y));
    c.fillStyle = y < 5 ? "#ffedc3" : "#dfc9aa";
    c.fillRect(moonX - radius, moonY + y, radius * 2 + 1, 1);
  }
  for (let i = 0; i < 95; i++) {
    const x = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
    const y = Math.abs(Math.sin(i * 78.233) * 43758.5453) % 1;
    c.fillStyle = i % 7 === 0 ? "#fff0cb" : "#a8bee399";
    c.fillRect(
      Math.floor(x * width),
      Math.floor(y * height * 0.68),
      i % 7 === 0 ? 2 : 1,
      1,
    );
  }
  function pine(x: number, ground: number, h: number, near: boolean) {
    for (let y = 0; y < h; y++) {
      const tier = (y / h) * 3;
      const half = Math.floor(
        (tier % 1) * (h / 7) + Math.floor(tier) * (h / 13),
      );
      c.fillStyle = near ? "#152a42" : "#344666";
      c.fillRect(x - half, ground - h + y, 2 * half + 1, 1);
      if (near && half > 0) {
        c.fillStyle = tier % 1 < 0.6 ? "#789aa9" : "#405d73";
        c.fillRect(x - half, ground - h + y, Math.ceil(half / 2), 1);
      }
    }
  }
  const horizon = Math.floor(height * 0.76);
  for (let x = 1; x < width; x += 8)
    pine(
      x,
      horizon + Math.round(7 * Math.sin(x / 29)),
      19 + ((x * 7) % 25),
      false,
    );
  for (let x = 0; x < width; x++) {
    const hill = horizon + Math.round(14 * Math.sin((x + 5) / 98));
    c.fillStyle = "#8197ae";
    c.fillRect(x, hill, 1, height - hill);
    const front = height - 19 - Math.round(8 * Math.cos(x / 32));
    c.fillStyle = "#b5c8d7";
    c.fillRect(x, front, 1, height - front);
  }
  for (const [x, ground, h] of [
    [7, 17, 54],
    [28, 18, 40],
    [45, 28, 27],
    [width - 1, 17, 59],
    [width - 23, 23, 37],
  ])
    pine(x, height - ground, h, true);
}

const spiralTime = 3100;
const flakeStart = 520;
const fusion = flakeStart + spiralTime;

function spiral(angle: number, tail = 0): Keyframe[] {
  return Array.from({ length: 63 }, (_, frame) => {
    const t = frame / 62;
    const age = Math.max(0, t - tail);
    const radius = 1.48 * (1 - age ** 1.45);
    const phi = angle + (age * 0.66 + age ** 2 * 1.24) * Math.PI * 2;
    const x = Math.cos(phi) * radius;
    const y = Math.sin(phi) * radius * 0.75;
    const light = Math.min(1, age * 10, (1 - t) * 13);
    return {
      opacity: tail ? light * (0.44 - tail * 2.4) : light,
      transform: `translate(calc(var(--orbit) * ${x}), calc(var(--orbit) * ${y})) rotate(${phi * 36}deg) scale(${tail ? 0.8 - tail * 3 : 0.64 + 0.36 * Math.sin(age * Math.PI)})`,
    };
  });
}

function snowfall() {
  return Array.from({ length: 54 }, (_, i) => {
    const x = (i * 43.71) % 100;
    const size = i % 8 === 0 ? 3 : 2;
    const duration = 7 + (i % 13) * 0.6;
    return `<span style="left:${x}%;--pixel:${size}px;--fall:${duration}s;--phase:-${(i * 3.13) % duration}s"></span>`;
  }).join("");
}

export function openPostcard(view: HTMLElement, motionOff: boolean) {
  view.innerHTML = `<section class="postcard-scene" aria-labelledby="glade-title">
    <h2 id="glade-title">Поляна первого снега</h2>
    <div class="glade">
      <canvas width="320" height="164" aria-hidden="true"></canvas>
      <div class="postcard-snow" aria-hidden="true">${snowfall()}</div>
      <div class="postcard-magic" aria-hidden="true">
        ${Array.from({ length: 3 }, () => `<div class="spiral-arm">${Array.from({ length: 12 }, () => '<span class="flake-trail"></span>').join("")}<span class="flying-flake">${crystal}</span></div>`).join("")}
        <span class="fusion-flash"></span>
        <div class="snowburst">${Array.from({ length: 46 }, () => "<span></span>").join("")}</div>
        <div class="envelope"><span class="envelope-paper"></span><span class="envelope-pocket"></span><span class="envelope-flap"><span class="envelope-seal">${crystal}</span></span></div>
      </div>
      <article class="new-year-letter" aria-labelledby="letter-title" hidden>
        <span aria-hidden="true">❄</span>
        <h3 id="letter-title" tabindex="-1">С Новым годом, любимая!</h3>
        <div class="letter-body" role="region" aria-label="Текст письма" tabindex="0">
          <p>Оглядываясь назад, я понимаю, каким особенным стал для нас этот год. Все главные события, которые в нем произошли, сделали нас еще ближе и показали, как много мы значим друг для друга. Каждая наша победа, каждый прожитый вместе момент только укрепили то, что между нами есть.</p>
          <p>Спасибо тебе за то, что была рядом в самые важные минуты, за твою теплоту, веру и улыбку, которая делает любой день лучше. Рядом с тобой даже обычные будни превращаются в историю, которую хочется беречь.</p>
          <p>Пусть в новом году нас ждет еще больше счастливых перемен, смелых планов и поводов для гордости. Я очень люблю тебя и рад встречать этот год именно с тобой!</p>
        </div>
      </article>
    </div>
    <div class="postcard-controls">
      <button data-id="home">В главное меню</button>
      <button class="skip-postcard">Сразу к открытке</button>
    </div>
  </section>`;
  const scene = view.querySelector<HTMLElement>(".glade")!;
  const canvas = scene.querySelector("canvas")!;
  const resize = new ResizeObserver(() => {
    const width = Math.max(140, Math.round(scene.clientWidth / 3));
    const height = Math.round((scene.clientHeight * width) / scene.clientWidth);
    canvas.width = width;
    canvas.height = height;
    paintGlade(canvas);
  });
  resize.observe(scene);
  const magic = scene.querySelector<HTMLElement>(".postcard-magic")!;
  const letter = scene.querySelector<HTMLElement>("article")!;
  const skip = view.querySelector<HTMLButtonElement>(".skip-postcard")!;
  const media = matchMedia("(prefers-reduced-motion: reduce)");
  const animations: Animation[] = [];
  let active = true;
  function reveal(focus: boolean, fade = false) {
    if (!active || !letter.hidden) return;
    if (document.activeElement === skip) focus = true;
    animations.forEach((animation) => animation.cancel());
    magic.hidden = true;
    skip.hidden = true;
    letter.hidden = false;
    if (fade)
      animate(
        letter,
        [
          { opacity: 0, transform: "translateY(12px) scale(.96)" },
          { opacity: 1, transform: "none" },
        ],
        480,
      );
    if (focus) letter.querySelector("h3")!.focus({ preventScroll: true });
  }
  const motionChanged = () => {
    if (media.matches) reveal(false);
  };
  function animate(
    element: Element,
    frames: Keyframe[],
    duration: number,
    delay = 0,
    easing = "ease-in-out",
  ) {
    const animation = element.animate(frames, {
      duration,
      delay,
      fill: "both",
      easing,
    });
    animations.push(animation);
    return animation;
  }
  if (motionOff || media.matches) {
    reveal(false);
  } else {
    media.addEventListener("change", motionChanged);
    skip.onclick = () => reveal(true);
    animate(
      scene,
      [
        { opacity: 0, filter: "brightness(.23)" },
        { opacity: 1, filter: "none" },
      ],
      1000,
    );
    scene.querySelectorAll(".spiral-arm").forEach((arm, i) => {
      const angle = -Math.PI * 0.5 + (i / 3) * Math.PI * 2;
      arm.querySelectorAll(".flake-trail").forEach((spark, j) => {
        animate(
          spark,
          spiral(angle, (j + 1) * 0.011),
          spiralTime,
          flakeStart,
          "linear",
        );
      });
      animate(
        arm.querySelector(".flying-flake")!,
        spiral(angle),
        spiralTime,
        flakeStart,
        "linear",
      );
    });
    animate(
      scene.querySelector(".fusion-flash")!,
      [
        { opacity: 0, transform: "scale(.1)" },
        { opacity: 1, transform: "scale(1)", offset: 0.22 },
        { opacity: 0, transform: "scale(2.5)" },
      ],
      650,
      fusion - 170,
    );
    scene.querySelectorAll(".snowburst span").forEach((particle, i) => {
      const angle = (i / 46) * 2 * Math.PI;
      const radius = 0.7 + (i % 7) * 0.16;
      const dx = Math.cos(angle) * radius;
      const dy = Math.sin(angle) * radius * 0.73;
      const edgeX =
        Math.cos(angle) /
        Math.max(Math.abs(Math.cos(angle)), Math.abs(Math.sin(angle)));
      const edgeY =
        Math.sin(angle) /
        Math.max(Math.abs(Math.cos(angle)), Math.abs(Math.sin(angle)));
      animate(
        particle,
        [
          { opacity: 0, transform: "scale(.25)" },
          { opacity: 1, transform: "scale(1.7)", offset: 0.13 },
          {
            opacity: 0.75,
            transform: `translate(calc(var(--orbit) * ${dx}), calc(var(--orbit) * ${dy})) scale(.9)`,
            offset: 0.48,
          },
          {
            opacity: 0.9,
            transform: `translate(calc(var(--envelope-width) * ${edgeX * 0.49}), calc(var(--envelope-width) * ${edgeY * 0.31})) scale(.65)`,
            offset: 0.87,
          },
          {
            opacity: 0,
            transform: `translate(calc(var(--envelope-width) * ${edgeX * 0.49}), calc(var(--envelope-width) * ${edgeY * 0.31})) scale(.38)`,
          },
        ],
        1250,
        fusion - 90 + (i % 5) * 34,
      );
    });
    const envelope = scene.querySelector(".envelope")!;
    animate(
      envelope,
      [
        { opacity: 0, transform: "scale(.72)", filter: "brightness(2)" },
        { opacity: 1, transform: "scale(1)", filter: "brightness(1)" },
      ],
      550,
      fusion + 760,
    );
    animate(
      scene.querySelector(".envelope-flap")!,
      [
        { transform: "rotateX(0deg)", zIndex: "3" },
        { transform: "rotateX(90deg)", zIndex: "3", offset: 0.49 },
        { transform: "rotateX(93deg)", zIndex: "0", offset: 0.51 },
        { transform: "rotateX(172deg)", zIndex: "0" },
      ],
      500,
      fusion + 1550,
    );
    animate(
      scene.querySelector(".envelope-paper")!,
      [{ transform: "translateY(0)" }, { transform: "translateY(-76%)" }],
      580,
      fusion + 1820,
    );
    const closing = animate(
      envelope,
      [
        { opacity: 1, transform: "scale(1)" },
        { opacity: 0, transform: "translateY(24px) scale(.96)" },
      ],
      400,
      fusion + 2290,
    );
    // Two animations share the envelope; only the fade-out fills forwards.
    closing.effect?.updateTiming({ fill: "forwards" });
    void closing.finished.then(
      () => reveal(false, true),
      () => {},
    );
  }
  view
    .querySelector<HTMLButtonElement>("[data-id=home]")!
    .focus({ preventScroll: true });
  return () => {
    active = false;
    resize.disconnect();
    media.removeEventListener("change", motionChanged);
    animations.forEach((animation) => animation.cancel());
  };
}
