/* Game "Nghĩa trang số 9": phát ván (không gửi đáp án), bấm giờ, chấm và giữ bảng xếp hạng.
   Luật và bộ lọc bí danh dùng chung file với game để hai bên không lệch nhau. */
import { taoMan } from '../../html/game/nghia-trang-so-9/luat.js';
import { cheTen } from '../../html/game/nghia-trang-so-9/ten.js';

const PHAT = 60e3; // mỗi lần hỏi Hiraku cộng 1 phút
const NHANH_NHAT = 60e3; // thắng dưới 1 phút thì không lên bảng
const GIU_VAN = 7 * 864e5;
const VAN_MOI_PHUT = 30; // số ván mới tối đa một địa chỉ IP được xin trong một phút
const GOI_Y = ['kinh', 'bia', 'ngay', 'nhuan', 'bong'];
const CHUNG = 'SELECT *, ROW_NUMBER() OVER (PARTITION BY may, ten ORDER BY tong, luc) AS r FROM ngt_diem';

export async function nghiaTrang(request, env, viec, json) {
  const db = env.DB;
  if (request.method === 'GET' && viec === 'bang') return json(await bang(db, ''));
  if (request.method !== 'POST') return json({ error: 'Không tìm thấy.' }, 404);
  if (viec === 'van') return vanMoi(request, db, json);
  if (!['vao', 'goi', 'dao', 'mo'].includes(viec)) return json({ error: 'Không tìm thấy.' }, 404);

  let b;
  try { b = await request.json(); } catch { b = null; }
  if (!b || typeof b.id !== 'string') return json({ error: 'Yêu cầu không hợp lệ.' }, 400);
  const v = await db.prepare('SELECT * FROM ngt_van WHERE id = ?').bind(b.id).first();
  if (!v) return json({ error: 'Ván này không còn.' }, 410);
  const t = Date.now();

  if (viec === 'vao') {
    await db.prepare('UPDATE ngt_van SET bat = ? WHERE id = ? AND bat IS NULL').bind(t, v.id).run();
    return json({ ok: 1 });
  }
  if (viec === 'goi') {
    if (GOI_Y.includes(b.k)) {
      await db.prepare(
        "UPDATE ngt_van SET goi = goi || ? WHERE id = ? AND xong IS NULL AND instr(goi, ?) = 0"
      ).bind(b.k + ',', v.id, b.k + ',').run();
    }
    return json({ ok: 1 });
  }

  const M = taoMan(v.hat, v.tao);
  if (viec === 'dao') {
    if (v.dao === null) {
      if (!M.mo.some((o) => o.so === b.so)) return json({ error: 'Yêu cầu không hợp lệ.' }, 400);
      await db.prepare('UPDATE ngt_van SET dao = ?, bat = COALESCE(bat, tao) WHERE id = ? AND dao IS NULL').bind(b.so, v.id).run();
      v.dao = (await db.prepare('SELECT dao FROM ngt_van WHERE id = ?').bind(v.id).first()).dao;
    }
    return json({ so: v.dao, trung: v.dao === M.dung.so });
  }

  // mở khoá cổng
  if (v.dao !== M.dung.so || !Array.isArray(b.v)) return json({ error: 'Yêu cầu không hợp lệ.' }, 400);
  if (v.xong === null) {
    if (t < v.khoa) return json({ mo: false, cho: v.khoa - t });
    const s = b.v.map(Number).sort((x, y) => x - y);
    if (s.length !== 2 || s[0] !== M.ma[0] || s[1] !== M.ma[1]) {
      await db.prepare('UPDATE ngt_van SET khoa = ? WHERE id = ?').bind(t + 14e3, v.id).run();
      return json({ mo: false });
    }
    const ghi = await db.prepare('UPDATE ngt_van SET xong = ? WHERE id = ? AND xong IS NULL').bind(t, v.id).run();
    v.xong = t;
    const ms = t - v.bat;
    if (ghi.meta.changes && ms >= NHANH_NHAT) {
      const goi = soGoi(v);
      await db.prepare('INSERT OR IGNORE INTO ngt_diem (van, may, ten, goi, tong, luc, ngay) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .bind(v.id, String(b.may || '').slice(0, 40), tenSach(b.ten), goi, ms + goi * PHAT, t, ngayVN(t)).run();
    }
  }
  return json({ mo: true, ms: v.xong - v.bat, goi: soGoi(v), ...(await bang(db, v.id)) });
}

async function vanMoi(request, db, json) {
  const ip = request.headers.get('CF-Connecting-IP') || '';
  const t = Date.now();
  const gan = await db.prepare('SELECT COUNT(*) AS n FROM ngt_van WHERE ip = ? AND tao > ?').bind(ip, t - 6e4).first();
  if (gan.n >= VAN_MOI_PHUT) return json({ error: 'Bạn thử lại sau một phút nhé.' }, 429);
  const so = crypto.getRandomValues(new Uint32Array(2)).map((x) => (x % (2 ** 31 - 2)) + 1);
  const id = [...crypto.getRandomValues(new Uint8Array(12))].map((x) => x.toString(16).padStart(2, '0')).join('');
  await db.batch([
    db.prepare('DELETE FROM ngt_van WHERE tao < ?').bind(t - GIU_VAN),
    db.prepare('INSERT INTO ngt_van (id, hat, mau, tao, ip) VALUES (?, ?, ?, ?, ?)').bind(id, so[0], so[1], t, ip)
  ]);
  // bỏ hạt giống, mộ đúng và hai số thiếu trước khi gửi
  const M = taoMan(so[0], t);
  return json({
    id, mau: so[1], nay: t, khuDung: M.khuDung, moi: M.moi.so,
    O: M.O.map((o) => M.thieu.includes(o)
      ? { khu: o.khu, viTri: o.viTri, trong: 1 }
      : { khu: o.khu, viTri: o.viTri, so: o.so, ten: o.ten, sinh: o.sinh, mat: o.mat, kieu: o.kieu })
  });
}

/* Mỗi người (trình duyệt + bí danh) chỉ giữ lượt nhanh nhất. */
async function bang(db, van) {
  const toi = van ? await db.prepare('SELECT * FROM ngt_diem WHERE van = ?').bind(van).first() : null;
  const mot = async (ngay) => {
    const loc = ngay ? ' WHERE ngay = ?' : '';
    const gan = ngay ? [ngay] : [];
    const dau = await db.prepare(`SELECT * FROM (${CHUNG}${loc}) WHERE r = 1 ORDER BY tong, luc, van LIMIT 10`).bind(...gan).all();
    const dem = await db.prepare(`SELECT COUNT(*) AS n FROM (${CHUNG}${loc}) WHERE r = 1`).bind(...gan).first();
    const laToi = (e) => !!toi && e.may === toi.may && e.ten === toi.ten;
    const dong = dau.results.map((e, i) => hang(e, i + 1, laToi(e)));
    let cuoi;
    if (toi && !dong.some((e) => e.toi)) {
      const e = await db.prepare(`SELECT * FROM (${CHUNG}${loc}) WHERE r = 1 AND may = ? AND ten = ?`).bind(...gan, toi.may, toi.ten).first();
      if (e) {
        const truoc = await db.prepare(
          `SELECT COUNT(*) AS n FROM (${CHUNG}${loc}) WHERE r = 1 AND (tong, luc, van) < (?, ?, ?)`
        ).bind(...gan, e.tong, e.luc, e.van).first();
        cuoi = hang(e, truoc.n + 1, true);
      }
    }
    return { dong, toi: cuoi, so: dem.n };
  };
  const [nay, het] = await Promise.all([mot(ngayVN(Date.now())), mot('')]);
  return { nay, het };
}

const hang = (e, i, toi) => ({ hang: i, ten: e.ten, tong: e.tong, goi: e.goi, toi: toi || undefined });
const soGoi = (v) => v.goi.split(',').filter(Boolean).length;
const ngayVN = (t) => new Date(t + 7 * 36e5).toISOString().slice(0, 10);
const tenSach = (ten) => (cheTen(String(ten || '').slice(0, 18)) || 'Vô danh').toUpperCase();
