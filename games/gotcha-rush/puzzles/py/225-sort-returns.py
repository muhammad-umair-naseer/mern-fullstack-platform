# @title      Where did the list go?
# @difficulty 2
# @tags       lists, mutation
# @distractor [1, 2, 3]
# @distractor [3, 1, 2]
# @distractor []
# @explain    list.sort() sorts in place and returns None. Use sorted(nums) when you want a new list back.
nums = [3, 1, 2].sort()
print(nums)
