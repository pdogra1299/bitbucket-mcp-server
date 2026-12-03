import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { BitbucketApiClient } from '../core/api-client.js';
import { PullRequestHandlers } from '../handlers/pull-request-handlers.js';
import { isCreatePullRequestArgs } from '../tools/guards.js';

// ── create_pull_request: draft ───────────────────────────────────────────────

const CREATE = { workspace: 'PROJ', repository: 'repo', title: 't', source_branch: 'feature', destination_branch: 'main' };

function capturingHandlers(isServer: boolean) {
  const bodies: any[] = [];
  const client = {
    getIsServer: () => isServer,
    makeRequest: async (_method: string, _path: string, body: any) => {
      bodies.push(body);
      return { id: 7, version: 0, state: 'OPEN', draft: body.draft ?? false };
    },
  } as unknown as BitbucketApiClient;
  return { handlers: new PullRequestHandlers(client, 'https://bitbucket.example'), bodies };
}

for (const isServer of [true, false]) {
  const flavour = isServer ? 'Server' : 'Cloud';

  test(`create_pull_request (${flavour}): draft is sent when given and echoed back`, async () => {
    const { handlers, bodies } = capturingHandlers(isServer);
    const res = await handlers.handleCreatePullRequest({ ...CREATE, draft: true });
    assert.equal(bodies.length, 1);
    assert.equal(bodies[0].draft, true);
    assert.equal(JSON.parse(res.content[0].text as string).draft, true);
  });

  test(`create_pull_request (${flavour}): explicit draft false is sent`, async () => {
    const { handlers, bodies } = capturingHandlers(isServer);
    await handlers.handleCreatePullRequest({ ...CREATE, draft: false });
    assert.equal(bodies[0].draft, false);
  });

  test(`create_pull_request (${flavour}): body has no draft key when omitted`, async () => {
    const { handlers, bodies } = capturingHandlers(isServer);
    await handlers.handleCreatePullRequest(CREATE);
    assert.equal('draft' in bodies[0], false);
  });
}

test('create_pull_request guard: draft must be a boolean', () => {
  assert.equal(isCreatePullRequestArgs({ ...CREATE, draft: true }), true);
  assert.equal(isCreatePullRequestArgs({ ...CREATE, draft: false }), true);
  assert.equal(isCreatePullRequestArgs({ ...CREATE, draft: 'true' }), false);
  assert.equal(isCreatePullRequestArgs({ ...CREATE, draft: 1 }), false);
});
