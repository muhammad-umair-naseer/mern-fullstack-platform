# @title      A view, not a copy
# @difficulty 3
# @tags       dicts
# @distractor 1
# @distractor 0
# @distractor RuntimeError
# @explain    keys() returns a live view of the dict. It sees the key that was added later.
d = {"a": 1}
k = d.keys()
d["b"] = 2
print(len(k))
