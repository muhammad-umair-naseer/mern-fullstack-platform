// @title      Three empty rows
// @difficulty 2
// @tags       arrays, references
// @distractor [[1],[],[]]
// @distractor [[],[],[]]
// @distractor [[1,1,1],[],[]]
// @explain    fill puts the same array into every slot. Pushing through one slot shows up in all three.
const rows = Array(3).fill([]);
rows[0].push(1);
console.log(JSON.stringify(rows));
