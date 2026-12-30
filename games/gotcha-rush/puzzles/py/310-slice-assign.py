# @title      Two out, one in
# @difficulty 3
# @tags       lists, slicing
# @distractor [1, [9], 4]
# @distractor [1, 9, 9, 4]
# @distractor [1, 9, 3, 4]
# @explain    Assigning to a slice replaces that whole stretch with the new items. The two middle ones go, one comes in, and the list gets shorter.
a = [1, 2, 3, 4]
a[1:3] = [9]
print(a)
