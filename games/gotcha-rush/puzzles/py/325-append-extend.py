# @title      append or extend
# @difficulty 1
# @tags       lists
# @distractor 4 4
# @distractor 3 3
# @distractor 4 3
# @explain    append adds its argument as one single item. extend adds each item from it.
a = [1, 2]
b = [1, 2]
a.append([3, 4])
b.extend([3, 4])
print(len(a), len(b))
