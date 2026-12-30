# @title      Collecting arguments
# @difficulty 2
# @tags       functions
# @distractor 1 [2, 3] 0
# @distractor 1 (2,) 3
# @distractor TypeError
# @explain    *rest takes every extra positional argument as a tuple. last comes after it, so it can only be set by name and keeps its default.
def f(first, *rest, last=0):
    print(first, rest, last)

f(1, 2, 3)
