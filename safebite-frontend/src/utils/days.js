// Dates as YYYY-MM-DD in the phone's own time zone, the same form the server saves
const toLocalDay = (date) => new Intl.DateTimeFormat('en-CA').format(date);

export const today = () => toLocalDay(new Date());

export const lastDays = (count) => Array.from({ length: count }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - (count - 1 - i));
    return toLocalDay(date);
});
