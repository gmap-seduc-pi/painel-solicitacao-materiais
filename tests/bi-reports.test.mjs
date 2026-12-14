import assert from 'node:assert/strict';
import test from 'node:test';
import { escapeReportText } from '../docs/bi-reports.mjs';

test('relatórios escapam texto antes de montar HTML', () => {
  assert.equal(escapeReportText('<script>"x"</script>'), '&lt;script&gt;&quot;x&quot;&lt;/script&gt;');
});
