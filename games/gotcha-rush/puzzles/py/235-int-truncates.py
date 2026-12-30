# @title      Two ways to round down
# @difficulty 3
# @tags       numbers
# @distractor -4 -4
# @distractor -3 -3
# @distractor -4 -3
# @explain    int() cuts off the decimals, moving towards zero. // always rounds down, to -4.
print(int(-7 / 2), -7 // 2)
