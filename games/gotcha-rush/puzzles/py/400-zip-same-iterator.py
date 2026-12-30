# @title      Zipped with itself
# @difficulty 4
# @tags       iterators
# @distractor [(1, 1), (2, 2), (3, 3), (4, 4), (5, 5)]
# @distractor [(1, 2), (2, 3), (3, 4), (4, 5)]
# @distractor [(1, 2), (3, 4), (5, None)]
# @explain    Both sides pull from the same iterator, so they take turns and make pairs. The 5 has no partner and is dropped.
it = iter([1, 2, 3, 4, 5])
print(list(zip(it, it)))
