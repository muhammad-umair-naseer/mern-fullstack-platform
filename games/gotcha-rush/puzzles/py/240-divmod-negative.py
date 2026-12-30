# @title      The sign of a remainder
# @difficulty 3
# @tags       numbers
# @distractor (-3, -1)
# @distractor (-4, -1)
# @distractor (-3, 1)
# @explain    // rounds down, so -7 // 2 is -4. The remainder makes up the difference: -4 * 2 + 1 is -7. In Python it takes the sign of the divisor.
print(divmod(-7, 2))
