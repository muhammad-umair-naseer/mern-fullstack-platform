// @title      Two chains take turns
// @difficulty 4
// @tags       async, promises
// @distractor 1\n2\n3\n4
// @distractor 3\n4\n1\n2
// @distractor 1\n3\n4\n2
// @explain    Each .then waits its turn in the microtask queue. 1 and 3 are queued first, and each of them queues its follower behind the other.
Promise.resolve()
  .then(() => console.log(1))
  .then(() => console.log(2));
Promise.resolve()
  .then(() => console.log(3))
  .then(() => console.log(4));
