# @title      Who wins a merge?
# @difficulty 2
# @tags       dicts
# @distractor {'a': 1, 'b': 3}
# @distractor {'b': 3, 'a': 2}
# @distractor {'a': 1, 'a': 2, 'b': 3}
# @explain    The later value wins, but the key keeps the place where it first appeared.
print({**{"a": 1}, **{"a": 2, "b": 3}})
