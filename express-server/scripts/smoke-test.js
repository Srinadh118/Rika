const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const mongoose = require('mongoose');
const app = require('../src/app');
const User = require('../src/features/auth/user.model');
const RefreshToken = require('../src/features/auth/refresh-token.model');
const Tracker = require('../src/features/trackers/tracker.model');
const Day = require('../src/features/days/day.model');

async function run() {
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}/api/v1`;
  const email = `smoke-${crypto.randomUUID()}@example.test`;
  let userId;
  try {
    const health = await fetch(`${baseUrl}/health`);
    assert.equal(health.status, 200, 'health endpoint responds');

    const register = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: 'correct-horse-battery', client: 'mobile' }),
    });
    assert.equal(register.status, 200, 'register creates a session');
    const registeredSession = (await register.json()).data;
    userId = registeredSession.user.id;
    const login = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: 'correct-horse-battery', client: 'mobile' }),
    });
    assert.equal(login.status, 200, 'login creates a session');
    const loginSession = (await login.json()).data;
    const refresh = await fetch(`${baseUrl}/auth/refresh`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ client: 'mobile', refreshToken: loginSession.refreshToken }),
    });
    assert.equal(refresh.status, 200, 'refresh rotates the mobile refresh token');
    const session = (await refresh.json()).data;
    const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${session.accessToken}` };

    let profileResponse = await fetch(`${baseUrl}/profile`, { headers });
    assert.equal(profileResponse.status, 200, 'profile endpoint responds before setup');
    assert.equal((await profileResponse.json()).data.profile.onboardingComplete, false);

    const setup = await fetch(`${baseUrl}/profile/setup`, {
      method: 'POST', headers,
      body: JSON.stringify({
        timezone: 'UTC', weekStartsOn: 1,
        routine: { wakeTime: '07:00', sleepTime: '23:00', workStart: '09:00', workEnd: '17:00', freeTime: 'Evenings', existingHobbies: 'Reading' },
        trackers: [{ name: 'Wake time', type: 'time' }, { name: 'Reading', type: 'toggle' }, { name: 'Meditation', type: 'toggle' }],
      }),
    });
    assert.equal(setup.status, 201, 'onboarding saves preferences and trackers');
    profileResponse = await fetch(`${baseUrl}/profile`, { headers });
    assert.equal((await profileResponse.json()).data.profile.onboardingComplete, true, 'profile reflects completed onboarding');

    const dynamicTrackerResponse = await fetch(`${baseUrl}/trackers`, {
      method: 'POST', headers,
      body: JSON.stringify({
        name: 'Morning check-in', category: 'activity', daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
        fields: [
          { key: 'started_at', label: 'Started at', type: 'time', required: true },
          { key: 'energy', label: 'Energy', type: 'numeric', required: true },
          { key: 'note', label: 'Note', type: 'note', required: false },
        ],
      }),
    });
    assert.equal(dynamicTrackerResponse.status, 201, 'categorized multi-field tracker is created');
    const dynamicTracker = (await dynamicTrackerResponse.json()).data.tracker;
    assert.equal(dynamicTracker.category, 'activity');
    assert.equal(dynamicTracker.fields.length, 3);
    const taskTrackerResponse = await fetch(`${baseUrl}/trackers`, {
      method: 'POST', headers,
      body: JSON.stringify({ name: 'Gate prep', category: 'task', daysOfWeek: [0, 1, 2, 3, 4, 5, 6], fields: [
        { key: 'subject', label: 'One subject', type: 'toggle', required: true },
        { key: 'revision', label: 'Revise notes', type: 'toggle', required: true },
      ] }),
    });
    assert.equal(taskTrackerResponse.status, 201, 'task checklist tracker is created');
    const taskTracker = (await taskTrackerResponse.json()).data.tracker;

    let response = await fetch(`${baseUrl}/days/today`, { headers });
    assert.equal(response.status, 200, 'today endpoint creates and returns the day');
    let day = (await response.json()).data.day;
    assert.equal(day.question.prompt, 'What time did you wake up?');
    const wakeId = day.question.trackerId;
    const readingId = day.slots.find((slot) => slot.name === 'Reading').trackerId;
    const meditationId = day.slots.find((slot) => slot.name === 'Meditation').trackerId;
    const dynamicSlot = day.slots.find((slot) => slot.trackerId === dynamicTracker._id);
    assert.ok(dynamicSlot, 'day includes the categorized tracker');
    assert.equal(dynamicSlot.category, 'activity');
    assert.deepEqual(dynamicSlot.fields.map((field) => field.key), ['started_at', 'energy', 'note']);
    const taskSlot = day.slots.find((slot) => slot.trackerId === taskTracker._id);
    assert.ok(taskSlot, 'day includes the task checklist');

    response = await fetch(`${baseUrl}/days/${day.date}/slots/${taskTracker._id}/entries`, { method: 'POST', headers, body: JSON.stringify({ value: { subject: true }, deviceId: 'task-device' }) });
    assert.equal(response.status, 201, 'partial task checklist updates are accepted');
    day = (await response.json()).data.day;
    assert.equal(day.slots.find((slot) => slot.trackerId === taskTracker._id).state, 'acknowledged', 'partial task progress remains in progress');
    assert.equal(day.slots.find((slot) => slot.trackerId === taskTracker._id).entries.length, 1, 'same-device checklist updates reuse the current task entry');
    response = await fetch(`${baseUrl}/days/${day.date}/slots/${taskTracker._id}/entries`, { method: 'POST', headers, body: JSON.stringify({ value: { subject: true, revision: true }, deviceId: 'task-device' }) });
    assert.equal(response.status, 201, 'complete task checklist updates are accepted');
    day = (await response.json()).data.day;
    assert.equal(day.slots.find((slot) => slot.trackerId === taskTracker._id).state, 'resolved', 'task resolves after every required item is complete');

    response = await fetch(`${baseUrl}/days/${day.date}/slots/${dynamicTracker._id}/entries`, { method: 'POST', headers, body: JSON.stringify({ value: { started_at: '08:15' } }) });
    assert.equal(response.status, 400, 'missing required dynamic values are rejected');
    response = await fetch(`${baseUrl}/days/${day.date}/slots/${dynamicTracker._id}/entries`, { method: 'POST', headers, body: JSON.stringify({ value: { started_at: 'eight', energy: 'high' } }) });
    assert.equal(response.status, 400, 'invalid dynamic field types are rejected');
    response = await fetch(`${baseUrl}/days/${day.date}/slots/${dynamicTracker._id}/entries`, { method: 'POST', headers, body: JSON.stringify({ value: { started_at: '08:15', energy: 7, note: 'Felt ready' } }) });
    const dynamicEntryPayload = await response.json();
    assert.equal(response.status, 201, `valid dynamic field object succeeds: ${dynamicEntryPayload.error?.message || ''}`);
    day = dynamicEntryPayload.data.day;
    assert.deepEqual(day.slots.find((slot) => slot.trackerId === dynamicTracker._id).entries[0].value, { started_at: '08:15', energy: 7, note: 'Felt ready' });

    response = await fetch(`${baseUrl}/days/${day.date}/slots/${wakeId}/acknowledge`, { method: 'POST', headers, body: '{}' });
    assert.equal(response.status, 200, 'acknowledgment succeeds');
    day = (await response.json()).data.day;
    assert.equal(day.slots.find((slot) => slot.trackerId === wakeId).state, 'acknowledged', 'acknowledgment does not mark a slot done');
    assert.equal(day.question.trackerId, readingId, 'one next question is returned');

    response = await fetch(`${baseUrl}/days/${day.date}/slots/${wakeId}/entries`, { method: 'POST', headers, body: JSON.stringify({ value: '07:12', deviceId: 'smoke-test' }) });
    assert.equal(response.status, 201, 'time entry succeeds');
    day = (await response.json()).data.day;
    assert.equal(day.slots.find((slot) => slot.trackerId === wakeId).entries[0].value, '07:12', 'user-entered time is retained');

    response = await fetch(`${baseUrl}/days/${day.date}/slots/${readingId}/entries`, { method: 'POST', headers, body: JSON.stringify({ value: true, deviceId: 'smoke-test' }) });
    assert.equal(response.status, 201, 'toggle entry succeeds');
    response = await fetch(`${baseUrl}/days/${day.date}/slots/${meditationId}/skip`, { method: 'POST', headers, body: JSON.stringify({ reason: 'busy' }) });
    assert.equal(response.status, 200, 'typed skip succeeds');

    response = await fetch(`${baseUrl}/days/${day.date}/slots/${wakeId}/entries`, { method: 'POST', headers, body: JSON.stringify({ value: '07:12', deviceId: 'mobile-smoke-test' }) });
    assert.equal(response.status, 201, 'a second device submission is retained');
    day = (await response.json()).data.day;
    assert.equal(day.slots.find((slot) => slot.trackerId === wakeId).needsReview, true, 'overlapping entries are surfaced without overwriting');
    response = await fetch(`${baseUrl}/days/${day.date}/slots/${wakeId}/review`, { method: 'POST', headers, body: JSON.stringify({ resolution: 'same_event' }) });
    assert.equal(response.status, 200, 'user collision review succeeds');
    day = (await response.json()).data.day;
    assert.equal(day.slots.find((slot) => slot.trackerId === wakeId).entries.length, 2, 'review preserves both source records');
    assert.equal(day.slots.find((slot) => slot.trackerId === wakeId).needsReview, false);

    response = await fetch(`${baseUrl}/days/${day.date}/notes`, { method: 'POST', headers, body: JSON.stringify({ text: 'Wrote an extra page', deviceId: 'smoke-test' }) });
    assert.equal(response.status, 201, 'unplanned note succeeds');

    response = await fetch(`${baseUrl}/weeks/current`, { headers });
    assert.equal(response.status, 200, 'current week endpoint responds');
    const week = (await response.json()).data.week;
    assert.equal(week.days.length, 7, 'week returns seven days');
    response = await fetch(`${baseUrl}/auth/logout`, { method: 'POST', headers, body: JSON.stringify({ client: 'mobile', refreshToken: session.refreshToken }) });
    assert.equal(response.status, 204, 'mobile logout revokes the rotated refresh token');

    const webOrigin = 'https://rika-topaz.vercel.app';
    const webLogin = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Origin: webOrigin },
      body: JSON.stringify({ email, password: 'correct-horse-battery', client: 'web' }),
    });
    assert.equal(webLogin.status, 200, 'web login succeeds');
    assert.equal(webLogin.headers.get('access-control-allow-origin'), webOrigin, 'deployed web origin is allowed');
    assert.equal(webLogin.headers.get('access-control-allow-credentials'), 'true', 'web CORS allows credentialed requests');
    const expectedSameSite = process.env.NODE_ENV === 'production' ? 'None' : 'Strict';
    const issuedCookie = webLogin.headers.get('set-cookie') || '';
    assert.match(issuedCookie, new RegExp(`SameSite=${expectedSameSite}`, 'i'), 'refresh cookie uses the environment-appropriate SameSite policy');
    if (process.env.NODE_ENV === 'production') {
      assert.match(issuedCookie, /;\s*Secure/i, 'cross-site production refresh cookie is Secure');
      assert.match(issuedCookie, /;\s*Partitioned/i, 'cross-site production refresh cookie is partitioned');
    }
    const unknownAccountLogin = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Origin: webOrigin },
      body: JSON.stringify({ email: `missing-${crypto.randomUUID()}@example.test`, password: 'correct-horse-battery', client: 'web' }),
    });
    assert.equal(unknownAccountLogin.status, 401, 'login for an unknown account is an authentication failure');
    assert.equal((await unknownAccountLogin.json()).error.message, 'Invalid email or password', 'unknown accounts receive a clear credential error');
    const untrustedLogin = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://untrusted.example' },
      body: JSON.stringify({ email, password: 'correct-horse-battery', client: 'web' }),
    });
    assert.equal(untrustedLogin.status, 403, 'untrusted origins cannot use cookie-based web authentication');
    const deployedPreflight = await fetch(`${baseUrl}/auth/login`, {
      method: 'OPTIONS', headers: { Origin: 'https://rika-topaz.vercel.app', 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'content-type' },
    });
    assert.equal(deployedPreflight.headers.get('access-control-allow-origin'), 'https://rika-topaz.vercel.app', 'deployed web origin is allowlisted');
    assert.equal(deployedPreflight.headers.get('access-control-allow-credentials'), 'true', 'deployed web origin supports credentials');
    const deniedPreflight = await fetch(`${baseUrl}/auth/login`, {
      method: 'OPTIONS', headers: { Origin: 'https://untrusted.example', 'Access-Control-Request-Method': 'POST' },
    });
    assert.equal(deniedPreflight.headers.get('access-control-allow-origin'), null, 'unlisted origins receive no CORS permission');
    const emptyRefresh = await fetch(`${baseUrl}/auth/refresh`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Origin: webOrigin }, body: JSON.stringify({ client: 'web' }),
    });
    assert.equal(emptyRefresh.status, 401, 'missing web refresh cookie is handled as unauthenticated');
    const clearedCookie = emptyRefresh.headers.get('set-cookie') || '';
    assert.match(clearedCookie, new RegExp(`SameSite=${expectedSameSite}`, 'i'), 'refresh-cookie clearing uses the same SameSite policy');
    if (process.env.NODE_ENV === 'production') {
      assert.match(clearedCookie, /;\s*Secure/i, 'cleared production cookie remains Secure');
      assert.match(clearedCookie, /;\s*Partitioned/i, 'cleared production cookie remains partitioned');
    }
    let webCookie = webLogin.headers.get('set-cookie')?.split(';')[0];
    assert.ok(webCookie?.startsWith('refreshToken='), 'web refresh token is delivered as a cookie');
    const webRefresh = await fetch(`${baseUrl}/auth/refresh`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Origin: webOrigin, Cookie: webCookie },
      body: JSON.stringify({ client: 'web' }),
    });
    assert.equal(webRefresh.status, 200, 'web cookie refresh succeeds');
    webCookie = webRefresh.headers.get('set-cookie')?.split(';')[0];
    response = await fetch(`${baseUrl}/auth/logout`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Origin: webOrigin, Cookie: webCookie },
      body: JSON.stringify({ client: 'web' }),
    });
    assert.equal(response.status, 204, 'web logout clears its cookie');
    console.info('Smoke test passed: request-time Mongo connection, web/mobile authentication and tracker flows, partitioned production cookies, and CORS origin checks.');
  } finally {
    if (userId) {
      await Promise.all([
        RefreshToken.deleteMany({ user: userId }), Day.deleteMany({ user: userId }),
        Tracker.deleteMany({ user: userId }), User.deleteOne({ _id: userId }),
      ]);
    }
    await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect();
  }
}

run().catch((error) => {
  console.error('Smoke test failed:', error);
  process.exitCode = 1;
});
