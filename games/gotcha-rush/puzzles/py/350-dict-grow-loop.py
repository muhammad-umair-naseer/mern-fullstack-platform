# @title      Growing while you look
# @difficulty 4
# @tags       dicts, exceptions
# @distractor {'a': 1, 'b': 1}
# @distractor {'a': 1}
# @distractor KeyError
# @explain    A dict may not change size while you loop over it. Python notices on the next step and raises RuntimeError.
d = {"a": 1}
try:
    for k in d:
        d["b"] = 1
    print(d)
except Exception as e:
    print(type(e).__name__)
