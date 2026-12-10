# Check out a PR head that its pull ref has not caught up to

## Summary

A review of a freshly pushed commit could fail with `Sandbox ensure-clone failed (500): Post-clone setup failed: checkout failed: fatal: unable to read tree (<sha>)`, and kept failing on every retry.

The sandbox gets a PR's commits by fetching `refs/pull/<N>/head`, then checks out the head SHA from the webhook or API. GitHub updates that pull ref on its own schedule, and it can stay on an older commit after a push. On astropods/astro-cli#177 the branch was on `5346a83e` while `refs/pull/177/head` was still on `bf346ab2`. The fetch succeeded but never brought down the new commit, so the checkout failed. The self-heal path re-clones and runs the same fetch, so it failed the same way.

## Design

When the checkout fails after the pull ref fetch, `fetchPrAndCheckout` fetches the head SHA directly (`git fetch origin --depth=50 <sha>`) and tries the checkout once more. GitHub serves any commit reachable in the repository's network by SHA, including commits on fork branches. A head the remote doesn't have still fails with `checkout failed: ...`.

`fetchPrAndCheckout` moves from `sandbox/index.ts` to `sandbox/checkout.ts` and takes the command runner as a parameter, so it can be tested without starting the sandbox server. `sandbox/checkout.test.ts` runs it with real git against a local bare origin whose `refs/pull/1/head` lags its branch. The stale-ref case fails without the fallback.

## Migration

None.
