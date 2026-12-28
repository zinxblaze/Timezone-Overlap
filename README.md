# Timezone Overlap

[Open app](https://tz-overlap.pages.dev/) · [Download ZIP](https://github.com/zinxblaze/Timezone-Overlap/archive/refs/heads/main.zip)

Find a meeting time that falls inside everyone's working day.

## Plan a meeting

1. Pick a date in the first person's time zone.
2. Add two to four people and set each person's local working hours.
3. Read the shared windows in everyone's local time. A colleague across the date line may see a different date.

The planner checks 15-minute slots and accounts for daylight saving time. It assumes Monday to Friday and same-day shifts. Holidays, lunch breaks and personal calendars are outside its scope.

## Reading the result

On Monday, 12 January 2026, a 09:00–17:00 workday in London overlaps the same workday in New York from **14:00 to 17:00 London time**, or **09:00 to 12:00 New York time**. Changing the date recalculates both offsets.

If no window appears, check each person's local weekday and working hours. Start and end times must fall on a quarter hour. The planner uses the browser's time-zone data and reads no personal calendars.

## Local development

[app.js](app.js) updates the participant rows and results. [overlap.js](src/overlap.js) validates input and finds consecutive shared slots. [Tests](test/overlap.test.js) cover date changes, daylight saving time and invalid inputs.

**Offline** · Extract the ZIP and open `index.html`. Keep the folder intact.

**Tests** · `npm test` with Node.js 18+ · [MIT license](LICENSE)
