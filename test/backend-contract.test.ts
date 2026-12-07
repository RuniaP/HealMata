import './setup';
import fs from 'node:fs';
import path from 'node:path';
import Ajv from 'ajv';
import addFormats from 'ajv-formats';

/**
 * KIEM TRA HOP DONG APP <-> BACK-END (can back-end dang chay va co du lieu seed).
 *   1) Chay back-end:   cd ../healmata-backend && npm start          (mac dinh http://localhost:3000/api/v1)
 *   2) Chay kiem tra:   npx tsx test/backend-contract.test.ts
 * Bien moi truong: HEALMATA_API (base URL), HEALMATA_SCHEMAS (thu muc schema sinh tu kieu DTO cua app).
 * Dung CHINH cac ham API that cua app (authApi, scheduleApi, healthApi, ...) va kiem moi phan hoi theo schema sinh tu kieu DTO.
 * Moi lan chay tu tao tai khoan moi (dang nhap mang xa hoi mo phong) nen khong phu thuoc du lieu cu. Chi dung voi database local.
 */
const API = process.env.HEALMATA_API ?? 'http://localhost:3000/api/v1';
process.env.EXPO_PUBLIC_API_BASE_URL = API;
const SCHEMAS = process.env.HEALMATA_SCHEMAS ?? path.resolve('../healmata-backend/test/contract/schemas');

const out: string[] = [];
const ajv = new Ajv({ strict: false, allErrors: true });
addFormats(ajv);
for (const f of fs.readdirSync(SCHEMAS)) ajv.addSchema(JSON.parse(fs.readFileSync(path.join(SCHEMAS, f), 'utf8')), f.replace('.json', ''));
function conforms(file: string, type: string, value: unknown) {
  const v = ajv.getSchema(`${file}#/definitions/${type}`);
  if (!v) throw new Error(`khong co schema ${file}#${type}`);
  if (!v(value)) throw new Error(`${file}#${type} sai: ${ajv.errorsText(v.errors, { dataVar: 'v' }).slice(0, 400)} | ${JSON.stringify(value).slice(0, 300)}`);
}
const stable = (v: unknown): unknown => (Array.isArray(v) ? v.map(stable) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v as object).sort(([a], [b]) => a.localeCompare(b)).map(([k, x]) => [k, stable(x)])) : v);
const eq = (a: unknown, b: unknown, msg: string) => { if (JSON.stringify(stable(a)) !== JSON.stringify(stable(b))) throw new Error(`${msg}: ${JSON.stringify(a)} != ${JSON.stringify(b)}`); };
const step = async (n: string, f: () => Promise<void>) => { try { await f(); out.push('PASS  ' + n); } catch (e) { out.push('FAIL  ' + n + ' -> ' + (e as Error).message); } };
const rejects = async (p: Promise<unknown>, code: string) => { try { await p; } catch (e: any) { if (e.code === code) return; throw new Error(`mong ${code}, nhan ${e.code}`); } throw new Error(`mong loi ${code}, nhung thanh cong`); };
const uuid = () => crypto.randomUUID();
const vn = (d: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(d);
const addDays = (d: string, n: number) => { const t = new Date(`${d}T00:00:00Z`); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
const TODAY = vn(new Date());
const RUN = Date.now().toString(36);
const OFF = 7 + Math.floor(Math.random() * 600); // ngay dat lich ngau nhien de chay lap khong dung khung gio cua lan truoc

(async () => {
  const { tokenStorageService } = await import('../src/features/auth/services/tokenStorageService');
  const { authApi } = await import('../src/features/auth/api/authApi');
  const { scheduleApi, medicationApi } = await import('../src/features/medication/api/medicationApi');
  const { todayApi } = await import('../src/features/home/api/todayApi');
  const { healthApi } = await import('../src/features/health/api/healthApi');
  const { familyApi } = await import('../src/features/family/api/familyApi');
  const { careApi } = await import('../src/features/care/api/careApi');
  const { plusApi } = await import('../src/features/plus/api/plusApi');
  const { accountApi } = await import('../src/features/account/api/accountApi');
  const { bookingApi } = await import('../src/features/booking/api/bookingApi');
  const { consultApi } = await import('../src/features/consult/api/consultApi');
  const { supportApi } = await import('../src/features/support/api/supportApi');

  type U = { tag: string; email: string; accountId: string; token: string; refresh: string; expires: number; profileId: string };
  const users: Record<string, U> = {};
  const as = async (u: U) => tokenStorageService.saveTokenPair({ accessToken: u.token, refreshToken: u.refresh, expiresIn: u.expires });
  async function newUser(tag: string): Promise<U> {
    const email = `${tag}.${RUN}@contract.test`;
    const r = await authApi.exchangeProvider({ provider: 'google', provider_token: `dev:google:${tag}-${RUN}:${email}` });
    conforms('authResponse', 'SessionResponse', r);
    const u: U = { tag, email, accountId: r.account.account_id, token: r.session!.token!, refresh: r.session!.refresh_token!, expires: r.session!.expires_in ?? 900, profileId: '' };
    await as(u);
    const p = await authApi.createProfile({ display_name: `Ho so ${tag}`, timezone: 'Asia/Ho_Chi_Minh' });
    conforms('authResponse', 'ProfileDto', p);
    u.profileId = p.profile_id;
    users[tag] = u;
    return u;
  }
  const raw = async (u: U, method: string, p: string, body?: unknown) => {
    const r = await fetch(API + p, { method, headers: { 'content-type': 'application/json', Authorization: `Bearer ${u.token}`, 'Idempotency-Key': uuid() }, body: body ? JSON.stringify(body) : undefined });
    return { status: r.status, body: await r.json() };
  };

  let O!: U, G1!: U, G2!: U;
  await step('auth: tao 3 tai khoan moi (dang nhap mang xa hoi mo phong), session + profile', async () => {
    O = await newUser('chu'); G1 = await newUser('nguoi1'); G2 = await newUser('nguoi2');
  });
  await step('auth: dang nhap email (seed), sai mat khau, khoi phuc mat khau luon thanh cong, danh sach ho so', async () => {
    const s = await authApi.login({ email: 'mai@healmata.example.test', password: 'CorrectPassword123!' });
    if (!s.session?.token || s.account.status !== 'ACTIVE') throw new Error('dang nhap that bai');
    await rejects(authApi.login({ email: 'mai@healmata.example.test', password: 'sai-mat-khau' }), 'INVALID_CREDENTIALS');
    const rec = await authApi.requestRecovery({ email: 'khong-ton-tai@healmata.example.test' });
    if (rec.accepted !== true) throw new Error('recovery phai luon accepted');
    await as(O);
    const l = await authApi.listProfiles(); conforms('authResponse', 'ProfileListResponse', l);
    conforms('authResponse', 'SessionResponse', s);
    if (!l.items.some((p) => p.profile_id === O.profileId)) throw new Error('thieu ho so vua tao');
  });

  const P = () => O.profileId;
  let scheduleId = ''; let occurrence = { id: '', version: 0 };
  await step('thuoc: tao, danh sach, chi tiet, sua, xung dot phien ban, dung lich (qua lop anh xa cua app)', async () => {
    await as(O);
    const w = await scheduleApi.createSchedule(P(), { medication_name: 'Vitamin D', instructions: 'Sau an', recurrence: { type: 'DAILY', local_times: ['08:00', '20:00'], start_date: TODAY }, timezone: 'Asia/Ho_Chi_Minh' }, uuid());
    conforms('medication', 'ScheduleWriteResponse', w);
    scheduleId = w.schedule_id;
    const list = await scheduleApi.listSchedules(P()); conforms('medication', 'ScheduleListResponse', list);
    const one = await scheduleApi.getSchedule(P(), scheduleId); conforms('medication', 'ScheduleDto', one);
    eq([one.status, one.version, one.recurrence.type], ['ACTIVE', 1, 'DAILY'], 'lich moi tao');
    const u = await scheduleApi.updateSchedule(P(), scheduleId, { medication_name: 'Vitamin D3', expected_version: 1 }, uuid());
    eq(u.version, 2, 'version sau khi sua');
    await rejects(scheduleApi.updateSchedule(P(), scheduleId, { medication_name: 'X', expected_version: 1 }, uuid()), 'VERSION_CONFLICT');
    // lich WEEKLY / ONCE qua mapper cua app
    const wk = await scheduleApi.createSchedule(P(), { medication_name: 'Thuoc tuan', instructions: '', recurrence: { type: 'WEEKLY', local_times: ['09:00'], start_date: TODAY, weekdays: [1, 3, 5] }, timezone: 'Asia/Ho_Chi_Minh' }, uuid());
    const wkDto = await scheduleApi.getSchedule(P(), wk.schedule_id); conforms('medication', 'ScheduleDto', wkDto);
    eq([wkDto.recurrence.type, wkDto.recurrence.weekdays], ['WEEKLY', [1, 3, 5]], 'WEEKLY qua mapper');
    const once = await scheduleApi.createSchedule(P(), { medication_name: 'Mot lan', instructions: '', recurrence: { type: 'ONCE', local_times: ['10:00'], start_date: addDays(TODAY, 2) }, timezone: 'Asia/Ho_Chi_Minh' }, uuid());
    eq((await scheduleApi.getSchedule(P(), once.schedule_id)).recurrence.type, 'ONCE', 'ONCE qua mapper');
    const st = await scheduleApi.stopSchedule(P(), wk.schedule_id, { expected_version: 1 }, uuid());
    eq([st.status, st.version], ['STOPPED', 2], 'dung lich');
    await rejects(scheduleApi.updateSchedule(P(), wk.schedule_id, { medication_name: 'Y', expected_version: 2 }, uuid()), 'RESOURCE_STATE_CONFLICT');
  });

  await step('thuoc: Hom nay, chi tiet lan dung, ghi nhan, hieu chinh, bo xac nhan, lich su', async () => {
    await as(O);
    const t = await todayApi.getToday(P(), TODAY); conforms('today', 'TodayResponse', t);
    const dose = t.occurrences.find((o: any) => o.schedule_id === scheduleId);
    if (!dose) throw new Error('Hom nay khong co lan dung cua lich vua tao');
    let d = await medicationApi.getDoseOccurrence(P(), dose.occurrence_id); conforms('medication', 'DoseOccurrenceDto', d);
    eq([d.status, d.allowed_actions], ['NOT_REPORTED', ['CONFIRM_TAKEN']], 'trang thai ban dau');
    const taken = new Date(Date.now() - 60000).toISOString();
    const e1 = await medicationApi.reportDoseEvent(P(), d.occurrence_id, { type: 'CONFIRM_TAKEN', expected_version: d.version, reported_taken_at: taken }, uuid()); conforms('medication', 'DoseEventResponse', e1);
    await rejects(medicationApi.reportDoseEvent(P(), d.occurrence_id, { type: 'CONFIRM_TAKEN', expected_version: d.version, reported_taken_at: taken }, uuid()), 'VERSION_CONFLICT');
    d = await medicationApi.getDoseOccurrence(P(), d.occurrence_id); conforms('medication', 'DoseOccurrenceDto', d);
    eq([d.status, d.current_event?.type, d.events.length], ['CONFIRMED', 'CONFIRM_TAKEN', 1], 'sau ghi nhan');
    await medicationApi.reportDoseEvent(P(), d.occurrence_id, { type: 'AMEND_TAKEN', expected_version: d.version, reported_taken_at: taken, reason: 'Nho nham gio' }, uuid());
    d = await medicationApi.getDoseOccurrence(P(), d.occurrence_id);
    eq(d.events.map((x: any) => x.type), ['CONFIRM_TAKEN', 'AMEND_TAKEN'], 'dau vet hieu chinh');
    await rejects(medicationApi.reportDoseEvent(P(), d.occurrence_id, { type: 'RETRACT_CONFIRMATION', expected_version: d.version }, uuid()), 'VALIDATION_FAILED'); // thieu ly do
    await medicationApi.reportDoseEvent(P(), d.occurrence_id, { type: 'RETRACT_CONFIRMATION', expected_version: d.version, reason: 'Bam nham' }, uuid());
    d = await medicationApi.getDoseOccurrence(P(), d.occurrence_id);
    eq([d.status, d.current_event, d.events.length], ['NOT_REPORTED', null, 3], 'sau bo xac nhan');
    const h = await medicationApi.getDoseHistory(P(), TODAY, TODAY); conforms('medication', 'DoseHistoryResponse', h);
    if (!h.items.length) throw new Error('lich su rong');
  });

  await step('suc khoe: do huyet ap, nhip tim, check-in (idempotent theo lan), danh sach, chi tiet, hieu chinh', async () => {
    await as(O);
    const when = new Date(Date.now() - 120000).toISOString();
    const bp = await healthApi.createRecord(P(), { kind: 'MEASUREMENT', metric: 'BLOOD_PRESSURE', value: '118 / 76', unit: 'mmHg', measured_at: when, source: 'SELF_ENTRY' }, uuid()); conforms('health', 'HealthRecordDto', bp);
    eq([bp.value, bp.version, bp.revisions.length], ['118 / 76', 1, 0], 'huyet ap');
    const hr = await healthApi.createRecord(P(), { kind: 'MEASUREMENT', metric: 'HEART_RATE', value: '72', unit: 'bpm', measured_at: when, source: 'SELF_ENTRY' }, uuid()); conforms('health', 'HealthRecordDto', hr);
    const entry = `entry-${RUN}`;
    const ck = await healthApi.createRecord(P(), { kind: 'CHECKIN', metric: 'CHECKIN', value: '', unit: '', measured_at: when, source: 'SELF_REPORT', client_entry_id: entry, questionnaire_version: 'demo-1', answers: { feeling: 4, sleepHours: 7, symptom: 'headache', severity: null } }, uuid()); conforms('health', 'HealthRecordDto', ck);
    eq(ck.answers, { feeling: 4, sleepHours: 7, symptom: 'headache', severity: null }, 'dap an giu nguyen kieu so/chuoi/null');
    const ck2 = await healthApi.createRecord(P(), { kind: 'CHECKIN', metric: 'CHECKIN', value: '', unit: '', measured_at: when, source: 'SELF_REPORT', client_entry_id: entry, answers: { feeling: 1 } }, uuid());
    eq(ck2.record_id, ck.record_id, 'cung client_entry_id chi mot ban ghi');
    const day = vn(new Date(when));
    const list = await healthApi.listRecords(P(), day, day); conforms('health', 'HealthRecordListResponse', list);
    eq(list.items.length, 3, 'so ban ghi trong ngay');
    const am = await healthApi.amendRecord(P(), bp.record_id, { expected_version: 1, value: '120 / 80', measured_at: when, reason: 'Sua so do' }, uuid()); conforms('health', 'HealthRecordDto', am);
    eq([am.value, am.version, am.revisions.length, am.revisions[0]?.value, am.revisions[0]?.reason], ['120 / 80', 2, 1, '118 / 76', 'Sua so do'], 'hieu chinh giu ban truoc kem ly do');
    await rejects(healthApi.amendRecord(P(), bp.record_id, { expected_version: 1, value: '125 / 85', measured_at: when, reason: 'x' }, uuid()), 'VERSION_CONFLICT');
    await rejects(healthApi.amendRecord(P(), ck.record_id, { expected_version: 1, value: '1', measured_at: when, reason: 'x' }, uuid()), 'RESOURCE_STATE_CONFLICT'); // check-in khong sua duoc
    await rejects(healthApi.createRecord(P(), { kind: 'MEASUREMENT', metric: 'BLOOD_PRESSURE', value: 'abc', unit: 'mmHg', measured_at: when, source: 'SELF_ENTRY' }, uuid()), 'VALIDATION_FAILED');
  });

  const scopes = { schedule: true, medicine: true, health: true, write: true, edit: false };
  let grant1 = { id: '', version: 0 }; let grant2 = { id: '', version: 0 };
  await step('gia dinh: moi, nhan, xac nhan -> quyen; danh sach hai chieu; giam quyen; huy loi moi', async () => {
    await as(O);
    const inv = await familyApi.createInvitation(P(), { recipient_name: 'Nguoi 1', recipient_email: G1.email, scopes }, uuid()); conforms('family', 'InvitationDto', inv);
    eq([inv.status, inv.direction, !!inv.code], ['PENDING', 'OUTGOING', true], 'loi moi moi tao');
    await rejects(familyApi.createInvitation(P(), { recipient_name: 'Trung', recipient_email: G1.email, scopes }, uuid()), 'INVITATION_ALREADY_EXISTS');
    await rejects(familyApi.createInvitation(P(), { recipient_name: 'Tu moi', recipient_email: O.email, scopes }, uuid()), 'SELF_INVITATION');
    conforms('family', 'InvitationListResponse', await familyApi.listOutgoingInvitations(P()));
    await as(G1);
    const inc = await familyApi.listIncomingInvitations(); conforms('family', 'InvitationListResponse', inc);
    const mine = inc.items.find((i: any) => i.invitation_id === inv.invitation_id);
    eq([mine?.direction, mine?.code], ['INCOMING', null], 'loi moi den khong lo ma');
    conforms('family', 'InvitationDto', await familyApi.getInvitation(inv.invitation_id));
    await rejects(familyApi.confirmInvitation(inv.invitation_id, uuid()), 'ACCESS_DENIED'); // nguoi nhan khong tu xac nhan
    const acc = await familyApi.acceptInvitation(inv.invitation_id, uuid()); eq(acc.status, 'ACCEPTED', 'nhan loi moi');
    await as(O);
    const g = await familyApi.confirmInvitation(inv.invitation_id, uuid()); conforms('family', 'AccessGrantDto', g);
    eq([g.status, g.direction, g.scopes], ['ACTIVE', 'OUTGOING', scopes], 'quyen sau xac nhan');
    grant1 = { id: g.grant_id, version: g.version };
    conforms('family', 'GrantListResponse', await familyApi.listOutgoingGrants(P()));
    await as(G1);
    const ig = await familyApi.listIncomingGrants(); conforms('family', 'GrantListResponse', ig);
    eq(ig.items.find((x: any) => x.grant_id === grant1.id)?.direction, 'INCOMING', 'quyen den');
    conforms('family', 'AccessGrantDto', await familyApi.getGrant(grant1.id));
    // nguoi nhan thay Hom nay theo quyen medicine
    const gt = await todayApi.getToday(P(), TODAY); conforms('today', 'TodayResponse', gt);
    // nguoi nhan khong co quyen edit -> khong thay AMEND
    const dd = await medicationApi.getDoseOccurrence(P(), gt.occurrences[0].occurrence_id);
    eq(dd.allowed_actions, ['CONFIRM_TAKEN'], 'nguoi nhan co write nhung khong co edit');
    await as(O);
    const red = await familyApi.reduceGrant(grant1.id, { expected_version: grant1.version, scopes: { ...scopes, write: false } }, uuid()); conforms('family', 'AccessGrantDto', red);
    eq([red.scopes.write, red.version], [false, grant1.version + 1], 'giam quyen'); grant1.version = red.version;
    await rejects(familyApi.reduceGrant(grant1.id, { expected_version: grant1.version, scopes: { ...scopes, edit: true } }, uuid()), 'ACCESS_DENIED'); // khong the them quyen
    // nguoi thu hai
    const inv2 = await familyApi.createInvitation(P(), { recipient_name: 'Nguoi 2', recipient_email: G2.email, scopes }, uuid());
    await as(G2); await familyApi.acceptInvitation(inv2.invitation_id, uuid());
    await as(O); const g2 = await familyApi.confirmInvitation(inv2.invitation_id, uuid()); grant2 = { id: g2.grant_id, version: g2.version };
    // huy loi moi cho email khac
    const inv3 = await familyApi.createInvitation(P(), { recipient_name: 'Khac', recipient_email: `khac.${RUN}@contract.test`, scopes }, uuid());
    const cx = await familyApi.cancelInvitation(inv3.invitation_id, uuid()); conforms('family', 'InvitationDto', cx); eq(cx.status, 'CANCELLED', 'huy loi moi');
  });

  await step('cham soc: ung vien, tao, nhan, ban giao, nhan ban giao, hoan tat; tu choi + phan cong lai; huy', async () => {
    await as(O);
    const cand = await careApi.listCandidates(P()); conforms('care', 'CareCandidatesResponse', cand);
    const g1 = cand.items.find((c: any) => c.id === G1.accountId); const g2 = cand.items.find((c: any) => c.id === G2.accountId);
    if (!g1 || !g2) throw new Error('thieu ung vien');
    const t = await careApi.createTask(P(), { title: 'Mua thuoc', note: 'Hieu thuoc gan nha', due_at: new Date(Date.now() + 86400000).toISOString(), invitee_id: g1.id }, uuid()); conforms('care', 'CareTaskDto', t);
    eq([t.status, t.my_role, t.allowed_actions], ['PENDING_ACCEPT', 'OWNER', ['CANCEL']], 'viec moi tao');
    await as(G1);
    let v = await careApi.getTask(P(), t.task_id); conforms('care', 'CareTaskDto', v); eq(v.allowed_actions, ['ACCEPT', 'DECLINE'], 'nguoi duoc moi');
    v = await careApi.acceptTask(P(), t.task_id, { expected_version: v.version }, uuid()); eq([v.status, v.assignee?.id], ['ACCEPTED', G1.accountId], 'nhan viec');
    v = await careApi.requestHandoff(P(), t.task_id, { expected_version: v.version, recipient_id: g2.id, note: 'Toi ban ngay mai' }, uuid()); conforms('care', 'CareTaskDto', v); eq(v.handoff?.recipient?.id, g2.id, 'yeu cau ban giao');
    await rejects(careApi.requestHandoff(P(), t.task_id, { expected_version: v.version, recipient_id: g2.id, note: '' }, uuid()), 'RESOURCE_STATE_CONFLICT'); // da co yeu cau dang cho
    await as(G2);
    let w = await careApi.getTask(P(), t.task_id); eq(w.my_role, 'HANDOFF_RECIPIENT', 'vai nguoi nhan ban giao');
    w = await careApi.acceptHandoff(P(), t.task_id, { expected_version: w.version }, uuid()); eq([w.assignee?.id, w.handoff], [G2.accountId, null], 'nhan ban giao');
    w = await careApi.completeTask(P(), t.task_id, { expected_version: w.version }, uuid()); eq(w.status, 'COMPLETED', 'hoan tat');
    conforms('care', 'CareTaskListResponse', await careApi.listTasks(P()));
    // tu choi roi chu phan cong lai
    await as(O);
    const t2 = await careApi.createTask(P(), { title: 'Dua di kham', note: '', due_at: null, invitee_id: g1.id }, uuid());
    await as(G1); const d2 = await careApi.declineTask(P(), t2.task_id, { expected_version: t2.version }, uuid()); eq(d2.status, 'NEEDS_REASSIGN', 'tu choi viec');
    await as(O); const r2 = await careApi.reassignTask(P(), t2.task_id, { expected_version: d2.version, invitee_id: g2.id }, uuid()); eq([r2.status, r2.invited?.id], ['PENDING_ACCEPT', g2.id], 'phan cong lai');
    const c2 = await careApi.cancelTask(P(), t2.task_id, { expected_version: r2.version }, uuid()); eq(c2.status, 'CANCELLED', 'huy viec');
    // thu hoi quyen -> viec dang giu chuyen NEEDS_REASSIGN
    const t3 = await careApi.createTask(P(), { title: 'Nhac uong thuoc', note: '', due_at: null, invitee_id: g2.id }, uuid());
    await as(G2); await careApi.acceptTask(P(), t3.task_id, { expected_version: t3.version }, uuid());
    await as(O); const rv = await familyApi.revokeGrant(grant2.id, { expected_version: grant2.version }, uuid()); eq([rv.status], ['REVOKED'], 'thu hoi quyen');
    const after = await careApi.getTask(P(), t3.task_id); eq([after.status, after.assignee], ['NEEDS_REASSIGN', null], 'viec cua nguoi mat quyen can phan cong lai');
    await as(G2); await rejects(careApi.listTasks(P()), 'ACCESS_DENIED'); // het quyen
    await rejects(todayApi.getToday(P(), TODAY), 'ACCESS_DENIED');
    await as(G1); const lv = await familyApi.leaveGrant(grant1.id, { expected_version: grant1.version }, uuid()); eq(lv.status, 'REVOKED', 'nguoi nhan roi quyen');
  });

  let confirmedBooking = '';
  await step('dat lich: bac si, khung gio, giu cho, thanh toan, danh sach, doi lich, huy, hoan tien (VERIFIED sau 2 lan kiem tra)', async () => {
    await as(O);
    const docs = await bookingApi.listDoctors(); for (const d of docs.items) conforms('booking', 'DoctorDto', d);
    if (docs.items.length < 1) throw new Error('chua nap bac si (npm run db:seed-doctors)');
    const doc = docs.items[0];
    conforms('booking', 'DoctorDto', await bookingApi.getDoctor(doc.doctor_id));
    const date = addDays(TODAY, OFF);
    const slots = await bookingApi.listSlots(doc.doctor_id, date); for (const s of slots.items) conforms('booking', 'SlotDto', s);
    eq(slots.items.map((s: any) => s.slot), ['09:00', '14:30', '16:00'], 'khung gio');
    const req = (slot: string) => ({ doctor_id: doc.doctor_id, patient_profile_id: P(), patient_name: 'Ho so chu', payer_name: 'Ho so chu', date, slot, reason: 'Tu van thuong ky', confirmed_patient: true });
    const hold = await bookingApi.holdSlot(req('09:00'), uuid()); conforms('booking', 'HoldDto', hold);
    eq([hold.status, hold.quote.fee_vnd], ['HELD', 240000], 'giu cho');
    conforms('booking', 'HoldDto', await bookingApi.getHold(hold.hold_id));
    const hold2 = await bookingApi.holdSlot(req('14:30'), uuid()); // giu cho moi thay giu cho cu
    eq((await bookingApi.getHold(hold.hold_id)).status, 'EXPIRED', 'giu cho cu het hieu luc');
    await as(G1); await rejects(bookingApi.holdSlot(req('14:30'), uuid()), 'ACCESS_DENIED'); // G1 da roi quyen: khong dat ho duoc
    await as(O);
    const key = uuid();
    const paid = await bookingApi.pay(hold2.hold_id, { simulated_result: 'confirmed' }, key); conforms('booking', 'PayResponse', paid);
    eq([paid.booking.status, paid.hold.status], ['CONFIRMED', 'CONVERTED'], 'thanh toan xac nhan');
    const again = await bookingApi.pay(hold2.hold_id, { simulated_result: 'confirmed' }, uuid()); eq(again.booking.booking_id, paid.booking.booking_id, 'thanh toan lai khong tao lich thu hai');
    confirmedBooking = paid.booking.booking_id;
    const list = await bookingApi.listBookings(); for (const b of list.items) conforms('booking', 'BookingDto', b);
    conforms('booking', 'BookingDto', await bookingApi.getBooking(confirmedBooking));
    const pol = await bookingApi.getPolicy(confirmedBooking); conforms('booking', 'BookingPolicyDto', pol); eq([pol.can_change, pol.can_cancel, pol.refund_vnd], [true, true, 240000], 'chinh sach');
    const rs = await bookingApi.reschedule(confirmedBooking, { date, slot: '16:00', reason: 'Doi sang chieu', confirmed_patient: true, expected_version: paid.booking.version }, uuid()); conforms('booking', 'BookingDto', rs);
    eq([rs.slot, rs.version], ['16:00', paid.booking.version + 1], 'doi lich');
    await rejects(bookingApi.reschedule(confirmedBooking, { date, slot: '09:00', reason: 'x', confirmed_patient: true, expected_version: paid.booking.version }, uuid()), 'VERSION_CONFLICT');
    // lich khac: cho xac nhan -> kiem tra -> CONFIRMED; lich khac: cho xac nhan -> yeu cau hoan
    const h3 = await bookingApi.holdSlot(req('09:00'), uuid()); const p3 = await bookingApi.pay(h3.hold_id, { simulated_result: 'pending' }, uuid());
    eq(p3.booking.status, 'PENDING', 'cho xac nhan');
    eq((await bookingApi.checkBooking(p3.booking.booking_id)).status, 'CONFIRMED', 'kiem tra lai -> xac nhan');
    const date2 = addDays(TODAY, OFF + 1);
    const h4 = await bookingApi.holdSlot({ ...req('09:00'), date: date2 }, uuid()); const p4 = await bookingApi.pay(h4.hold_id, { simulated_result: 'pending' }, uuid());
    const rf = await bookingApi.requestRefund(p4.booking.booking_id, uuid()); conforms('booking', 'BookingDto', rf); eq([rf.status, rf.refund?.status], ['CANCELLED', 'REQUESTED'], 'yeu cau hoan lich cho');
    // huy lich da xac nhan -> hoan tien
    const cx = await bookingApi.cancel(p3.booking.booking_id, { expected_version: 2 }, uuid()); conforms('booking', 'BookingDto', cx);
    eq([cx.status, cx.refund?.status, cx.refund?.amount_vnd], ['CANCELLED', 'REQUESTED', 240000], 'huy lich');
    const cx2 = await bookingApi.cancel(p3.booking.booking_id, { expected_version: 2 }, uuid()); eq(cx2.refund?.reference, cx.refund?.reference, 'huy lai khong tao hoan thu hai');
    const st: string[] = [];
    for (let i = 0; i < 3; i += 1) st.push((await bookingApi.checkRefund(p3.booking.booking_id)).refund!.status);
    eq(st, ['PROCESSING', 'VERIFIED', 'VERIFIED'], 'tien do hoan tien');
    await rejects(bookingApi.cancel(confirmedBooking, { expected_version: 99 }, uuid()), 'VERSION_CONFLICT');
  });

  await step('tu van: packet (chia se, phien ban, thu hoi), phien (tham gia, noi lai, ket thuc), tai lieu chi hien khi da cong bo', async () => {
    await as(O);
    const b = confirmedBooking;
    let p = await consultApi.getPacket(b); conforms('consult', 'PacketDto', p); eq([p.shared, p.version], [false, 1], 'packet ban dau');
    await rejects(consultApi.sharePacket(b, { scope: [], report_ids: [], expected_version: 1 }, uuid()), 'VALIDATION_FAILED');
    await rejects(consultApi.sharePacket(b, { scope: ['REPORT'], report_ids: [], expected_version: 1 }, uuid()), 'VALIDATION_FAILED');
    p = await consultApi.sharePacket(b, { scope: ['HEALTH', 'MEDICINE'], report_ids: [], expected_version: 1 }, uuid()); conforms('consult', 'PacketDto', p);
    eq([p.shared, p.version, p.scope], [true, 2, ['MEDICINE', 'HEALTH']], 'chia se packet');
    await rejects(consultApi.sharePacket(b, { scope: ['HEALTH'], report_ids: [], expected_version: 1 }, uuid()), 'VERSION_CONFLICT');
    p = await consultApi.revokePacket(b, { expected_version: 2 }, uuid()); eq([p.shared, p.version, p.scope], [false, 3, []], 'thu hoi packet');
    await rejects(consultApi.revokePacket(b, { expected_version: 3 }, uuid()), 'RESOURCE_STATE_CONFLICT');
    let s = await consultApi.getSession(b); conforms('consult', 'SessionDto', s); eq(s.status, 'WAITING', 'phien ban dau');
    await rejects(consultApi.reconnectSession(b), 'RESOURCE_STATE_CONFLICT');
    s = await consultApi.joinSession(b, uuid()); eq(s.status, 'CONNECTED', 'tham gia');
    await raw(O, 'POST', `/dev/consult/${b}/interrupt`);
    eq((await consultApi.getSession(b)).status, 'INTERRUPTED', 'gian doan');
    const joinedAt = s.joined_at; s = await consultApi.reconnectSession(b); eq([s.status, s.joined_at], ['CONNECTED', joinedAt], 'noi lai cung phien');
    s = await consultApi.leaveSession(b, uuid()); conforms('consult', 'SessionDto', s); eq([s.status, s.service_confirmed], ['ENDED', false], 'ket thuc chua xac nhan dich vu');
    await rejects(consultApi.joinSession(b, uuid()), 'RESOURCE_STATE_CONFLICT');
    await rejects(consultApi.sharePacket(b, { scope: ['HEALTH'], report_ids: [], expected_version: 3 }, uuid()), 'RESOURCE_STATE_CONFLICT'); // phien da ket thuc
    let d = await consultApi.getDocument(b); conforms('consult', 'ConsultDocumentDto', d); eq([d.status, d.body], ['NOT_PUBLISHED', ''], 'chua cong bo');
    await raw(O, 'POST', `/dev/consult/${b}/service-confirmed`); eq((await consultApi.getSession(b)).service_confirmed, true, 'bac si xac nhan dich vu');
    eq((await consultApi.getDocument(b)).status, 'NOT_PUBLISHED', 'xac nhan dich vu khong tu cong bo');
    await raw(O, 'POST', `/dev/consult/${b}/publish-document`);
    d = await consultApi.getDocument(b); conforms('consult', 'ConsultDocumentDto', d); eq([d.status, d.version, d.previous_versions], ['PUBLISHED', 1, 0], 'cong bo');
    await raw(O, 'POST', `/dev/consult/${b}/amend-document`);
    d = await consultApi.getDocument(b); eq([d.version, d.previous_versions], [2, 1], 'hieu chinh giu ban cu');
    // ban cua nguoi khac khong thay
    await as(G1); await rejects(consultApi.getPacket(b), 'RESOURCE_NOT_FOUND');
  });

  await step('ho tro: gui phan anh, danh sach, bo sung, phan tuyen + quyet dinh, khang nghi dung phien ban, khang nghi lan hai bi chan', async () => {
    await as(O);
    const c = await supportApi.createCase({ category: 'PAYMENT', reference: confirmedBooking, description: 'Chua thay hoan tien', attachment_name: 'anh.png', confirmed: true }, uuid()); conforms('support', 'CaseDto', c);
    eq([c.status, c.version, c.measure, c.decision, c.history.length], ['RECEIVED', 1, 'NONE', null, 1], 'ca moi');
    await rejects(supportApi.createCase({ category: 'PAYMENT', reference: '', description: '   ', attachment_name: null, confirmed: true }, uuid()), 'VALIDATION_FAILED');
    conforms('support', 'CaseDto', (await supportApi.listCases()).items[0]);
    const s = await supportApi.supplement(c.case_id, { text: 'Co anh man hinh' }, uuid()); conforms('support', 'CaseDto', s); eq(s.history.length, 2, 'bo sung vao dong thoi gian');
    await rejects(supportApi.appeal(c.case_id, { reason: 'Xin xem lai', decision_version: 1 }, uuid()), 'RESOURCE_STATE_CONFLICT'); // chua co quyet dinh
    await raw(O, 'POST', `/dev/support/${c.case_id}/route`);
    await raw(O, 'POST', `/dev/support/${c.case_id}/decide`, { measure: 'REFUND_REVIEW' });
    let g = await supportApi.getCase(c.case_id); conforms('support', 'CaseDto', g); eq([g.status, g.version, g.measure], ['DECIDED', 2, 'REFUND_REVIEW'], 'quyet dinh');
    await rejects(supportApi.appeal(c.case_id, { reason: 'Xin xem lai', decision_version: 1 }, uuid()), 'VERSION_CONFLICT');
    g = await supportApi.appeal(c.case_id, { reason: 'Co thong tin moi', decision_version: 2 }, uuid()); conforms('support', 'CaseDto', g); eq([g.status, g.appeal?.decision_version], ['APPEALED', 2], 'khang nghi');
    await rejects(supportApi.appeal(c.case_id, { reason: 'Lan hai', decision_version: 2 }, uuid()), 'RESOURCE_STATE_CONFLICT');
    await as(G1); await rejects(supportApi.getCase(c.case_id), 'RESOURCE_NOT_FOUND'); // ca cua nguoi khac
  });

  await step('Family Plus: chua co goi -> mua (cho xac minh) -> xac minh -> tat gia han; khoi phuc; khong mua trung', async () => {
    await as(O);
    let e = await plusApi.getEntitlement(); conforms('plus', 'EntitlementDto', e); eq(e.status, 'INACTIVE', 'chua co goi');
    e = await plusApi.purchase({ store_receipt: `STORE-${RUN}` }, uuid()); conforms('plus', 'EntitlementDto', e); eq([e.status, e.verified], ['PENDING', false], 'cho xac minh');
    await rejects(plusApi.purchase({ store_receipt: `STORE-${RUN}-2` }, uuid()), 'RESOURCE_STATE_CONFLICT');
    e = await plusApi.verify(); eq([e.status, e.verified, e.renew], ['ACTIVE', true, true], 'xac minh'); if (!/^\d{4}-\d{2}-\d{2}$/.test(e.expires_on ?? '')) throw new Error('expires_on sai dinh dang: ' + e.expires_on);
    e = await plusApi.cancelRenewal(uuid()); eq([e.status, e.renew], ['CANCELLED', false], 'tat gia han');
    await as(G1);
    e = await plusApi.restore({ store_receipt: `STORE-${RUN}`, simulated_store_result: 'found' }, uuid()); eq(e.status, 'INACTIVE', 'giao dich cua tai khoan khac khong khoi phuc duoc');
    e = await plusApi.restore({ store_receipt: `STORE-KHOI-PHUC-${RUN}`, simulated_store_result: 'found' }, uuid()); conforms('plus', 'EntitlementDto', e); eq([e.status, e.verified], ['ACTIVE', true], 'khoi phuc');
  });

  await step('xoa tai khoan: yeu cau 202, khoa phien, theo doi KHONG can Bearer den COMPLETE, dang nhap lai bi chan', async () => {
    const D = await newUser('xoa');
    await as(D);
    await rejects(accountApi.requestDeletion({ confirmation: 'sai' } as any, uuid()), 'VALIDATION_FAILED');
    const r = await accountApi.requestDeletion({ confirmation: 'XOA' }, uuid()); conforms('account', 'DeletionRequestDto', r); eq([r.status, r.stores], ['PROCESSING', { profile: false, health: false, files: false }], 'yeu cau xoa');
    await tokenStorageService.clearTokens();
    const seen: string[] = [];
    for (let i = 0; i < 3; i += 1) { const x = await accountApi.getDeletion(r.request_id); conforms('account', 'DeletionRequestDto', x); seen.push(x.status); }
    eq(seen, ['PROCESSING', 'PROCESSING', 'COMPLETE'], 'tien do xoa (mo phong)');
    await as(D); await rejects(authApi.listProfiles(), 'SESSION_REVOKED'); // phien da bi khoa
    await rejects(authApi.exchangeProvider({ provider: 'google', provider_token: `dev:google:xoa-${RUN}:${D.email}` }), 'INVALID_CREDENTIALS');
  });

  await step('bao mat: ho so nguoi khac 403, khong token 401, Idempotency-Key trung noi dung khac 409', async () => {
    await as(G1);
    await rejects(scheduleApi.listSchedules(P()), 'ACCESS_DENIED'); // G1 da roi quyen
    await tokenStorageService.clearTokens();
    await rejects(scheduleApi.listSchedules(P()), 'AUTH_REQUIRED');
    await as(O);
    const key = uuid();
    await scheduleApi.createSchedule(P(), { medication_name: 'Khoa', instructions: '', recurrence: { type: 'DAILY', local_times: ['07:00'], start_date: TODAY }, timezone: 'Asia/Ho_Chi_Minh' }, key);
    await rejects(scheduleApi.createSchedule(P(), { medication_name: 'Khac noi dung', instructions: '', recurrence: { type: 'DAILY', local_times: ['07:00'], start_date: TODAY }, timezone: 'Asia/Ho_Chi_Minh' }, key), 'OPERATION_KEY_REUSED');
  });

  console.log(out.join('\n'));
  const failed = out.filter((l) => l.startsWith('FAIL')).length;
  console.log(`\n${out.length - failed}/${out.length} dat`);
  process.exit(failed ? 1 : 0);
})();
