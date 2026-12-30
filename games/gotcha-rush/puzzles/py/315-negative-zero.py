# @title      Counting from the back
# @difficulty 2
# @tags       lists, indexing
# @distractor c c
# @distractor c b
# @distractor IndexError
# @explain    -1 is the last item, but -0 is just 0, which is the first.
a = ["a", "b", "c"]
print(a[-1], a[-0])
