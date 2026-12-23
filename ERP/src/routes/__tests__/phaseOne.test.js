import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { hasFeature } from '../../utils/moduleNormalization.js';
import { callbackDestination, consumeSessionQuery, parseCallbackRedirect, splitSessionQuery } from '../../utils/sessionQuery.js';
import { evaluateLoginResult } from '../../utils/organizationLoginHelper.js';

const source = file => readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
const routes = source('routes/AppRoutes.jsx');

describe('F08 audit settings', () => {
  it('reports an unavailable feed without sample rows or enabled actions', () => {
    const page = source('pages/settings/AuditLogsSettings.jsx');
    assert.match(page, /role="status"/);
    assert.match(page, /Audit feed not connected/);
    assert.doesNotMatch(page, /2023-10|acmecorp|<table|<button|logs\.map/);
  });

  it('reserves both settings aliases for one page and only mounts the Accounts feed under a prefix', () => {
    const accounts = source('routes/SharedAccountsRoutes.jsx');
    assert.match(accounts, /prefix && \(\s*<Route path=.*settings\/audit-logs.*module="AUDIT_LOGS"/);
    assert.equal(accounts.match(/settings\/audit-logs/g)?.length, 1);
    assert.equal(routes.match(/path="\/?settings\/audit-logs" element=\{auditSettingsPage\}/g)?.length, 2);
    assert.match(routes, /auditSettingsPage = <ProtectedRoute module="AUDIT_LOGS"><AuditLogsSettings \/><\/ProtectedRoute>/);
  });
});

describe('F12 access across global and company routes', () => {
  for (const [name, gate, component, paths] of [
    ['rolePermissionsPage', 'ROLE', 'RolePermissionsSettings', ['security/roles', 'roles/permissions', 'settings/security/roles']],
    ['permissionListPage', 'PERMISSION', 'PermissionList', ['security/permissions', 'settings/security/permissions']],
    ['roleListPage', 'ROLE', 'RoleList', ['roles']],
  ]) {
    it('uses the same ' + gate + ' guard for every ' + component + ' alias', () => {
      assert.ok(routes.includes('const ' + name + ' = <ProtectedRoute module="' + gate + '"><' + component + ' /></ProtectedRoute>'));
      for (const path of paths) {
        for (const prefix of ['/', '']) {
          assert.ok(routes.includes('path="' + prefix + path + '" element={' + name + '}'), prefix + path);
        }
      }
      assert.ok(!routes.split('path="/super-admin"')[0].includes('element={<' + component + ' />'));
    });
  }
});

describe('F13 sparse feature entitlements', () => {
  const owner = { user: { role: 'owner' }, modules: ['INVENTORY'] };
  it('returns false for empty entitlements and for an ordinary member without a matching grant', () => {
    assert.equal(hasFeature({ features: [], permissions: [] }, 'STOCK'), false);
    assert.equal(hasFeature({ modules: ['INVENTORY'] }, 'STOCK', 'INVENTORY'), false);
  });
  it('allows implicit owner access only to an entitled module', () => {
    assert.equal(hasFeature(owner, 'STOCK', 'INVENTORY'), true);
    assert.equal(hasFeature(owner, 'CUSTOMERS', 'ACCOUNT'), false);
  });
  it('respects explicit and inactive permission records even for an owner', () => {
    for (const permission of [
      { featureCode: 'STOCK', allowed: false },
      { permissionCode: 'STOCK:VIEW', active: false },
      { permissionCode: 'STOCK_READ', allowed: false },
      { permissionCode: 'STOCK:VIEW', status: 'INACTIVE' },
    ]) {
      assert.equal(hasFeature({ ...owner, permissions: [permission] }, 'STOCK', 'INVENTORY'), false);
    }
    assert.equal(hasFeature({ ...owner, features: [{ featureCode: 'STOCK', allowed: false }] }, 'STOCK'), false);
  });
  it('keeps an allowed action and ignores a denial in another module', () => {
    const permissions = [{ featureCode: 'STOCK', allowed: false, moduleName: 'ACCOUNT' }];
    assert.equal(hasFeature({ ...owner, permissions }, 'STOCK', 'INVENTORY'), true);
    assert.equal(hasFeature({ permissions: ['STOCK:VIEW'] }, 'STOCK'), true);
  });
});

describe('F23 session query boundary', () => {
  it('removes repeated access and refresh credentials and preserves other values and hash', () => {
    const query = splitSessionQuery({
      pathname: '/', search: '?token=a&token=b&access_token=c&jwt=d&accessToken=e&refreshToken=r&refresh_token=s&tab=tax', hash: '#total',
    });
    assert.equal(query.token, 'a');
    assert.deepEqual(query.destination, { pathname: '/accounts/dashboard', search: '?tab=tax', hash: '#total' });
    assert.equal(splitSessionQuery(query.destination), null);
  });
  it('replaces a deep link even if the token is invalid, ignored or storage throws', () => {
    for (const key of ['jwt', 'accessToken', 'token', 'access_token']) {
      const query = splitSessionQuery({ pathname: '/company/42/roles', search: '?' + key + '=invalid', hash: '' });
      const destinations = [];
      const replace = target => destinations.push(target);
      consumeSessionQuery(query, () => {}, replace);
      assert.throws(() => consumeSessionQuery(query, () => { throw new Error('storage blocked'); }, replace), /storage blocked/);
      assert.equal(destinations.length, 2);
      for (const destination of destinations) assert.deepEqual(destination, { pathname: '/company/42/roles', search: '', hash: '' });
    }
    assert.equal(splitSessionQuery({ pathname: '/workspace', search: '?token=', hash: '' }).destination.search, '');
  });
  it('preserves single-purpose tokens and authorization codes', () => {
    for (const pathname of ['/reset-password', '/forgot-password', '/set-password', '/verify-email']) {
      assert.equal(splitSessionQuery({ pathname, search: '?token=purpose' }), null);
      assert.equal(splitSessionQuery({ pathname, search: '?token=purpose&jwt=remove' }).destination.search, '?token=purpose');
    }
    assert.equal(splitSessionQuery({ pathname: '/auth/callback', search: '?code=abc' }), null);
  });
  it('keeps a token-only login response out of navigation and filters callback URLs', () => {
    assert.deepEqual(parseCallbackRedirect('/erp/auth/callback?token=legacy'), { token: 'legacy', path: '/auth/callback' });
    const redirectUrl = 'https://erp.invalid/api/account/auth/callback?code=abc&access_token=secret#next';
    assert.equal(callbackDestination(redirectUrl), '/auth/callback?code=abc#next');
    assert.deepEqual(evaluateLoginResult({ data: { redirectUrl } }), { type: 'REDIRECT_CALLBACK', path: '/auth/callback?code=abc#next' });
  });
  it('cleans before mounting guards and avoids duplicate token handlers and proxy flag removal', () => {
    assert.match(routes, /return query \? <RouteLoading \/> : <SessionRoutes \/>/);
    assert.match(routes, /navigate\(target, \{ replace: true/);
    for (const file of ['routes/ProtectedRoute.jsx', 'routes/RouteRedirects.jsx', 'features/account/pages/AccountDashboard.jsx', 'features/auth/pages/AuthCallback.jsx']) {
      assert.doesNotMatch(source(file), /queryToken|urlToken|\?token=/);
    }
    assert.doesNotMatch(source('../vite.config.js'), /replace\(.*(?:Secure|HttpOnly)/);
  });
});
