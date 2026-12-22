/* Super Admin Portal — 13 screens */
const aKpi = (l, v, d, c = '') => `<div class="card kpi"><div class="small muted strong">${l}</div><div class="v">${v}</div><div class="d ${c}">${d}</div></div>`;
const ADM = 'Priya Sharma';
reg('admin/login', 'Administrator login', () => `
  <div style="text-align:center;margin-bottom:24px"><div class="ico-tile" style="margin:0 auto 14px;width:48px;height:48px">${icon('lock')}</div><h2>Administrator sign in</h2><p class="small muted" style="margin-top:4px">For authorised department and state administrators.</p></div>
  <form data-form="alog" novalidate class="col" style="gap:16px">
    <div class="field"><label for="am">Official email</label><input id="am" type="email" data-req="Enter your official email"><span class="err"></span></div>
    <div class="field"><label for="ap">Password</label><input id="ap" type="password" data-req="Enter your password"><span class="err"></span></div>
    <button class="btn block lg" type="submit">Sign in</button>
  </form>
  <p class="small muted" style="text-align:center;margin-top:18px">Citizen? <a href="#citizen/login" class="strong">Sign in here</a></p>`);
FORMS.alog = async f => {
  const data = await EdApi.login({
    email: f.querySelector('#am').value.trim(),
    password: f.querySelector('#ap').value
  });
  const result = data.user ? data : await EdApi.profile();
  const user = result.user || result;
  const role = String(user.role || '').toUpperCase();
  if (!['DEPARTMENT_ADMIN','DISTRICT_ADMIN','SUPER_ADMIN'].includes(role)) {
    await EdApi.logout();
    throw new Error('This account does not have administrator portal access.');
  }
  EdApi.setUser(user);
  S.user = user;
  S.loggedIn = true;
  go('admin/dashboard');
  toast('Signed in successfully.');
};
const DEPTS = ['Revenue','Municipal Administration','Transport','Social Welfare','Health & Family Welfare','Civil Supplies','Town Planning'];
const DISTRICTS = [['Hyderabad Urban',12, 'Live', 100, 1.8], ['Rangareddy',9, 'Live', 96, 1.1], ['Warangal Urban',6, 'Live', 88, 0.7], ['Karimnagar',5, 'Live', 84, 0.6], ['Nizamabad',4, 'Onboarding', 62, 0.2], ['Khammam',4, 'Onboarding', 48, 0.1]];
const CITIZENS = [['Mohammad Obaid ullah','Hyderabad Urban','12 Dec 2024',4,'verified','active'],['Lakshmi Devi','Warangal Urban','03 Mar 2025',2,'pending','active'],['Imran Ahmed','Hyderabad Urban','18 Jun 2025',6,'verified','active'],['Sunita Reddy','Rangareddy','22 Jan 2026',1,'verified','active'],['Rahul Verma','Karimnagar','09 Sep 2024',3,'verified','suspended'],['Meera Nair','Nizamabad','27 Feb 2026',2,'pending','inactive'],['Farhan Qureshi','Khammam','14 Apr 2026',1,'verified','active']];
const OFFICERS = [['Anjali Rao','Revenue Officer','Hyderabad Urban','Revenue',8,'active'],['Rahul Verma','Revenue Officer','Hyderabad Urban','Revenue',11,'active'],['Asha Kulkarni','Municipal Officer','Hyderabad Urban','Municipal Admin',9,'active'],['Kiran Goud','Transport Officer','Warangal Urban','Transport',12,'active'],['Meera Nair','Welfare Officer','Nizamabad','Social Welfare',7,'inactive']];
const SVC_ADM = [['Income Certificate','Revenue','₹0',7,'v3.2',true],['Residence Certificate','Revenue','₹0',5,'v2.8',true],['Caste Certificate','Social Welfare','₹0',15,'v4.0',true],['Birth Certificate Correction','Municipal Admin','₹20',7,'v1.9',true],['Driving Licence Renewal','Transport','₹450',3,'v5.1',true],['Trade Licence','Municipal Admin','₹1,500',21,'v2.2',false],['Water Connection','Municipal Water','₹2,000',30,'v1.4',true],['Building Permission','Town Planning','₹4,500',45,'v3.0',true]];
const SVC_CAT = ['Revenue','Municipal Admin','Transport','Social Welfare','Health & Family Welfare','Civil Supplies','Town Planning'];
const ADM_APPS = [['eDS-26-048213','Mohammad Obaid ullah','Income Certificate','Hyderabad Urban','Anjali Rao',3,6,'review'],['eDS-26-048177','Lakshmi Devi','Caste Certificate','Warangal Urban','Kiran Goud',4,17,'breach'],['eDS-26-048142','Imran Ahmed','Residence Certificate','Hyderabad Urban','Rahul Verma',2,9,'pending'],['eDS-26-048120','Sunita Reddy','Birth Certificate Correction','Rangareddy','Asha Kulkarni',2,6,'correction'],['eDS-26-048590','Mohammad Obaid ullah','Water Connection','Rangareddy','Unassigned',1,2,'submitted'],['eDS-26-047958','Kiran Goud','Trade Licence','Hyderabad Urban','Kiran Goud',3,12,'risk']];
const AUDIT = [['19 Dec 2026, 09:14:02','Anjali Rao','Officer','Viewed application','eDS-26-048213','Success','Workflow'],['19 Dec 2026, 08:58:41','Priya Sharma','Admin','Updated SLA policy (Caste Certificate)','SLA-CC-01','Success','Config'],['19 Dec 2026, 08:31:19','System','Service','Scheduled reminder sent (48 notices)','Batch 4421','Success','Workflow'],['18 Dec 2026, 22:05:12','Unknown','—','Failed sign-in, wrong one-time code','Citizen login','Blocked','Security'],['18 Dec 2026, 17:42:30','Rahul Verma','Officer','Approved application','eDS-26-047690','Success','Workflow'],['18 Dec 2026, 16:10:08','Priya Sharma','Admin','Suspended citizen account','CIT-4821-0219','Success','Security'],['18 Dec 2026, 11:03:55','Kiran Goud','Officer','Exported monthly report','RPT-TRANS-1210','Success','Data'],['17 Dec 2026, 14:27:46','Priya Sharma','Admin','Changed role for officer','OFF-TG-1142','Success','Config']];
const sevTag = c => `<span class="badge ${c === 'Success' ? 'b-ok' : c === 'Blocked' ? 'b-no' : 'b-wait'}">${c}</span>`;

reg('admin/dashboard', 'Admin dashboard', () => `
  ${head('Overview', 'Live statewide service performance')}
  <div class="grid g4" id="admKpis" style="margin-bottom:20px"><div class="card muted">Loading live performance metrics…</div></div>
  <div class="grid g-main" style="align-items:start">
    <div class="card"><div class="card-h"><div><h2>Applications by status</h2><p class="small muted">Current application totals</p></div></div><div class="chart-box"><canvas id="admLine" aria-label="Applications by status"></canvas></div></div>
    <div class="card"><h2 style="margin-bottom:4px">By service</h2><p class="small muted" style="margin-bottom:12px">Application totals by service</p><div class="chart-box sm"><canvas id="admDonut" aria-label="Applications by service"></canvas></div></div>
  </div>
  <div class="grid g-main" style="align-items:start;margin-top:20px">
    <div class="card flush"><div class="card-h line" style="padding:20px 24px"><h2>Needs attention</h2><a class="small strong" href="#admin/monitoring">Open monitoring</a></div>
      <div class="tbl-wrap"><table class="table"><thead><tr><th>Application</th><th>Service</th><th>District</th><th>Days open</th><th>Status</th></tr></thead><tbody id="adminAttention"><tr><td colspan="5" class="muted">Loading applications…</td></tr></tbody></table></div></div>
    <div class="card"><h2 style="margin-bottom:14px">Live data</h2><p class="small muted">Performance metrics and application activity are loaded from the service API. External integration health is not reported by this dashboard.</p></div>
  </div>`,
  root => {
    const showChartMessage = (selector, message) => {
      const canvas = root.querySelector(selector);
      if (canvas) canvas.parentElement.textContent = message;
    };
    const pickMetric = (data, keys) => {
      for (const key of keys) if (data[key] !== undefined && data[key] !== null) return Number(data[key]);
      return null;
    };
    EdApi.analytics().then(data => {
      const total = pickMetric(data, ['total_applications', 'applications_total', 'application_count']);
      const byStatus = data.by_status || {};
      const approved = Number(byStatus.approved || 0) + Number(byStatus.certificate_issued || 0);
      const rejected = Number(byStatus.rejected || 0);
      const averageSeconds = pickMetric(data, ['average_turnaround_seconds']);
      const turnaround = averageSeconds === null ? null : averageSeconds / 86400;
      const sla = pickMetric(data, ['on_time_rate_percent']);
      if (total === null || !Number.isFinite(total) || !Number.isFinite(approved) || !Number.isFinite(rejected)) {
        throw new Error('The analytics response is missing dashboard metrics.');
      }
      const decided = approved + rejected;
      const approvalRate = decided ? (approved / decided) * 100 : 0;
      root.querySelector('#admKpis').innerHTML =
        aKpi('Applications received', total.toLocaleString(), 'Current total') +
        aKpi('Approval rate', `${approvalRate.toFixed(1)}%`, 'Approved applications / decided applications') +
        aKpi('Average turnaround', turnaround === null ? '—' : `${turnaround.toFixed(1)} days`, 'Average processing time') +
        aKpi('On-time completion', sla === null ? '—' : `${sla.toFixed(1)}%`, 'Completed applications within SLA');
      const statuses = Object.entries(byStatus);
      if (statuses.length) {
        chart(root.querySelector('#admLine'), {type: 'bar', data: {
          labels: statuses.map(([status]) => status.replace(/_/g, ' ')),
          datasets: [{label: 'Applications', data: statuses.map(([, count]) => Number(count)), backgroundColor: '#172B4D', borderRadius: 6}]
        }, options: {maintainAspectRatio: false, plugins: {legend: {display: false}}, scales: {x: {grid: {display: false}}, y: {grid: {color: '#EEF1F5'}, beginAtZero: true}}}});
      } else showChartMessage('#admLine', 'No application status data is available.');
      const categories = data.by_service || [];
      if (Array.isArray(categories) && categories.length) {
        chart(root.querySelector('#admDonut'), {type: 'doughnut', data: {
          labels: categories.map(item => item.service__name || item.service_name || 'Other'),
          datasets: [{data: categories.map(item => Number(item.count || 0)), backgroundColor: ['#172B4D', '#426B91', '#8FB0CF', '#C9D6E5', '#E0A94A'], borderWidth: 0}]
        }, options: {maintainAspectRatio: false, cutout: '68%', plugins: {legend: {position: 'bottom', labels: {boxWidth: 10, usePointStyle: true}}}}});
      } else showChartMessage('#admDonut', 'Category data is not available.');
    }).catch(error => {
      const kpis = root.querySelector('#admKpis');
      if (kpis) kpis.innerHTML = `<div class="card down">Unable to load dashboard metrics: ${esc(error.message)}</div>`;
      showChartMessage('#admLine', 'Chart data is unavailable.');
      showChartMessage('#admDonut', 'Chart data is unavailable.');
    });
    EdApi.applications().then(items => {
      const body = root.querySelector('#adminAttention');
      if (!body) return;
      const attention = items.map(applicationFromApi).filter(item => {
        const due = new Date(item.dueAt).getTime();
        const active = !['approved', 'rejected', 'withdrawn'].includes(item.st);
        return /breach|correction|risk/i.test(item.st || '') || (active && Number.isFinite(due) && due < Date.now());
      }).slice(0, 5);
      body.innerHTML = attention.map(item => {
        const created = new Date(item.createdAt).getTime();
        const days = Number.isFinite(created) ? Math.max(0, Math.floor((Date.now() - created) / 86400000)) : '—';
        const due = new Date(item.dueAt).getTime();
        const status = Number.isFinite(due) && due < Date.now() ? 'breach' : item.st;
        return `<tr><td class="mono"><a href="#admin/monitoring" style="color:var(--navy);font-weight:600">${esc(item.reference)}</a></td><td>${esc(item.svc)}</td><td class="muted">${esc(item.dist)}</td><td>${days}</td><td>${badge(status)}</td></tr>`;
      }).join('') || '<tr><td colspan="5" class="muted">No applications currently need attention.</td></tr>';
    }).catch(error => {
      const body = root.querySelector('#adminAttention');
      if (body) body.innerHTML = `<tr><td colspan="5" class="down">Unable to load applications: ${esc(error.message)}</td></tr>`;
    });
  });

reg('admin/analytics', 'Analytics and reports', () => `
  ${head('Analytics and reports', 'Review application metrics and export filtered records.', '<button class="btn sec sm" id="analyticsExport">' + icon('download') + ' Export CSV</button>')}
  <div class="card" style="margin-bottom:20px;display:flex;gap:14px;flex-wrap:wrap;align-items:flex-end">
    <div class="field" style="min-width:160px"><label for="anStart">From</label><input id="anStart" class="input" type="date"></div>
    <div class="field" style="min-width:160px"><label for="anEnd">To</label><input id="anEnd" class="input" type="date"></div>
    <div class="field" style="min-width:180px"><label for="anDistrict">District</label><select id="anDistrict" class="input"><option value="">All districts</option></select></div>
    <div class="field" style="min-width:200px"><label for="anService">Service</label><select id="anService" class="input"><option value="">All services</option></select></div>
    <button class="btn sec" id="applyAnalytics" style="height:44px">Apply filters</button>
  </div>
  <div id="analyticsSummary" class="grid g4" style="margin-bottom:20px"><div class="card muted">Loading analytics…</div></div>
  <p class="small err" id="analyticsError" role="alert"></p>
  <div class="grid g-main" style="align-items:start">
    <div class="card"><div class="card-h"><div><h2>Applications by department</h2><p class="small muted">Application totals</p></div></div><div class="chart-box"><canvas id="anBar" aria-label="Applications by department"></canvas></div></div>
    <div class="card"><h2 style="margin-bottom:4px">Applications by status</h2><p class="small muted" style="margin-bottom:12px">Current totals</p><div class="chart-box sm"><canvas id="anDonut" aria-label="Applications by status"></canvas></div></div>
  </div>
  <div class="card flush" style="margin-top:20px"><div class="card-h line" style="padding:20px 24px"><h2>Applications by service</h2></div><div class="tbl-wrap"><table class="table"><thead><tr><th>Service</th><th class="num">Applications</th></tr></thead><tbody id="analyticsServices"><tr><td colspan="2" class="muted">Loading…</td></tr></tbody></table></div></div>`,
  root => {
    const filters = () => ({
      start: root.querySelector('#anStart').value,
      end: root.querySelector('#anEnd').value,
      district: root.querySelector('#anDistrict').value,
      service: root.querySelector('#anService').value
    });
    const load = async () => {
      const errorEl = root.querySelector('#analyticsError');
      errorEl.textContent = '';
      try {
        const data = await EdApi.analytics(Object.fromEntries(Object.entries(filters()).filter(([, value]) => value)));
        const summary = root.querySelector('#analyticsSummary');
        const average = data.average_turnaround_seconds == null ? '—' : `${(Number(data.average_turnaround_seconds) / 86400).toFixed(1)} days`;
        const onTime = data.on_time_rate_percent == null ? '—' : `${Number(data.on_time_rate_percent).toFixed(1)}%`;
        summary.innerHTML = [
          aKpi('Applications', Number(data.total_applications || 0).toLocaleString(), 'Matching filters'),
          aKpi('Pending', Number(data.pending || 0).toLocaleString(), 'Currently in workflow'),
          aKpi('Completed', Number(data.completed || 0).toLocaleString(), 'Decision recorded'),
          aKpi('Average turnaround', average, `On-time completion: ${onTime}`)
        ].join('');
        const departments = data.by_department || [];
        if (departments.length) chart(root.querySelector('#anBar'), {type: 'bar', data: {
          labels: departments.map(item => item.department__name),
          datasets: [{label: 'Applications', data: departments.map(item => Number(item.count)), backgroundColor: '#172B4D', borderRadius: 6}]
        }, options: {indexAxis: 'y', maintainAspectRatio: false, plugins: {legend: {display: false}}, scales: {x: {grid: {color: '#EEF1F5'}, beginAtZero: true}, y: {grid: {display: false}}}}});
        else root.querySelector('#anBar').parentElement.textContent = 'No department data for these filters.';
        const statuses = Object.entries(data.by_status || {});
        if (statuses.length) chart(root.querySelector('#anDonut'), {type: 'doughnut', data: {
          labels: statuses.map(([status]) => status.replace(/_/g, ' ')),
          datasets: [{data: statuses.map(([, count]) => Number(count)), backgroundColor: ['#172B4D', '#1D7555', '#C2473B', '#E0A94A', '#8FB0CF'], borderWidth: 0}]
        }, options: {maintainAspectRatio: false, cutout: '66%', plugins: {legend: {position: 'bottom', labels: {boxWidth: 10, usePointStyle: true}}}}});
        else root.querySelector('#anDonut').parentElement.textContent = 'No status data for these filters.';
        const serviceBody = root.querySelector('#analyticsServices');
        serviceBody.innerHTML = (data.by_service || []).map(item =>
          `<tr><td>${esc(item.service__name || 'Service')}</td><td class="num">${Number(item.count || 0).toLocaleString()}</td></tr>`
        ).join('') || '<tr><td colspan="2" class="muted">No service data for these filters.</td></tr>';
      } catch (failure) {
        root.querySelector('#analyticsSummary').innerHTML = `<div class="alert bad">Unable to load analytics: ${esc(failure.message)}</div>`;
        root.querySelector('#analyticsServices').innerHTML = '';
        errorEl.textContent = `Unable to load analytics: ${failure.message}`;
      }
    };
    Promise.all([EdApi.districts(), EdApi.services()]).then(([districts, services]) => {
      root.querySelector('#anDistrict').innerHTML += districts.map(item => `<option value="${esc(item.id)}">${esc(item.name)}</option>`).join('');
      root.querySelector('#anService').innerHTML += services.map(item => `<option value="${esc(item.id)}">${esc(item.name)}</option>`).join('');
    }).catch(error => {
      root.querySelector('#analyticsError').textContent = `Unable to load filters: ${error.message}`;
    }).finally(load);
    root.querySelector('#applyAnalytics').addEventListener('click', load);
    root.querySelector('#analyticsExport').addEventListener('click', async e => {
      e.currentTarget.disabled = true;
      try {
        const csv = await EdApi.exportAnalytics(Object.fromEntries(Object.entries(filters()).filter(([, value]) => value)));
        const url = URL.createObjectURL(new Blob([csv], {type: 'text/csv;charset=utf-8'}));
        const link = document.createElement('a');
        link.href = url;
        link.download = 'edistrict-analytics.csv';
        link.click();
        URL.revokeObjectURL(url);
      } catch (error) {
        root.querySelector('#analyticsError').textContent = `Unable to export analytics: ${error.message}`;
      } finally { e.currentTarget.disabled = false; }
    });
  });

reg('admin/citizens', 'Citizen management', () => `
  ${head('Citizen management', 'Sample data only. Account records and management actions are not connected to the API yet.', '<button class="btn sec sm" disabled>' + icon('download') + ' Export</button>')}
  <div class="card flush"><div class="toolbar"><div class="search" style="width:340px">${icon('search')}<input type="text" placeholder="Name, mobile or citizen ID" aria-label="Search citizens"></div>${seg('cz', [['a', 'All'], ['p', 'Verification pending'], ['s', 'Suspended']], 'a')}</div>
    <div class="tbl-wrap"><table class="table"><thead><tr><th>Citizen</th><th>District</th><th>Registered</th><th class="num">Applications</th><th>Verification</th><th>Status</th><th></th></tr></thead><tbody id="czB">
    ${CITIZENS.map(c => `<tr data-s="${c[5]}" data-v="${c[4]}"><td>${person(c[0], 'CIT-' + (4800 + CITIZENS.indexOf(c)) + '-0937')}</td><td>${c[1]}</td><td>${c[2]}</td><td class="num">${c[3]}</td><td>${c[4] === 'verified' ? badge('verified') : badge('pending')}</td><td>${badge(c[5])}</td><td class="num"><button class="btn sec sm" disabled>${c[5] === 'suspended' ? 'Restore' : 'Suspend'}</button></td></tr>`).join('')}
    </tbody></table></div><div class="pager"><span>Showing 7 of 1,240,315</span><span class="row" style="gap:6px"><button class="btn sec sm" disabled>Previous</button><button class="btn sec sm">Next</button></span></div></div>`,
  root => {
    const apply = (f) => root.querySelectorAll('#czB tr').forEach(tr => tr.hidden = !(f === 'a' || (f === 'p' && tr.dataset.v === 'pending') || (f === 's' && tr.dataset.s === 'suspended')));
    root.addEventListener('seg', e => apply(e.detail));
    root.querySelector('.search input').addEventListener('input', e => { const q = e.target.value.toLowerCase(); root.querySelectorAll('#czB tr').forEach(tr => tr.hidden = !tr.textContent.toLowerCase().includes(q)); });
  });
DLG.suspend = () => `<div class="ic bad">${icon('lock')}</div><h2>Suspend this citizen account?</h2><p class="muted">The citizen will be signed out and cannot submit applications until restored. Open applications stay active, and the citizen is told why by SMS.</p>
  <div class="field" style="margin-top:16px"><label for="sr">Reason (recorded in audit log) *</label><select id="sr" class="input"><option>Duplicate accounts</option><option>Suspected fraudulent documents</option><option>Requested by citizen</option></select></div>
  <div class="foot"><button class="btn sec" data-close>Cancel</button><button class="btn danger" data-toast="Account suspended · action logged" data-close>Suspend account</button></div>`;

reg('admin/officers', 'Officer management', () => `
  ${head('Officer management', 'Sample data only. Staff accounts and access changes are not connected to the API yet.', '<button class="btn sm" disabled>' + icon('plus') + ' Invite officer</button>')}
  <div class="card flush"><div class="toolbar"><div class="search" style="width:320px">${icon('search')}<input type="text" placeholder="Name or officer ID" aria-label="Search officers"></div><div class="row small muted">${OFFICERS.length} officers · 1 inactive</div></div>
  <div class="tbl-wrap"><table class="table"><thead><tr><th>Officer</th><th>Role</th><th>Jurisdiction</th><th>Department</th><th class="num">Open cases</th><th>Status</th><th></th></tr></thead><tbody>
  ${OFFICERS.map(o => `<tr><td>${person(o[0], 'TG-REV-' + o[2].slice(0, 3).toUpperCase() + '-' + (1000 + OFFICERS.indexOf(o)))}</td><td>${o[1]}</td><td>${o[2]}</td><td class="muted">${o[3]}</td><td class="num">${o[4]}</td><td>${badge(o[5])}</td><td class="num"><button class="btn sec sm" disabled>Edit access</button></td></tr>`).join('')}
  </tbody></table></div></div>`);
DLG.invite = () => `<h2>Invite an officer</h2><p class="muted small" style="margin-bottom:18px">They will receive an invitation to set up two-step sign in.</p>
  <form data-form="invite" novalidate class="form-grid">
    <div class="field full"><label for="iv1">Full name *</label><input id="iv1" type="text" data-req="Enter the full name"><span class="err"></span></div>
    <div class="field full"><label for="iv2">Official email *</label><input id="iv2" type="email" data-req="Enter an official email"><span class="err"></span></div>
    <div class="field"><label for="iv3">Role</label><select id="iv3" class="input"><option>Revenue Officer</option><option>Municipal Officer</option><option>Transport Officer</option></select></div>
    <div class="field"><label for="iv4">Jurisdiction</label><select id="iv4" class="input"><option>Hyderabad Urban</option><option>Rangareddy</option><option>Warangal Urban</option></select></div>
    <div class="full row" style="justify-content:flex-end;gap:10px"><button type="button" class="btn sec" data-close>Cancel</button><button class="btn" type="submit">Send invitation</button></div></form>`;
FORMS.invite = () => { closeDlg(); toast('Invitation sent'); };
DLG.adddept = () => `<h2>Add department</h2><p class="muted small" style="margin-bottom:18px">Departments can then own services, officers and SLA targets.</p>
  <div class="form-grid"><div class="field full"><label for="dn">Department name *</label><input id="dn" class="input" placeholder="e.g. Labour and Employment"></div><div class="field full"><label for="dh">Head of department</label><input id="dh" class="input" placeholder="Name"></div>
  <div class="full row" style="justify-content:flex-end;gap:10px"><button class="btn sec" data-close>Cancel</button><button class="btn" data-toast="Department created" data-close>Create department</button></div></div>`;

reg('admin/departments', 'Department management', () => `
  ${head('Departments', 'Sample data only. Department records and management actions are not connected to the API yet.', '<button class="btn sm" disabled>' + icon('plus') + ' Add department</button>')}
  <div class="grid g3">
  ${[['Revenue','Dr. S. Murthy','14','52','96%'],['Municipal Administration','R. Pillai','11','38','91%'],['Transport','K. Naidu','6','24','94%'],['Social Welfare','A. Begum','9','31','88%'],['Health & Family Welfare','Dr. L. Iyer','8','27','97%'],['Civil Supplies','P. Rao','5','19','90%'],['Town Planning','V. Sastry','4','12','86%']].map(([n, h, s, o, sla]) => `
    <div class="card dept"><div class="row between"><div class="ico-tile">${icon('building')}</div>${+sla.slice(0, -1) < 90 ? badge('risk') : badge('active')}</div>
      <div><h3>${n}</h3><p class="small muted" style="margin-top:4px">Head: ${h}</p></div>
      <div class="row" style="gap:22px;font-size:13px"><div><b style="display:block;font-size:20px;color:var(--navy)">${s}</b><span class="muted">services</span></div><div><b style="display:block;font-size:20px;color:var(--navy)">${o}</b><span class="muted">officers</span></div><div><b style="display:block;font-size:20px;color:${+sla.slice(0, -1) < 90 ? 'var(--rd)' : 'var(--navy)'}">${sla}</b><span class="muted">SLA</span></div></div>
      <div class="row between" style="margin-top:auto;padding-top:12px;border-top:1px solid var(--line)"><span class="small muted">Sample data</span><button class="btn ghost sm" disabled>Manage</button></div></div>`).join('')}
  </div>`);

reg('admin/districts', 'District management', () => `
  ${head('Districts', 'Sample data only. District records and management actions are not connected to the API yet.', '<button class="btn sm" disabled>' + icon('plus') + ' Onboard district</button>')}
  <div class="card flush"><div class="tbl-wrap"><table class="table"><thead><tr><th>District</th><th>Status</th><th class="num">Service centres</th><th>Onboarding</th><th class="num">Applications / month</th><th>Live</th></tr></thead><tbody>
  ${DISTRICTS.map(d => `<tr><td><div class="person"><span class="avatar sm" style="background:var(--blue-100);color:var(--blue)">${icon('map')}</span><div><b>${d[0]}</b><span>Telangana</span></div></div></td><td>${badge(d[2] === 'Live' ? 'active' : 'pending')}</td><td class="num">${d[1]}</td><td style="min-width:200px"><div class="row between xs muted" style="margin-bottom:6px"><span>${d[3]}% complete</span></div>${bar(d[3], d[3] < 60 ? 'wait' : '')}</td><td class="num">${(d[4] * 10000).toLocaleString('en-IN')}</td><td><button class="switch" disabled aria-checked="${d[2] === 'Live'}" aria-label="${d[0]} live"></button></td></tr>`).join('')}
  </tbody></table></div></div>`);

reg('admin/services', 'Government service management', () => `
  ${head('Government services', 'Configure services available through the citizen portal.', '<button class="btn sm" data-toast="Service creation is not available yet">' + icon('plus') + ' New service</button>')}
  <div class="card flush"><div class="toolbar"><div class="search" style="width:320px">${icon('search')}<input type="text" placeholder="Search services" aria-label="Search services"></div>${seg('sc', [['all','All'],['live','Live'],['draft','Drafts']], 'all')}</div>
  <p class="small muted" role="status" id="svcAdminStatus" style="padding:0 20px"></p>
  <div class="tbl-wrap"><table class="table"><thead><tr><th>Service</th><th>Department</th><th>Fee</th><th class="num">Target days</th><th>Published</th><th></th></tr></thead><tbody id="svcAdminRows"></tbody></table></div></div>`,
  root => {
    let rows = [];
    let filter = 'all';
    let query = '';
    const body = root.querySelector('#svcAdminRows');
    const status = root.querySelector('#svcAdminStatus');
    const apply = () => body.querySelectorAll('tr').forEach(tr => {
      const active = tr.dataset.active === 'true';
      tr.hidden = !((filter === 'all' || (filter === 'live' && active) || (filter === 'draft' && !active)) &&
        (!query || tr.textContent.toLowerCase().includes(query)));
    });
    const draw = () => {
      body.innerHTML = rows.map(s => `<tr data-active="${s.isActive}"><td><b style="color:var(--navy);font-weight:600">${esc(s.n)}</b></td><td class="muted">${esc(s.d)}</td><td>${rupee(s.fee)}</td><td class="num">${esc(s.days)}</td><td>${badge(s.isActive ? 'active' : 'draft')}</td><td class="num"><button class="btn sec sm" data-service-toggle="${esc(s.id)}" data-next="${!s.isActive}">${s.isActive ? 'Unpublish' : 'Publish'}</button></td></tr>`).join('');
      apply();
    };
    const load = async () => {
      status.textContent = 'Loading services…';
      try {
        rows = (await EdApi.adminServices()).map(serviceFromApi);
        status.textContent = rows.length ? `${rows.length} services loaded from the API.` : 'No services are configured yet.';
        draw();
      } catch (error) {
        body.innerHTML = '';
        status.textContent = `Unable to load services: ${error.message}`;
      }
    };
    root.addEventListener('seg', e => { filter = e.detail; apply(); });
    root.querySelector('.search input').addEventListener('input', e => { query = e.target.value.trim().toLowerCase(); apply(); });
    root.addEventListener('click', async e => {
      const button = e.target.closest('[data-service-toggle]');
      if (!button) return;
      button.disabled = true;
      try {
        await EdApi.updateService(button.dataset.serviceToggle, {is_active: button.dataset.next === 'true'});
        await load();
      } catch (error) {
        status.textContent = `Unable to update service: ${error.message}`;
        button.disabled = false;
      }
    });
    load();
  });

/* Dynamic form configuration */
const FT = {text: 'Short text', number: 'Number', date: 'Date', select: 'Dropdown', upload: 'File upload'};
let FLD = [{l: 'Full name', t: 'text', r: true}, {l: 'Date of birth', t: 'date', r: true}, {l: 'District', t: 'select', r: true}, {l: 'Annual family income', t: 'select', r: true}, {l: 'Supporting document', t: 'upload', r: false}];
const fInput = f => f.t === 'select' ? '<select class="input"><option>Select</option></select>' : f.t === 'upload' ? '<div class="drop" style="padding:16px"><span class="small muted">Choose file</span></div>' : `<input class="input" type="${f.t === 'date' ? 'date' : 'text'}">`;
function renderPrev(root) { root.querySelector('#prev').innerHTML = FLD.map(f => `<div class="field"><label>${esc(f.l) || 'Untitled'}${f.r ? ' <span style="color:var(--rd)">*</span>' : ''}</label>${fInput(f)}</div>`).join(''); }
function renderFld(root) {
  root.querySelector('#flist').innerHTML = FLD.map((f, i) => `<div class="fld-row ${f.r ? 'on' : ''}"><span class="grip">${icon('list')}</span><input class="input" style="height:38px" value="${esc(f.l)}" data-l="${i}" aria-label="Field label"><select class="input" style="height:38px;width:auto" data-t="${i}" aria-label="Field type">${Object.entries(FT).map(([k, v]) => `<option value="${k}" ${k === f.t ? 'selected' : ''}>${v}</option>`).join('')}</select><div class="row" style="gap:8px"><span class="xs muted">Required</span><button class="switch" data-rq="${i}" aria-checked="${f.r}" aria-label="Required"></button><button class="icon-btn" data-del="${i}" aria-label="Remove field">${icon('trash')}</button></div></div>`).join('');
  renderPrev(root);
}
reg('admin/forms', 'Dynamic form configuration', () => `
  ${head('Dynamic forms', 'Local preview only. Changes are not saved or published to the citizen portal.', '<button class="btn sec sm" disabled>Save draft</button><button class="btn sm" disabled>Publish</button>')}
  <div class="grid g-side" style="align-items:start;gap:24px">
    <div class="card"><div class="card-h"><div><h2>Form fields</h2><p class="small muted">Edit labels, types and requirements</p></div><div class="row"><select id="ftype" class="input" style="width:170px;height:38px">${Object.entries(FT).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select><button class="btn sm" id="addF">${icon('plus')} Add field</button></div></div>
      <div class="col" id="flist" style="gap:10px"></div></div>
    <div class="card" style="background:#F3F5F8"><div class="row between" style="margin-bottom:14px"><span class="small strong muted">Citizen preview</span><span class="tag">Step 1 of 2</span></div>
      <div class="card" style="padding:24px"><h3 style="margin-bottom:4px">Income Certificate</h3><p class="small muted" style="margin-bottom:18px">Personal details</p><div class="col" id="prev" style="gap:16px"></div></div></div>
  </div>`,
  root => {
    renderFld(root);
    root.addEventListener('input', e => { const i = e.target.dataset.l; if (i !== undefined) { FLD[i].l = e.target.value; renderPrev(root); } });
    root.addEventListener('change', e => { const i = e.target.dataset.t; if (i !== undefined) { FLD[i].t = e.target.value; renderFld(root); } });
    root.addEventListener('click', e => {
      const rq = e.target.closest('[data-rq]'), del = e.target.closest('[data-del]');
      if (rq) { FLD[rq.dataset.rq].r = !FLD[rq.dataset.rq].r; renderFld(root); }
      if (del) { FLD.splice(del.dataset.del, 1); renderFld(root); }
      if (e.target.closest('#addF')) { FLD.push({l: 'New field', t: root.querySelector('#ftype').value, r: false}); renderFld(root); toast('Field added at the end of the form'); }
    });
  });

registerNotificationScreen('admin/notifications', 'Notifications');

reg('admin/monitoring', 'Application monitoring', () => `
  ${head('Application monitoring', 'Applications currently visible to your account, with deadlines derived from the service SLA.', '')}
  <div class="grid g4" id="monitorKpis" style="margin-bottom:20px"><div class="card muted">Loading applications…</div></div>
  <div class="card flush"><div class="toolbar">${seg('mf', [['all', 'All'], ['risk', 'At risk'], ['breach', 'Breached'], ['stuck', 'Stuck']], 'all')}<div class="search" style="width:300px">${icon('search')}<input type="text" placeholder="Reference, service or citizen" aria-label="Search applications"></div></div>
  <p class="small muted" role="status" id="monitorStatus" style="padding:0 20px"></p>
  <div class="tbl-wrap"><table class="table"><thead><tr><th>Reference</th><th>Citizen and service</th><th>District</th><th>Officer</th><th>Stage</th><th class="num">Days open</th><th>Status</th><th></th></tr></thead><tbody id="mB">
  <tr><td colspan="8" class="muted">Loading…</td></tr>
  </tbody></table></div></div>`,
  root => {
    let rows = [];
    let filter = 'all';
    let query = '';
    const body = root.querySelector('#mB');
    const render = () => {
      const now = Date.now();
      const marked = rows.map(item => {
        const due = new Date(item.dueAt).getTime();
        const created = new Date(item.createdAt).getTime();
        const active = !['approved', 'rejected', 'withdrawn', 'certificate_issued'].includes(item.st);
        const overdue = active && Number.isFinite(due) && due < now;
        const atRisk = active && Number.isFinite(due) && due >= now && due <= now + 48 * 3600000;
        const stuck = active && Number.isFinite(created) && created < now - 5 * 86400000;
        return {...item, overdue, atRisk, stuck, days: Number.isFinite(created) ? Math.max(0, Math.floor((now - created) / 86400000)) : '—'};
      });
      const active = marked.filter(row => !['approved', 'rejected', 'withdrawn', 'certificate_issued'].includes(row.st));
      root.querySelector('#monitorKpis').innerHTML = [
        aKpi('In progress', active.length, 'Visible applications'),
        aKpi('At risk', marked.filter(row => row.atRisk).length, 'Due within 48 hours', 'down'),
        aKpi('SLA breached', marked.filter(row => row.overdue).length, 'Past the service deadline', 'down'),
        aKpi('Stuck over 5 days', marked.filter(row => row.stuck).length, 'Active applications')
      ].join('');
      const visible = marked.filter(row => {
        const matchesFilter = filter === 'all' || (filter === 'risk' && row.atRisk) || (filter === 'breach' && row.overdue) || (filter === 'stuck' && row.stuck);
        return matchesFilter && (!query || `${row.reference} ${row.cit} ${row.svc}`.toLowerCase().includes(query));
      });
      body.innerHTML = visible.map(row => {
        const status = row.overdue ? 'breach' : row.atRisk ? 'risk' : row.st;
        return `<tr><td class="mono" style="color:var(--navy);font-weight:600">${esc(row.reference)}</td><td>${person(row.cit, row.svc)}</td><td class="muted">${esc(row.dist)}</td><td>${esc(row.off)}</td><td>${esc(row.st)}</td><td class="num">${row.days}</td><td>${badge(status)}</td><td></td></tr>`;
      }).join('') || '<tr><td colspan="8" class="muted">No matching applications.</td></tr>';
      root.querySelector('#monitorStatus').textContent = `${visible.length} of ${rows.length} applications shown.`;
    };
    EdApi.applications().then(items => { rows = items.map(applicationFromApi); render(); }).catch(error => {
      root.querySelector('#monitorKpis').innerHTML = `<div class="alert bad">Unable to load applications: ${esc(error.message)}</div>`;
      root.querySelector('#monitorStatus').textContent = `Unable to load applications: ${error.message}`;
      body.innerHTML = '';
    });
    root.addEventListener('seg', event => { filter = event.detail; render(); });
    root.querySelector('.search input').addEventListener('input', event => { query = event.target.value.trim().toLowerCase(); render(); });
  });
DLG.reassign = () => `<h2>Reassign application</h2><p class="muted small" style="margin-bottom:18px">eDS-26-048177 · Caste Certificate, currently with Kiran Goud (12 open cases)</p>
  <div class="col" style="gap:10px">${[['Asha Kulkarni', 'Municipal Officer · 9 open', true], ['Rahul Verma', 'Revenue Officer · 11 open', false], ['Anjali Rao', 'Revenue Officer · 8 open', false]].map(([n, s, c]) => `<label class="radio-card"><input type="radio" name="ro" ${c ? 'checked' : ''}><span><b style="display:block;color:var(--navy)">${n}</b><span class="xs muted">${s}</span></span></label>`).join('')}</div>
  <div class="field" style="margin-top:14px"><label for="rz">Reason</label><input id="rz" class="input" placeholder="e.g. Officer on leave"></div>
  <div class="foot"><button class="btn sec" data-close>Cancel</button><button class="btn" data-toast="Application reassigned · officer notified" data-close>Reassign</button></div>`;

reg('admin/sla', 'SLA management', () => `
  ${head('SLA management', 'Sample data only. SLA policy changes are not connected to the API yet.', '<button class="btn sm" disabled>Publish changes</button>')}
  <div class="grid g-main" style="align-items:start">
    <div class="card flush"><div class="card-h line" style="padding:20px 24px"><h2>Service targets</h2><span class="small muted">Working days</span></div>
      <div class="tbl-wrap"><table class="table"><thead><tr><th>Service</th><th class="num">Target</th><th class="num">Warn at</th><th>Escalate to</th><th>Compliance</th></tr></thead><tbody>
      ${[['Income Certificate', 7, 5, 'Tahsildar', 94], ['Caste Certificate', 15, 12, 'Revenue Divisional Officer', 82], ['Driving Licence Renewal', 3, 2, 'RTO', 97], ['Trade Licence', 21, 16, 'Municipal Commissioner', 89], ['Building Permission', 45, 35, 'Chief Planner', 86]].map(([s, t, w, e, c]) => `<tr><td><b style="color:var(--navy);font-weight:600">${s}</b></td><td class="num"><input class="input" type="number" value="${t}" style="width:84px;height:38px;display:inline-block" aria-label="Target days"></td><td class="num"><input class="input" type="number" value="${w}" style="width:84px;height:38px;display:inline-block" aria-label="Warning days"></td><td class="small">${e}</td><td style="min-width:150px"><div class="row between xs" style="margin-bottom:6px"><span class="strong ${c < 90 ? 'down' : 'up'}">${c}%</span><span class="muted">target 95%</span></div>${bar(c, c < 90 ? 'no' : '')}</td></tr>`).join('')}
      </tbody></table></div></div>
    <div class="card"><h2 style="margin-bottom:6px">Escalation path</h2><p class="small muted" style="margin-bottom:18px">Applied automatically when a case reaches each stage</p>
      <ol class="tl">
        <li class="done"><span class="n">${icon('check')}</span><div class="t">Warning at 70% of target</div><div class="m">Officer receives an in-app and SMS alert</div></li>
        <li class="done"><span class="n">${icon('check')}</span><div class="t">Target reached</div><div class="m">Supervisor is copied and the case is flagged</div></li>
        <li class="cur"><span class="n"><i></i></span><div class="t">Breach plus 2 days</div><div class="m">Escalated to the district head, and reassignment is offered</div></li>
        <li class="todo"><span class="n"></span><div class="t">Breach plus 7 days</div><div class="m">Reported to the Chief Secretary's dashboard</div></li>
      </ol></div>
  </div>`);

reg('admin/audit', 'Audit logs', () => `
  ${head('Audit logs', 'Recorded account, workflow, and configuration events.', '')}
  <div class="card flush"><div class="toolbar">${seg('au', [['all', 'All'], ['Security', 'Security'], ['Workflow', 'Workflow'], ['Config', 'Configuration'], ['Data', 'Data access']], 'all')}
    <div class="search" style="width:260px">${icon('search')}<input type="text" placeholder="User, action or record" aria-label="Search logs"></div></div>
  <p class="small muted" role="status" id="auditStatus" style="padding:0 20px"></p>
  <div class="tbl-wrap"><table class="table"><thead><tr><th>Time</th><th>User</th><th>Action</th><th>Record</th><th>Details</th></tr></thead><tbody id="auB"><tr><td colspan="5" class="muted">Loading audit logs…</td></tr></tbody></table></div></div>`,
  root => {
    let rows = [];
    let category = 'all';
    let query = '';
    const body = root.querySelector('#auB');
    const status = root.querySelector('#auditStatus');
    const categoryFor = action => {
      if (/service|department|district|sla_policy|faq|announcement|user\.role|user\.created/.test(action)) return 'Config';
      if (/application\.|document\.verified|grievance\.|certificate\.demo_issued/.test(action)) return 'Workflow';
      if (/document\.(downloaded|uploaded)|certificate\.downloaded/.test(action)) return 'Data';
      return 'Security';
    };
    const draw = () => {
      const visible = rows.filter(row => (category === 'all' || categoryFor(row.action) === category) &&
        (!query || `${row.actor_email} ${row.action} ${row.target_type} ${row.target_id}`.toLowerCase().includes(query)));
      body.innerHTML = visible.map(row => {
        const time = new Date(row.created_at);
        const when = Number.isFinite(time.getTime()) ? time.toLocaleString() : row.created_at;
        const details = row.metadata && Object.keys(row.metadata).length ? JSON.stringify(row.metadata) : '—';
        return `<tr data-c="${categoryFor(row.action)}"><td class="mono small muted" style="white-space:nowrap">${esc(when)}</td><td><b style="color:var(--navy);font-weight:600">${esc(row.actor_email || 'System')}</b></td><td>${esc(row.action)}</td><td class="mono small">${esc(row.target_type)} #${esc(row.target_id)}</td><td class="small muted">${esc(details)}</td></tr>`;
      }).join('') || '<tr><td colspan="5" class="muted">No matching events.</td></tr>';
      status.textContent = `${visible.length} audit events on this page.`;
    };
    EdApi.auditLogs().then(data => { rows = data; draw(); }).catch(error => {
      status.textContent = `Unable to load audit logs: ${error.message}`;
      body.innerHTML = '';
    });
    root.addEventListener('seg', event => { category = event.detail; draw(); });
    root.querySelector('.search input').addEventListener('input', event => { query = event.target.value.trim().toLowerCase(); draw(); });
  });

reg('admin/settings', 'System settings', () => `
  ${head('System settings', 'Platform-wide configuration. Changes are logged and take effect within a few minutes.')}
  <div class="grid g-side" style="align-items:start">
    <div class="card" style="padding:12px">${['General|g|Portal and locale', 'Security|s|Sign-in and sessions', 'Notifications|n|SMS, email and push', 'Integrations|i|DigiLocker, payments, gateways', 'Maintenance|m|Scheduled downtime'].map((x, i) => { const [t, k, d] = x.split('|'); return `<button data-tabs-side="${k}" class="row" style="width:100%;border:0;background:${i === 0 ? 'var(--blue-50)' : 'transparent'};text-align:left;padding:12px 14px;border-radius:8px;cursor:pointer;margin-bottom:4px;color:var(--navy)" onclick="document.querySelectorAll('[data-pane2]').forEach(p=>p.hidden=p.dataset.pane2!=='${k}');this.parentElement.querySelectorAll('button').forEach(b=>b.style.background='transparent');this.style.background='var(--blue-50)'"><span class="col" style="gap:2px"><b style="font-weight:600">${t}</b><span class="xs muted">${d}</span></span></button>`; }).join('')}</div>
    <div class="col" style="gap:20px">
      <div class="card" data-pane2="g"><h2 style="margin-bottom:16px">General</h2><div class="form-grid">
        <div class="field"><label for="st1">Portal name</label><input id="st1" class="input" value="Smart e-District 2.0"></div>
        <div class="field"><label for="st2">Default language</label><select id="st2" class="input"><option>English</option><option>Telugu</option><option>Hindi</option><option>Urdu</option></select></div>
        <div class="field"><label for="st3">Time zone</label><select id="st3" class="input"><option>(GMT+05:30) India Standard Time</option></select></div>
        <div class="field"><label for="st4">Working days</label><select id="st4" class="input"><option>Monday to Saturday</option><option>Monday to Friday</option></select></div></div></div>
      <div class="card" data-pane2="s" hidden><h2 style="margin-bottom:6px">Security</h2>
        <div class="toggle-row"><div><b style="color:var(--navy)">Require two-step sign in for officers</b><div class="xs muted">Applies to every officer and admin account</div></div>${sw(true, 'Two-step for officers')}</div>
        <div class="toggle-row"><div><b style="color:var(--navy)">Lock sessions after inactivity</b><div class="xs muted">Officers are signed out after 30 minutes</div></div>${sw(true, 'Session lock')}</div>
        <div class="toggle-row"><div><b style="color:var(--navy)">Restrict admin access to office network</b><div class="xs muted">Blocks admin sign in from outside approved ranges</div></div>${sw(false, 'Network restriction')}</div></div>
      <div class="card" data-pane2="n" hidden><h2 style="margin-bottom:6px">Notifications</h2>
        <div class="toggle-row"><span style="font-weight:500">SMS for every status change</span>${sw(true, 'SMS status')}</div><div class="toggle-row"><span style="font-weight:500">Email receipts for payments</span>${sw(true, 'Email receipts')}</div><div class="toggle-row"><span style="font-weight:500">Push alerts for officers at SLA warning</span>${sw(true, 'Officer alerts')}</div></div>
      <div class="card flush" data-pane2="i" hidden><div class="card-h line" style="padding:20px 24px"><h2>Integrations</h2></div>
        ${[['DigiLocker','Document fetch and verification','Connected','active'],['Payment gateway','Fees and receipts','Connected','active'],['SMS gateway','One-time codes and alerts','Degraded','pending'],['Mee Seva network','Centre appointments','Not connected','draft']].map(([n, d, s, c]) => `<div class="row between" style="padding:18px 24px;border-bottom:1px solid var(--line);gap:12px;flex-wrap:wrap"><div><b style="color:var(--navy);font-weight:600">${n}</b><div class="xs muted">${d}</div></div><div class="row">${badge(c)}<button class="btn sec sm" data-toast="Connection settings opened">Configure</button></div></div>`).join('')}</div>
      <div class="card" data-pane2="m" hidden><h2 style="margin-bottom:6px">Maintenance</h2><p class="small muted" style="margin-bottom:16px">Citizens see a notice ahead of scheduled downtime. Officers can still sign in.</p><div class="form-grid"><div class="field"><label for="mt1">Start</label><input id="mt1" type="date" class="input" value="2027-01-03"></div><div class="field"><label for="mt2">Duration</label><select id="mt2" class="input"><option>30 minutes</option><option>2 hours</option></select></div></div></div>
      <div class="card row between wrap-x" style="padding:16px 24px;position:sticky;bottom:16px;box-shadow:var(--shadow-lg)"><span class="small muted">Settings are a local preview; changes are not persisted.</span><div class="row"><button class="btn sec sm" disabled>Discard</button><button class="btn sm" disabled>Save changes</button></div></div>
    </div>
  </div>`);
