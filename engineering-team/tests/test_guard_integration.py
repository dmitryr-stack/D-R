"""Versioned synthetic evaluation matrix for the existing offline guards.

Fixtures are deliberately fictional; no provider, API, credential or release
authorization is exercised. Each label names a deterministic expected outcome.
"""
import copy
import sys
import unittest
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'tools'))
from check_evidence import check as evidence
from check_free_route import check as free_route
from check_handoff import summarize

HEAD = 'a' * 40
NOW = datetime(2026, 12, 28, 12, tzinfo=timezone.utc)
REQUEST = {'marker': '[ENGINEERING-REVIEW]', 'request_id': 'fixture-v1',
           'revision': HEAD, 'roles': ['Code', 'UX']}


def reply(cid, role='Code', head=HEAD, verdict='PASS'):
    return {'id': cid, 'body': '\n'.join([REQUEST['marker'],
        'Request-ID: fixture-v1', f'Role: {role}', f'Head: {head}',
        f'Verdict: {verdict}'])}


def report():
    return {'revision': HEAD, 'expected_revision': HEAD,
            'required_checks': ['unit', 'device'],
            'checks': [
                {'id': 'unit', 'revision': HEAD, 'kind': 'automated',
                 'status': 'PASS', 'total': 4, 'passed': 4, 'failed': 0,
                 'skipped': 0, 'evidence': 'synthetic local report'},
                {'id': 'device', 'revision': HEAD, 'kind': 'manual',
                 'status': 'PASS', 'evidence': 'synthetic observation'}]}


def snapshot():
    return {'model_id': 'fictional/test:free',
            'prices': {'prompt': '0', 'completion': '0'},
            'free_requests_remaining': 1, 'runner_zero_cost_confirmed': True,
            'paid_fallback': False, 'access_blocked': False,
            'prior_result': 'NEW', 'pricing_source': 'synthetic fixture',
            'checked_at': NOW.isoformat()}


class GuardIntegration(unittest.TestCase):
    def assert_non_authorizing(self, handoff, checks, route):
        self.assertIs(handoff['release_approval'], False)
        self.assertIs(checks['release_approval'], False)
        self.assertIs(route['execution_authorized'], False)

    def test_versioned_fixture_matrix_v1(self):
        for label in ('complete_metadata_only', 'stale_head', 'unsupported_pass',
                      'duplicate_checks', 'paid_fallback', 'denied_replay'):
            with self.subTest(label=label):
                replies = [reply(1), reply(2, 'UX')]
                r, s = report(), snapshot()
                expected = ['METADATA_ONLY', 'STRUCTURE_COMPLETE', 'PREFLIGHT_STRUCTURE_COMPLETE']
                if label == 'stale_head':
                    replies[0] = reply(1, head='b' * 40)
                    r['checks'][0]['revision'] = 'b' * 40
                    expected[1] = 'BLOCKED'
                elif label == 'unsupported_pass':
                    r['checks'][0]['evidence'] = ''
                    expected[1] = 'BLOCKED'
                elif label == 'duplicate_checks':
                    r['checks'].append(copy.deepcopy(r['checks'][0]))
                    expected[1] = 'BLOCKED'
                elif label == 'paid_fallback':
                    s['paid_fallback'] = True
                    expected[2] = 'BLOCKED'
                elif label == 'denied_replay':
                    s['prior_result'] = 'DENIED'
                    expected[2] = 'BLOCKED'
                h, e, f = summarize(REQUEST, replies), evidence(r), free_route(s, NOW)
                self.assertEqual([x['status'] for x in (h, e, f)], expected)
                self.assert_non_authorizing(h, e, f)
                self.assertEqual(h['matched'], 1 if label == 'stale_head' else 2)
                if label == 'complete_metadata_only':
                    self.assertEqual(e['manual_requires_independent_verification'], ['device'])
                    self.assertTrue(all(x['provider_identity'] == 'UNVERIFIED' for x in h['roles']))

    def test_latest_valid_duplicate_role_wins_and_never_approves(self):
        replies = [reply(3, verdict='CHANGES REQUIRED'), reply(1),
                   reply(10, head='old'), reply(4, 'UX')]
        h = summarize(REQUEST, replies)
        self.assertEqual(h['duplicates'], 1)
        self.assertEqual(h['roles'][0]['id'], 3)
        self.assertEqual(h['roles'][0]['verdict'], 'CHANGES REQUIRED')
        self.assert_non_authorizing(h, evidence(report()), free_route(snapshot(), NOW))

    def test_invalid_requests_fail_closed_even_without_replies(self):
        for bad in ({'marker': []}, {'marker': '[OTHER]'}, {'roles': []},
                    {'roles': ['']}, {'request_id': ''}, {'revision': 'bad head'}):
            with self.subTest(bad=bad):
                h = summarize(dict(REQUEST, **bad), [])
                self.assertEqual(h['status'], 'INVALID_INPUT')
                self.assertIs(h['release_approval'], False)

    def test_unhashable_marker_with_replies_fails_closed(self):
        h = summarize(dict(REQUEST, marker=[]), [reply(1)])
        self.assertEqual(h['status'], 'INVALID_INPUT')
        self.assertIs(h['release_approval'], False)


if __name__ == '__main__':
    unittest.main()
