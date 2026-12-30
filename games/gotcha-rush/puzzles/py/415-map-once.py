# @title      Read it twice
# @difficulty 3
# @tags       iterators
# @distractor 6 6
# @distractor 6 None
# @distractor 0 0
# @explain    map gives an iterator, which can be walked only once. The first sum uses it up and the second one finds nothing.
m = map(int, "123")
print(sum(m), sum(m))
