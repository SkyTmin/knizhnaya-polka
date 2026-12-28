// Страницы DjVu рисуются отдельно от экрана, чтобы листание не дёргалось.
import init, { WasmDocument } from "../../../vendor/djvu/djvu_rs.js";
let doc = null; const page = (n, f) => { const p = doc.page(n); try { return f(p); } finally { p.free(); } };
const jobs = {
  async open(buf) { await init({ module_or_path: new URL("../../../vendor/djvu/djvu_rs_bg.wasm", import.meta.url) }); doc = WasmDocument.from_bytes(new Uint8Array(buf)); const sizes = []; for (let n = 0; n < doc.page_count(); n++) try { sizes.push(page(n, p => [p.width_at(72), p.height_at(72)])); } catch { sizes.push(sizes[0] || [420, 595]); } return sizes; },
  render(n, k) { return page(n, p => { const dpi = Math.max(20, Math.round(Math.min(72 * k, p.dpi() * 1.5))), w = p.width_at(dpi), h = p.height_at(dpi); return { w, h, data: p.render(dpi) }; }); },
  text(n) { return page(n, p => p.text() || ""); }, zones(n, dpi) { return page(n, p => JSON.parse(p.text_zones_json(dpi) || "[]")); },
};
onmessage = async e => { const { id, job, args } = e.data; try { const r = await jobs[job](...args); postMessage({ id, r }, r?.data ? [r.data.buffer] : []); } catch (x) { postMessage({ id, bad: String(x?.message || x) }); } };
