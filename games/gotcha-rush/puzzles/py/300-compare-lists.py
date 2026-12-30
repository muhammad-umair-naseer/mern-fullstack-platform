# @title      Longer is not bigger
# @difficulty 2
# @tags       lists, comparison
# @distractor False True
# @distractor False False
# @distractor True False
# @explain    Lists and tuples compare item by item. 2 beats 1 in the second place, so the length does not matter. If one runs out first, it is the smaller one.
print([1, 2] > [1, 1, 5], (1, 2) < (1, 2, 0))
