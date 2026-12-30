# @title      any stops early
# @difficulty 4
# @tags       iterators
# @distractor []
# @distractor [1, 2, 3]
# @distractor [0, 0, 1, 2, 3]
# @explain    any stops at the first true item, which is the 1. It has used up everything to that point, so 2 and 3 are left.
it = iter([0, 0, 1, 2, 3])
any(it)
print(list(it))
