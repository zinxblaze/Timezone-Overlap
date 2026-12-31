(function () {
  "use strict";
// Reveal once, including rows inserted after the initial render.
function reveal(scope = document) {
  if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const observer = new IntersectionObserver(entries => {
    let order = 0;
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const el = entry.target;
      el.style.setProperty("--delay", Math.min(3, order++) * 90 + "ms");
      el.classList.add("shown");
      observer.unobserve(el);
    }
  }, { threshold: [0, .12], rootMargin: "0px 0px -3% 0px" });
  scope.querySelectorAll("[data-rise]:not(.rise)").forEach(el => {
    el.classList.add("rise");
    observer.observe(el);
  });
}
  const $ = (selector) => document.querySelector(selector);
  const participants = $("#participants");
  const output = $("#output");
  const status = $("#status");
  const dateInput = $("#reference-date");
  const commonZones = ["Europe/Paris", "Europe/London", "America/New_York", "America/Los_Angeles", "Asia/Tokyo", "Australia/Sydney", "UTC"];

  const clock = zone => new Intl.DateTimeFormat("en-GB",{ timeZone:zone, hour:"2-digit",minute:"2-digit",hourCycle:"h23" });
  const city = zone => zone.split("/").at(-1).replaceAll("_"," ");
  function participantRow(person) {
    const row = document.createElement("fieldset");
    row.className = "person-row";
    row.dataset.rise="";
    row.innerHTML = `
      <legend>Participant</legend><div class="city"><b></b><small></small></div>
      <label class="zone-field">Time zone<input name="zone" type="text" list="zones" value="${escapeAttr(person.zone)}" required placeholder="Europe/Paris" autocomplete="off"></label>
      <label>From<input name="start" type="time" step="900" value="${person.start}" required></label>
      <label>To<input name="end" type="time" step="900" value="${person.end}" required></label>
      <button class="remove" type="button" aria-label="Remove participant"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>`;
    row.querySelector(".remove").addEventListener("click", () => {
      if (participants.children.length <= 2) return;
      row.remove();
      updateCount();
      calculate();
    });
    return row;
  }

  function escapeAttr(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
  }

  function updateCount() {
    [...participants.children].forEach((row,i)=>{
      row.querySelector("legend").textContent = "Participant "+(i+1);
      const remove = row.querySelector(".remove");
      remove.disabled=participants.children.length<=2;
      remove.setAttribute("aria-label","Remove participant "+(i+1));
    });
    $("#participant-count").textContent = `${participants.children.length} of 4 participants`;
    $("#add-person").disabled = participants.children.length >= 4;
  }

  function collect() {
    return Array.from(participants.querySelectorAll(".person-row")).map((row, index) => ({
      name: `Person ${index + 1}`,
      zone: row.querySelector('[name="zone"]').value.trim(),
      start: row.querySelector('[name="start"]').value,
      end: row.querySelector('[name="end"]').value,
    }));
  }

  function updateClocks() {
    for(const row of participants.children) {
      const zone = row.querySelector("[name=zone]").value.trim();
      const label = row.querySelector(".city b");
      const time = row.querySelector(".city small");
      try {
        time.textContent = clock(zone).format(new Date())+" now";
        label.textContent = city(zone);
      } catch {
        label.textContent = "Choose a zone";
        time.textContent = "";
      }
    }
  }

  // Draw only actual quarter-hours in the reference day, including DST changes.
  function timeline(report) {
    const chart = document.createElement("figure");
    chart.dataset.rise="";
    const stamp = Date.parse(report.date+"T00:00:00Z");
    const slots = [];
    for(let t = stamp - 15*3600000; t < stamp + 39*3600000; t += 900000) {
      const local = TimezoneOverlap.localParts(t,report.referenceZone);
      if(local.date === report.date) slots.push(t);
    }
    if (!slots.length) return;
    const caption = document.createElement("figcaption");
    caption.textContent = "Workdays in " + city(report.referenceZone) + " time";
    chart.append(caption);
    const times = document.createElement("div");
    times.className = "ticks";
    slots.forEach((t,index)=>{
      const minute=TimezoneOverlap.localParts(t,report.referenceZone).minute;
      if(minute % 240 === 0) {
        const tick=document.createElement("span");
        tick.style.left=index/slots.length*100+"%";
        tick.textContent=String(minute/60).padStart(2,"0");
        times.append(tick);
      }
    });
    chart.append(times);
    for(const person of report.participants) {
      const line=document.createElement("div");
      line.className="track";
      const label=document.createElement("span");
      label.textContent=city(person.zone);
      const bar=document.createElement("div");
      const start = TimezoneOverlap.parseClock(person.start), end = TimezoneOverlap.parseClock(person.end);
      for(const t of slots) {
        const local=TimezoneOverlap.localParts(t,person.zone);
        const block=document.createElement("i");
        if(local.weekday>0 && local.weekday<6 && local.minute>=start && local.minute<end) block.className="work";
        if(report.windows.some(w=>t>=Date.parse(w.startUtc)&&t<Date.parse(w.endUtc))) block.className="both";
        bar.append(block);
      }
      line.append(label,bar);
      chart.append(line);
    }
    chart.insertAdjacentHTML("beforeend",'<div class="legend"><span>Working hours</span><span>Everyone available</span></div>');
    output.append(chart);
  }

  function render(report) {
    output.replaceChildren();
    if (!report.windows.length) {
      const message = document.createElement("p");
      message.dataset.rise="";
      message.className = "empty-state";
      message.textContent = "No shared weekday work time was found for this date. Try another date or adjust working hours.";
      output.append(message);
      timeline(report);
      reveal(output);
      return;
    }
    for (const window of report.windows) {
      const card = document.createElement("article");
      card.dataset.rise="";
      card.className = "window-card";
      const heading = document.createElement("div");
      heading.className = "window-heading";
      const duration = document.createElement("span");
      const mins = window.durationMinutes;
      duration.textContent = [mins >= 60 ? Math.floor(mins/60)+"h" : "", mins%60 ? mins%60+"m" : "", "shared"].filter(Boolean).join(" ");
      heading.append(duration);
      const entries = document.createElement("div");
      entries.className = "window-times";
      for (const person of window.times) {
        const item = document.createElement("div");
        item.className = "time-entry";
        const zone = document.createElement("strong");
        zone.textContent = city(person.zone);
        const time = document.createElement("span");
        const format = clock(person.zone);
        time.textContent = format.format(new Date(window.startUtc)) + " – " + format.format(new Date(window.endUtc));
        const day = document.createElement("small");
        day.textContent = person.start.split(",")[0];
        item.append(zone, time, day);
        entries.append(item);
      }
      card.append(heading, entries);
      output.append(card);
    }
    timeline(report);
    reveal(output);
    if (report.truncated) {
      const note = document.createElement("p");
      note.className = "note";
      note.textContent = "Only the first 20 windows are shown.";
      output.append(note);
    }
  }

  function calculate() {
    updateClocks();
    try {
      const report = TimezoneOverlap.findOverlaps(dateInput.value, collect());
      render(report);
      $("#reference").textContent = "Date in " + city(report.referenceZone) + " time";
      status.textContent = "";
      status.dataset.state = "ok";
    } catch (error) {
      output.replaceChildren();
      status.textContent = error.message;
      status.dataset.state = "error";
    }
  }

  for (const zone of new Set([...commonZones,...(Intl.supportedValuesOf?.("timeZone") || [])])) {
    const option = document.createElement("option");
    option.value = zone;
    $("#zones").append(option);
  }
  const initial = [
    { zone: "America/New_York", start: "09:00", end: "17:00" },
    { zone: "Europe/London", start: "09:00", end: "17:00" },
    { zone: "Europe/Paris", start: "09:00", end: "17:00" },
  ];
  initial.forEach((person) => participants.append(participantRow(person)));
  dateInput.value = TimezoneOverlap.todayInZone("America/New_York");
  $("#add-person").addEventListener("click", () => {
    if (participants.children.length >= 4) return;
    participants.append(participantRow({ zone: "Asia/Tokyo", start: "09:00", end: "17:00" }));
    updateCount();
    reveal(participants);
    calculate();
  });
  $("#planner").addEventListener("submit",e=>e.preventDefault());
  $("#planner").addEventListener("input", calculate);
  $("#previous").onclick=()=>{dateInput.stepDown();calculate()};
  $("#next").onclick=()=>{dateInput.stepUp();calculate()};
  setInterval(updateClocks, 15000);
  reveal();
  $("#planner").addEventListener("change", calculate);
  updateCount();
  calculate();
})();
