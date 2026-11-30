// Analog clock with a light/dark "radium" theme. Hands, ticks, sub dials and the digital time are all driven by one requestAnimationFrame loop.
const $ = id => document.getElementById(id);
const ticks = $("ticks");
for (let i = 0; i < 60; i++) { const t = document.createElement("i"); t.style.transform = `rotate(${i * 6}deg)`; if (i % 5 === 0) t.className = "major"; ticks.appendChild(t); }
const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function tick() {
  const n = new Date(), ms = n.getMilliseconds(), s = n.getSeconds() + ms / 1000, m = n.getMinutes() + s / 60, h = (n.getHours() % 12) + m / 60;
  $("ss").style.transform = `rotate(${s * 6}deg)`; $("mm").style.transform = `rotate(${m * 6}deg)`; $("hh").style.transform = `rotate(${h * 30}deg)`;
  $("subR").style.transform = `rotate(${s * 6 + 180}deg)`; $("subL").style.transform = `rotate(${(n.getDay() / 7) * 360 + 180}deg)`;
  const h12 = n.getHours() % 12 || 12, p = v => String(v).padStart(2, "0");
  $("digital").textContent = `${p(h12)}:${p(n.getMinutes())}`; $("ampm").textContent = n.getHours() < 12 ? "AM" : "PM"; $("sec").textContent = p(n.getSeconds());
  $("date").textContent = `${days[n.getDay()]}, ${months[n.getMonth()]}`; $("day").textContent = n.getDate();
  requestAnimationFrame(tick);
}
tick();
const btn = $("theme");
btn.addEventListener("click", () => { const dark = document.body.classList.toggle("dark"); document.body.classList.toggle("light", !dark); btn.textContent = dark ? "☀ Light mode" : "☾ Dark mode"; localStorage.setItem("theme", dark ? "dark" : "light"); });
if (localStorage.getItem("theme") === "dark" || (!localStorage.getItem("theme") && matchMedia("(prefers-color-scheme: dark)").matches)) btn.click();
// Tilt the card toward the pointer for a little depth.
const card = document.querySelector(".card");
addEventListener("pointermove", e => { const x = (e.clientX / innerWidth - .5), y = (e.clientY / innerHeight - .5); card.style.transform = `perspective(900px) rotateY(${x * 10}deg) rotateX(${-y * 10}deg)`; });
