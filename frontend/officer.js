/* Government Officer Portal — 10 screens */
const OFF = 'Anjali Rao';
const loadedOfficerCases = new Set();
function loadOfficerCase(root) {
  const id = param();
  if (!id || loadedOfficerCases.has(id)) return;
  loadedOfficerCases.add(id);
  Promise.all([EdApi.officerApplication(id), EdApi.documents({application: id})]).then(([raw, documents]) => {
    const item = caseFromApi(raw);
    item.documents = documents.map(documentFromApi);
    QUEUE = [item, ...QUEUE.filter(existing => existing.id !== item.id)];
    render();
  }).catch(error => {
    loadedOfficerCases.delete(id);
    const main = root.querySelector('.main > .wrap');
    if (main) main.innerHTML = `<div class="alert bad" role="alert">Unable to load this application: ${esc(error.message)}</div>`;
  });
}
const qRow = q => `<tr class="click" data-case-row onclick="location.hash='#officer/review/${encodeURIComponent(q.id)}'"><td><div class="person"><span class="avatar sm">${esc(q.cit).split(' ').map(x => x[0]).slice(0, 2).join('')}</span><div><b>${esc(q.cit)}</b><span class="mono">${esc(q.reference || q.id)}</span></div></div></td><td>${esc(q.svc)}</td><td><span class="small ${q.pri === 'High' ? 'down strong' : 'muted'}">${esc(q.pri)}</span></td><td style="min-width:200px"><div class="xs ${q.st === 'breach' ? 'down strong' : 'muted'}" style="margin-bottom:6px">${esc(q.sla)}</div>${bar(q.pct, q.st === 'breach' ? 'no' : q.pct > 75 ? 'wait' : '')}</td><td>${badge(q.st)}</td><td class="num"><a class="btn ghost sm" href="#officer/review/${encodeURIComponent(q.id)}" onclick="event.stopPropagation()">Open ${icon('chevR')}</a></td></tr>`;
const oKpi = (l, v, d, c = '') => `<div class="card kpi"><div class="small muted strong">${l}</div><div class="v">${v}</div><div class="d ${c}">${d}</div></div>`;
const offSide = ico => {
  const user = S.user || {};
  const name = user.full_name || [user.first_name, user.last_name].filter(Boolean).join(' ') || user.email || 'Officer';
  return `<div class="person"><span class="avatar blue">${esc(name.split(/\s+/).map(part => part[0]).slice(0, 2).join('').toUpperCase())}</span><div><b>${esc(name)}</b><span>${esc(user.role || 'Officer')}</span></div></div>`;
};

registerNotificationScreen('officer/notifications', 'Notifications');

reg('officer/login', 'Officer login', () => `
  <div style="text-align:center;margin-bottom:24px"><div class="ico-tile" style="margin:0 auto 14px;width:48px;height:48px">${icon('briefcase')}</div><h2>Officer sign in</h2><p class="small muted" style="margin-top:4px">For authorised government staff only.</p></div>
  <form data-form="olog" novalidate class="col" style="gap:16px">
    <div class="field"><label for="oem">Official email</label><input id="oem" type="email" data-req="Enter your official email"><span class="err"></span></div>
    <div class="field"><label for="opw">Password</label><input id="opw" type="password" data-req="Enter your password"><span class="err"></span></div>
    <button class="btn block lg" type="submit">Sign in</button>
  </form>
  <p class="xs muted" style="text-align:center;margin-top:20px">Access is logged. Sessions end after 30 minutes of inactivity.</p>
  <p class="small muted" style="text-align:center;margin-top:10px">Citizen? <a href="#citizen/login" class="strong">Sign in here</a> · Administrator? <a href="#admin/login" class="strong">Sign in here</a></p>`);
FORMS.olog = async f => {
  const data = await EdApi.login({
    email: f.querySelector('#oem').value.trim(),
    password: f.querySelector('#opw').value
  });
  const result = data.user ? data : await EdApi.profile();
  const user = result.user || result;
  const role = String(user.role || '').toUpperCase();
  if (!['OFFICER','DEPARTMENT_ADMIN','DISTRICT_ADMIN','SUPER_ADMIN'].includes(role)) {
    await EdApi.logout();
    throw new Error('This account does not have officer portal access.');
  }
  EdApi.setUser(user);
  S.user = user;
  S.loggedIn = true;
  go('officer/dashboard');
  toast('Signed in successfully.');
};

reg('officer/dashboard', 'Officer dashboard', () => `
  ${head('Officer dashboard', 'Your current assigned workload.', '<a class="btn sec" href="#officer/workload">' + icon('chart') + ' Workload</a><a class="btn" href="#officer/queue">Open my queue</a>')}
  <div class="grid g4" id="offKpis" style="margin-bottom:20px"><div class="card muted">Loading assigned work…</div></div>
  <div class="grid g-main" style="align-items:start">
    <div class="card"><h2 style="margin-bottom:14px">Queue by status</h2><div id="offStatus" class="col" style="gap:14px"><span class="small muted">Loading queue…</span></div></div>
    <div class="card"><h2 style="margin-bottom:6px">Workflow activity</h2><p class="small muted">Open an application to view its recorded workflow history.</p><a class="btn sec sm" href="#officer/queue" style="margin-top:16px">View assigned applications</a></div>
  </div>
  <div class="card flush" style="margin-top:20px"><div class="card-h line" style="padding:20px 24px"><h2>Priority queue</h2><a href="#officer/queue" class="small strong">Full queue</a></div>
    <div class="tbl-wrap"><table class="table"><thead><tr><th>Citizen and application</th><th>Service</th><th>Priority</th><th>SLA</th><th>Status</th><th></th></tr></thead><tbody id="offDashQueue"><tr><td colspan="6" class="muted">Loading…</td></tr></tbody></table></div></div>`,
  root => {
    EdApi.officerApplications().then(items => {
      QUEUE = items.map(caseFromApi);
      const now = Date.now();
      const due = QUEUE.filter(item => {
        const timestamp = new Date(item.dueAt).getTime();
        return Number.isFinite(timestamp) && timestamp < now;
      }).length;
      const corrections = QUEUE.filter(item => item.st === 'correction').length;
      root.querySelector('#offKpis').innerHTML = [
        oKpi('Assigned applications', QUEUE.length, 'Currently in workflow'),
        oKpi('Due within 48 hours', QUEUE.filter(item => {
          const timestamp = new Date(item.dueAt).getTime();
          return Number.isFinite(timestamp) && timestamp >= now && timestamp <= now + 48 * 3600000;
        }).length, 'Prioritise upcoming deadlines'),
        oKpi('Overdue', due, 'Past the service deadline', due ? 'down' : ''),
        oKpi('Correction requests', corrections, 'Waiting on citizen response')
      ].join('');
      const byStatus = QUEUE.reduce((counts, item) => {
        counts[item.st] = (counts[item.st] || 0) + 1;
        return counts;
      }, {});
      root.querySelector('#offStatus').innerHTML = Object.entries(byStatus).map(([status, count]) =>
        `<div><div class="row between small" style="margin-bottom:6px"><span class="strong" style="color:var(--navy)">${esc(status)}</span><span class="muted">${count}</span></div>${bar(QUEUE.length ? count / QUEUE.length * 100 : 0)}</div>`
      ).join('') || '<span class="small muted">No assigned applications.</span>';
      root.querySelector('#offDashQueue').innerHTML = QUEUE.slice(0, 4).map(qRow).join('') ||
        '<tr><td colspan="6" class="muted">No assigned applications.</td></tr>';
    }).catch(error => {
      root.querySelector('#offKpis').innerHTML = `<div class="alert bad">Unable to load workload: ${esc(error.message)}</div>`;
      root.querySelector('#offStatus').textContent = `Unable to load queue: ${error.message}`;
      root.querySelector('#offDashQueue').innerHTML = '';
    });
  });

reg('officer/queue', 'Assigned application queue', () => `
  ${head('Assigned queue', 'Applications assigned to you, sorted by due date.', '<button class="btn sec sm" data-toast="Queue exported as CSV">' + icon('download') + ' Export</button>')}
  <div class="card flush">
    <div class="toolbar">${seg('qf', [['all', 'All', QUEUE.length], ['pending', 'New', 2], ['review', 'Under review', 2], ['correction', 'Correction', 1], ['breach', 'Breached', 1]], 'all')}
      <div class="search" style="width:280px">${icon('search')}<input id="qS" type="text" placeholder="Name or reference" aria-label="Search queue"></div></div>
    <div class="tbl-wrap"><table class="table"><thead><tr><th>Citizen and application</th><th>Service</th><th>Priority</th><th>SLA</th><th>Status</th><th></th></tr></thead><tbody id="qBody">${QUEUE.map(qRow).join('')}</tbody></table></div>
    <div class="pager"><span id="qCount">Loading assigned cases…</span><span class="muted">Sorted by SLA</span></div>
  </div>`,
  root => {
    let f = 'all', q = '';
    const apply = () => root.querySelectorAll('#qBody tr[data-case-row]').forEach((tr, i) => {
      const a = QUEUE[i];
      const okF = f === 'all' || (f === 'pending' && a.st === 'pending') || (f === 'review' && a.st === 'review') || (f === 'correction' && a.st === 'correction') || (f === 'breach' && a.st === 'breach');
      tr.hidden = !(okF && (!q || (a.cit + a.id).toLowerCase().includes(q)));
    });
    root.addEventListener('seg', e => { f = e.detail; apply(); });
    root.querySelector('#qS').addEventListener('input', e => { q = e.target.value.trim().toLowerCase(); apply(); });
    EdApi.officerApplications().then(items => {
      QUEUE = items.map(caseFromApi);
      root.querySelector('#qBody').innerHTML = QUEUE.map(qRow).join('') || '<tr><td colspan="6" class="muted">No assigned applications.</td></tr>';
      root.querySelector('#qCount').textContent = `Showing ${QUEUE.length} assigned applications`;
      apply();
    }).catch(error => {
      root.querySelector('#qBody').innerHTML = `<tr><td colspan="6" class="down">Unable to load queue: ${esc(error.message)}</td></tr>`;
      root.querySelector('#qCount').textContent = 'Queue unavailable';
    });
  });

reg('officer/review', 'Application review workspace', () => {
  const q = activeCase();
  const s = svcByName(q.svc) || SERVICES[0];
  const docs = q.documents && q.documents.length ? q.documents.map(d => [d.name, d.status, d.id]) : s.docs.map(d => [d[0], d[1], '']);
  const checked = docs.filter(d => d[1] === 'ok').length;
  const facts = (s.fields || []).filter(field => field.field_type !== 'document').map(field => {
    const value = q.formData[field.key];
    return `<dt>${esc(field.label)}</dt><dd>${esc(value === true ? 'Yes' : value === false ? 'No' : value || '—')}</dd>`;
  }).join('');
  const assignmentAction = q.apiStatus === 'submitted' ? 'assign' : q.apiStatus === 'assigned' ? 'forward' : '';
  const decisionReady = ['under_review', 'resubmitted'].includes(q.apiStatus);
  const decisionControls = assignmentAction
    ? `<button class="btn block" data-case-action="${assignmentAction}">${assignmentAction === 'assign' ? 'Assign to me' : 'Start review'}</button>`
    : decisionReady
      ? `<button class="btn ok block" data-dlg="approve">${icon('ok')} Approve</button><a class="btn sec block" href="#officer/correction/${encodeURIComponent(q.id)}">${icon('edit')} Request correction</a><button class="btn danger block" data-dlg="reject">${icon('x')} Reject</button>`
      : `<p class="small muted">${q.apiStatus === 'correction' ? 'Waiting for the citizen to resubmit corrected information.' : 'No workflow action is available at this stage.'}</p>`;
  return `
  <div class="row between wrap-x" style="margin-bottom:20px"><div><a href="#officer/queue" class="btn ghost sm" style="margin-left:-8px">${icon('arrowL')} Queue</a><div class="row wrap-x" style="margin-top:8px;gap:12px"><h1>${q.svc}</h1>${badge(q.st)}<span class="tag">${s.d}</span></div><p class="mono small muted" style="margin-top:4px">${q.id} · ${q.cit} · Submitted ${q.sub}</p></div>
    <div class="row"><span class="badge b-wait plain">${q.sla}</span></div></div>
  <div class="grid g-side" style="align-items:start">
    <div class="col" style="gap:20px">
      <div class="card"><div class="card-h"><h2>Applicant</h2><a class="small strong" href="#officer/history/${q.id}">Workflow history</a></div>
        <dl class="kv"><dt>Name</dt><dd>${q.cit}</dd><dt>Service</dt><dd>${q.svc}</dd><dt>Issued by</dt><dd>${s.issuer}</dd>${facts}<dt>Purpose</dt><dd>${s.desc}</dd></dl></div>
      <div class="card flush"><div class="card-h line" style="padding:20px 24px"><h2>Documents</h2><span class="small muted">${checked} of ${docs.length} checked</span></div>
        ${docs.map(([n, st]) => `<div class="row between" style="padding:16px 24px;border-bottom:1px solid var(--line);gap:12px;flex-wrap:wrap"><div class="row" style="gap:12px"><span class="avatar sm blue" style="background:var(--blue-100);color:var(--blue)">${icon('file')}</span><b style="color:var(--navy);font-weight:600">${esc(n)}</b></div><div class="row">${badge(st === 'ok' ? 'verified' : 'pending')}<a class="btn sec sm" href="#officer/verify/${encodeURIComponent(q.id)}">Verify</a></div></div>`).join('')}</div>
      <div class="card"><h2 style="margin-bottom:12px">Field verification note</h2><textarea placeholder="Record what you observed during the visit, the address check and any neighbour statements."></textarea><div class="row between" style="margin-top:12px"><span class="xs muted">Saved on this case only</span><button class="btn sec sm" data-toast="Note saved on ${q.id}">Save note</button></div></div>
    </div>
    <aside class="col" style="gap:20px;position:sticky;top:96px">
      <div class="card"><h3 style="margin-bottom:14px">Eligibility checks</h3>
        <div class="col" style="gap:12px;font-size:14px">${s.el.map((t, i) => `<label class="check"><input type="checkbox" ${i < s.el.length - 1 ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div>
        <div class="xs muted" style="margin-top:14px">${Math.max(s.el.length - 1, 0)} of ${s.el.length} complete</div></div>
      <div class="card"><h3 style="margin-bottom:14px">Decision</h3>
        <div class="col" style="gap:10px">
          ${decisionControls}
          <a class="btn ghost block" href="#officer/decision/${q.id}">How decisions are confirmed</a>
        </div>
        <p class="xs muted" style="margin-top:12px">Approval issues the digital ${q.svc} and notifies ${q.cit}.</p></div>
    </aside>
  </div>`;
}, root => {
  loadOfficerCase(root);
  root.addEventListener('click', async event => {
    const button = event.target.closest('[data-case-action]');
    if (!button) return;
    button.disabled = true;
    const caseItem = activeCase();
    try {
      await EdApi.workflowAction(caseItem.id, button.dataset.caseAction, {assignee_id: Number((S.user || {}).id)});
      loadedOfficerCases.delete(caseItem.id);
      loadOfficerCase(root);
    } catch (error) {
      const notice = document.createElement('p');
      notice.className = 'err';
      notice.textContent = `Unable to update case: ${error.message}`;
      button.insertAdjacentElement('afterend', notice);
      button.disabled = false;
    }
  });
});
DLG.approve = () => { const q = activeCase(); return `<div class="ic good">${icon('ok')}</div><h2>Approve and issue certificate?</h2>
  <p class="muted">${q.svc} for ${q.cit} (${q.id}) will be signed and sent to the citizen by SMS and email.</p>
  <form data-form="approve" style="margin-top:18px"><div class="field"><label for="ar">Remarks for the record (optional)</label><textarea id="ar" placeholder="e.g. Verified in person on 15 Dec"></textarea></div>
  <div class="foot"><button type="button" class="btn sec" data-close>Cancel</button><button class="btn ok" type="submit">Approve and issue</button></div></form>`; };
FORMS.approve = async f => {
  const q = activeCase();
  await EdApi.workflowAction(q.id, 'approve', {note: f.querySelector('#ar').value.trim()});
  try {
    await EdApi.issueCertificate(q.id);
    toast(`${q.svc} approved and its demo certificate was issued.`);
  } catch (error) {
    toast(`${q.svc} was approved, but certificate issuance failed: ${error.message}`);
  }
  closeDlg();
  go('officer/queue');
};
DLG.reject = () => { const q = activeCase(); return `<div class="ic bad">${icon('alert')}</div><h2>Reject this application?</h2>
  <p class="muted">${q.svc} for ${q.cit} (${q.id}) will show the reason, and the citizen can submit a new application. This cannot be undone.</p>
  <form data-form="reject" novalidate class="col" style="margin-top:18px;gap:14px">
    <div class="field"><label for="rr">Reason *</label><select id="rr" data-req="Choose a reason"><option value="">Select reason</option><option>Eligibility criteria not met</option><option>Document is invalid or expired</option><option>Information does not match records</option><option>Duplicate application</option></select><span class="err"></span></div>
    <div class="field"><label for="rm">Explanation for the citizen *</label><textarea id="rm" data-req="Explain the reason" data-pattern="^[\\s\\S]{20,}$" data-perr="At least 20 characters"></textarea><span class="err"></span></div>
    <div class="foot"><button type="button" class="btn sec" data-close>Cancel</button><button class="btn danger" style="background:var(--rd);color:#fff;border-color:var(--rd)" type="submit">Reject application</button></div></form>`; };
FORMS.reject = async f => {
  const q = activeCase();
  await EdApi.workflowAction(q.id, 'reject', {
    reason: `${f.querySelector('#rr').value}: ${f.querySelector('#rm').value.trim()}`
  });
  closeDlg();
  toast('Application rejected.');
  go('officer/queue');
};

reg('officer/verify', 'Document verification screen', () => {
  const q = activeCase();
  const s = svcByName(q.svc) || SERVICES[0];
  const docs = q.documents && q.documents.length ? q.documents.map(d => [d.name, d.status, d.id]) : s.docs.map(d => [d[0], d[1], '']);
  const open = Math.max(0, docs.findIndex(d => d[1] !== 'ok'));
  const tabs = docs.map((d, i) => ['d' + i, d[0].split(' ').slice(0, 2).join(' ')]);
  return `
  <div class="row between wrap-x" style="margin-bottom:20px"><div><a href="#officer/review/${encodeURIComponent(q.id)}" class="btn ghost sm" style="margin-left:-8px">${icon('arrowL')} Back to application</a><h1 style="margin-top:8px">Verify documents</h1><p class="small muted mono" style="margin-top:4px">${esc(q.reference || q.id)} · ${esc(q.svc)} · Document ${open + 1} of ${docs.length}</p></div>${seg('doc', tabs, 'd' + open)}</div>
  <div class="grid g-side" style="align-items:start">
    <div class="card" style="background:#EEF1F5;padding:28px">
      <div class="row between" style="margin-bottom:14px"><span class="small muted strong" id="dLabel">${esc(docs[open]?.[0] || 'No document uploaded')}</span></div>
      <div class="doc-preview" style="max-width:520px;margin:0 auto;min-height:220px;align-items:center;justify-content:center;text-align:center">
        <div><div class="ico-tile" style="margin:0 auto 12px">${icon('file')}</div><p class="strong" style="color:var(--navy)">Protected applicant document</p><p class="small muted" style="margin:6px 0 16px">Download the original file to inspect it. Access is recorded in the audit log.</p><button class="btn sec" id="docDownload" ${docs[open]?.[2] ? '' : 'disabled'}>Download original</button><div class="err" id="docDownloadError" role="alert"></div></div>
      </div>
    </div>
    <aside class="card">
      <h3 style="margin-bottom:6px">Checks for this document</h3><p class="small muted" style="margin-bottom:16px">Mark each check you have confirmed against the original.</p>
      <div class="col" style="gap:12px;font-size:14px" id="chk">${['Name on the document matches the application','The scan is legible, including the date','The document is current','It matches this ' + q.svc].map(t => `<label class="check"><input type="checkbox"><span>${t}</span></label>`).join('')}</div>
      <div class="field" style="margin-top:20px"><label for="vn">Officer note</label><textarea id="vn" placeholder="Visible in the workflow history"></textarea></div>
      <div id="vError" class="err" role="alert"></div>
      <div class="col" style="gap:10px;margin-top:18px">
        <button class="btn ok block" id="vOk" disabled>${icon('check')} Mark as verified</button>
        <a class="btn danger block" href="#officer/correction/${encodeURIComponent(q.id)}">${icon('alert')} Flag for correction</a>
      </div></aside>
  </div>`;
}, root => {
    loadOfficerCase(root);
    const q = activeCase();
    const s = svcByName(q.svc) || SERVICES[0];
    const docs = q.documents && q.documents.length ? q.documents.map(d => [d.name, d.status, d.id]) : s.docs.map(d => [d[0], d[1], '']);
    const names = Object.fromEntries(docs.map((d, i) => ['d' + i, d[0]]));
    const checks = [...root.querySelectorAll('#chk input')], ok = root.querySelector('#vOk');
    let selected = Math.max(0, docs.findIndex(d => d[1] !== 'ok'));
    const sync = () => ok.disabled = !docs[selected]?.[2] || !checks.every(c => c.checked);
    checks.forEach(c => c.addEventListener('change', sync));
    ok.disabled = true;
    ok.addEventListener('click', async () => {
      const doc = docs[selected];
      if (!doc || !doc[2]) return;
      ok.disabled = true;
      try {
        await EdApi.verifyDocument(doc[2], {status: 'verified', note: root.querySelector('#vn').value.trim()});
        root.querySelector('#dStamp').hidden = false;
        toast('Document verification saved.');
      } catch (error) {
        root.querySelector('#vError').textContent = `Unable to verify document: ${error.message}`;
      } finally { sync(); }
    });
    root.addEventListener('seg', e => {
      selected = Number(e.detail.slice(1));
      root.querySelector('#dLabel').textContent = names[e.detail] || '';
      root.querySelector('#docDownload').disabled = !docs[selected]?.[2];
      checks.forEach(c => c.checked = false);
      sync();
    });
    root.querySelector('#docDownload').addEventListener('click', async event => {
      const doc = docs[selected];
      if (!doc || !doc[2]) return;
      const button = event.currentTarget;
      button.disabled = true;
      try {
        const blob = await EdApi.downloadDocument(doc[2]);
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = (q.documents.find(item => item.id === doc[2]) || {}).filename || 'application-document';
        link.click();
        URL.revokeObjectURL(url);
        root.querySelector('#docDownloadError').textContent = '';
      } catch (error) {
        root.querySelector('#docDownloadError').textContent = `Unable to download the document: ${error.message}`;
      } finally { button.disabled = !docs[selected]?.[2]; }
    });
  });

reg('officer/correction', 'Correction request interface', () => {
  const q = activeCase();
  const s = svcByName(q.svc) || SERVICES[0];
  const gap = (s.docs.find(d => d[1] === 'wait') || s.docs[0])[0];
  return `
  <div class="row between wrap-x" style="margin-bottom:20px"><div><a href="#officer/review/${q.id}" class="btn ghost sm" style="margin-left:-8px">${icon('arrowL')} Back to application</a><h1 style="margin-top:8px">Request correction</h1><p class="small muted mono" style="margin-top:4px">${q.id} · ${q.svc} · ${q.cit}</p></div></div>
  <form class="grid g-main" style="align-items:start" data-form="correction" novalidate>
    <div class="col" style="gap:20px">
      <div class="card flush"><div class="card-h line" style="padding:20px 24px"><div><h2>Fields to correct</h2><p class="small muted">Select the items the citizen needs to fix</p></div></div>
        <div class="tbl-wrap"><table class="table"><thead><tr><th style="width:44px"></th><th>Item</th><th>Currently submitted</th><th>Requested</th></tr></thead><tbody>
          ${s.docs.map(([a, st]) => `<tr><td><input type="checkbox" value="${esc(a)}" ${st !== 'ok' ? 'checked' : ''} aria-label="${esc(a)}" style="width:18px;height:18px;accent-color:var(--navy)"></td><td><b style="color:var(--navy);font-weight:600">${esc(a)}</b></td><td class="muted">${st === 'ok' ? 'Accepted' : 'Needs a clearer copy'}</td><td>${st === 'ok' ? 'No change' : 'Readable scan, all corners visible'}</td></tr>`).join('')}
        </tbody></table></div></div>
      <div class="card"><h2 style="margin-bottom:16px">Message to citizen</h2>
        <div class="form-grid">
          <div class="field"><label for="cr">Reason *</label><select id="cr" data-req="Choose a reason"><option value="">Select reason</option><option>Document unclear or incomplete</option><option>Details do not match records</option><option>Document expired</option></select><span class="err"></span></div>
          <div class="field"><label for="cd">Upload by *</label><input id="cd" type="date" value="2026-12-26" data-req="Choose a date"><span class="err"></span></div>
          <div class="field full"><label for="cm">Explanation *</label><textarea id="cm" data-req="Write a short explanation for the citizen">Please upload a clearer ${gap} for your ${q.svc}. Mobile photos are fine if they are flat and well lit.</textarea><span class="err"></span></div>
        </div></div>
    </div>
    <aside class="col" style="gap:20px;position:sticky;top:96px">
      <div class="card"><h3 style="margin-bottom:12px">Citizen will see</h3><div class="note-box" style="font-size:14px;color:var(--text);background:var(--bg);border-color:var(--line)"><b style="color:var(--navy)">Correction needed · ${q.id}</b><br>Upload a clearer ${gap} for your ${q.svc} by 26 Dec 2026. Your application stays active until then.</div></div>
      <div class="card"><h3 style="margin-bottom:6px">Clock</h3><p class="small muted">The application pauses while a correction is pending. Citizens have 14 days to respond.</p></div>
      <div class="col" style="gap:10px"><button class="btn block lg" type="submit">${icon('send')} Send correction request</button><button class="btn sec block" type="button" data-toast="Draft saved">Save as draft</button></div>
    </aside>
  </form>`;
}, root => loadOfficerCase(root));
FORMS.correction = async f => {
  const q = activeCase();
  await EdApi.workflowAction(q.id, 'correction', {
    reason: `${f.querySelector('#cr').value}: ${f.querySelector('#cm').value.trim()}`
  });
  toast('Correction request sent to citizen.');
  go('officer/queue');
};

reg('officer/decision', 'Application approval and rejection dialogs', () => {
  const q = activeCase();
  return `
  ${head('Decision confirmations', q.svc + ' · ' + q.id + ' · ' + q.cit + '. Both dialogs ask for confirmation first.')}
  <div class="grid g2" style="align-items:start;gap:28px">
    <div class="col" style="gap:14px"><div class="row between"><h3>Approve</h3><span class="tag">Confirmation</span></div>
      <div class="card" style="background:#EEF1F5;padding:28px"><div class="dialog" style="margin:0 auto;box-shadow:var(--shadow-lg)"><div class="ic good">${icon('ok')}</div><h2>Approve and issue certificate?</h2><p class="muted">${q.svc} for ${q.cit} (${q.id}) will be signed and sent to the citizen by SMS and email.</p><div class="field" style="margin-top:16px"><label>Remarks (optional)</label><textarea style="min-height:70px" placeholder="e.g. Verified in person on 15 Dec"></textarea></div><div class="foot"><button class="btn sec" data-toast="Cancelled">Cancel</button><button class="btn ok" data-toast="${q.svc} approved · certificate issued" data-then="officer/queue">Approve and issue</button></div></div></div></div>
    <div class="col" style="gap:14px"><div class="row between"><h3>Reject</h3><span class="tag">Requires reason</span></div>
      <div class="card" style="background:#EEF1F5;padding:28px"><div class="dialog" style="margin:0 auto;box-shadow:var(--shadow-lg)"><div class="ic bad">${icon('alert')}</div><h2>Reject this application?</h2><p class="muted">The citizen will see the reason and can submit a new application. This cannot be undone.</p><div class="field" style="margin-top:16px"><label>Reason *</label><select><option>Eligibility criteria not met</option><option>Document is invalid or expired</option></select></div><div class="field" style="margin-top:12px"><label>Explanation *</label><textarea style="min-height:70px" placeholder="At least 20 characters"></textarea></div><div class="foot"><button class="btn sec" data-toast="Cancelled">Cancel</button><button class="btn" style="background:var(--rd);border-color:var(--rd)" data-toast="Application rejected · citizen notified" data-then="officer/queue">Reject application</button></div></div></div></div>
  </div>
  <div class="card" style="margin-top:28px;display:flex;gap:14px;align-items:center;flex-wrap:wrap"><span class="small muted">Open the live dialogs from the review workspace:</span><a class="btn sec sm" href="#officer/review/${encodeURIComponent(q.id)}">Go to review workspace</a><button class="btn ghost sm" data-dlg="approve">Open approve dialog</button><button class="btn ghost sm" data-dlg="reject">Open reject dialog</button></div>`;
}, root => loadOfficerCase(root));

reg('officer/history', 'Workflow history', () => {
  const q = activeCase();
  const s = svcByName(q.svc) || SERVICES[0];
  return `
  <div class="row between wrap-x" style="margin-bottom:20px"><div><a href="#officer/review/${q.id}" class="btn ghost sm" style="margin-left:-8px">${icon('arrowL')} Back to application</a><h1 style="margin-top:8px">Workflow history</h1><p class="small muted mono" style="margin-top:4px">${q.id} · ${q.svc}</p></div><button class="btn sec sm" data-toast="History exported as PDF">${icon('download')} Export</button></div>
  <div class="grid g-side" style="align-items:start">
    <div class="card flush"><div class="toolbar">${seg('hf', [['all', 'All events'], ['ofc', 'Officer actions'], ['sys', 'System']], 'all')}</div>
      <div class="tbl-wrap"><table class="table"><thead><tr><th>When</th><th>Event</th><th>By</th><th>Status change</th></tr></thead><tbody id="historyRows">
        ${[['19 Dec, 09:12','Review opened','Anjali Rao', q.svc + ' opened','ofc'],['15 Dec, 16:02','Field verification note saved','Anjali Rao','—','ofc'],['13 Dec, 15:45','Documents checked','Anjali Rao','Pending → ' + (ST[q.st] ? ST[q.st][0] : q.st),'ofc'],['13 Dec, 09:00','Assigned to officer','System','Submitted → Pending','sys'],[q.sub === '—' ? '—' : q.sub,'Application submitted', q.cit,'Draft → Submitted','sys'],[q.sub === '—' ? '—' : q.sub,'Acknowledgement SMS sent','System','—','sys']].map(([w, e, b, ch, t]) => `<tr data-t="${t}"><td class="muted mono" style="white-space:nowrap">${w}</td><td><b style="color:var(--navy);font-weight:600">${e}</b></td><td>${b}</td><td class="small muted">${ch}</td></tr>`).join('')}
      </tbody></table></div></div>
    <aside class="card"><h3 style="margin-bottom:16px">Time in each stage</h3>
      ${[['Submitted','1 day',20],['Pending','1 day',20],['Under review','6 days',70],['Approval','—',0]].map(([n, d, p]) => `<div style="margin-bottom:16px"><div class="row between small" style="margin-bottom:6px"><span class="strong" style="color:var(--navy)">${n}</span><span class="muted">${d}</span></div>${bar(p)}</div>`).join('')}
      <div class="note-box">Average review time for ${q.svc} in your office is ${s.days > 7 ? '8.4' : '5.2'} days. The service standard is ${s.days} working days.</div></aside>
  </div>`;
  },
  root => {
    loadOfficerCase(root);
    root.addEventListener('seg', e => root.querySelectorAll('[data-t]').forEach(r => r.hidden = !(e.detail === 'all' || r.dataset.t === e.detail)));
    EdApi.applicationHistory(param()).then(items => {
      const body = root.querySelector('#historyRows');
      if (!body) return;
      body.innerHTML = items.map(event => {
      const system = !event.actor_email;
        const time = event.created_at || event.timestamp || '';
      const previous = event.from_status || '—';
      const current = event.to_status || '—';
      return `<tr data-t="${system ? 'sys' : 'ofc'}"><td class="muted mono" style="white-space:nowrap">${esc(time)}</td><td><b style="color:var(--navy);font-weight:600">${esc(event.action || event.event_type || 'Workflow update')}</b><div class="xs muted">${esc(event.notes || '')}</div></td><td>${esc(event.actor_email || (system ? 'System' : 'Officer'))}</td><td class="small muted">${esc(previous)} → ${esc(current)}</td></tr>`;
      }).join('') || '<tr><td colspan="4" class="muted">No workflow events recorded.</td></tr>';
    }).catch(error => {
      const body = root.querySelector('#historyRows');
      if (body) body.innerHTML = `<tr><td colspan="4" class="down">Unable to load workflow history: ${esc(error.message)}</td></tr>`;
    });
  });

reg('officer/workload', 'Workload and SLA monitoring', () => `
  ${head('Workload and SLA', 'Hyderabad Urban Revenue Office · this week')}
  <div class="grid g4" style="margin-bottom:20px">${oKpi('Open cases', '64', '<b class="up">−6</b> vs last week')}${oKpi('SLA compliance', '91%', 'Target 95%', 'down')}${oKpi('Average turnaround', '5.4 days', 'Service standard 7 days', 'up')}${oKpi('Breached this week', '3', 'All in Caste Certificate', 'down')}</div>
  <div class="grid g-main" style="align-items:start">
    <div class="card"><div class="card-h"><div><h2>Open cases by officer</h2><p class="small muted">Split by SLA status</p></div></div><div class="chart-box"><canvas id="wlChart" aria-label="Open cases by officer"></canvas></div></div>
    <div class="card" style="display:flex;flex-direction:column;gap:18px;align-items:center;justify-content:center;text-align:center">
      <div class="sla-ring" style="background:conic-gradient(var(--em) 0 ${91 * 3.6}deg, var(--gr-bg) 0)"><span>91%</span></div>
      <div><h3>SLA compliance</h3><p class="small muted" style="margin-top:4px">Target 95%. Clear 4 more cases on time to reach it.</p></div></div>
  </div>
  <div class="card flush" style="margin-top:20px"><div class="card-h line" style="padding:20px 24px"><h2>Team</h2><span class="small muted">6 officers</span></div>
    <div class="tbl-wrap"><table class="table"><thead><tr><th>Officer</th><th>Open</th><th>Due this week</th><th>Avg days</th><th>SLA</th><th>Load</th></tr></thead><tbody>
    ${[['Anjali Rao', 8, 3, 4.8, 96, 80], ['Rahul Verma', 11, 4, 5.9, 88, 92], ['Asha Kulkarni', 9, 2, 5.1, 94, 75], ['Kiran Goud', 12, 5, 6.6, 82, 100], ['Meera Nair', 7, 1, 4.2, 100, 58], ['Farhan Qureshi', 9, 2, 5.5, 91, 75]].map(([n, o, d, a, s, l]) => `<tr><td>${person(n)}</td><td>${o}</td><td>${d}</td><td>${a}</td><td><span class="strong ${s < 90 ? 'down' : 'up'}">${s}%</span></td><td style="min-width:160px">${bar(l, l > 90 ? 'no' : l > 75 ? 'wait' : '')}</td></tr>`).join('')}
    </tbody></table></div></div>`,
  root => chart(root.querySelector('#wlChart'), {type: 'bar', data: {labels: ['Anjali', 'Rahul', 'Asha', 'Kiran', 'Meera', 'Farhan'], datasets: [{label: 'On track', data: [5, 7, 7, 6, 7, 6], backgroundColor: '#172B4D', borderRadius: 4}, {label: 'At risk', data: [2, 3, 1, 3, 0, 2], backgroundColor: '#E0A94A', borderRadius: 4}, {label: 'Breached', data: [1, 1, 1, 3, 0, 1], backgroundColor: '#C2473B', borderRadius: 4}]}, options: {maintainAspectRatio: false, indexAxis: 'y', plugins: {legend: {position: 'bottom', labels: {boxWidth: 10, usePointStyle: true}}}, scales: {x: {stacked: true, grid: {color: '#EEF1F5'}}, y: {stacked: true, grid: {display: false}}}}}));

reg('officer/profile', 'Officer profile', () => `
  ${head('My profile', 'Your role, jurisdiction and working preferences.')}
  <div class="grid g-side" style="align-items:start">
    <div class="col" style="gap:20px">
      <div class="card"><div class="row" style="gap:20px;flex-wrap:wrap"><span class="avatar lg blue">AR</span><div style="flex:1;min-width:200px"><h2>${OFF}</h2><p class="muted">Revenue Officer · Hyderabad Urban</p><div class="row" style="margin-top:10px;gap:8px;flex-wrap:wrap">${badge('active')}<span class="tag">Employee ID TG-REV-HYD-1042</span></div></div><button class="btn sec sm" data-toast="Photo upload opened">Change photo</button></div></div>
      <div class="card"><h2 style="margin-bottom:16px">Details</h2><form class="form-grid" data-form="oprof" novalidate>
        <div class="field"><label for="op1">Full name</label><input id="op1" value="Anjali Rao" data-req="Enter your name"><span class="err"></span></div>
        <div class="field"><label for="op2">Official email</label><input id="op2" type="email" value="anjali.rao@revenue.gov.example" data-req="Enter your email"><span class="err"></span></div>
        <div class="field"><label for="op3">Designation</label><input id="op3" value="Revenue Officer" disabled></div>
        <div class="field"><label for="op4">Jurisdiction</label><input id="op4" value="Hyderabad Urban · Banjara Hills circle" disabled></div>
        <div class="full row" style="justify-content:flex-end"><button class="btn" type="submit">Save details</button></div></form></div>
    </div>
    <div class="col" style="gap:20px">
      <div class="card"><h3 style="margin-bottom:6px">Availability</h3><p class="small muted" style="margin-bottom:12px">Shown to your supervisor when assigning cases.</p><div class="toggle-row" style="padding-top:0"><span style="font-weight:500">Accepting new cases</span>${sw(true, 'Accepting new cases')}</div><div class="toggle-row"><span style="font-weight:500">Field visits this week</span>${sw(true, 'Field visits')}</div></div>
      <div class="card"><h3 style="margin-bottom:14px">This month</h3><dl class="kv" style="grid-template-columns:1fr auto;gap:12px;font-size:14px"><dt>Decisions made</dt><dd>41</dd><dt>Average turnaround</dt><dd>4.8 days</dd><dt>SLA compliance</dt><dd class="up">96%</dd></dl></div>
      <div class="card"><h3 style="margin-bottom:12px">Notifications</h3><div class="toggle-row" style="padding-top:0"><span style="font-weight:500">New assignments</span>${sw(true, 'New assignments')}</div><div class="toggle-row"><span style="font-weight:500">SLA reminders</span>${sw(true, 'SLA reminders')}</div></div>
    </div>
  </div>`);
FORMS.oprof = () => toast('Profile saved');
