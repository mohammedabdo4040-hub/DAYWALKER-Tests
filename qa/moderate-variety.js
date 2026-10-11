  // Moderate cross-company variety: one different item or item count is enough.
  // Only the most recent comparable group is considered; days are never excluded.
  function dwFreshGroupSeed(base) {
    var bytes = new Uint32Array(4);
    crypto.getRandomValues(bytes);
    return String(base || '').slice(0, 120) + '-' + Array.from(bytes, function(x) { return x.toString(16); }).join('-');
  }
  function dwCrossComposition(rows) {
    // Local product IDs differ by company. Name + unit also supports old archives.
    return JSON.stringify((rows || []).filter(function(r) { return String(r.d || '').trim(); }).map(function(r) {
      return [String(r.d).normalize('NFKC').trim().replace(/\s+/g, ' '), String(r.u || '').normalize('NFKC').trim().replace(/\s+/g, ' ')];
    }).sort(function(a,b) { return JSON.stringify(a).localeCompare(JSON.stringify(b)); }));
  }
  function dwCrossComparison(invoices, reference) {
    var current = invoices.map(function(x) { return dwCrossComposition(x.rows); });
    var prior = reference && reference.compositions || [];
    var compared = Math.min(current.length, prior.length), unchanged = 0;
    for (var i = 0; i < compared; i++) if (current[i] === prior[i]) unchanged++;
    return {mode:'moderate', referenceId:reference && reference.id || null, referenceCompany:reference && reference.company || null,
      compared:compared, changed:compared-unchanged, unchanged:unchanged,
      identicalGroup:!!compared && current.length === prior.length && JSON.stringify(current.slice().sort()) === JSON.stringify(prior.slice().sort())};
  }
  async function dwLoadCrossReference(company, count) {
    var groups = await DAYWALKER.data.groups.list();
    var group = groups.find(function(g) {
      return g.company !== company && C[g.company] && Number(g.count) === count &&
        Array.isArray(g.invoiceNos) && g.invoiceNos.length === count && count <= 60 &&
        (!window.DAYWALKER_USERS || DAYWALKER_USERS.can('read', g.company));
    });
    if (!group) return null;
    var invoices = await Promise.all(group.invoiceNos.map(function(no) { return DAYWALKER.data.invoices(group.company).get(String(no)); }));
    // Deleted or regrouped invoices must never leave a stale diversity restriction.
    if (invoices.some(function(x) { return !x || x.generatedBatchId !== group.id; })) return null;
    return {id:group.id,company:group.company,compositions:invoices.map(function(x) { return dwCrossComposition(x.rows); })};
  }
  function dwCrossDuplicateMessage() {
    return 'الأصناف في المجموعة مطابقة بالكامل لآخر مجموعة في شركة أخرى. لم تُحفظ فواتير. وسّع اختيار الأصناف أو نطاق عدد البنود ثم أعد التوليد؛ لن نغيّر مبلغك أو نتجاوز شروطك.';
  }
