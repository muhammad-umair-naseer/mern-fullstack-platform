// @title      Shifting off the edge
// @difficulty 5
// @tags       numbers, bitwise
// @distractor 2147483648 0
// @distractor 2147483648 4294967296
// @distractor -2147483648 0
// @explain    Shifts work on signed 32-bit integers, so 1 << 31 lands on the sign bit. The shift amount is taken modulo 32, so shifting by 32 shifts by 0.
console.log(1 << 31, 1 << 32);
