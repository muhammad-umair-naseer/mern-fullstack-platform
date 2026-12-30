// @title      Counting with for…in
// @difficulty 2
// @tags       loops, arrays
// @distractor 1\n2
// @distractor 8\n9
// @distractor 0\n1
// @explain    for…in walks the keys, not the values, and keys are strings. So i + 1 glues: "0" + 1 is "01" and "1" + 1 is "11".
for (const i in [7, 8]) {
  console.log(i + 1);
}
