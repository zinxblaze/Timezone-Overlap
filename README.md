# Timezone Overlap

[Open app](https://tz-overlap.pages.dev/) · [Download ZIP](https://github.com/zinxblaze/tz-overlap/archive/refs/heads/main.zip)

Find a meeting time that falls inside everyone's working day.

1. Pick a date in the first person's time zone.
2. Add two to four people and set each person's local working hours.
3. Read the shared windows in everyone's local time. A colleague across the date line may see a different date.

The planner checks 15-minute slots and accounts for daylight saving time. It assumes Monday to Friday and same-day shifts. Holidays, lunch breaks and personal calendars are outside its scope.

**Offline** · Extract the ZIP and open `index.html`. Keep the folder intact.

**Tests** · `npm test` with Node.js 18+ · [MIT license](LICENSE)
