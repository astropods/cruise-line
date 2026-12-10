import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { mkdtemp, rm, writeFile } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';
import { fetchPrAndCheckout, type Exec } from './checkout';

const exec: Exec = async (cmd, cwd, env) => {
  const proc = Bun.spawn(cmd, {
    cwd,
    env: { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1', ...env },
    stdout: 'pipe',
    stderr: 'pipe',
  });
  const exitCode = await proc.exited;
  return {
    ok: exitCode === 0,
    stdout: (await new Response(proc.stdout).text()).trim(),
    stderr: (await new Response(proc.stderr).text()).trim(),
  };
};

async function git(cwd: string, ...args: string[]): Promise<string> {
  const r = await exec(['git', '-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], cwd);
  if (!r.ok) throw new Error(`git ${args.join(' ')}: ${r.stderr}`);
  return r.stdout;
}

describe('fetchPrAndCheckout', () => {
  let root: string;
  let origin: string;
  let oldSha: string;
  let newSha: string;

  beforeAll(async () => {
    root = await mkdtemp(join(tmpdir(), 'checkout-test-'));
    const work = join(root, 'work');
    origin = join(root, 'origin.git');
    await git(root, 'init', '-q', '-b', 'main', work);
    await writeFile(join(work, 'a.txt'), 'one\n');
    await git(work, 'add', '.');
    await git(work, 'commit', '-q', '-m', 'one');
    await git(work, 'checkout', '-q', '-b', 'feature');
    await writeFile(join(work, 'a.txt'), 'two\n');
    await git(work, 'commit', '-q', '-am', 'two');
    oldSha = await git(work, 'rev-parse', 'HEAD');
    await writeFile(join(work, 'a.txt'), 'three\n');
    await git(work, 'commit', '-q', '-am', 'three');
    newSha = await git(work, 'rev-parse', 'HEAD');
    await git(root, 'clone', '-q', '--bare', work, origin);
    await git(origin, 'config', 'uploadpack.allowReachableSHA1InWant', 'true');
    await git(origin, 'update-ref', 'refs/pull/1/head', oldSha);
  });

  afterAll(async () => {
    await rm(root, { recursive: true, force: true });
  });

  async function shallowClone(name: string): Promise<string> {
    const dir = join(root, name);
    await git(root, 'clone', '-q', '--depth=50', '--branch', 'main', `file://${origin}`, dir);
    return dir;
  }

  test('checks out the head when refs/pull/<N>/head still points at an older commit', async () => {
    const dir = await shallowClone('stale');
    expect(await fetchPrAndCheckout(exec, dir, newSha, 1, {})).toEqual({ ok: true });
    expect(await git(dir, 'rev-parse', 'HEAD')).toBe(newSha);
  });

  test('checks out the head the pull ref points at', async () => {
    const dir = await shallowClone('current');
    expect(await fetchPrAndCheckout(exec, dir, oldSha, 1, {})).toEqual({ ok: true });
    expect(await git(dir, 'rev-parse', 'HEAD')).toBe(oldSha);
  });

  test('reports a head the remote does not have', async () => {
    const dir = await shallowClone('missing');
    const result = await fetchPrAndCheckout(exec, dir, 'f'.repeat(40), 1, {});
    expect(result.ok).toBe(false);
    expect(result.error).toStartWith('checkout failed:');
  });
});
