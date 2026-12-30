# @title      One list for all
# @difficulty 4
# @tags       dicts, references
# @distractor {'a': [1], 'b': []}
# @distractor {'a': [], 'b': []}
# @distractor {'a': [1]}
# @explain    fromkeys gives every key the very same list. Adding to one shows up under both.
d = dict.fromkeys(["a", "b"], [])
d["a"].append(1)
print(d)
