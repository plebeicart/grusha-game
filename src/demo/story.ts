import { runScene, sound, badge, art } from "./scene";
import { G } from "../engine/state/game-state";
export function ring() {
  sound("bell");
}
export async function phone() {
  await runScene("phone", "А какие планы на завтра?", async (s) => {
    s.canvas.hidden = true;
    const phone = document.createElement("div");
    phone.className = "device";
    phone.innerHTML =
      '<strong>Маша • в сети</strong><div class="chat"></div><div class="typing">Маша печатает…</div>';
    s.buttons.before(phone);
    const chat = phone.querySelector(".chat")!,
      typing = phone.querySelector(".typing")!;
    const lines = [
      "Какие планы на завтра?",
      "Есть гениальная идея.",
      "Уже страшно.",
      "Покатаемся на катере по Питеру.",
      "Ооо, давай!",
      "Только надо будет встретиться с родителями.",
      "Ты знаешь где?",
      "Конечно.",
      "Точно?",
      "Ну, примерно.",
      "Понятно. Опять приключение.",
    ];
    for (let i = 0; i < lines.length; i++) {
      typing.textContent = (i % 2 ? "Гриша" : "Маша") + " печатает…";
      await s.wait(0.8);
      const b = document.createElement("div");
      b.className = i % 2 ? "mine" : "";
      b.textContent = lines[i];
      chat.append(b);
      chat.scrollTop = chat.scrollHeight;
      sound("bell");
      await s.wait(0.9);
    }
    typing.textContent = "Доставлено";
    await s.next("На следующий день");
    phone.remove();
    const day = document.createElement("div");
    day.className = "next-day";
    day.textContent = "На следующий день";
    s.buttons.before(day);
    await s.wait(2.4);
  });
}
export async function gps() {
  await runScene("gps", "Географ года", async (s) => {
    const g = s.g;
    const spots = [
      [340, 44, "Петропавловская крепость"],
      [180, 125, "Эрмитаж"],
      [475, 255, "Мойка · Красный мост"],
      [625, 40, "Посреди Невы"],
    ] as const;
    let won = false,
      attempts = 0;
    const answers = new Map<number, boolean>();
    const paint = (time = 0) => {
      g.drawImage(art("gps"), 0, 0, 720, 360);
      spots.forEach(([x, y], i) => {
        const answer = answers.get(i);
        g.save();
        g.translate(x, y);
        if (answer === true) {
          g.strokeStyle = "#fff4d2";
          g.lineWidth = 2;
          const r = 21 + Math.round(3 * Math.sin(time * 4));
          g.strokeRect(-r, -r, r * 2, r * 2);
        }
        g.fillStyle = "#203b43";
        g.fillRect(-13, -13, 26, 26);
        g.fillStyle =
          answer === true
            ? "#377d68"
            : answer === false
              ? "#9d5346"
              : "#e5c27b";
        g.fillRect(-10, -10, 20, 20);
        g.fillStyle = answer === undefined ? "#203b43" : "#fff4d2";
        g.font = "bold 15px monospace";
        g.textAlign = "center";
        g.fillText(answer === true ? "✓" : String(i + 1), 0, 5);
        g.restore();
      });
    };
    const choose = (i: number) => {
      if (won) return;
      attempts++;
      G.vars[2] = attempts;
      answers.set(i, i === 2);
      paint();
      if (i === 2) {
        won = true;
        badge(1);
        if (attempts === 1) badge(2);
        s.caption.textContent = "Маша: Нашлись! Теперь идём к месту встречи.";
        sound("win");
      } else {
        s.caption.textContent = [
          "Маша: Мы точно не посреди Невы стоим.",
          "Мама: Ты мне зачем Эрмитаж отправил?",
          "Гриша: Это была проверка GPS. Маша: GPS прошёл. Ты пока нет.",
        ][attempts % 3];
        sound("buzz");
      }
    };
    spots.forEach(([, , name], i) => {
      s.button(String(i + 1), () => choose(i)).title = name;
    });
    s.canvas.addEventListener(
      "pointerdown",
      (e) => {
        const r = s.canvas.getBoundingClientRect();
        const x = ((e.clientX - r.left) * 720) / r.width,
          y = ((e.clientY - r.top) * 360) / r.height;
        spots.forEach(([a, b], i) => {
          if (Math.hypot(x - a, y - b) < 35) choose(i);
        });
      },
      { signal: s.signal },
    );
    window.addEventListener(
      "keydown",
      (e) => {
        if (/^Digit[1-4]$/.test(e.code) && !e.repeat) {
          e.preventDefault();
          choose(Number(e.code.slice(-1)) - 1);
        }
      },
      { capture: true, signal: s.signal },
    );
    s.caption.textContent =
      "Красный мост, канал и полосатое кафе. Выберите точку 1–4.";
    s.meter.textContent =
      "1 · Крепость   2 · Эрмитаж   3 · Красный мост   4 · Нева";
    await s.animate((_dt, t) => {
      paint(t);
      return won;
    });
    await s.animate((_dt, t) => {
      paint(t);
      return t >= 0.6;
    });
    await s.next();
  });
}
