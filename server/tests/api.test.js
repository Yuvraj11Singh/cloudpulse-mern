const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

// Always run against mongodb-memory-server, regardless of a local .env.
process.env.MONGODB_URI = '';

const { startServer } = require('../server');
const { disconnectDB } = require('../config/db');

const SERVICE_STATUSES = ['Operational', 'Degraded', 'Outage'];

let server;
let baseUrl;

before(async () => {
  server = await startServer({ port: 0 });
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await disconnectDB().catch(() => {});
});

async function req(method, path, body) {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  let parsed = null;
  try {
    parsed = await res.json();
  } catch {
    parsed = null;
  }
  return { status: res.status, body: parsed };
}

async function getService(id) {
  const { status, body } = await req('GET', '/api/services');
  assert.equal(status, 200);
  return body.data.find((s) => s._id === id) || null;
}

test('(a) health check and auto-seeded data', async () => {
  const health = await req('GET', '/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.body.success, true);
  assert.equal(health.body.service, 'cloudpulse-api');
  assert.equal(health.body.databaseMode, 'memory');
  assert.ok(health.body.timestamp);

  const services = await req('GET', '/api/services');
  assert.equal(services.status, 200);
  assert.equal(services.body.success, true);
  assert.equal(services.body.data.length, 5);
  assert.ok(services.body.data.every((s) => s._id && s.name && s.endpointUrl));

  const incidents = await req('GET', '/api/incidents');
  assert.equal(incidents.status, 200);
  assert.equal(incidents.body.data.length, 6);
  const open = incidents.body.data.filter((i) => i.status !== 'Resolved');
  const resolved = incidents.body.data.filter((i) => i.status === 'Resolved');
  assert.equal(open.length, 3);
  assert.equal(resolved.length, 3);
  assert.ok(incidents.body.data.every((i) => i.serviceId && i.serviceId.name));
});

test('(b) validation rejects malformed input with 400', async () => {
  // Malformed service URLs / empty name / bad environment
  const badPayloads = [
    { name: 'Bad URL Svc', endpointUrl: 'not-a-url' },
    { name: 'FTP Svc', endpointUrl: 'ftp://example.com/health' },
    { name: '   ', endpointUrl: 'https://ok.example.com/health' },
    { name: '', endpointUrl: 'https://ok.example.com/health' },
    {
      name: 'Bad Env',
      endpointUrl: 'https://ok.example.com/health',
      environment: 'QA',
    },
    { name: 'Missing URL' },
  ];
  for (const payload of badPayloads) {
    const res = await req('POST', '/api/services', payload);
    assert.equal(res.status, 400, `expected 400 for ${JSON.stringify(payload)}`);
    assert.equal(res.body.success, false);
    assert.ok(Array.isArray(res.body.errors) && res.body.errors.length > 0);
  }

  // `url` alias is accepted and normalized to endpointUrl
  const alias = await req('POST', '/api/services', {
    name: 'Alias URL Service',
    url: 'https://alias.example.com/health',
    environment: 'Staging',
  });
  assert.equal(alias.status, 201);
  assert.equal(alias.body.data.endpointUrl, 'https://alias.example.com/health');
  assert.equal(alias.body.data.environment, 'Staging');

  // Malformed ObjectIds -> 400 (never a CastError 500)
  const badPing = await req('POST', '/api/services/not-an-id/ping');
  assert.equal(badPing.status, 400);

  const badDelete = await req('DELETE', '/api/services/!!bad!!');
  assert.equal(badDelete.status, 400);

  const badIncidentSvc = await req('POST', '/api/incidents', {
    serviceId: 'nope',
    title: 'Bad service id',
    severity: 'High',
  });
  assert.equal(badIncidentSvc.status, 400);
  assert.ok(Array.isArray(badIncidentSvc.body.errors));

  // Invalid severity on create, invalid status on PATCH -> 400
  const services = (await req('GET', '/api/services')).body.data;
  const svcId = services[0]._id;

  const badSeverity = await req('POST', '/api/incidents', {
    serviceId: svcId,
    title: 'Bad severity',
    severity: 'Ultra',
  });
  assert.equal(badSeverity.status, 400);

  const incidents = (await req('GET', '/api/incidents')).body.data;
  const incId = incidents[0]._id;

  const badStatus = await req('PATCH', `/api/incidents/${incId}/status`, {
    status: 'Closed-ish',
  });
  assert.equal(badStatus.status, 400);

  const badPatchId = await req('PATCH', '/api/incidents/not-real/status', {
    status: 'Resolved',
  });
  assert.equal(badPatchId.status, 400);
});

test('(c) single ping and ping-all update latency and status', async () => {
  const services = (await req('GET', '/api/services')).body.data;
  const target = services[0];

  const ping = await req('POST', `/api/services/${target._id}/ping`);
  assert.equal(ping.status, 200);
  assert.equal(ping.body.success, true);
  assert.equal(typeof ping.body.ping.latencyMs, 'number');
  assert.ok(ping.body.ping.latencyMs >= 0);
  assert.ok(SERVICE_STATUSES.includes(ping.body.ping.status));
  assert.ok(ping.body.ping.checkedAt);
  assert.equal(ping.body.data._id, target._id);

  // Persisted?
  const afterPing = await getService(target._id);
  assert.equal(afterPing.latencyMs, ping.body.ping.latencyMs);
  assert.equal(afterPing.status, ping.body.ping.status);
  assert.ok(afterPing.lastCheckedAt);

  const all = await req('POST', '/api/services/ping-all');
  assert.equal(all.status, 200);
  assert.equal(all.body.success, true);
  assert.ok(all.body.checkedAt);
  const total = (await req('GET', '/api/services')).body.data.length;
  assert.equal(all.body.count, total);
  assert.equal(all.body.data.length, total);
  for (const svc of all.body.data) {
    assert.equal(typeof svc.latencyMs, 'number');
    assert.ok(SERVICE_STATUSES.includes(svc.status));
    assert.ok(svc.lastCheckedAt);
  }
});

test('(d) incident degrades service; resolving all restores Operational', async () => {
  const created = await req('POST', '/api/services', {
    name: 'Lifecycle Test Service',
    endpointUrl: 'https://lifecycle.example.com/health',
    environment: 'Production',
  });
  assert.equal(created.status, 201);
  const service = created.body.data;
  assert.equal(service.status, 'Operational');

  const inc1 = await req('POST', '/api/incidents', {
    serviceId: service._id,
    title: 'First lifecycle incident',
    description: 'Medium severity should degrade the service.',
    severity: 'Medium',
  });
  assert.equal(inc1.status, 201);
  assert.equal(inc1.body.serviceStatus, 'Degraded');
  assert.equal((await getService(service._id)).status, 'Degraded');

  const inc2 = await req('POST', '/api/incidents', {
    serviceId: service._id,
    title: 'Second lifecycle incident',
    severity: 'Low',
  });
  assert.equal(inc2.status, 201);
  assert.equal(inc2.body.serviceStatus, 'Degraded');

  // Resolving one of two open incidents keeps the service Degraded.
  const res1 = await req('PATCH', `/api/incidents/${inc1.body.data._id}/status`, {
    status: 'Resolved',
  });
  assert.equal(res1.status, 200);
  assert.equal(res1.body.serviceStatus, 'Degraded');
  assert.equal((await getService(service._id)).status, 'Degraded');

  // Resolving the last open incident restores Operational.
  const res2 = await req('PATCH', `/api/incidents/${inc2.body.data._id}/status`, {
    status: 'Resolved',
  });
  assert.equal(res2.status, 200);
  assert.equal(res2.body.data.status, 'Resolved');
  assert.ok(res2.body.data.resolvedAt);
  assert.equal(res2.body.serviceStatus, 'Operational');
  assert.equal((await getService(service._id)).status, 'Operational');
});

test('(e) resolving an incident automatically generates a structured postMortem', async () => {
  const createdSvc = await req('POST', '/api/services', {
    name: 'PostMortem Test Gateway',
    endpointUrl: 'https://pm.example.com/health',
    environment: 'Production',
  });
  assert.equal(createdSvc.status, 201);

  const createdInc = await req('POST', '/api/incidents', {
    serviceId: createdSvc.body.data._id,
    title: 'Elevated upstream connection pool timeouts',
    description: 'Worker pool saturated under burst traffic.',
    severity: 'High',
  });
  assert.equal(createdInc.status, 201);
  assert.equal(createdInc.body.data.postMortem, undefined);

  const resolved = await req(
    'PATCH',
    `/api/incidents/${createdInc.body.data._id}/status`,
    { status: 'Resolved' }
  );
  assert.equal(resolved.status, 200);
  assert.equal(resolved.body.data.status, 'Resolved');

  const pm = resolved.body.data.postMortem;
  assert.ok(pm, 'postMortem should be populated on resolution');
  assert.ok(typeof pm.rootCause === 'string' && pm.rootCause.length > 10);
  assert.ok(typeof pm.impactSummary === 'string' && pm.impactSummary.length > 10);
  assert.ok(Array.isArray(pm.remediationSteps) && pm.remediationSteps.length >= 4);
  assert.ok(typeof pm.preventionAction === 'string' && pm.preventionAction.length > 10);
  assert.ok(pm.generatedAt);
});

test('(f) POST /api/agent/remediate/:incidentId runs 4-phase runbook and resolves service', async () => {
  const badId = await req('POST', '/api/agent/remediate/not-an-object-id');
  assert.equal(badId.status, 400);

  const missingId = await req(
    'POST',
    '/api/agent/remediate/507f1f77bcf86cd799439011'
  );
  assert.equal(missingId.status, 404);

  const svcRes = await req('POST', '/api/services', {
    name: 'Checkout Core Service',
    endpointUrl: 'https://checkout.example.com/health',
    environment: 'Production',
  });
  assert.equal(svcRes.status, 201);
  const serviceId = svcRes.body.data._id;

  const incRes = await req('POST', '/api/incidents', {
    serviceId,
    title: 'Critical 503 outage in EU cluster',
    description: 'Upstream containers crashing on memory spike.',
    severity: 'Critical',
  });
  assert.equal(incRes.status, 201);
  assert.equal(incRes.body.serviceStatus, 'Outage');

  const remediate = await req(
    'POST',
    `/api/agent/remediate/${incRes.body.data._id}`
  );
  assert.equal(remediate.status, 200);
  assert.equal(remediate.body.success, true);
  assert.equal(remediate.body.serviceStatus, 'Operational');
  assert.equal(remediate.body.incident.status, 'Resolved');
  assert.ok(remediate.body.incident.resolvedAt);
  assert.ok(remediate.body.incident.postMortem?.generatedAt);

  const { action } = remediate.body;
  assert.ok(action.runId);
  assert.equal(action.trigger, 'manual_incident');
  assert.equal(action.outcome, 'Resolved');
  assert.ok(action.runbookExecuted);
  assert.deepEqual(
    action.steps.map((s) => s.phase),
    ['Inspect', 'Diagnose', 'Remediate', 'Verify']
  );
  assert.ok(action.afterLatencyMs >= 18 && action.afterLatencyMs <= 65);

  const updatedSvc = await getService(serviceId);
  assert.equal(updatedSvc.status, 'Operational');
  assert.equal(updatedSvc.latencyMs, action.afterLatencyMs);
});

test('(g) POST /api/agent/autopilot and GET /api/agent/logs remediate all unhealthy services', async () => {
  const sweep = await req('POST', '/api/agent/autopilot');
  assert.equal(sweep.status, 200);
  assert.equal(sweep.body.success, true);
  assert.ok(sweep.body.remediatedCount >= 1);
  assert.ok(Array.isArray(sweep.body.actions));
  assert.equal(sweep.body.actions.length, sweep.body.remediatedCount);
  assert.ok(typeof sweep.body.summary === 'string' && sweep.body.summary.length > 0);

  for (const action of sweep.body.actions) {
    assert.equal(action.trigger, 'autopilot');
    assert.equal(action.outcome, 'Resolved');
    assert.deepEqual(
      action.steps.map((s) => s.phase),
      ['Inspect', 'Diagnose', 'Remediate', 'Verify']
    );
    assert.ok(action.afterLatencyMs >= 18 && action.afterLatencyMs <= 65);
  }

  // Every service should now be Operational and every incident Resolved with postMortem
  const servicesAfter = await req('GET', '/api/services');
  assert.ok(servicesAfter.body.data.every((s) => s.status === 'Operational'));

  const incidentsAfter = await req('GET', '/api/incidents');
  for (const inc of incidentsAfter.body.data) {
    assert.equal(inc.status, 'Resolved');
    if (inc.postMortem) {
      assert.ok(inc.postMortem.rootCause);
    }
  }

  // Subsequent autopilot sweep should find nothing left to remediate
  const secondSweep = await req('POST', '/api/agent/autopilot');
  assert.equal(secondSweep.status, 200);
  assert.equal(secondSweep.body.remediatedCount, 0);
  assert.equal(secondSweep.body.actions.length, 0);

  // Agent logs should be returned newest-first with populated refs
  const logs = await req('GET', '/api/agent/logs');
  assert.equal(logs.status, 200);
  assert.equal(logs.body.success, true);
  assert.ok(logs.body.data.length >= 2);
  for (let i = 0; i < logs.body.data.length; i += 1) {
    const entry = logs.body.data[i];
    assert.ok(entry.serviceId && entry.serviceId.name);
    if (entry.incidentId) {
      assert.ok(entry.incidentId.title);
    }
    if (i > 0) {
      assert.ok(
        new Date(logs.body.data[i - 1].createdAt) >= new Date(entry.createdAt)
      );
    }
  }
});
