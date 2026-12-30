# @title      Change it or replace it
# @difficulty 3
# @tags       functions, references
# @distractor [9]
# @distractor [1]
# @distractor [1, 2, 9]
# @explain    append changes the caller's list. The next line only points the local name at a new list, so the caller never sees the 9.
def f(items):
    items.append(2)
    items = [9]

a = [1]
f(a)
print(a)
