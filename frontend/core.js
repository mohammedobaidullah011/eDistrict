/* Smart e-District 2.0 — shared system: icons, components, shells, router */
const REG = [];
const FORMS = {};
const DLG = {};
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const I = {
  home:'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z',
  file:'M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z M14 3v6h6',
  user:'M20 21a8 8 0 0 0-16 0 M12 13a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  users:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M22 21v-2a4 4 0 0 0-3-3.87 M16 3.13a4 4 0 0 1 0 7.75',
  bell:'M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9 M13.7 21a2 2 0 0 1-3.4 0',
  search:'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z M21 21l-4.35-4.35',
  check:'M20 6 9 17l-5-5',
  x:'M18 6 6 18 M6 6l12 12',
  clock:'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M12 6v6l4 2',
  alert:'M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z M12 9v4 M12 17h.01',
  shield:'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',
  grid:'M3 3h7v7H3z M14 3h7v7h-7z M14 14h7v7h-7z M3 14h7v7H3z',
  sliders:'M4 21v-7 M4 10V3 M12 21v-9 M12 8V3 M20 21v-5 M20 12V3 M1 14h6 M9 8h6 M17 16h6',
  upload:'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4 M17 8l-5-5-5 5 M12 3v12',
  download:'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4 M7 10l5 5 5-5 M12 15V3',
  chart:'M3 3v18h18 M7 15l4-4 3 3 5-6',
  building:'M3 21h18 M5 21V7l7-4 7 4v14 M9 9h1 M14 9h1 M9 13h1 M14 13h1 M9 17h1 M14 17h1',
  map:'M1 6v14l7-3 8 3 7-3V3l-7 3-8-3-7 3z M8 3v14 M16 6v14',
  flag:'M4 22V4 M4 4h13l-2 4 2 4H4',
  list:'M8 6h13 M8 12h13 M8 18h13 M3 6h.01 M3 12h.01 M3 18h.01',
  eye:'M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  edit:'M12 20h9 M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z',
  plus:'M12 5v14 M5 12h14',
  chevR:'M9 18l6-6-6-6',
  chevL:'M15 18l-6-6 6-6',
  arrowL:'M19 12H5 M12 19l-7-7 7-7',
  menu:'M3 6h18 M3 12h18 M3 18h18',
  cal:'M3 4h18v18H3z M16 2v4 M8 2v4 M3 10h18',
  logout:'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4 M16 17l5-5-5-5 M21 12H9',
  lock:'M5 11h14v10H5z M8 11V7a4 4 0 0 1 8 0v4',
  mail:'M4 4h16v16H4z M22 6l-10 7L2 6',
  pin:'M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0z M12 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  award:'M12 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12z M8.21 13.89 7 23l5-3 5 3-1.21-9.12',
  inbox:'M22 12h-6l-2 3h-4l-2-3H2 M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z',
  ok:'M22 11.08V12a10 10 0 1 1-5.93-9.14 M22 4 12 14.01l-3-3',
  globe:'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M2 12h20 M12 2a15 15 0 0 1 0 20 M12 2a15 15 0 0 0 0 20',
  trash:'M3 6h18 M8 6V4h8v2 M19 6l-1 14H6L5 6',
  send:'M22 2 11 13 M22 2l-7 20-4-9-9-4z',
  book:'M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5v14z M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5',
  briefcase:'M3 7h18v13H3z M9 7V4h6v3'
};
const icon = (n, cls = '', st = '') => `<svg class="i ${cls}"${st ? ` style="${st}"` : ''} viewBox="0 0 24 24" aria-hidden="true">${I[n].split(' M').map((d, i) => `<path d="${i ? 'M' + d : d}"/>`).join('')}</svg>`;

const ST = {
  approved:['Approved','b-ok'], ready:['Ready','b-ok'], resolved:['Resolved','b-ok'], verified:['Verified','b-ok'], active:['Active','b-ok'],
  pending:['Pending review','b-wait'], correction:['Correction needed','b-wait'], flagged:['Flagged','b-no'], open:['Open','b-info'],
  review:['Under review','b-info'], submitted:['Submitted','b-info'], rejected:['Rejected','b-no'], breach:['SLA breached','b-no'],
  suspended:['Suspended','b-no'], draft:['Draft','b-draft'], inactive:['Inactive','b-draft'], inprogress:['In progress','b-info'], risk:['At risk','b-wait']
};
const badge = s => `<span class="badge ${ST[s]?.[1] || 'b-draft'}">${esc(ST[s]?.[0] || s)}</span>`;
const person = (name, sub = '', cls = '') => `<div class="person"><span class="avatar sm ${cls}">${esc(name.split(' ').map(x => x[0]).slice(0, 2).join(''))}</span><div><b>${esc(name)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}</div></div>`;
const bar = (pct, cls = '') => `<div class="bar thin ${cls}"><i style="width:${pct}%"></i></div>`;
const pct = (a, b) => Math.round(a / b * 100);
const seg = (name, items, active) => `<div class="seg" data-seg="${name}" role="tablist">${items.map(([v, l, n]) => `<button role="tab" data-val="${v}" aria-selected="${v === active}">${l}${n != null ? `<span class="n">${n}</span>` : ''}</button>`).join('')}</div>`;
const sw = (on, label = '') => `<button class="switch" data-switch role="switch" aria-checked="${on}" aria-label="${esc(label)}"></button>`;
const head = (title, desc = '', actions = '') => `<div class="page-head"><div><h1>${title}</h1>${desc ? `<p>${desc}</p>` : ''}</div><div class="row wrap-x">${actions}</div></div>`;
const empty = (ic, title, text, act = '') => `<div class="empty"><div class="ico-tile">${icon(ic)}</div><h3>${title}</h3><p class="small" style="max-width:360px;margin:0 auto">${text}</p>${act ? `<div style="margin-top:18px">${act}</div>` : ''}</div>`;
const skeleton = (n = 4) => `<div class="col">${Array.from({length: n}, (_, i) => `<div class="skel" style="height:${i ? 18 : 24}px;width:${[92,100,78,96,64][i % 5]}%"></div>`).join('')}</div>`;

/* ---------- data shared across portals ---------- */
let SERVICES = [
  {id:'income', n:'Income Certificate', d:'Revenue', c:'Certificates', fee:0, days:7, ic:'file', issuer:'Tahsildar office', step:'Household income', stepTitle:'Address and household income', stepHint:'Use the address on your residence proof.', desc:'Certificate of annual family income for scholarships, welfare schemes and admissions.', el:['Resident of the district','Annual family income below ₹8 lakh','Aadhaar linked to family members'], qs:['You live in the district','Your family income is below ₹8 lakh a year','Your Aadhaar is linked to your mobile'], docs:[['Aadhaar card (front and back)','ok'],['Residence proof, electricity bill','ok'],['Head of family income declaration','wait'],['Passport photo','draft']]},
  {id:'residence', n:'Residence Certificate', d:'Revenue', c:'Certificates', fee:0, days:5, ic:'pin', issuer:'Tahsildar office', step:'Address', stepTitle:'Address on record', stepHint:'Use the address you want printed on the certificate.', desc:'Proof of residence in the district for admissions, banking and government schemes.', el:['Living in the district for 1+ year','Aadhaar with current address'], qs:['You have lived in the district for at least a year','The address on your Aadhaar is current','You do not already hold a residence certificate this year'], docs:[['Aadhaar card','ok'],['Electricity bill or rent agreement','ok'],['Passport photo','wait']]},
  {id:'caste', n:'Caste Certificate', d:'Social Welfare', c:'Certificates', fee:0, days:15, ic:'users', issuer:'Revenue Divisional Officer', step:'Community', stepTitle:'Community details', stepHint:'Use the community recorded for your parent or grandparent.', desc:'Community certificate for reservation benefits, education and government jobs.', el:['Community listed in the state schedule','Parent or grandparent certificate on record'], qs:['Your community is listed in the state schedule','A parent or grandparent certificate is on record','You live in this district'], docs:[['Aadhaar card','ok'],['Parent or grandparent certificate','wait'],['School record','draft']]},
  {id:'birth', n:'Birth Certificate Correction', d:'Municipal Admin', c:'Civil registration', fee:20, days:7, ic:'edit', issuer:'Municipal Registrar', step:'Correction', stepTitle:'Record to correct', stepHint:'Enter the registration number and the value that should replace the error.', desc:'Correct a name, date or spelling error on an existing birth certificate.', el:['Original birth record in the registry','Supporting school or hospital record'], qs:['The birth is registered in this state','You have a school or hospital record','You are the person named, or their parent'], docs:[['Existing birth certificate','ok'],['Hospital or school record','wait'],['Parent Aadhaar','draft']]},
  {id:'dl', n:'Driving Licence Renewal', d:'Transport', c:'Licences', fee:450, days:3, ic:'map', issuer:'Regional Transport Office', step:'Licence', stepTitle:'Licence details', stepHint:'Use the number printed on your current licence.', desc:'Renew a driving licence before it expires, with a medical certificate if required.', el:['Licence issued in the state','Medical certificate for drivers over 40'], qs:['Your licence was issued in this state','The licence is not suspended','You have a medical certificate if you are over 40'], docs:[['Existing driving licence','ok'],['Address proof','ok'],['Medical certificate','wait'],['Passport photo','draft']]},
  {id:'trade', n:'Trade Licence', d:'Municipal Admin', c:'Business', fee:1500, days:21, ic:'briefcase', issuer:'Municipal Commissioner', step:'Business', stepTitle:'Business details', stepHint:'Use the name that should appear on the licence.', desc:'Licence to run a shop, food stall or small business within municipal limits.', el:['Business premises in municipal area','Property or lease document'], qs:['The premises are inside municipal limits','You have a lease or property document','The business is not on the prohibited list'], docs:[['Identity proof','ok'],['Property tax receipt','ok'],['Lease or property document','wait']]},
  {id:'water', n:'Water Connection', d:'Municipal Water', c:'Utilities', fee:2000, days:30, ic:'globe', issuer:'Municipal Water Board', step:'Property', stepTitle:'Property details', stepHint:'Use the property number from your tax receipt.', desc:'New domestic water connection for a residential property.', el:['Owner or tenant with consent letter','Property tax receipt'], qs:['The property is inside the supply area','The property tax receipt is current','There is no pending disconnection'], docs:[['Identity proof','ok'],['Property tax receipt','wait'],['Ownership or tenant consent','draft']]},
  {id:'building', n:'Building Permission', d:'Town Planning', c:'Property', fee:4500, days:45, ic:'building', issuer:'Town Planning', step:'Site', stepTitle:'Site details', stepHint:'Use the survey number from the land record.', desc:'Permission to construct or alter a residential building as per the master plan.', el:['Land records verified','Site plan by licensed architect'], qs:['Land records are in your name','A licensed architect has prepared the site plan','The plot is zoned residential'], docs:[['Ownership proof','ok'],['Land records','wait'],['Site plan by licensed architect','draft']]},
  {id:'ration', n:'Ration Card Correction', d:'Civil Supplies', c:'Welfare', fee:0, days:10, ic:'list', issuer:'Civil Supplies office', step:'Family', stepTitle:'Ration card and family', stepHint:'Use the number printed on the ration card.', desc:'Add or remove family members and correct details on a ration card.', el:['Ration card holder','Family member Aadhaar'], qs:['You hold the ration card','You have Aadhaar for the family member','The request is an addition, removal or correction'], docs:[['Existing ration card','ok'],['Family member Aadhaar','wait'],['Address proof','draft']]},
  {id:'health', n:'Health Card Renewal', d:'Health & Family Welfare', c:'Health', fee:100, days:5, ic:'shield', issuer:'District health office', step:'Health card', stepTitle:'Health card details', stepHint:'Use the number on your current health card.', desc:'Renew the citizen health card for free outpatient and diagnostic services.', el:['Registered health card holder'], qs:['You already hold a health card','The card has not been reported lost twice this year','Your Aadhaar matches the card'], docs:[['Existing health card','ok'],['Aadhaar card','wait'],['Recent photograph','draft']]}
];
let catalogError = null;
let catalogLoaded = false;
function serviceFromApi(x) {
  const department = x.department_detail || x.department;
  const category = x.category_detail || x.category;
  const fields = x.form_fields || [];
  const docs = fields.filter(field => field.field_type === 'document');
  const listedDocs = docs.length ? docs : (x.required_documents || x.required_document_rules || []);
  const rules = x.eligibility_rules || {};
  const criteria = x.eligibility_questions || x.eligibility_criteria || rules.required_equals || [];
  return {
    id: String(x.id || x.slug),
    key: String(x.slug || x.code || x.id),
    n: x.name || x.title,
    d: x.department_name || (department && department.name) || (typeof department === 'string' ? department : 'Department'),
    c: x.category_name || (category && category.name) || (typeof category === 'string' ? category : x.department_name || 'Government services'),
    fee: Number(x.fee || 0),
    days: Number(x.estimated_processing_days || x.processing_days || x.sla_days || x.sla_working_days || 0),
    ic: x.icon || 'file',
    isActive: x.is_active !== false,
    version: x.version || x.current_version || '',
    issuer: x.issuing_authority || x.responsible_authority || x.issuer || (department && department.name) || 'Issuing department',
    officialSourceUrl: x.official_source_url || '',
    applicationProcedure: x.application_procedure || '',
    availability: x.availability || '',
    feeDescription: x.fee_description || '',
    processingTimeDescription: x.processing_time_description || '',
    researchDate: x.source_research_date || '',
    requiredDocuments: Array.isArray(x.required_documents) ? x.required_documents : [],
    eligibilityGuidance: Array.isArray(x.eligibility_guidance) ? x.eligibility_guidance : [],
    step: x.primary_step || 'Application details',
    stepTitle: x.primary_step_title || 'Application details',
    stepHint: x.primary_step_hint || 'Enter the details requested for this service.',
    desc: x.description || '',
    el: Array.isArray(x.eligibility_guidance) ? x.eligibility_guidance :
      Array.isArray(criteria) ? criteria.map(v => typeof v === 'string' ? v : v.label || v.text || v.message || v.field).filter(Boolean) : [],
    qs: Array.isArray(x.eligibility_questions) ? x.eligibility_questions.map(v => typeof v === 'string' ? v : v.label || v.text).filter(Boolean) : [],
    fields,
    docs: listedDocs.map(d => {
      const name = typeof d === 'string' ? d : d.name || d.title || d.document_name || d.label;
      return name ? [name, d && d.required === false ? 'draft' : 'wait', d.key || ''] : null;
    }).filter(Boolean)
  };
}
const STEPS = ['Personal details','Address & income','Documents','Review & submit'];
let APPS = [
  {id:'eDS-26-048213', svc:'Income Certificate', st:'review', stage:3, sub:'12 Dec 2026', due:'22 Dec 2026', off:'Anjali Rao', dist:'Hyderabad Urban', cit:'Mohammad Obaid ullah', fee:0},
  {id:'eDS-26-048590', svc:'Water Connection', st:'submitted', stage:1, sub:'17 Dec 2026', due:'16 Jan 2027', off:'Unassigned', dist:'Rangareddy', cit:'Mohammad Obaid ullah', fee:2000},
  {id:'eDS-26-047690', svc:'Residence Certificate', st:'approved', stage:5, sub:'04 Dec 2026', due:'09 Dec 2026', off:'Rahul Verma', dist:'Hyderabad Urban', cit:'Mohammad Obaid ullah', fee:0},
  {id:'eDS-26-046102', svc:'Driving Licence Renewal', st:'correction', stage:2, sub:'28 Nov 2026', due:'01 Dec 2026', off:'Kiran Goud', dist:'Warangal Urban', cit:'Mohammad Obaid ullah', fee:450},
  {id:'eDS-26-045377', svc:'Trade Licence', st:'rejected', stage:4, sub:'18 Nov 2026', due:'09 Dec 2026', off:'Asha Kulkarni', dist:'Hyderabad Urban', cit:'Mohammad Obaid ullah', fee:1500},
  {id:'eDS-26-048801', svc:'Building Permission', st:'draft', stage:0, sub:'—', due:'—', off:'—', dist:'Rangareddy', cit:'Mohammad Obaid ullah', fee:4500}
];
function applicationFromApi(x) {
  const service = x.service_detail || x.service;
  const certificate = x.certificate_detail || x.certificate || {};
  const status = String(x.status || '').toUpperCase();
  const statusMap = {
    DRAFT:'draft', SUBMITTED:'submitted', ASSIGNED:'review', PENDING:'pending', PENDING_REVIEW:'review',
    IN_PROGRESS:'review', IN_REVIEW:'review', OFFICER_REVIEW:'review',
    UNDER_REVIEW:'review', RESUBMITTED:'review', APPROVED:'approved', CERTIFICATE_ISSUED:'approved', REJECTED:'rejected',
    CORRECTION:'correction', CORRECTION_REQUIRED:'correction', CORRECTION_REQUESTED:'correction', NEEDS_ACTION:'correction', NEEDS_CORRECTION:'correction',
    RETURNED_FOR_CORRECTION:'correction', CANCELLED:'rejected',
    WITHDRAWN:'rejected',
    SLA_BREACHED:'breach', BREACHED:'breach', AT_RISK:'risk'
  };
  const date = value => value ? new Date(value).toLocaleDateString('en-IN', {day:'2-digit', month:'short', year:'numeric'}) : '—';
  const serviceFromId = SERVICES.find(item => String(item.id) === String(typeof service === 'object' && service ? service.id : service));
  const district = x.district_detail || x.district;
  const districtId = x.district_id || (district && district.id) || district;
  const districtName = x.district_name || (district && district.name) ||
    ((window.EDISTRICT_DISTRICTS || []).find(item => String(item.id) === String(districtId)) || {}).name;
  return {
    id: String(x.id || x.reference_number || x.reference),
    reference: x.reference_number || x.application_number || x.reference || String(x.id),
    svc: x.service_name || (service && service.name) || (serviceFromId && serviceFromId.n) || 'Application',
    st: statusMap[status] || status.toLowerCase() || 'submitted',
    apiStatus: String(x.status || '').toLowerCase(),
    stage: Number(x.current_stage_number ?? x.stage_number ?? x.stage ?? 1),
    createdAt: x.created_at || x.submitted_at || '',
    dueAt: x.due_at || x.due_date || '',
    sub: date(x.submitted_at || x.created_at),
    due: date(x.due_at || x.due_date),
    off: x.assigned_officer_name || (x.assigned_officer && (x.assigned_officer.full_name || x.assigned_officer.email)) || x.assigned_to_email || 'Unassigned',
    dist: districtName || (typeof districtId === 'string' || typeof districtId === 'number' ? String(districtId) : '—'),
    cit: x.citizen_name || (x.citizen && (x.citizen.full_name || x.citizen.email)) || x.citizen_email || 'Citizen',
    fee: Number(x.fee ?? (service && service.fee) ?? (serviceFromId && serviceFromId.fee) ?? 0),
    certificateId: certificate.id || x.certificate_id || '',
    certificateNumber: certificate.certificate_number || '',
    verificationCode: certificate.verification_code || certificate.public_reference || '',
    formData: x.form_data || {},
    serviceId: x.service_id || (service && service.id) || x.service || '',
    districtId: districtId || '',
    documents: (x.documents || x.application_documents || []).map(documentFromApi)
  };
}
function documentFromApi(document) {
  const status = String(document.verification_status || document.status || '').toUpperCase();
  return {
    id: String(document.id || ''),
    key: document.field_key || '',
    name: document.document_name || document.name || document.required_document_name || document.field_key || 'Uploaded document',
    status: ({VERIFIED:'ok', PENDING:'wait', REJECTED:'rejected', CORRECTION:'correction'}[status] || 'wait'),
    filename: document.file_name || document.original_filename || document.original_name || '',
    download: document.download || ''
  };
}
function caseFromApi(x) {
  const app = applicationFromApi(x);
  return {
    ...app,
    sla: x.sla_label || x.sla_status || (app.due === '—' ? 'No due date' : `Due ${app.due}`),
    pct: Number(x.sla_progress_percent ?? x.sla_percentage ?? Math.min(app.stage * 20, 100)),
    pri: x.priority || 'Normal'
  };
}
let QUEUE = [
  {id:'eDS-26-048213', cit:'Mohammad Obaid ullah', svc:'Income Certificate', st:'review', sla:'Due in 3 days', pct:62, pri:'Normal', sub:'12 Dec 2026'},
  {id:'eDS-26-048177', cit:'Lakshmi Devi', svc:'Caste Certificate', st:'breach', sla:'Overdue by 1 day', pct:100, pri:'High', sub:'02 Dec 2026'},
  {id:'eDS-26-048142', cit:'Imran Ahmed', svc:'Residence Certificate', st:'pending', sla:'Due today', pct:88, pri:'High', sub:'09 Dec 2026'},
  {id:'eDS-26-048120', cit:'Sunita Reddy', svc:'Birth Certificate Correction', st:'correction', sla:'Due in 4 days', pct:41, pri:'Normal', sub:'11 Dec 2026'},
  {id:'eDS-26-048095', cit:'Rahul Verma', svc:'Income Certificate', st:'review', sla:'Due in 5 days', pct:30, pri:'Normal', sub:'14 Dec 2026'},
  {id:'eDS-26-048061', cit:'Meera Nair', svc:'Ration Card Correction', st:'pending', sla:'Due in 6 days', pct:18, pri:'Low', sub:'15 Dec 2026'},
  {id:'eDS-26-048003', cit:'Farhan Qureshi', svc:'Health Card Renewal', st:'pending', sla:'Due in 4 days', pct:22, pri:'Low', sub:'16 Dec 2026'},
  {id:'eDS-26-047958', cit:'Kiran Goud', svc:'Trade Licence', st:'review', sla:'Due in 2 days', pct:79, pri:'High', sub:'03 Dec 2026'}
];

/* ---------- router & render ---------- */
function reg(id, label, fn, init) { REG.push({id, label, fn, init}); }
function registerNotificationScreen(id, label) {
  const staffHref = id.startsWith('officer/') ? '#officer/queue' : '#admin/monitoring';
  reg(id, label, () => `
    ${head('Notifications', 'Application updates and work requiring attention.', '<button class="btn sec sm" id="markAll">Mark all as read</button>')}
    <div class="card flush"><div class="toolbar">${seg('nt', [['all', 'All'], ['unread', 'Unread'], ['action', 'Action needed']], 'all')}</div>
      <div id="nList" aria-live="polite"><div class="small muted" style="padding:20px 24px">Loading notifications…</div></div>
      <div class="small err" id="nError" role="alert" style="padding:0 24px 16px"></div>
    </div>`,
    root => {
      let items = [];
      let filter = 'all';
      const list = root.querySelector('#nList');
      const renderList = () => {
        list.innerHTML = items.map(n => {
          const unread = !n.read_at && n.is_read !== true && n.read !== true;
          const actionNeeded = n.action_required === true || n.requires_action === true ||
            ['task', 'correction', 'document'].includes(n.category);
          return `<a class="notif ${unread ? 'unread' : ''}" data-id="${esc(n.id)}" data-action="${actionNeeded}" href="${staffHref}">
            <div class="ico-tile">${icon(actionNeeded ? 'alert' : 'inbox')}</div><div style="flex:1"><b>${esc(n.title || 'Application update')}</b>
            <div class="small muted" style="margin-top:2px;font-size:14px">${esc(n.message || '')}</div>
            <div class="when">${esc(n.created_at || '')}</div></div>${actionNeeded ? '<span class="badge b-wait plain">Action</span>' : ''}</a>`;
        }).join('') || '<div class="small muted" style="padding:20px 24px">No notifications.</div>';
        root.querySelectorAll('.notif').forEach(item => {
          const unread = item.classList.contains('unread'), action = item.dataset.action === 'true';
          item.hidden = !(filter === 'all' || (filter === 'unread' && unread) || (filter === 'action' && action));
        });
      };
      root.addEventListener('seg', event => { filter = event.detail; renderList(); });
      root.addEventListener('click', async event => {
        const item = event.target.closest('.notif');
        if (!item || !item.classList.contains('unread')) return;
        try {
          await EdApi.markNotificationRead(item.dataset.id);
          items = items.map(notification => String(notification.id) === item.dataset.id
            ? {...notification, read_at: new Date().toISOString()} : notification);
          renderList();
        } catch (error) {
          root.querySelector('#nError').textContent = `Unable to mark notification as read: ${error.message}`;
        }
      });
      root.querySelector('#markAll').addEventListener('click', async () => {
        try {
          await EdApi.markAllNotificationsRead();
          items = items.map(notification => ({...notification, read_at: notification.read_at || new Date().toISOString()}));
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
}
const PUBLIC = ['citizen/home','citizen/register','citizen/login','officer/login','admin/login'];
const S = {
  loggedIn: !!window.EdApi && window.EdApi.isSignedIn(),
  user: window.EdApi ? window.EdApi.getUser() : null
};
const CTX = { svc: 'income', app: 'eDS-26-048213', caseId: 'eDS-26-048213', formSvc: '' };
function parseHash() {
  const raw = decodeURIComponent(location.hash.replace(/^#\/?/, '')) || 'citizen/home';
  const parts = raw.split('/').filter(Boolean);
  if (parts.length >= 3) return { id: parts[0] + '/' + parts[1], param: parts.slice(2).join('/') };
  return { id: parts.join('/') || 'citizen/home', param: '' };
}
function param() { return parseHash().param; }
function svcById(id) { return SERVICES.find(s => s.id === id); }
function svcByName(n) { return SERVICES.find(s => s.n === n); }
function syncCtx() {
  const { id, param: p } = parseHash();
  if (!p) return;
  if (svcById(p)) CTX.svc = p;
  if (id === 'citizen/apply') {
    const serviceId = p.split('/')[0];
    if (svcById(serviceId)) CTX.svc = serviceId;
  }
  const app = APPS.find(a => a.id === p);
  if (app) { CTX.app = app.id; const s = svcByName(app.svc); if (s) CTX.svc = s.id; }
  const knownCase = QUEUE.some(q => q.id === p) || app || (typeof ADM_APPS !== 'undefined' && ADM_APPS.some(a => a[0] === p));
  if (knownCase && (id.startsWith('officer/') || id.startsWith('admin/'))) CTX.caseId = p;
  if (id.startsWith('admin/forms') && svcById(p)) CTX.formSvc = p;
}
function activeSvc() {
  const p = param();
  return svcById(p) || svcByName((APPS.find(a => a.id === p) || {}).svc) || svcById(CTX.svc) || SERVICES[0];
}
function activeApp() {
  const { id, param: p } = parseHash();
  if (p) return APPS.find(a => a.id === p) || APPS.find(a => a.id === CTX.app) || APPS[0];
  if (id === 'citizen/certificate') return APPS.find(a => a.st === 'approved') || APPS[0];
  return APPS.find(a => a.id === CTX.app) || APPS[0];
}
function activeCase() {
  const p = param() || CTX.caseId;
  const q = QUEUE.find(x => x.id === p);
  if (q) return q;
  const a = APPS.find(x => x.id === p);
  if (a) return {id: a.id, cit: a.cit, svc: a.svc, st: a.st, sla: a.due === '—' ? 'Draft' : 'Due ' + a.due, pct: pct(a.stage, 5), pri: 'Normal', sub: a.sub};
  if (typeof ADM_APPS !== 'undefined') {
    const row = ADM_APPS.find(x => x[0] === p);
    if (row) return {id: row[0], cit: row[1], svc: row[2], st: row[7], sla: row[6] + ' days open', pct: pct(row[5], 5), pri: 'Normal', sub: '—'};
  }
  return QUEUE[0];
}
function caseHref(id) {
  if (QUEUE.some(q => q.id === id) || APPS.some(a => a.id === id) || (typeof ADM_APPS !== 'undefined' && ADM_APPS.some(a => a[0] === id))) return 'officer/review/' + id;
  return 'admin/monitoring';
}
function cur() {
  const { id } = parseHash();
  return REG.find(r => r.id === id) || REG.find(r => r.id === 'citizen/home');
}
const go = id => { location.hash = '#' + id; };
const portalOf = r => r.id.split('/')[0];

function render() {
  syncCtx();
  const r = cur(), p = portalOf(r);
  const protectedCitizen = ['citizen/dashboard','citizen/apply','citizen/upload','citizen/review','citizen/applications','citizen/track','citizen/application','citizen/certificate','citizen/grievance','citizen/notifications','citizen/profile'];
  const needsAuth = (p === 'officer' && r.id !== 'officer/login') ||
    (p === 'admin' && r.id !== 'admin/login') ||
    protectedCitizen.includes(r.id);
  if (needsAuth && !S.loggedIn) { go(p === 'officer' ? 'officer/login' : p === 'admin' ? 'admin/login' : 'citizen/login'); return; }
  const body = r.fn();
  let html;
  if (p === 'citizen') html = cShell(body, r);
  else if (p === 'officer') html = r.id === 'officer/login' ? authShell(body, 'Officer Portal') : oShell(body, r);
  else if (p === 'admin' && r.id === 'admin/login') html = authShell(body, 'Administrator Portal');
  else if (p === 'source') html = cShell(body, r);
  else html = aShell(body, r);
  const host = document.getElementById('host');
  host.innerHTML = `<div class="screen" data-id="${r.id}">${html}</div>`;
  document.title = `${r.label} · Smart e-District 2.0`;
  const root = host.firstElementChild;
  if (r.init) r.init(root);
  window.scrollTo(0, 0);
  document.querySelectorAll('.side,.drawer-bg').forEach(x => x.classList.remove('open'));
}

function cShell(body, r) {
  const pub = PUBLIC.includes(r.id);
  const logged = S.loggedIn && !pub;
  const personName = S.user ? (S.user.full_name || [S.user.first_name, S.user.last_name].filter(Boolean).join(' ')) : 'Account';
  const initials = personName.split(/\s+/).map(x => x[0]).slice(0, 2).join('').toUpperCase();
  const links = [['citizen/dashboard','Dashboard',['citizen/dashboard']],['citizen/services','Services',['citizen/services','citizen/service','citizen/apply','citizen/upload','citizen/review']],['citizen/applications','My applications',['citizen/applications','citizen/track','citizen/application','citizen/certificate']],['citizen/grievance','Grievances',['citizen/grievance']]];
  const navItems = pub ? [['citizen/services','Services',['citizen/services','citizen/service']]] : links;
  const nav = navItems.map(([h, l, set]) => `<a href="#${h}" class="${set.includes(r.id) ? 'on' : ''}">${l}</a>`).join('');
  const acts = logged
    ? `<a class="icon-btn" href="#citizen/notifications" aria-label="Notifications">${icon('bell')}<span class="dot"></span></a>
       <a href="#citizen/profile" aria-label="Profile"><span class="avatar sm blue">${esc(initials)}</span></a>
       <button class="icon-btn" type="button" data-logout aria-label="Sign out">${icon('logout')}</button>`
    : `<a class="btn sec sm hide-s" href="#citizen/login">Sign in</a><a class="btn sm" href="#citizen/register">Register</a>`;
  return `<header class="c-top"><div class="in">
    <a class="brand" href="#${logged ? 'citizen/dashboard' : 'citizen/home'}"><span class="mk">${icon('shield')}</span><span>Smart e-District<small>Citizen services</small></span></a>
    <nav class="c-nav" aria-label="Main">${nav}</nav>
    <div class="c-acts">${acts}</div></div></header>
    <main class="wrap">${body}</main>
    <footer class="wrap" style="padding-top:0"><div class="divider" style="margin-top:0"></div><div class="row between small muted wrap-x"><span>© 2026 Smart e-District 2.0</span><span>Help desk 1800-425-0000 · Accessibility · Privacy</span></div></footer>`;
}

function authShell(body, label) {
  return `<div style="min-height:100vh;display:grid;place-items:center;padding:28px 16px">
    <div style="width:min(440px,100%)">
      <a class="brand" href="#citizen/home" style="justify-content:center;margin-bottom:28px"><span class="mk">${icon('shield')}</span><span>Smart e-District<small>${label}</small></span></a>
      <div class="card" style="padding:32px">${body}</div>
      <p class="small muted" style="text-align:center;margin-top:18px">Secured with two-step verification · <a href="#citizen/home">Back to home</a></p>
    </div></div>`;
}

function sideNav(items, r, who) {
  return `<aside class="side" id="side">
    <a class="brand" href="#${items[0][0]}"><span class="mk">${icon('shield')}</span><span>Smart e-District<small>${who.portal}</small></span></a>
    ${items.map(it => it[0] === '--' ? `<div class="grp">${it[1]}</div>` : `<a href="#${it[0]}" class="${it[0] === r.id || (it[2] || []).includes(r.id) ? 'on' : ''}">${icon(it[3])}${it[1]}${it[4] ? `<span class="cnt">${it[4]}</span>` : ''}</a>`).join('')}
    <button class="side-logout" type="button" data-logout>${icon('logout')} Sign out</button>
    <div class="who"><span class="avatar blue">${who.ini}</span><div><b>${who.name}</b><span>${who.role}</span></div></div>
  </aside>`;
}
function appShell(side, body, r, crumb, who) {
  return `<div class="app">${side}<div class="drawer-bg" data-drawer></div>
    <div class="main">
      <div class="topbar">
        <button class="icon-btn menu-btn" data-menu aria-label="Menu">${icon('menu')}</button>
        <div class="search">${icon('search')}<input type="text" placeholder="Search applications, citizens or services" aria-label="Search"></div>
        <span class="crumb">${crumb}</span><span class="sp"></span>
        <a class="icon-btn" href="#${who.bell}" aria-label="Notifications">${icon('bell')}<span class="dot"></span></a>
        <span class="avatar blue">${who.ini}</span>
      </div>
      <div class="wrap">${body}</div>
    </div></div>`;
}
const OFF_NAV = [
  ['officer/dashboard','Dashboard','', 'grid'], ['officer/queue','Assigned queue','', 'inbox', 8],
  ['officer/notifications','Notifications','', 'bell'],
  ['officer/review','Review workspace','', 'file', null, ['officer/verify','officer/correction','officer/decision']],
  ['officer/history','Workflow history','', 'clock'], ['officer/workload','Workload & SLA','', 'chart'],
  ['officer/profile','My profile','', 'user']
];
function oShell(body, r) {
  const items = [['--','Work'], ...OFF_NAV.map(([id, l, , ic, cnt, set]) => [id, l, set || [], ic, cnt])];
  const crumb = `Officer Portal / ${(REG.find(x => x.id === r.id) || {}).label}`;
  const side = sideNav(items, r, {portal:'Officer Portal', ini:'AR', name:'Anjali Rao', role:'Revenue Officer · Hyderabad Urban'});
  return appShell(side, body, r, crumb, {bell:'officer/notifications', ini:'AR'});
}
const ADM_NAV = [
  ['admin/dashboard','Dashboard','', 'grid'], ['admin/analytics','Analytics & reports','', 'chart'],
  ['--','Manage'],
  ['admin/citizens','Citizens','', 'users'], ['admin/officers','Officers','', 'briefcase'], ['admin/departments','Departments','', 'building'],
  ['admin/districts','Districts','', 'map'], ['admin/services','Government services','', 'list'], ['admin/forms','Dynamic forms','', 'edit'],
  ['--','Operations'],
  ['admin/monitoring','Application monitoring','', 'eye'], ['admin/notifications','Notifications','', 'bell'],
  ['admin/sla','SLA management','', 'clock'], ['admin/audit','Audit logs','', 'shield'], ['admin/settings','System settings','', 'sliders']
];
function aShell(body, r) {
  const items = ADM_NAV.map(([id, l, , ic]) => id === '--' ? ['--', l] : [id, l, [], ic]);
  const crumb = `Super Admin / ${(REG.find(x => x.id === r.id) || {}).label}`;
  const side = sideNav(items, r, {portal:'Super Admin', ini:'PS', name:'Priya Sharma', role:'State IT Directorate'});
  return appShell(side, body, r, crumb, {bell:'admin/notifications', ini:'PS'});
}

/* ---------- dialogs, toasts, delegated behaviour ---------- */
function openDlg(html, wide) {
  const s = document.getElementById('scrim');
  s.innerHTML = `<div class="dialog ${wide ? 'wide' : ''}" role="dialog" aria-modal="true">${html}</div>`;
  s.classList.add('open');
  const first = s.querySelector('button,input,select,textarea');
  if (first) first.focus();
}
function closeDlg() { document.getElementById('scrim').classList.remove('open'); }
function toast(msg) {
  const t = document.getElementById('toasts');
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `${icon('ok')}<span>${esc(msg)}</span>`;
  t.appendChild(el);
  setTimeout(() => el.remove(), 2800);
}
function chart(el, cfg) {
  if (!window.Chart || !el) return;
  Chart.defaults.font.family = 'Inter, system-ui, sans-serif';
  Chart.defaults.color = '#697586';
  Chart.defaults.borderColor = '#EEF1F5';
  new Chart(el, cfg);
}

document.addEventListener('click', e => {
  const t = e.target;
  const q = s => t.closest(s);
  const logout = q('[data-logout]');
  if (logout) {
    e.preventDefault();
    EdApi.logout().then(() => {
      S.loggedIn = false;
      S.user = null;
      go('citizen/home');
      toast('Signed out.');
    }).catch(error => {
      S.loggedIn = false;
      S.user = null;
      go('citizen/home');
      toast(`Signed out locally, but the server logout request failed: ${error.message}`);
    }).catch(error => toast(`Sign-out failed: ${error.message}`));
    return;
  }
  const cl = q('[data-close]'); if (cl) { closeDlg(); if (cl.dataset.then) go(cl.dataset.then); return; }
  if (q('[data-scrim-x]') && e.target.id === 'scrim') return closeDlg();
  if (q('#scrim') && e.target.id === 'scrim') return closeDlg();
  const dl = q('[data-dlg]'); if (dl) { e.preventDefault(); if (dl.dataset.case) CTX.caseId = dl.dataset.case; return openDlg(DLG[dl.dataset.dlg](), dl.dataset.wide === '1'); }
  const ts = q('[data-toast]'); if (ts) { e.preventDefault(); toast(ts.dataset.toast); if (ts.dataset.then) go(ts.dataset.then); if (ts.dataset.close !== undefined) closeDlg(); return; }
  const sw1 = q('[data-switch]'); if (sw1) return sw1.setAttribute('aria-checked', sw1.getAttribute('aria-checked') !== 'true');
  const sb = q('[data-seg] button');
  if (sb) { const g = sb.parentElement; g.querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', b === sb)); return g.dispatchEvent(new CustomEvent('seg', {bubbles: true, detail: sb.dataset.val})); }
  const ch = q('[data-chip]'); if (ch) { ch.setAttribute('aria-pressed', ch.getAttribute('aria-pressed') !== 'true'); return ch.dispatchEvent(new CustomEvent('chip', {bubbles: true})); }
  const tb = q('[data-tabs] button');
  if (tb) { const g = tb.parentElement; g.querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', b === tb)); return g.dispatchEvent(new CustomEvent('seg', {bubbles: true, detail: tb.dataset.val})); }
  if (q('[data-menu]')) { document.getElementById('side')?.classList.add('open'); return document.querySelector('.drawer-bg')?.classList.add('open'); }
  if (q('[data-drawer]')) return document.querySelectorAll('.side,.drawer-bg').forEach(x => x.classList.remove('open'));
  if (q('[data-noop]')) { e.preventDefault(); }
});
document.addEventListener('submit', e => {
  const f = e.target.closest('form[data-form]');
  if (!f) return;
  e.preventDefault();
  let ok = true, firstBad = null;
  f.querySelectorAll('[data-req]').forEach(inp => {
    if (inp.closest('[hidden]')) return;
    const v = (inp.value || '').trim();
    const fld = inp.closest('.field');
    const em = fld && fld.querySelector('.err');
    let msg = '';
    if (inp.type === 'checkbox') msg = inp.checked ? '' : inp.dataset.req;
    else if (!v) msg = inp.dataset.req || 'This field is required';
    else if (inp.type === 'email' && !/^\S+@\S+\.\S+$/.test(v)) msg = 'Enter a valid email address';
    else if (inp.dataset.pattern && !new RegExp(inp.dataset.pattern).test(v)) msg = inp.dataset.perr || 'Check this value';
    inp.classList.toggle('invalid', !!msg);
    if (em) em.textContent = msg;
    if (msg) { ok = false; firstBad = firstBad || inp; }
  });
  if (!ok) { firstBad && firstBad.focus(); return; }
  const h = FORMS[f.dataset.form];
  if (h) {
    try {
      const result = h(f);
      if (result && typeof result.then === 'function') {
        result.catch(error => {
          let alert = f.querySelector('[data-form-error]');
          if (!alert) {
            alert = document.createElement('div');
            alert.className = 'alert bad';
            alert.setAttribute('role', 'alert');
            alert.dataset.formError = '';
            f.prepend(alert);
          }
          alert.textContent = error.message || 'The request could not be completed.';
        });
      }
    } catch (error) {
      let alert = f.querySelector('[data-form-error]');
      if (!alert) {
        alert = document.createElement('div');
        alert.className = 'alert bad';
        alert.setAttribute('role', 'alert');
        alert.dataset.formError = '';
        f.prepend(alert);
      }
      alert.textContent = error.message || 'The request could not be completed.';
    }
  }
});
document.addEventListener('input', e => {
  const inp = e.target;
  if (inp.classList.contains('invalid') && inp.value.trim()) { inp.classList.remove('invalid'); const em = inp.closest('.field')?.querySelector('.err'); if (em) em.textContent = ''; }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeDlg(); });

function buildIndex() {
  const groups = {citizen:'Citizen Portal', officer:'Government Officer Portal', admin:'Super Admin Portal', source:'Developer'};
  const html = Object.keys(groups).map(g => {
    const items = REG.filter(r => portalOf(r) === g);
    return `<div><h3>${groups[g]} · ${items.length}</h3>${items.map((r, i) => `<a href="#${r.id}" data-close="1"><span>${String(i + 1).padStart(2, '0')}</span>${r.label}</a>`).join('')}</div>`;
  }).join('');
  DLG.index = () => `<div class="row between" style="margin-bottom:6px"><h2>All screens</h2><button class="icon-btn" data-close aria-label="Close">${icon('x')}</button></div>
    <p class="small muted" style="margin-bottom:20px">All ${REG.length} registered screens are listed below. Jump to any of them.</p><div class="idx-list">${html}</div>`;
}
function registerSource() {
  if (REG.some(r => r.id === 'source/code')) return;
  reg('source/code', 'Screen map', () => {
    const groups = [['citizen','Citizen Portal'],['officer','Government Officer Portal'],['admin','Super Admin Portal']];
    const blocks = groups.map(([g, label]) => {
      const items = REG.filter(r => r.id.startsWith(g + '/'));
      return `<div class="card"><h2 style="margin-bottom:14px">${label} · ${items.length}</h2><div class="col" style="gap:8px">${items.map((r, i) => `<a href="#${r.id}" class="row between" style="padding:10px 12px;border:1px solid var(--line);border-radius:10px;color:var(--text)"><span class="row" style="gap:10px"><b style="color:var(--navy);font-weight:600">${String(i + 1).padStart(2, '0')}</b>${r.label}</span><span class="mono xs muted">${r.id}</span></a>`).join('')}</div></div>`;
    }).join('');
    return `${head('Screen map', REG.length + ' screens. Open a service, application or officer case and the next screen follows that record.')}<div class="col" style="gap:20px">${blocks}</div>`;
  });
}

window.addEventListener('hashchange', render);
window.addEventListener('DOMContentLoaded', () => {
  registerSource();
  buildIndex();
  const idx = document.createElement('div');
  idx.className = 'idx';
  idx.innerHTML = `<button class="btn sec" data-dlg="index" data-wide="1">${icon('grid')} All screens</button>`;
  document.body.appendChild(idx);
  render();
  EdApi.services().then(items => {
    SERVICES = items.map(serviceFromApi);
    catalogLoaded = true;
    catalogError = null;
    if (['citizen/home','citizen/dashboard','citizen/services','citizen/service','citizen/apply','citizen/upload','citizen/review'].includes(cur().id)) render();
  }).catch(error => {
    catalogError = error;
    catalogLoaded = true;
    if (['citizen/home','citizen/dashboard','citizen/services','citizen/service','citizen/apply','citizen/upload','citizen/review'].includes(cur().id)) render();
  });
});
