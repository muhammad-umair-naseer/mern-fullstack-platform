// @title      A promise slips out
// @difficulty 5
// @tags       async, exceptions
// @distractor caught inside
// @distractor caught inside\ncaught outside
// @distractor undefined
// @explain    Without await, return hands the promise over before it fails, so the try block is already finished. Writing return await would catch it inside.
async function load() {
  try {
    return Promise.reject(new Error("x"));
  } catch {
    return "caught inside";
  }
}
load().then(console.log, () => console.log("caught outside"));
