# @title      Way past the end
# @difficulty 2
# @tags       lists
# @distractor IndexError
# @distractor [1, 2, None, None, 3]
# @distractor [3, 1, 2]
# @explain    insert never complains about the position. Anything past the end means "at the end".
a = [1, 2]
a.insert(99, 3)
print(a)
