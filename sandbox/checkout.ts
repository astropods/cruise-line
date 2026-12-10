export type ExecResult = { ok: boolean; stdout: string; stderr: string };
export type Exec = (cmd: string[], cwd?: string, env?: Record<string, string>) => Promise<ExecResult>;

/** Fetch the PR head ref (or all branches if no prNumber) and checkout the target SHA. */
export async function fetchPrAndCheckout(
  exec: Exec,
  repoDir: string,
  headSha: string,
  prNumber: number | undefined,
  auth: Record<string, string>,
): Promise<{ ok: boolean; error?: string }> {
  const fetchArgs = prNumber
    ? ['git', 'fetch', 'origin', '--depth=50', `+refs/pull/${prNumber}/head:refs/remotes/origin/pr-head`]
    : ['git', 'fetch', 'origin', '--depth=50'];
  const fetchResult = await exec(fetchArgs, repoDir, auth);
  if (!fetchResult.ok) {
    return { ok: false, error: `fetch failed: ${fetchResult.stderr}` };
  }
  let checkoutResult = await exec(['git', 'checkout', headSha], repoDir);
  if (!checkoutResult.ok) {
    // GitHub can leave refs/pull/<N>/head on an older commit after a push
    const shaFetch = await exec(['git', 'fetch', 'origin', '--depth=50', headSha], repoDir, auth);
    if (shaFetch.ok) checkoutResult = await exec(['git', 'checkout', headSha], repoDir);
  }
  if (!checkoutResult.ok) {
    return { ok: false, error: `checkout failed: ${checkoutResult.stderr}` };
  }
  return { ok: true };
}
