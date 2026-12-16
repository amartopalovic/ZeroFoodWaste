// Swedish writes a date as 2026-12-17, which is also how the database stores a day.
const dayFormat = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Sarajevo',
})

// The calendar day in Sarajevo, wherever the server runs.
export function getSarajevoDay(date: Date) {
  return dayFormat.format(date)
}
