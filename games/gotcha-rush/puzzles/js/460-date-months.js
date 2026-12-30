// @title      The 31st of February
// @difficulty 4
// @tags       dates
// @distractor 1 31
// @distractor 1 29
// @distractor 1 28
// @explain    Months count from 0, so this is 31 January. Setting the month to February asks for 31 February, which rolls over to 2 March. March is month 2.
const d = new Date(2024, 0, 31);
d.setMonth(1);
console.log(d.getMonth(), d.getDate());
