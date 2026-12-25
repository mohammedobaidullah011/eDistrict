/* Citizen Portal â€” 17 screens */
const currentProfile = () => {
  const user = S.user || {};
  return {user, profile: user.citizen_profile || user.profile || user};
};
const currentName = () => {
  const {user} = currentProfile();
  return user.full_name || [user.first_name, user.last_name].filter(Boolean).join(' ') || user.email || '';
};
const rupee = n => n ? 'â‚¹' + n.toLocaleString('en-IN') : 'Free';
const docWord = st => st === 'ok' ? 'Verified' : st === 'wait' ? 'Missing' : 'Optional';
const docBadge = st => `<span class="badge ${st === 'ok' ? 'b-ok' : st === 'wait' ? 'b-wait' : 'b-draft'}">${docWord(st)}</span>`;
const svcOf = a => svcByName(a.svc) || SERVICES[0];
const stepper = (cur, labels = STEPS) => `<ol class="steps" aria-label="Application progress">${labels.map((s, i) => `<li class="${i < cur ? 'done' : i === cur ? 'cur' : ''}"><span class="dot">${i < cur ? icon('check', '', 'width:14px;height:14px;stroke-width:3') : i + 1}</span><span class="lbl">${s}</span></li>`).join('')}</ol>`;
const svcCard = s => `<a class="card svc" href="#citizen/service/${encodeURIComponent(s.id)}"><div class="ico-tile">${icon(I[s.ic] ? s.ic : 'file')}</div><h3>${esc(s.n)}</h3><p>${esc(s.desc)}</p><div class="meta"><span>${esc(s.d)}</span><span>${esc(s.days)} working days</span><span>${rupee(s.fee)}</span></div></a>`;
const loadedApplications = new Set();
function loadApplication(root, applicationId) {
  const id = applicationId || param();
  if (!id || loadedApplications.has(id)) return;
  loadedApplications.add(id);
  Promise.all([EdApi.application(id), EdApi.documents({application: id})]).then(([raw, documents]) => {
    const app = applicationFromApi(raw);
    app.documents = documents.map(documentFromApi);
    APPS = [app, ...APPS.filter(item => item.id !== app.id)];
    render();
  }).catch(error => {
    loadedApplications.delete(id);
    const main = root.querySelector('main.wrap');
    if (main) main.innerHTML = `<div class="alert bad" role="alert">Unable to load this application: ${esc(error.message)}</div>`;
  });
}
const appOpen = a => `citizen/application/${a.id}`;
const appAct = a => a.st === 'approved' ? [`citizen/certificate/${a.id}`, 'Certificate'] : a.st === 'draft' ? [`citizen/application/${a.id}`, 'Continue'] : a.st === 'correction' ? [`citizen/upload/${a.id}`, 'Upload'] : [`citizen/track/${a.id}`, 'Track'];
const appRow = a => { const [href, label] = appAct(a); return `<tr class="click" onclick="location.hash='#${appOpen(a)}'"><td><b class="strong" style="color:var(--navy)">${esc(a.svc)}</b><div class="xs muted mono">${esc(a.reference || a.id)}</div></td><td>${esc(a.sub)}</td><td>${badge(a.st)}</td><td style="min-width:180px"><div class="xs muted" style="margin-bottom:6px">Step ${esc(a.stage)} of 5</div>${bar(pct(a.stage, 5), a.st === 'correction' ? 'wait' : a.st === 'approved' ? 'ok' : '')}</td><td class="num"><a href="#${href}" onclick="event.stopPropagation()" class="btn ghost sm">${label}</a></td></tr>`; };
reg('citizen/home', 'Public homepage', () => `
  <section class="hero">
    <div class="row" style="gap:10px;margin-bottom:22px"><span class="badge" style="background:rgba(255,255,255,.12);color:#fff">${icon('shield')}&nbsp;Official government service</span></div>
    <h1>Government services at one place.</h1>
    <p>Apply for certificates, licences and permits from any device. Track every step, upload documents once, and receive approvals digitally.</p>
    <div class="row wrap-x" style="margin-top:30px"><a class="btn lg" href="#citizen/register">Create free account</a><a class="btn sec lg" href="#citizen/services">Browse services</a></div>
    <div class="trust"><div><b>Track</b>application progress</div><div><b>Upload</b>documents securely</div><div><b>Explore</b>available services</div></div>
  </section>
  <section style="margin-top:44px"><div class="page-head" style="margin-bottom:18px"><div><h2>Popular services</h2><p>The services citizens request most often.</p></div><a href="#citizen/services" class="btn sec sm">View all services</a></div>
    ${!catalogLoaded
      ? `<div class="grid g4">${skeleton(4)}</div>`
      : catalogError
        ? `<div class="alert bad" role="alert">${icon('alert')}<span>Government services are unavailable: ${esc(catalogError.message)}</span></div>`
        : `<div class="grid g4">${SERVICES.slice(0, 4).map(svcCard).join('')}</div>`}</section>
  <section style="margin-top:44px" class="grid g3">
    ${[['1','Create your account','Register with your email and password. Add your contact details to receive service updates.'],['2','Apply and upload','Fill in a short form. Upload documents from your phone, with clear guidance on each one.'],['3','Track to approval','Follow each stage on a timeline and receive a notification when your certificate is ready.']].map(([n, t, d]) => `<div class="card"><div class="ico-tile" style="font-weight:700">${n}</div><h3 style="margin:16px 0 8px">${t}</h3><p class="muted small" style="font-size:14px">${d}</p></div>`).join('')}
  </section>
  <section class="card" style="margin-top:44px;display:flex;justify-content:space-between;align-items:center;gap:24px;flex-wrap:wrap;background:var(--blue-50);border-color:#D4E0EC">
    <div><h2>Need help with an application?</h2><p class="muted" style="margin-top:6px">Visit any Mee Seva centre or call the help desk. Office hours 10:00 to 17:30, Monday to Saturday.</p></div>
    <div class="row"><a class="btn sec" href="#citizen/grievance">Raise a grievance</a><a class="btn" href="#citizen/login">Sign in to track</a></div>
  </section>`);

reg('citizen/register', 'Citizen registration', () => `
  <div class="grid g2" style="align-items:start;gap:56px">
    <div style="padding-top:12px">
      <span class="badge b-info plain">New citizen account</span>
      <h1 style="margin:18px 0 12px">Create your account</h1>
      <p class="muted" style="font-size:16px">One account covers every government service. It takes about two minutes.</p>
      <ul class="col" style="list-style:none;padding:0;margin-top:28px;font-size:15px">
        ${['Email is your unique sign-in address','Your identity can be confirmed securely during an application','Save drafts and come back at any time'].map(t => `<li class="row" style="align-items:flex-start">${icon('check', '', 'color:var(--em);margin-top:2px')}<span>${t}</span></li>`).join('')}
      </ul>
    </div>
    <div class="card" style="padding:32px">
      <h2 style="margin-bottom:6px">Your details</h2><p class="small muted" style="margin-bottom:24px">Fields marked with * are required.</p>
      <form class="form-grid" data-form="register" novalidate>
        <div class="field full"><label for="rn">Full name as per records *</label><input id="rn" type="text" data-req="Enter your full name" placeholder="e.g. Mohammad Obaid ullah"><span class="err"></span></div>
        <div class="field full"><label for="re">Email address *</label><input id="re" type="email" data-req="Enter your email address"><span class="err"></span></div>
        <div class="field"><label for="rm">Mobile number</label><input id="rm" type="tel" inputmode="numeric" maxlength="10" data-pattern="^[6-9][0-9]{9}$" data-perr="Enter a valid 10-digit mobile number" placeholder="98xxxxxx10"><span class="err"></span></div>
        <div class="field"><label for="rp">Password *</label><input id="rp" type="password" data-req="Choose a password"><span class="err"></span></div>
        <div class="field full"><label for="rd">District of residence *</label><select id="rd" data-req="Choose your district"><option value="">Loading districtsâ€¦</option></select><span class="err"></span></div>
        <div class="full"><label class="check"><input type="checkbox" data-req="Please accept the terms to continue" id="rt"><span>I agree to the <a href="#citizen/home">terms of use</a> and the <a href="#citizen/home">privacy notice</a>, and consent to receive service notifications.</span></label><span class="err"></span></div>
        <div class="full"><button class="btn block lg" type="submit">Create account</button></div>
      </form>
      <p class="small muted" style="text-align:center;margin-top:18px">Already registered? <a href="#citizen/login" class="strong">Sign in</a></p>
    </div>
  </div>`,
  root => {
    const select = root.querySelector('#rd');
    EdApi.districts().then(items => {
      select.innerHTML = '<option value="">Select district</option>' +
        items.map(d => `<option value="${esc(d.id)}">${esc(d.name)}</option>`).join('');
    }).catch(error => {
      select.disabled = true;
      select.nextElementSibling.textContent = `Unable to load districts: ${error.message}`;
    });
  });
FORMS.register = async f => {
  const name = f.querySelector('#rn').value.trim().split(/\s+/);
  const password = f.querySelector('#rp').value;
  const payload = {
    email: f.querySelector('#re').value.trim(),
    password,
    first_name: name.shift() || '',
    last_name: name.join(' '),
    district: f.querySelector('#rd').value
  };
  const phone = f.querySelector('#rm').value.trim();
  if (phone) payload.phone_number = phone;
  await EdApi.register(payload);
  toast('Account created. Sign in with your email and password.');
  go('citizen/login');
};

reg('citizen/login', 'Citizen login', () => `
  <div style="text-align:center;margin-bottom:24px"><div class="ico-tile" style="margin:0 auto 14px;width:48px;height:48px">${icon('lock')}</div><h2>Sign in</h2><p class="small muted" style="margin-top:4px">Use the email and password registered to your account.</p></div>
  <form data-form="login" novalidate class="col" style="gap:16px">
    <div class="field"><label for="lm">Email address</label><input id="lm" type="email" data-req="Enter your email address"><span class="err"></span></div>
    <div class="field"><label for="lp">Password</label><input id="lp" type="password" data-req="Enter your password"><span class="err"></span></div>
    <button class="btn block lg" type="submit">Sign in</button>
  </form>
  <div class="divider"></div>
  <p class="small muted" style="text-align:center">New here? <a href="#citizen/register" class="strong">Create an account</a></p>
  <p class="small muted" style="text-align:center;margin-top:8px">Government officer? <a href="#officer/login" class="strong">Officer sign in</a></p>
  <p class="small muted" style="text-align:center;margin-top:8px">Administrator? <a href="#admin/login" class="strong">Administrator sign in</a></p>`);
FORMS.login = async f => {
  const data = await EdApi.login({
    email: f.querySelector('#lm').value.trim(),
    password: f.querySelector('#lp').value
  });
  const result = data.user ? data : await EdApi.profile();
  S.user = result.user || result;
  EdApi.setUser(S.user);
  S.loggedIn = true;
  toast('Signed in successfully.');
  go('citizen/dashboard');
};

reg('citizen/dashboard', 'Citizen dashboard', () => {
  const name = S.user ? (S.user.full_name || [S.user.first_name, S.user.last_name].filter(Boolean).join(' ')) : 'Citizen';
  return `
  <div class="page-head">
    <div>
        <h1>Government services at one place.</h1>
        <p>Manage your applications, track their progress, and access government services from one dashboard.</p>
    </div><div class="row"><a class="btn sec" href="#citizen/services">Browse services</a><a class="btn" href="#citizen/services">${icon('plus')} New application</a></div></div>
  <div class="grid g4" style="margin-bottom:20px" id="citKpis">${skeleton(4)}</div>
  <div id="citActionAlert" hidden></div>
  <div class="grid g-main" style="align-items:start">
    <div class="card flush"><div class="card-h line" style="padding:20px 24px"><h2>Active applications</h2><a href="#citizen/applications" class="small strong">View all</a></div>
      <div class="tbl-wrap"><table class="table"><thead><tr><th>Application</th><th>Submitted</th><th>Status</th><th>Progress</th><th></th></tr></thead><tbody id="citDashApps"><tr><td colspan="5" class="muted">Loading applicationsâ€¦</td></tr></tbody></table></div></div>
    <div class="col" style="gap:20px">
      <div class="card"><div class="card-h"><h3>Quick services</h3></div><div class="col" style="gap:8px" id="citQuickServices">${SERVICES.slice(0, 4).map(s => `<a href="#citizen/service/${encodeURIComponent(s.id)}" class="row between" style="padding:10px 12px;border:1px solid var(--line);border-radius:10px;color:var(--text)"><span class="row" style="gap:10px;font-weight:500">${icon(I[s.ic] ? s.ic : 'file')}${esc(s.n)}</span>${icon('chevR')}</a>`).join('')}</div></div>
      <div class="card"><div class="card-h"><h3>Recent notifications</h3><a href="#citizen/notifications" class="small strong">All</a></div>
        <div class="col" style="gap:14px;font-size:14px" id="citRecentNotifications"><span class="small muted">Notification feed is loading.</span></div></div>
    </div>
  </div>`;
},
  root => {
    EdApi.applications().then(items => {
      APPS = items.map(applicationFromApi);
      const active = APPS.filter(a => !['approved','rejected','draft'].includes(a.st));
      const approved = APPS.filter(a => a.st === 'approved');
      const corrections = APPS.filter(a => a.st === 'correction');
      const next = active.filter(a => a.due !== 'â€”').sort((a, b) => new Date(a.due) - new Date(b.due))[0];
      root.querySelector('#citKpis').innerHTML = [
        ['Active applications', active.length, 'Currently in progress', ''],
        ['Approved', approved.length, 'Certificates issued', 'up'],
        ['Action needed', corrections.length, 'Correction requests', corrections.length ? 'down' : ''],
        ['Next due date', next ? next.due : 'â€”', next ? next.svc : 'No pending deadlines', '']
      ].map(([label, value, detail, cls]) => `<div class="card kpi"><div class="small muted strong">${label}</div><div class="v">${esc(value)}</div><div class="d ${cls}">${esc(detail)}</div></div>`).join('');
      root.querySelector('#citDashApps').innerHTML = APPS.filter(a => !['draft','rejected'].includes(a.st)).slice(0, 4).map(appRow).join('') ||
        '<tr><td colspan="5" class="muted">No active applications.</td></tr>';
      const alert = root.querySelector('#citActionAlert');
      if (corrections.length) {
        const app = corrections[0];
        alert.hidden = false;
        alert.className = 'alert warn';
        alert.style.marginBottom = '20px';
        alert.innerHTML = `${icon('alert')}<div style="flex:1"><b>Correction requested for ${esc(app.svc)}</b><div class="small">Open the application to review the requested changes.</div></div><a class="btn sm" href="#citizen/upload/${encodeURIComponent(app.id)}">Review request</a>`;
      }
    }).catch(error => {
      root.querySelector('#citKpis').innerHTML = `<div class="alert bad" role="alert">Unable to load dashboard data: ${esc(error.message)}</div>`;
      root.querySelector('#citDashApps').innerHTML = `<tr><td colspan="5" class="down">Unable to load applications.</td></tr>`;
    });
    EdApi.notifications().then(items => {
      root.querySelector('#citRecentNotifications').innerHTML = items.slice(0, 3).map(n =>
        `<div><b style="color:var(--navy)">${esc(n.title || n.message || 'Notification')}</b><div class="xs muted">${esc(n.created_at || '')}</div></div>`
      ).join('') || '<span class="small muted">No notifications.</span>';
    }).catch(error => {
      root.querySelector('#citRecentNotifications').textContent = `Unable to load notifications: ${error.message}`;
    });
    root.querySelector('#citQuickServices').innerHTML = SERVICES.slice(0, 4).map(s =>
      `<a href="#citizen/service/${encodeURIComponent(s.id)}" class="row between" style="padding:10px 12px;border:1px solid var(--line);border-radius:10px;color:var(--text)"><span class="row" style="gap:10px;font-weight:500">${icon(I[s.ic] ? s.ic : 'file')}${esc(s.n)}</span>${icon('chevR')}</a>`
    ).join('');
  });

reg('citizen/services', 'Government service directory', () => `
  ${head('Government services', 'Find and apply for services across departments. Fees and timelines are shown before you start.')}
  <div class="card flush">
    <div class="toolbar">
      <div class="search" style="flex:1;min-width:240px;max-width:420px">${icon('search')}<input id="svcQ" type="text" placeholder="Search by service or department" aria-label="Search services"></div>
      <div class="muted small" id="svcN">${SERVICES.length} services</div>
    </div>
    <div style="padding:16px 20px;border-bottom:1px solid var(--line);overflow-x:auto">${seg('cat', [['all','All'],['Certificates','Certificates'],['Civil registration','Civil registration'],['Licences','Licences'],['Business','Business'],['Utilities','Utilities'],['Property','Property'],['Welfare','Welfare'],['Health','Health']], 'all')}</div>
    <div style="padding:20px"><div class="grid g3" id="svcGrid">${SERVICES.map(svcCard).join('')}</div>
    <div id="svcEmpty" hidden>${empty('search', 'No services match your search', 'Try a different word, or clear the category filter.', '<button class="btn sec" data-toast="Filters cleared" data-then="citizen/services">Clear filters</button>')}</div></div>
  </div>`,
  root => {
    let cat = 'all', q = '';
    const apply = () => {
      let n = 0;
      root.querySelectorAll('#svcGrid > a').forEach((el, i) => {
        const s = SERVICES[i];
        const ok = (cat === 'all' || s.c === cat) && (!q || (s.n + s.d).toLowerCase().includes(q));
        el.hidden = !ok; if (ok) n++;
      });
      root.querySelector('#svcEmpty').hidden = n > 0;
      root.querySelector('#svcN').textContent = n + ' services';
    };
    if (!catalogLoaded) {
      root.querySelector('#svcGrid').innerHTML = skeleton(3);
      root.querySelector('#svcN').textContent = 'Loading';
    } else if (catalogError) {
      root.querySelector('#svcGrid').hidden = true;
      root.querySelector('#svcEmpty').hidden = false;
      root.querySelector('#svcEmpty').innerHTML = empty('alert', 'Services could not be loaded', catalogError.message);
    } else {
      root.querySelector('#svcGrid').innerHTML = SERVICES.map(svcCard).join('');
      const categories = [...new Set(SERVICES.map(s => s.c).filter(Boolean))];
      root.querySelector('[data-seg="cat"]').innerHTML = [['all', 'All'], ...categories.map(c => [c, c])]
        .map(([value, label]) => `<button role="tab" data-val="${esc(value)}" aria-selected="${value === cat}">${esc(label)}</button>`).join('');
      apply();
    }
    root.querySelector('#svcQ').addEventListener('input', e => { q = e.target.value.trim().toLowerCase(); apply(); });
    root.addEventListener('seg', e => { cat = e.detail; apply(); });
  });

reg('citizen/service', 'Service details and eligibility', () => {
  const s = activeSvc();
  return `
  <a href="#citizen/services" class="btn ghost sm" style="margin:-8px 0 12px -8px">${icon('arrowL')} All services</a>
  <div class="grid g-side" style="align-items:start;gap:28px">
    <div class="col" style="gap:22px">
      <div class="card"><div class="row" style="gap:16px;align-items:flex-start"><div class="ico-tile" style="width:52px;height:52px">${icon(I[s.ic] ? s.ic : 'file')}</div><div><span class="xs muted strong">${esc(s.d)} Â· ${esc(s.c)}</span><h1 style="font-size:26px;margin-top:4px">${esc(s.n)}</h1><p class="muted" style="margin-top:8px;font-size:15px">${esc(s.desc)}</p>${s.officialSourceUrl ? `<a class="small strong" href="${esc(s.officialSourceUrl)}" target="_blank" rel="noopener noreferrer">Open official service source</a>` : ''}</div></div></div>
      <div class="card"><h2 style="margin-bottom:6px">Check your eligibility</h2><p class="small muted" style="margin-bottom:18px">Answer ${s.qs.length} quick questions. This takes less than a minute.</p>
        <div class="col" style="gap:18px" id="elig" data-need="${s.qs.length}">
          ${s.qs.map((q, i) => `<div class="row between wrap-x" style="gap:12px"><span style="font-weight:500">${esc(q)}</span><div class="seg" data-seg="q${i}"><button data-val="y" aria-selected="false">Yes</button><button data-val="n" aria-selected="false">No</button></div></div>`).join('')}
          <div id="eRes"></div>
        </div></div>
      <div class="card"><h2 style="margin-bottom:14px">What you need</h2>
        <div class="grid g2" style="gap:14px">${s.el.map(x => `<div class="row" style="align-items:flex-start;gap:10px;font-size:14px">${icon('check', '', 'color:var(--em);margin-top:2px')}<span>${esc(x)}</span></div>`).join('')}</div>
        <div class="divider"></div><div class="row" style="gap:14px;font-size:14px">${icon('file')}<span class="muted">${s.docs.length ? `Documents to prepare: ${s.docs.map(([name, status]) => `${esc(name)} (${status === 'draft' ? 'confirm whether required' : 'listed as required'})`).join(', ')}.` : 'No uploads are configured for this service. Check the official source for any supporting documents required.'}</span></div>
      ${s.requiredDocuments.length ? `<p class="small muted" style="margin-top:12px"><b>Authority checklist on record:</b> ${s.requiredDocuments.map(esc).join(', ')}. Confirm it with the issuing authority.</p>` : ''}
      ${s.applicationProcedure ? `<div class="note-box" style="margin-top:14px"><b>Application process:</b> ${esc(s.applicationProcedure)}</div>` : ''}
      ${s.availability === 'AVAILABILITY_UNVERIFIED' ? '<p class="xs muted" style="margin-top:12px">Online availability has not been confirmed for this service.</p>' : ''}
        <p class="xs muted" style="margin-top:12px">Eligibility questions are a self-check. Final eligibility, required documents, fees and processing time are confirmed by the issuing authority.</p></div>
    </div>
    <aside class="card" style="position:sticky;top:96px">
      <div class="kv" style="grid-template-columns:1fr auto;gap:14px 12px;font-size:14px">
        <dt>Processing time</dt><dd>${esc(s.days)} working days (estimate)</dd><dt>Official timing</dt><dd>${esc(s.processingTimeDescription || 'Confirm with issuer')}</dd><dt>Application fee</dt><dd>${rupee(s.fee)} (confirm officially)</dd><dt>Fee details</dt><dd>${esc(s.feeDescription || 'Confirm with issuer')}</dd><dt>Issued by</dt><dd>${esc(s.issuer)}</dd>${s.researchDate ? `<dt>Source checked</dt><dd>${esc(s.researchDate)}</dd>` : ''}<dt>Delivery</dt><dd>Digital and printable</dd></div>
      <div class="divider"></div>
      <a class="btn block lg" href="#citizen/apply/${s.id}">Start application</a>
      <p class="xs muted" style="text-align:center;margin-top:12px">You can save a draft and return at any time.</p>
    </aside>
  </div>`;
}, root => {
  const need = +root.querySelector('#elig').dataset.need;
  const ans = {};
  root.addEventListener('seg', e => {
    const k = e.target.dataset.seg; if (!k) return;
    ans[k] = e.detail;
    if (Object.keys(ans).length === need) {
      const ok = Object.values(ans).every(v => v === 'y');
      root.querySelector('#eRes').innerHTML = ok
        ? `<div class="alert good" style="margin-top:4px">${icon('ok')}<div><b>You are likely eligible.</b> Start your application to confirm with official records.</div></div>`
        : `<div class="alert warn" style="margin-top:4px">${icon('alert')}<div><b>You may not be eligible.</b> Please check the requirements or visit a Mee Seva centre for advice.</div></div>`;
    }
  });
});

function serviceFormFields(s, formData = {}) {
  const fields = (s.fields || []).filter(field => field.field_type !== 'document');
  if (!fields.length) return '<div class="full alert warn">This service has no application fields configured yet.</div>';
  return `<div class="full"><h2 style="font-size:18px">${esc(s.stepTitle)}</h2><p class="small muted" style="margin-top:4px;margin-bottom:12px">${esc(s.stepHint)}</p></div>` +
    fields.map(field => {
      const key = esc(field.key);
      const label = `${esc(field.label)}${field.required ? ' *' : ''}`;
      const req = field.required ? `data-req="Enter ${esc(field.label.toLowerCase())}"` : '';
      const currentValue = formData[field.key];
      if (field.field_type === 'select') {
        const options = (field.options || []).map(option => `<option value="${esc(option)}" ${String(currentValue) === String(option) ? 'selected' : ''}>${esc(option)}</option>`).join('');
        return `<div class="field"><label for="app_${key}">${label}</label><select id="app_${key}" data-app-field="${key}" ${req}><option value="">Select</option>${options}</select><span class="err"></span></div>`;
      }
      if (field.field_type === 'boolean') {
        const value = currentValue === true ? 'true' : currentValue === false ? 'false' : '';
        return `<div class="field"><label for="app_${key}">${label}</label><select id="app_${key}" data-app-field="${key}" ${req}><option value="">Select</option><option value="true" ${value === 'true' ? 'selected' : ''}>Yes</option><option value="false" ${value === 'false' ? 'selected' : ''}>No</option></select><span class="err"></span></div>`;
      }
      if (field.field_type === 'textarea') {
        return `<div class="field full"><label for="app_${key}">${label}</label><textarea id="app_${key}" data-app-field="${key}" ${req}>${esc(currentValue || '')}</textarea><span class="err"></span></div>`;
      }
      const type = ['number', 'date'].includes(field.field_type) ? field.field_type : 'text';
      const rules = field.validation_rules || {};
      const pattern = type === 'text' && rules.pattern ? `data-pattern="${esc(rules.pattern)}"` : '';
      const patternError = pattern ? 'data-perr="Check the required format"' : '';
      const min = type === 'number' && rules.min != null ? `min="${esc(rules.min)}"` : '';
      const max = type === 'number' && rules.max != null ? `max="${esc(rules.max)}"` : '';
      const minLength = rules.min_length != null ? `minlength="${esc(rules.min_length)}"` : '';
      const maxLength = rules.max_length != null ? `maxlength="${esc(rules.max_length)}"` : '';
      return `<div class="field"><label for="app_${key}">${label}</label><input id="app_${key}" type="${type}" value="${esc(currentValue ?? '')}" data-app-field="${key}" ${req} ${pattern} ${patternError} ${min} ${max} ${minLength} ${maxLength}><span class="err"></span></div>`;
    }).join('');
}
reg('citizen/apply', 'Multi-step application form', () => {
  const [serviceId, draftId] = param().split('/');
  const s = svcById(serviceId) || activeSvc();
  const existing = APPS.find(item => item.id === draftId);
  const {user} = currentProfile();
  const labels = ['Account details', s.step, 'Documents', 'Review & submit'];
  return `
  <div class="page-head" style="margin-bottom:20px"><div><span class="small muted strong">${esc(s.n)} Â· ${esc(s.d)}</span><h1 style="margin-top:4px">${existing ? 'Continue application' : 'New application'}</h1></div><span class="small muted">${existing ? 'Draft saved' : 'Draft not saved yet'}</span></div>
  <div class="card" style="padding:28px 32px">
    ${stepper(0, labels)}
    <div class="divider" style="margin:4px 0 26px"></div>
    <form data-form="apply" novalidate id="applyForm">
      <div data-panel="0" class="form-grid">
        <div class="full"><h2 style="font-size:18px">Your account details</h2><p class="small muted" style="margin-top:4px;margin-bottom:12px">Applications use the name and contact details saved to your account.</p></div>
        <div class="field"><label>Full name</label><div class="input">${esc(currentName() || 'Add your name in profile settings')}</div></div>
        <div class="field"><label>Mobile number</label><div class="input">${esc(user.phone_number || 'Not provided')}</div></div>
        <div class="field"><label>Email</label><div class="input">${esc(user.email || 'â€”')}</div></div>
      </div>
      <div data-panel="1" class="form-grid" hidden>${serviceFormFields(s, existing ? existing.formData : {})}</div>
      <div class="divider" style="margin:28px 0 20px"></div>
      <div class="row between wrap-x"><button class="btn sec" type="button" id="prevB" data-noop>${icon('arrowL')} Back</button><div class="row"><span class="small muted" id="stepTxt">Step 1 of 4</span><button class="btn" type="submit" id="nextB">Continue ${icon('chevR')}</button></div></div>
    </form>
  </div>`;
}, root => {
    const [, draftId] = param().split('/');
    const s = activeSvc();
    const labels = ['Personal details', s.step, 'Documents', 'Review & submit'];
    let st = 0;
    const panels = [...root.querySelectorAll('[data-panel]')];
    const prev = root.querySelector('#prevB'), next = root.querySelector('#nextB');
    const show = () => {
      panels.forEach((p, i) => p.hidden = i !== st);
      root.querySelector('.steps').outerHTML = stepper(st, labels);
      root.querySelector('#stepTxt').textContent = `Step ${st + 1} of 4`;
      prev.style.visibility = st ? 'visible' : 'hidden';
      next.innerHTML = (st === 1 ? 'Save draft & upload documents ' : 'Continue ') + icon('chevR');
    };
    prev.addEventListener('click', () => { if (st) { st--; show(); } });
    FORMS.apply = async form => {
      if (st === 0) { st = 1; show(); return; }
      const formData = {};
      form.querySelectorAll('[data-app-field]').forEach(field => {
        const value = field.value;
        formData[field.dataset.appField] = field.tagName === 'SELECT' && value === 'true'
          ? true
          : field.tagName === 'SELECT' && value === 'false'
            ? false
            : value;
      });
      const draft = draftId
        ? await EdApi.saveApplication(draftId, {form_data: formData})
        : await EdApi.createApplication({service_id: Number(s.id), form_data: formData});
      const app = applicationFromApi(draft);
      APPS = [app, ...APPS.filter(item => item.id !== app.id)];
      go(`citizen/upload/${encodeURIComponent(app.id)}`);
    };
    show();
    if (draftId) loadApplication(root, draftId);
  });

reg('citizen/upload', 'Document upload interface', () => {
  const app = APPS.find(a => a.id === param());
  const s = app ? svcOf(app) : activeSvc();
  const applicationId = app ? app.id : svcById(param()) ? '' : param();
  const labels = ['Account details', s.step, 'Documents', 'Review & submit'];
  const back = applicationId ? `citizen/application/${applicationId}` : `citizen/apply/${s.id}`;
  const next = applicationId ? `citizen/review/${applicationId}` : `citizen/apply/${s.id}`;
  const fixing = app && app.st === 'correction';
  return `
  <div class="page-head" style="margin-bottom:20px"><div><span class="small muted strong">${s.n}${app ? ' Â· ' + app.id : ''}</span><h1 style="margin-top:4px">${fixing ? 'Upload the requested document' : 'Upload documents'}</h1><p>${fixing ? 'The officer asked for a clearer copy. Your application stays active once this is uploaded.' : 'Clear photos or PDFs, up to 5 MB each. Original documents are checked at verification.'}</p></div></div>
  <div class="card" style="padding:28px 32px">${stepper(2, labels)}<div class="divider" style="margin:4px 0 26px"></div>
    <div class="grid g-side" style="align-items:start;gap:28px">
      <div class="col" style="gap:20px">
        <div class="drop" id="drop" tabindex="0" role="button" aria-label="Choose files to upload">
          <div class="ico-tile" style="margin:0 auto 12px;width:48px;height:48px">${icon('upload')}</div>
          <div class="strong" style="color:var(--navy);font-size:15px">Drop files here, or <span style="text-decoration:underline">browse</span></div>
          <div class="small muted" style="margin-top:4px">PDF, JPG or PNG Â· up to 5 MB each</div>
          <input type="file" id="fileIn" accept=".pdf,.jpg,.jpeg,.png" hidden></div>
        <div class="field"><label for="docField">Document type *</label><select id="docField" ${applicationId ? '' : 'disabled'}><option value="">Select a required document</option>${s.docs.map(([name, , key]) => `<option value="${esc(key)}">${esc(name)}</option>`).join('')}</select><span class="err"></span></div>
        <div class="col" style="gap:12px" id="fileList">
          ${app ? app.documents.map(d => {
            const label = (s.docs.find(field => field[2] === d.key) || [d.name])[0];
            return `<div class="file"><div class="ft">FILE</div><div style="flex:1;min-width:0"><div class="strong" style="color:var(--navy)">${esc(d.filename || label)}</div><div class="xs muted">${esc(label)}</div></div>${badge(d.status === 'ok' ? 'verified' : 'pending')}</div>`;
          }).join('') : ''}
        </div>
        <div id="fileError" class="err" role="alert"></div>
      </div>
      <aside class="card">
        <h3 style="margin-bottom:14px">${fixing ? 'What the officer needs' : 'Required documents'}</h3>
        <div class="col" style="gap:14px;font-size:14px">
          ${s.docs.map(([name, status]) => `<div class="row between" style="gap:10px"><span>${esc(name)}</span>${docBadge(status)}</div>`).join('')}
        </div>
        <div class="note-box" style="margin-top:20px">Tip: place the document flat on a dark table in good light so every corner is visible.</div>
      </aside>
    </div>
    <div class="divider" style="margin:28px 0 20px"></div>
    <div class="row between wrap-x"><a class="btn sec" href="#${back}">${icon('arrowL')} ${app ? 'Back to application' : 'Back to details'}</a><a class="btn" href="#${next}">${app ? 'Return to application' : 'Review application'} ${icon('chevR')}</a></div>
  </div>`;
},
  root => {
    const drop = root.querySelector('#drop'), input = root.querySelector('#fileIn'), list = root.querySelector('#fileList');
    const documentField = root.querySelector('#docField');
    const isService = SERVICES.some(s => s.id === param());
    const applicationId = APPS.some(a => a.id === param()) ? param() : (isService ? '' : param());
    if (catalogLoaded && !isService) loadApplication(root);
    drop.addEventListener('click', () => input.click());
    drop.addEventListener('keydown', e => { if (e.key === 'Enter') input.click(); });
    ['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('over'); }));
    ['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('over'); }));
    drop.addEventListener('drop', e => addFile(e.dataTransfer.files[0]));
    input.addEventListener('change', () => addFile(input.files[0]));
    const addFile = async file => {
      if (!file) return;
      if (!applicationId) {
        root.querySelector('#fileError').textContent = 'Save this application as a draft before uploading documents.';
        return;
      }
      if (!documentField.value) {
        root.querySelector('#fileError').textContent = 'Choose which required document this file belongs to.';
        return;
      }
      const ext = (file.name.split('.').pop() || '').toLowerCase();
      const expectedType = {pdf:'application/pdf', jpg:'image/jpeg', jpeg:'image/jpeg', png:'image/png'}[ext];
      if (!expectedType || (file.type && file.type !== expectedType)) {
        root.querySelector('#fileError').textContent = 'Only PDF, JPEG and PNG documents are accepted.';
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        root.querySelector('#fileError').textContent = 'The file exceeds the 5 MB upload limit.';
        return;
      }
      root.querySelector('#fileError').textContent = '';
      const payload = new FormData();
      payload.append('file', file);
      try {
        await EdApi.uploadDocument(applicationId, documentField.value, payload);
        const documents = await EdApi.documents({application: applicationId});
        const app = APPS.find(item => item.id === applicationId);
        if (app) app.documents = documents.map(documentFromApi);
        list.innerHTML = documents.map(raw => {
          const doc = documentFromApi(raw);
          const label = (svcOf(app || {svc: s.n}).docs.find(field => field[2] === doc.key) || [doc.name])[0];
          return `<div class="file"><div class="ft">FILE</div><div style="flex:1;min-width:0"><div class="strong" style="color:var(--navy)">${esc(doc.filename || label)}</div><div class="xs muted">${esc(label)}</div></div>${badge(doc.status === 'ok' ? 'verified' : doc.status)}</div>`;
        }).join('');
      } catch (error) {
        root.querySelector('#fileError').textContent = `Upload failed: ${error.message}`;
      }
      input.value = '';
    };
  });

reg('citizen/review', 'Application review and submission', () => {
  const app = APPS.find(item => item.id === param());
  const s = app ? svcOf(app) : activeSvc();
  const labels = ['Account details', s.step, 'Documents', 'Review & submit'];
  const fields = (s.fields || []).filter(field => field.field_type !== 'document');
  const accountRows = [
    ['Full name', currentName()],
    ['Email', currentProfile().user.email || 'â€”'],
    ['Mobile number', currentProfile().user.phone_number || 'â€”']
  ];
  const serviceRows = fields.map(field => {
    const value = app ? app.formData[field.key] : '';
    return [field.label, value === true ? 'Yes' : value === false ? 'No' : value || 'â€”'];
  });
  const documentRows = s.docs.map(([name, , key]) => {
    const document = app && app.documents.find(item => item.key === key);
    const status = !document ? 'Not uploaded' : document.status === 'ok' ? 'Verified'
      : ['rejected', 'correction'].includes(document.status) ? 'Replace this document' : 'Uploaded Â· awaiting verification';
    return [name, status];
  });
  const requiredMissing = s.docs.filter(([, status, key]) => status !== 'draft' &&
    (!app || !app.documents.some(document => document.key === key && !['rejected', 'correction'].includes(document.status))));
  return `
  <div class="page-head" style="margin-bottom:20px"><div><span class="small muted strong">${esc(s.n)}</span><h1 style="margin-top:4px">Review and submit</h1><p>Check the application and documents before sending them for review.</p></div></div>
  <div class="card" style="padding:28px 32px">${stepper(3, labels)}<div class="divider" style="margin:4px 0 26px"></div>
  <div id="rvBody"><div class="grid g-main" style="align-items:start;gap:28px">
    <div class="col" style="gap:20px">
      ${[
        ['Account details', `citizen/profile`, accountRows],
        [s.stepTitle, `citizen/application/${app ? app.id : ''}`, serviceRows],
        ['Documents', `citizen/upload/${app ? app.id : ''}`, documentRows]
      ].map(([title, href, rows]) => `
        <div class="card" style="padding:20px 22px"><div class="card-h" style="margin-bottom:6px"><h3>${esc(title)}</h3><a class="small strong" href="#${href}">Edit</a></div>
          ${rows.map(([label, value]) => `<div class="review-item"><span>${esc(label)}</span><b>${esc(value)}</b></div>`).join('') || '<p class="small muted">No information provided.</p>'}</div>`).join('')}
    </div>
    <aside class="card" style="position:sticky;top:96px">
      <h3 style="margin-bottom:12px">Declaration</h3>
      <div class="col" style="gap:14px;font-size:14px">
        <label class="check"><input type="checkbox" id="d1"><span>I confirm the information above is true and complete.</span></label>
        <label class="check"><input type="checkbox" id="d2"><span>I understand that false information may lead to rejection and legal action.</span></label>
      </div>
      ${requiredMissing.length ? `<div class="alert warn" style="margin-top:18px;font-size:13px">${icon('alert')}<span>Upload required document(s): ${requiredMissing.map(([name]) => esc(name)).join(', ')}.</span></div>` : ''}
      <div id="reviewError" class="err" role="alert"></div>
      <button class="btn block lg" style="margin-top:16px" id="subBtn" ${app && !requiredMissing.length && ['draft','correction'].includes(app.st) ? '' : 'disabled'}>Submit application</button>
      <p class="xs muted" style="text-align:center;margin-top:12px">Expected processing: ${esc(s.days)} working days Â· ${esc(s.issuer)}</p>
    </aside>
  </div></div>
  <div id="rvDone" hidden></div></div>`;
}, root => {
    const id = param();
    const app = APPS.find(item => item.id === id);
    if (!app) { loadApplication(root); return; }
    const s = svcOf(app);
    const d1 = root.querySelector('#d1'), d2 = root.querySelector('#d2'), btn = root.querySelector('#subBtn');
    const canSubmit = !btn.disabled;
    const sync = () => btn.disabled = !canSubmit || !(d1.checked && d2.checked);
    d1.addEventListener('change', sync); d2.addEventListener('change', sync);
    btn.addEventListener('click', async () => {
      btn.disabled = true;
      try {
        const submitted = await EdApi.submitApplication(app.id);
        const updated = applicationFromApi(submitted);
        APPS = [updated, ...APPS.filter(item => item.id !== updated.id)];
        root.querySelector('#rvBody').hidden = true;
        const done = root.querySelector('#rvDone');
        done.hidden = false;
        done.innerHTML = `<div class="empty" style="padding:40px 20px"><div class="ico-tile" style="margin:0 auto 16px;width:64px;height:64px;background:var(--em-bg);color:var(--em)">${icon('ok')}</div>
          <h2>${esc(s.n)} submitted</h2><p class="muted" style="margin:8px auto 22px;max-width:440px">Your reference is <b class="mono" style="color:var(--navy)">${esc(updated.reference)}</b>. Track the application for status updates.</p>
          <div class="row" style="justify-content:center;gap:12px;flex-wrap:wrap"><a class="btn" href="#citizen/track/${encodeURIComponent(updated.id)}">Track application</a><a class="btn sec" href="#citizen/applications">My applications</a></div></div>`;
        toast(`${s.n} submitted.`);
      } catch (error) {
        root.querySelector('#reviewError').textContent = `Unable to submit application: ${error.message}`;
        btn.disabled = false;
      }
    });
  });

const tabsSeg = (name, items, cur) => `<div class="tabs" data-tabs="${name}">${items.map(([v, l]) => `<button data-val="${v}" aria-selected="${v === cur}">${l}</button>`).join('')}</div>`;
reg('citizen/applications', 'My Applications', () => `
  ${head('My applications', 'Everything you have applied for, in one list.', '<a class="btn" href="#citizen/services">' + icon('plus') + ' New application</a>')}
  <div class="card flush">
    <div class="toolbar"><div class="seg" data-seg="f" role="tablist">
      <button data-val="all" aria-selected="true">All<span class="n">${APPS.length}</span></button>
      <button data-val="prog" aria-selected="false">In progress<span class="n">2</span></button>
      <button data-val="act" aria-selected="false">Action needed<span class="n">1</span></button>
      <button data-val="done" aria-selected="false">Completed<span class="n">2</span></button></div>
      <div class="search" style="width:260px">${icon('search')}<input type="text" placeholder="Search by reference" aria-label="Search applications"></div></div>
    <div class="tbl-wrap"><table class="table"><thead><tr><th>Service</th><th>Submitted</th><th>Status</th><th>Progress</th><th></th></tr></thead><tbody id="appBody">${APPS.map(appRow).join('')}</tbody></table></div>
    <div class="pager"><span>Showing ${APPS.length} applications</span><span class="row" style="gap:6px"><button class="btn sec sm" disabled>Previous</button><button class="btn sec sm" disabled>Next</button></span></div>
  </div>`,
  root => {
    const map = {prog: ['review', 'submitted'], act: ['correction'], done: ['approved', 'rejected']};
    let status = 'all', query = '';
    const body = root.querySelector('#appBody');
    const apply = () => [...body.querySelectorAll('tr[data-app]')].forEach((row, i) => {
      const app = APPS[i];
      row.hidden = !((status === 'all' || map[status].includes(app.st)) &&
        (!query || row.textContent.toLowerCase().includes(query)));
    });
    root.addEventListener('seg', e => {
      status = e.detail;
      apply();
    });
    root.querySelector('.search input').addEventListener('input', e => { query = e.target.value.trim().toLowerCase(); apply(); });
    EdApi.applications().then(items => {
      APPS = items.map(applicationFromApi);
      body.innerHTML = APPS.map(a => `<tr data-app>${appRow(a).replace(/^<tr[^>]*>|<\/tr>$/g, '')}</tr>`).join('');
      root.querySelector('.pager span').textContent = `Showing ${APPS.length} applications`;
      apply();
    }).catch(error => {
      body.innerHTML = `<tr><td colspan="5"><div class="alert bad" role="alert">Unable to load applications: ${esc(error.message)}</div></td></tr>`;
    });
  });

reg('citizen/track', 'Application tracking with visual timeline', () => {
  const a = activeApp();
  const s = svcOf(a);
  const steps = [
    ['Application submitted', a.sub === 'â€”' ? 'Not submitted yet' : `${a.sub} Â· Acknowledgement sent`],
    ['Documents verified', a.st === 'correction' ? 'A document was returned for correction' : a.stage > 2 ? 'Documents checked by the office' : 'Pending'],
    ['Field verification', a.stage === 3 ? `In progress with ${a.off}` : a.stage > 3 ? 'Completed' : 'Pending'],
    ['Officer review and approval', a.st === 'rejected' ? 'Rejected. You can raise a grievance or apply again.' : a.st === 'approved' || a.stage > 4 ? 'Approved' : 'Pending'],
    ['Certificate issued', a.st === 'approved' ? 'Digital certificate is ready to download' : 'Pending']
  ];
  const cur = a.st === 'approved' ? 6 : a.st === 'rejected' ? 4 : (a.st === 'draft' ? 0 : Math.max(a.stage, 1));
  const ring = a.st === 'approved' ? 100 : pct(Math.min(a.stage, 5), 5);
  const officer = !a.off || a.off === 'â€”' || a.off === 'Unassigned' ? 'Not assigned yet' : a.off;
  return `
  <div class="row between wrap-x" style="margin-bottom:20px"><div><a href="#citizen/applications" class="btn ghost sm" style="margin-left:-8px">${icon('arrowL')} My applications</a><h1 style="margin-top:8px">${a.svc}</h1><p class="muted mono small" style="margin-top:4px">Reference ${a.reference || a.id}</p></div><div class="row">${badge(a.st)}${a.st === 'approved' ? `<a class="btn sm" href="#citizen/certificate/${a.id}">${icon('download')} Certificate</a>` : `<button class="btn sec sm" data-toast="Status updates are shown in your notifications">Get updates</button>`}</div></div>
  <div class="grid g-side" style="align-items:start">
    <div class="card" style="padding:28px 32px">
      <div class="row between wrap-x" style="margin-bottom:24px"><h2>Application progress</h2><span class="small muted">${a.st === 'approved' ? 'Complete' : 'Stage ' + Math.min(Math.max(a.stage, 1), 5) + ' of 5'}</span></div>
      <ol class="tl">
        ${steps.map(([t, m], i) => { const cls = i < cur - 1 ? 'done' : i === cur - 1 ? 'cur' : 'todo'; return `<li class="${cls}"><span class="n">${cls === 'done' ? icon('check') : cls === 'cur' ? '<i></i>' : ''}</span><div class="t">${t}</div><div class="m">${m}</div></li>`; }).join('')}
      </ol>
    </div>
    <div class="col" style="gap:20px">
      <div class="card"><div class="row" style="gap:18px"><div class="sla-ring" style="background:conic-gradient(var(--navy) 0 ${ring * 3.6}deg, var(--gr-bg) 0)"><span>${a.st === 'approved' ? 'Done' : a.st === 'rejected' ? 'End' : a.stage}</span></div><div><h3>${a.st === 'approved' ? 'Issued' : a.st === 'rejected' ? 'Closed' : 'Expected decision'}</h3><p class="strong" style="color:var(--navy);margin-top:4px">${a.due}</p><p class="xs muted">${s.days} working day service standard Â· ${s.issuer}</p></div></div></div>
      <div class="card"><h3 style="margin-bottom:12px">Assigned officer</h3>${person(officer, a.dist, 'blue')}<div class="row" style="margin-top:14px;gap:8px"><button class="btn sec sm" data-toast="Message sent to officer">${icon('mail')} Message</button><a class="btn ghost sm" href="#citizen/grievance/${a.id}">Raise concern</a></div></div>
      <div class="card"><a class="btn sec block" href="#citizen/application/${a.id}">View application details</a></div>
    </div>
  </div>`;
}, root => loadApplication(root));

reg('citizen/application', 'Application details', () => {
  const a = activeApp();
  const s = svcOf(a);
  const facts = [['Name', a.cit], ['District', a.dist], ...(s.fields || [])
    .filter(field => field.field_type !== 'document')
    .map(field => [field.label, a.formData[field.key] === true ? 'Yes' : a.formData[field.key] === false ? 'No' : a.formData[field.key] || 'â€”'])];
  const documentRows = s.docs.map(([name, , key]) => {
    const document = a.documents.find(item => item.key === key);
    return {name, document};
  });
  const primary = a.st === 'approved'
    ? a.certificateId
      ? `<a class="btn block" href="#citizen/certificate/${a.id}">${icon('download')} Download certificate</a>`
      : '<p class="small muted">The certificate has not been issued yet.</p>'
    : a.st === 'draft'
      ? `<a class="btn block" href="#citizen/apply/${s.id}/${a.id}">Continue application</a>`
      : a.st === 'correction'
        ? `<a class="btn sec block" href="#citizen/upload/${a.id}">Upload document</a>`
        : `<a class="btn sec block" href="#citizen/track/${a.id}">Track application</a>`;
  return `
  <div class="row between wrap-x" style="margin-bottom:20px"><div><a href="#citizen/applications" class="btn ghost sm" style="margin-left:-8px">${icon('arrowL')} My applications</a><h1 style="margin-top:8px">${a.svc}</h1><p class="muted mono small" style="margin-top:4px">${a.id} Â· ${a.sub === 'â€”' ? 'Draft, not submitted' : 'Submitted ' + a.sub}</p></div><div class="row">${badge(a.st)}${a.st === 'draft' ? '' : `<a class="btn sec" href="#citizen/track/${a.id}">Track progress</a>`}</div></div>
  <div class="grid g-main" style="align-items:start">
    <div class="col" style="gap:20px">
      <div class="card"><h2 style="margin-bottom:14px">Applicant</h2><dl class="kv">${facts.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl></div>
      <div class="card flush"><div class="card-h line" style="padding:20px 24px"><h2>Documents</h2><span class="small muted">${a.documents.length} uploaded</span></div>
        ${documentRows.map(({name, document}) => `<div class="row between" style="padding:16px 24px;border-bottom:1px solid var(--line)"><div class="row" style="gap:12px"><span class="ico-tile" style="width:34px;height:34px">${icon('file')}</span><div><b style="color:var(--navy);font-weight:600">${esc(name)}</b><div class="xs muted">${esc(document ? document.filename : 'Not uploaded')}</div></div></div>${badge(document ? (document.status === 'ok' ? 'verified' : document.status) : 'draft')}</div>`).join('')}</div>
    </div>
    <aside class="col" style="gap:20px">
      <div class="card"><h3 style="margin-bottom:12px">Summary</h3><dl class="kv" style="grid-template-columns:1fr auto;gap:12px;font-size:14px"><dt>Fee</dt><dd>${a.fee ? rupee(a.fee) : 'â‚¹0 (free)'}</dd><dt>Due date</dt><dd>${a.due}</dd><dt>Office</dt><dd>${s.issuer}</dd><dt>Officer</dt><dd>${a.off}</dd></dl></div>
      <div class="card"><h3 style="margin-bottom:12px">${a.st === 'approved' ? 'Certificate' : a.st === 'rejected' ? 'This application was rejected' : 'Need to change something?'}</h3><p class="small muted" style="margin-bottom:14px">${a.st === 'approved' ? 'Your digital certificate is ready.' : a.st === 'correction' ? 'Upload the document the officer asked for to keep this application active.' : 'You can add a document or raise a grievance from here.'}</p><div class="col" style="gap:10px">${primary}<a class="btn ghost block" href="#citizen/grievance/${a.id}">Raise a grievance</a></div></div>
    </aside>
  </div>`;
}, root => loadApplication(root));

reg('citizen/certificate', 'Certificate download screen', () => {
  const a = activeApp();
  const s = svcOf(a);
  const back = `<a class="btn sec" href="#citizen/application/${a.id}">${icon('arrowL')} Back</a>`;
  if (a.st !== 'approved') {
    return `${head('Your certificate', `${a.svc} Â· ${a.id}`, back)}
      ${empty('award', 'Certificate not issued yet', `This ${a.svc} is ${ (ST[a.st] || ['still open'])[0].toLowerCase() }. The download appears here after approval.`, `<a class="btn" href="#citizen/track/${a.id}">Track application</a>`)}`;
  }
  const code = a.verificationCode || a.certificateNumber || 'Shown on the issued demo PDF';
  return `
  ${head('Your certificate', `${a.svc} Â· Reference ${a.id}`, back)}
  <div class="grid g-side" style="align-items:start;gap:28px">
    <div class="card" style="background:#F3F5F8;padding:36px">
      <div class="cert">
        <div class="seal">${icon('award')}</div>
        <div class="small muted strong" style="letter-spacing:.14em;text-transform:uppercase">DEMO DOCUMENT â€“ NOT A LEGALLY VALID GOVERNMENT CERTIFICATE</div>
        <h2>${esc(a.svc)}</h2>
        <p class="small muted">This is to certify that</p>
        <div class="big">${esc(a.cit)}</div>
        <p style="font-size:14px;max-width:460px;margin:8px auto 0">is granted this ${esc(a.svc)} by the ${esc(s.issuer)}, for the ${esc(a.dist)} district.</p>
        <div class="sig"><div>${esc(s.issuer)}</div><div>Issued ${esc(a.due)}<br>Demo signature only</div></div>
      </div>
    </div>
    <aside class="col" style="gap:20px">
      <div class="card"><div class="row" style="margin-bottom:10px">${badge('ready')}</div><h3>Demo certificate ready</h3><p class="small muted" style="margin:6px 0 16px">This sample document is for demonstration only and has no legal validity.</p>
        <div class="col" style="gap:10px"><button class="btn block" data-certificate-download="${esc(a.certificateId || a.id)}">${icon('download')} Download demo PDF</button><div id="certDownloadError" class="err" role="alert"></div></div></div>
      <div class="card"><dl class="kv" style="grid-template-columns:1fr;gap:10px"><dt>Certificate reference</dt><dd class="mono">${esc(code)}</dd><dt>Service</dt><dd>${esc(a.svc)}</dd></dl><p class="xs muted" style="margin-top:14px">This is a demo certificate. <a href="#citizen/verify">Verify this demo reference</a>.</p></div>
    </aside>
  </div>`;
}, root => {
  loadApplication(root);
  root.addEventListener('click', async e => {
    const button = e.target.closest('[data-certificate-download]');
    if (!button) return;
    const errorEl = root.querySelector('#certDownloadError');
    button.disabled = true;
    try {
      const blob = await EdApi.downloadCertificate(button.dataset.certificateDownload);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'demo-certificate.pdf';
      link.click();
      URL.revokeObjectURL(url);
      errorEl.textContent = '';
    } catch (error) {
      errorEl.textContent = `Unable to download certificate: ${error.message}`;
    } finally {
      button.disabled = false;
    }
  });
});

reg('citizen/verify', 'Demo certificate verification', () => `
  ${head('Verify a demo certificate', 'This endpoint verifies demo records only; certificates issued here are not legally valid.')}
  <div class="card" style="max-width:680px">
    <form data-form="verifyCert" novalidate class="form-grid">
      <div class="field full"><label for="vc">Certificate verification token *</label><input id="vc" type="text" data-req="Enter the verification token"><span class="err"></span></div>
      <div class="full"><button class="btn" type="submit">Verify reference</button></div>
      <div class="full" id="verificationResult" aria-live="polite"></div>
    </form>
  </div>`);
FORMS.verifyCert = async f => {
  const result = await EdApi.verifyCertificate(f.querySelector('#vc').value.trim());
  const box = f.querySelector('#verificationResult');
  if (result.valid !== true) {
    box.innerHTML = `<div class="alert warn" role="status">${icon('alert')}<span>This reference was not found or is no longer valid in the demo registry.</span></div>`;
    return;
  }
  box.innerHTML = `<div class="alert good" role="status">${icon('ok')}<div><b>Demo reference verified.</b><div class="small">${esc(result.disclaimer || 'This record is not a legally valid government certificate.')}</div><div class="small">${esc(result.serial_number || result.reference || '')} Â· ${esc(result.service || '')}</div></div></div>`;
};

reg('citizen/grievance', 'Grievance submission', () => `
  ${head('Raise a grievance', 'Tell us what went wrong. A senior officer will respond within 7 working days.')}
  <div class="grid g-main" style="align-items:start">
    <div class="card" style="padding:28px 32px">
      <form class="form-grid" data-form="grievance" novalidate>
        <div class="field"><label for="g1">Related application *</label><select id="g1" data-req="Choose an application"><option value="">Select application</option>${APPS.filter(a => a.st !== 'draft').map(a => `<option value="${esc(a.id)}" ${a.id === param() ? 'selected' : ''}>${esc(a.svc)} Â· ${esc(a.reference || a.id)}</option>`).join('')}</select><span class="err"></span></div>
        <div class="field"><label for="g2">Category *</label><select id="g2" data-req="Choose a category"><option value="">Select category</option>${['Delay in processing','Incorrect information','Officer conduct','Payment issue','Other'].map(x => `<option>${x}</option>`).join('')}</select><span class="err"></span></div>
        <div class="field full"><label for="g3">Describe the problem *</label><textarea id="g3" data-req="Describe the problem" data-pattern="^[\\s\\S]{30,}$" data-perr="Please give at least 30 characters so we can act on it"></textarea><span class="hint">At least 30 characters. Include dates and office names where you can.</span><span class="err"></span></div>
        <div class="full row between wrap-x"><span class="small muted">Your grievance is recorded securely for authorised staff.</span><button class="btn lg" type="submit">Submit grievance</button></div>
      </form>
    </div>
    <div class="col" style="gap:20px">
      <div class="card"><h3 style="margin-bottom:12px">How grievances are handled</h3><ol class="col" style="padding-left:18px;font-size:14px;gap:10px"><li>Acknowledged instantly with a ticket number</li><li>Reviewed by a senior officer in your district</li><li>Response within 7 working days, by SMS and here</li></ol></div>
      <div class="card"><h3 style="margin-bottom:12px">Recent grievances</h3><div id="grievanceHistory" class="small muted">Loading grievance historyâ€¦</div></div>
    </div>
  </div>`,
  root => {
    EdApi.applications().then(items => {
      APPS = items.map(applicationFromApi);
      const select = root.querySelector('#g1');
      const selected = param();
      select.innerHTML = `<option value="">Select application</option>` +
        APPS.filter(a => a.st !== 'draft').map(a => `<option value="${esc(a.id)}" ${a.id === selected ? 'selected' : ''}>${esc(a.svc)} Â· ${esc(a.reference || a.id)}</option>`).join('');
    }).catch(error => {
      root.querySelector('#g1').disabled = true;
      root.querySelector('#g1').insertAdjacentHTML('afterend', `<span class="err">Unable to load applications: ${esc(error.message)}</span>`);
    });
    EdApi.grievances().then(items => {
      const recent = items[0];
      root.querySelector('#grievanceHistory').innerHTML = recent
        ? `<div class="row between"><div><b style="color:var(--navy)">${esc(recent.reference_number || recent.reference || recent.id)}</b><div class="xs muted">${esc(recent.subject || '')} Â· ${esc(recent.created_at || '')}</div></div>${badge(String(recent.status || 'open').toLowerCase())}</div>`
        : 'No grievances submitted yet.';
    }).catch(error => {
      root.querySelector('#grievanceHistory').textContent = `Unable to load grievance history: ${error.message}`;
    });
  });
FORMS.grievance = async f => {
  const result = await EdApi.createGrievance({
    application: f.querySelector('#g1').value,
    subject: f.querySelector('#g2').value,
    description: f.querySelector('#g3').value.trim()
  });
  const reference = result.reference_number || result.reference || result.id;
  if (!reference) throw new Error('The server did not return a grievance reference.');
  openDlg(`<div class="ic good">${icon('ok')}</div><h2>Grievance received</h2><p class="muted">Your ticket is <b class="mono" style="color:var(--navy)">${esc(reference)}</b>. Track updates in your notifications.</p><div class="foot"><button class="btn" data-close data-then="citizen/applications">Done</button></div>`);
};

reg('citizen/notifications', 'Notification centre', () => `
  ${head('Notifications', 'Updates about your applications, payments and certificates.', '<button class="btn sec sm" id="markAll">Mark all as read</button>')}
  <div class="card flush">
    <div class="toolbar">${seg('nt', [['all', 'All'], ['unread', 'Unread'], ['action', 'Action needed']], 'all')}</div>
    <div id="nList" aria-live="polite"><div class="small muted" style="padding:20px 24px">Loading notificationsâ€¦</div></div>
    <div class="small err" id="nError" role="alert" style="padding:0 24px 16px"></div>
  </div>`,
  root => {
    let items = [];
    let filter = 'all';
    const list = root.querySelector('#nList');
    const renderList = () => {
      list.innerHTML = items.map(n => {
        const unread = !n.read_at && (n.is_read !== true && n.read !== true);
        const actionNeeded = n.action_required === true || n.requires_action === true || ['correction', 'document'].includes(n.category);
        const appId = n.application_id || (n.application && n.application.id) ||
          (String(n.target_type || '').toLowerCase().includes('application') ? n.target_id : '');
        const href = appId ? `#citizen/application/${encodeURIComponent(appId)}` : '#citizen/notifications';
        const ic = actionNeeded ? 'alert' : 'inbox';
        return `<a class="notif ${unread ? 'unread' : ''}" data-id="${esc(n.id)}" data-action="${actionNeeded}" href="${href}">
          <div class="ico-tile">${icon(ic)}</div><div style="flex:1"><b>${esc(n.title || n.subject || 'Service update')}</b>
          <div class="small muted" style="margin-top:2px;font-size:14px">${esc(n.message || n.body || '')}</div>
          <div class="when">${esc(n.created_at || '')}</div></div>${actionNeeded ? '<span class="badge b-wait plain">Action</span>' : ''}</a>`;
      }).join('') || '<div class="small muted" style="padding:20px 24px">No notifications.</div>';
      root.querySelectorAll('.notif').forEach(n => {
        const unread = n.classList.contains('unread'), action = n.dataset.action === 'true';
        n.hidden = !(filter === 'all' || (filter === 'unread' && unread) || (filter === 'action' && action));
      });
    };
    root.addEventListener('seg', e => {
      filter = e.detail;
      renderList();
    });
    root.addEventListener('click', async e => {
      const n = e.target.closest('.notif');
      if (!n || !n.classList.contains('unread')) return;
      try {
        await EdApi.markNotificationRead(n.dataset.id);
        items = items.map(item => String(item.id) === n.dataset.id ? {...item, read_at: new Date().toISOString()} : item);
        renderList();
      } catch (error) {
        root.querySelector('#nError').textContent = `Unable to mark notification as read: ${error.message}`;
      }
    });
    root.querySelector('#markAll').addEventListener('click', async () => {
      try {
        await EdApi.markAllNotificationsRead();
        items = items.map(n => ({...n, read_at: n.read_at || new Date().toISOString()}));
        renderList();
        toast('All notifications marked as read.');
      } catch (error) {
        root.querySelector('#nError').textContent = `Unable to update notifications: ${error.message}`;
      }
    });
    EdApi.notifications().then(result => { items = result; renderList(); }).catch(error => {
      list.innerHTML = `<div class="alert bad" role="alert" style="margin:20px">Unable to load notifications: ${esc(error.message)}</div>`;
    });
  });

reg('citizen/profile', 'Citizen profile', () => `
  ${head('My profile', 'Keep your details current so that notices reach you.')}
  <div class="grid g-side" style="align-items:start">
    <div class="card" style="padding:28px">
      <div class="col" id="profileIdentity" style="align-items:center;text-align:center;gap:10px"><span class="avatar lg blue">--</span><h2>Loading profileâ€¦</h2><span class="small muted">Citizen account</span></div>
      <div class="divider"></div>
      <dl class="kv" id="profileSummary" style="grid-template-columns:1fr;gap:12px;font-size:14px"><dt>Mobile</dt><dd>â€”</dd><dt>Email</dt><dd>â€”</dd><dt>District</dt><dd>â€”</dd></dl>
    </div>
    <div class="card" style="padding:28px 32px">
      ${tabsSeg('pf', [['p', 'Personal'], ['a', 'Address'], ['n', 'Notifications'], ['c', 'Linked accounts']], 'p')}
      <div data-pane="p"><form class="form-grid" data-form="profile" data-profile-section="personal" novalidate>
        <div class="field"><label for="p1">Full name *</label><input id="p1" type="text" value="${esc(currentName())}" data-req="Enter your name"><span class="err"></span></div>
        <div class="field"><label for="p3">Mobile number</label><input id="p3" type="tel" inputmode="tel" value=""><span class="err"></span></div>
        <div class="field"><label for="p4">Email</label><input id="p4" type="email" value="" disabled><span class="hint">Email is your sign-in address and cannot be changed here.</span></div>
        <div class="full row" style="justify-content:flex-end"><button class="btn" type="submit">Save changes</button></div>
      </form></div>
      <div data-pane="a" hidden><form class="form-grid" data-form="profile" data-profile-section="address" novalidate>
        <div class="field full"><label for="p6">District of residence</label><select id="p6"><option value="">Loading districtsâ€¦</option></select><span class="err"></span></div>
        <div class="full row" style="justify-content:flex-end"><button class="btn" type="submit">Save address</button></div>
      </form></div>
      <div data-pane="n" hidden>
        ${[['SMS updates on application status', true], ['Email summaries each week', false], ['Payment receipts by email', true], ['Service announcements', false]].map(([t, on]) => `<div class="toggle-row"><span style="font-weight:500">${t}</span>${sw(on, t)}</div>`).join('')}
      </div>
      <div data-pane="c" hidden>
        <div class="toggle-row"><div class="row" style="gap:14px">${icon('shield')}<div><b style="color:var(--navy)">DigiLocker</b><div class="xs muted">Documents are fetched directly from your DigiLocker wallet</div></div></div>${badge('active')}</div>
        <div class="toggle-row"><div class="row" style="gap:14px">${icon('globe')}<div><b style="color:var(--navy)">Mee Seva centre</b><div class="xs muted">Not connected</div></div></div><button class="btn sec sm" data-toast="Connection request sent">Connect</button></div>
      </div>
    </div>
  </div>`,
  root => {
    root.addEventListener('seg', e => {
      root.querySelectorAll('[data-pane]').forEach(p => p.hidden = p.dataset.pane !== e.detail);
    });
    Promise.all([EdApi.profile(), EdApi.districts()]).then(([result, districts]) => {
      const user = result.user || result;
      const name = user.full_name || [user.first_name, user.last_name].filter(Boolean).join(' ') || user.email;
      const initials = name.split(/\s+/).map(x => x[0]).slice(0, 2).join('').toUpperCase();
      const district = districts.find(item => String(item.id) === String(user.district));
      root.querySelector('#profileIdentity').innerHTML = `<span class="avatar lg blue">${esc(initials)}</span><h2>${esc(name)}</h2><span class="small muted">${esc(user.role || 'Citizen account')}</span>`;
      root.querySelector('#profileSummary').innerHTML = `<dt>Mobile</dt><dd>${esc(user.phone_number || 'â€”')}</dd><dt>Email</dt><dd>${esc(user.email || 'â€”')}</dd><dt>District</dt><dd>${esc(district ? district.name : 'â€”')}</dd>`;
      root.querySelector('#p1').value = name;
      root.querySelector('#p3').value = user.phone_number || '';
      root.querySelector('#p4').value = user.email || '';
      const select = root.querySelector('#p6');
      select.innerHTML = districts.map(d => `<option value="${esc(d.id)}">${esc(d.name)}</option>`).join('');
      if (user.district != null) select.value = String(user.district);
      S.user = user;
      EdApi.setUser(user);
    }).catch(error => {
      root.querySelector('#profileIdentity').innerHTML = `<div class="alert bad" role="alert">Unable to load profile: ${esc(error.message)}</div>`;
      root.querySelector('#p6').disabled = true;
      root.querySelector('#p6').insertAdjacentHTML('afterend', `<span class="err">${esc(error.message)}</span>`);
    });
  });
FORMS.profile = async f => {
  const section = f.dataset.profileSection;
  let payload;
  if (section === 'personal') {
    const name = f.querySelector('#p1').value.trim().split(/\s+/);
    payload = {
      first_name: name.shift() || '',
      last_name: name.join(' '),
      phone_number: f.querySelector('#p3').value.trim()
    };
  } else {
    payload = {district: f.querySelector('#p6').value};
  }
  const updated = await EdApi.updateProfile(payload);
  S.user = updated;
  EdApi.setUser(updated);
  toast('Profile updated.');
};
