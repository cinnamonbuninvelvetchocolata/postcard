/* Reads the words and tables out of a plan file, in the browser, with no outside library. The file itself never leaves the
   computer: only the text goes to the learning hub.
   PlanFile.read(File) -> Promise<{name, type, text, notes: []}>   PlanFile.pack(text) -> Promise<base64 gzip> */
(function () {
  "use strict";
  var td = new TextDecoder("utf-8"), l1 = { decode: function (u) { var o = []; for (var i = 0; i < u.length; i += 8192) o.push(String.fromCharCode.apply(null, u.subarray(i, i + 8192))); return o.join(""); } };   // real bytes: the browser's "latin1" is windows-1252 and changes 0x80-0x9f
  var inflate = function (bytes, kind) {
    var ds = new DecompressionStream(kind), out = new Response(new Blob([bytes]).stream().pipeThrough(ds)).arrayBuffer();
    return out.then(function (b) { return new Uint8Array(b); });
  };
  var fail = function (msg) { var e = new Error(msg); e.plain = true; throw e; };

  /* ---- zip (docx, xlsx, pptx) ---- */
  var unzip = function (u) {
    var v = new DataView(u.buffer, u.byteOffset, u.byteLength), i = u.length - 22, low = Math.max(0, u.length - 65557), files = {};
    while (i >= low && v.getUint32(i, true) !== 0x06054b50) i--;
    if (i < low) fail("This file looks damaged. Save it again and upload the new copy.");
    var n = v.getUint16(i + 10, true), p = v.getUint32(i + 16, true);
    for (var k = 0; k < n; k++) {
      if (v.getUint32(p, true) !== 0x02014b50) break;
      var nl = v.getUint16(p + 28, true), name = td.decode(u.subarray(p + 46, p + 46 + nl));
      files[name] = { m: v.getUint16(p + 10, true), c: v.getUint32(p + 20, true), at: v.getUint32(p + 42, true) };
      p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
    }
    return { names: Object.keys(files), text: function (name) {
      var f = files[name]; if (!f) return Promise.resolve("");
      var s = f.at + 30 + v.getUint16(f.at + 26, true) + v.getUint16(f.at + 28, true), raw = u.subarray(s, s + f.c);
      return (f.m === 0 ? Promise.resolve(raw) : inflate(raw, "deflate-raw")).then(function (b) { return td.decode(b); });
    } };
  };
  var xml = function (t) { return new DOMParser().parseFromString(t, "application/xml"); };
  var kids = function (el, name) { return [].slice.call(el.getElementsByTagNameNS("*", name)); };
  var row = function (cells) { return cells.map(function (c) { return c.replace(/\s+/g, " ").trim(); }).join(" | ").replace(/(\s*\|\s*)+$/, ""); };

  var docx = function (z) {
    return z.text("word/document.xml").then(function (t) {
      if (!t) fail("This isn't a Word document.");
      var para = function (p) {
        var s = "";
        (function walk(n) { [].forEach.call(n.childNodes, function (c) { var k = c.localName; if (k === "t") s += c.textContent; else if (k === "tab") s += "\t"; else if (k === "br") s += "\n"; else if (k !== "del" && k !== "pPr" && k !== "rPr" && k !== "Fallback") walk(c); }); })(p);
        var st = kids(p, "pStyle")[0], h = st && /^(Heading|Title)/i.test(st.getAttribute("w:val") || "");
        return s.trim() ? (h ? "## " : kids(p, "numPr").length ? "- " : "") + s.trim() : "";
      };
      var out = [];
      (function body(n) { [].forEach.call(n.childNodes, function (c) {
        if (c.localName === "p") { var s = para(c); if (s) out.push(s); }
        else if (c.localName === "tbl") { kids(c, "tr").forEach(function (r) { var s = row([].filter.call(r.childNodes, function (x) { return x.localName === "tc"; }).map(function (x) { return kids(x, "p").map(para).join(" "); })); if (s) out.push(s); }); out.push(""); }
        else if (c.childNodes && c.childNodes.length) body(c);
      }); })(kids(xml(t), "body")[0]);
      return out.join("\n");
    });
  };

  var pptx = function (z) {
    var num = function (s) { return +s.match(/(\d+)\.xml/)[1]; };
    var sl = z.names.filter(function (n) { return /^ppt\/slides\/slide\d+\.xml$/.test(n); }).sort(function (a, b) { return num(a) - num(b); });
    if (!sl.length) fail("This presentation has no slides.");
    var words = function (t) {
      var d = xml(t), out = [];
      kids(d, "sp").forEach(function (s) { kids(s, "p").forEach(function (p) { var x = kids(p, "t").map(function (y) { return y.textContent; }).join("").trim(); if (x) out.push(x); }); });
      kids(d, "tbl").forEach(function (tb) { kids(tb, "tr").forEach(function (r) { var x = row(kids(r, "tc").map(function (c) { return kids(c, "t").map(function (y) { return y.textContent; }).join(" "); })); if (x) out.push(x); }); });
      return out;
    };
    return Promise.all(sl.map(function (n, i) {
      return Promise.all([z.text(n), z.text(n.replace("slides/slide", "notesSlides/notesSlide"))]).then(function (r) {
        var a = words(r[0]), b = r[1] ? words(r[1]).filter(function (x) { return !/^\d+$/.test(x); }) : [];
        return "## Slide " + (i + 1) + "\n" + a.join("\n") + (b.length ? "\nNotes: " + b.join(" ") : "");
      });
    })).then(function (s) { return s.join("\n\n"); });
  };

  var two = function (n) { return (n < 10 ? "0" : "") + n; };
  var xlsx = function (z) {
    return Promise.all(["xl/workbook.xml", "xl/_rels/workbook.xml.rels", "xl/sharedStrings.xml", "xl/styles.xml"].map(z.text)).then(function (r) {
      if (!r[0]) fail("This isn't an Excel workbook.");
      var wb = xml(r[0]), rel = {}, ss = [], isDate = [], d1904 = kids(wb, "workbookPr").some(function (x) { return /^(1|true)$/.test(x.getAttribute("date1904") || ""); });
      kids(xml(r[1]), "Relationship").forEach(function (x) { rel[x.getAttribute("Id")] = x.getAttribute("Target").replace(/^\/?(xl\/)?/, "xl/"); });
      if (r[2]) ss = kids(xml(r[2]), "si").map(function (si) { return kids(si, "t").filter(function (t) { return t.parentNode.localName !== "rPh"; }).map(function (t) { return t.textContent; }).join(""); });
      if (r[3]) {
        var st = xml(r[3]), fm = {}, xf = kids(st, "cellXfs")[0];
        kids(st, "numFmt").forEach(function (f) { fm[f.getAttribute("numFmtId")] = f.getAttribute("formatCode"); });
        if (xf) isDate = kids(xf, "xf").map(function (x) {
          var id = +x.getAttribute("numFmtId"), c = fm[id];
          if (c) { c = c.replace(/"[^"]*"|\[[^\]]*\]|\\./g, ""); return /[dy]/i.test(c) ? "d" : /h/i.test(c) ? "t" : /%/.test(c) ? "%" : ""; }
          return (id >= 14 && id <= 17) || id === 22 ? "d" : id >= 18 && id <= 21 ? "t" : id === 9 || id === 10 ? "%" : "";
        });
      }
      var val = function (c) {
        var t = c.getAttribute("t"), vv = kids(c, "v")[0], v = vv ? vv.textContent : "";
        if (t === "s") return ss[+v] || ""; if (t === "inlineStr") return kids(c, "t").map(function (x) { return x.textContent; }).join("");
        if (t === "str" || t === "e") return v; if (t === "b") return v === "1" ? "yes" : "no"; if (v === "") return "";
        var k = isDate[+c.getAttribute("s") || 0], n = +v;
        if (k === "%") return +(n * 100).toFixed(2) + "%";
        if (k === "d" || k === "t") {
          var ms = Math.round((n + (d1904 ? 1462 : 0) - 25569) * 86400) * 1000, d = new Date(ms), hm = two(d.getUTCHours()) + ":" + two(d.getUTCMinutes());
          if (k === "t" || n < 1) return hm;
          return d.getUTCFullYear() + "-" + two(d.getUTCMonth() + 1) + "-" + two(d.getUTCDate()) + (hm !== "00:00" ? " " + hm : "");
        }
        return isFinite(n) ? String(+n.toFixed(6)) : v;
      };
      var col = function (ref) { var n = 0, m = (ref || "").match(/^[A-Z]+/); if (!m) return -1; for (var i = 0; i < m[0].length; i++) n = n * 26 + m[0].charCodeAt(i) - 64; return n - 1; };
      return Promise.all(kids(wb, "sheet").filter(function (s) { return !/hidden/i.test(s.getAttribute("state") || ""); }).map(function (s) {
        return z.text(rel[s.getAttribute("r:id")] || "").then(function (t) {
          if (!t) return "";
          var lines = kids(xml(t), "row").map(function (r2) { var cells = []; kids(r2, "c").forEach(function (c) { var i = col(c.getAttribute("r")); if (i > 80) return; cells[i < 0 ? cells.length : i] = val(c); }); for (var i = 0; i < cells.length; i++) cells[i] = cells[i] || ""; return row(cells); }).filter(Boolean);
          return lines.length ? "## Sheet: " + s.getAttribute("name") + "\n" + lines.join("\n") : "";
        });
      })).then(function (a) { return a.filter(Boolean).join("\n\n"); });
    });
  };

  /* ---- pdf: the text layer of exported PDFs (Docs, Word, Canva, Keynote). A scan has no text and is refused. ---- */
  var pdf = function (u) {
    var s = l1.decode(u), objs = {}, jobs = [];
    if (/\/Encrypt\s+\d+\s+\d+\s+R/.test(s)) fail("This PDF is locked. Export it again without a password, or upload the Word or Excel version.");
    var grab = function (id, body) { objs[id] = { d: body }; };
    var re = /(\d+)\s+(\d+)\s+obj\b/g, m;
    while ((m = re.exec(s))) {
      var a = re.lastIndex, e = s.indexOf("endobj", a), st = s.indexOf("stream", a);
      if (e < 0) e = s.length;
      if (st > -1 && st < e && />>\s*$/.test(s.slice(a, st))) {
        var head = s.slice(a, st), b = st + 6; if (s[b] === "\r") b++; if (s[b] === "\n") b++;
        var len = head.match(/\/Length\s+(\d+)(?!\s+\d+\s+R)/), end = len ? b + +len[1] : -1;
        if (end < 0 || !/^\s*endstream/.test(s.slice(end, end + 14))) end = s.indexOf("endstream", b);
        if (end < 0) break;
        objs[m[1]] = { d: head, s: [b, end] }; re.lastIndex = end;
      } else { grab(m[1], s.slice(a, e)); re.lastIndex = e; }
    }
    var bytes = function (o) {
      if (!o || !o.s) return Promise.resolve(new Uint8Array(0));
      var raw = u.subarray(o.s[0], o.s[1]), f = (o.d.match(/\/Filter\s*(\[[^\]]*\]|\/\w+)/) || [])[1] || "";
      if (!f) return Promise.resolve(raw);
      if (!/^\[?\s*\/FlateDecode\s*\]?$/.test(f)) return Promise.resolve(new Uint8Array(0));
      return inflate(raw, "deflate").catch(function () { while (raw.length && (raw[raw.length - 1] === 10 || raw[raw.length - 1] === 13)) raw = raw.subarray(0, raw.length - 1); return inflate(raw, "deflate"); }).catch(function () { return new Uint8Array(0); });
    };
    Object.keys(objs).forEach(function (k) {
      var o = objs[k]; if (!o.s || !/\/Type\s*\/ObjStm/.test(o.d)) return;
      jobs.push(bytes(o).then(function (b) {
        var t = l1.decode(b), first = +(o.d.match(/\/First\s+(\d+)/) || [])[1], nums = t.slice(0, first).trim().split(/\s+/).map(Number);
        for (var i = 0; i + 1 < nums.length; i += 2) if (!objs[nums[i]]) grab(nums[i], t.slice(first + nums[i + 1], i + 3 < nums.length ? first + nums[i + 3] : t.length));
      }));
    });
    var hex = function (h) { h = h.replace(/\s/g, ""); if (h.length % 2) h += "0"; var o = ""; for (var i = 0; i < h.length; i += 2) o += String.fromCharCode(parseInt(h.substr(i, 2), 16)); return o; };
    var u16 = function (h) { var b = hex(h), o = ""; for (var i = 0; i + 1 < b.length; i += 2) o += String.fromCharCode(b.charCodeAt(i) * 256 + b.charCodeAt(i + 1)); return o; };
    var cmap = function (t) {
      var map = {}, w = 1;
      (t.match(/begincodespacerange([\s\S]*?)endcodespacerange/) || ["", ""])[1].replace(/<([0-9A-Fa-f\s]+)>/, function (_, x) { w = Math.max(1, x.replace(/\s/g, "").length / 2); });
      t.replace(/beginbfchar([\s\S]*?)endbfchar/g, function (_, b) { b.replace(/<([^>]+)>\s*<([^>]*)>/g, function (_2, x, y) { map[parseInt(x.replace(/\s/g, ""), 16)] = u16(y); }); });
      t.replace(/beginbfrange([\s\S]*?)endbfrange/g, function (_, b) {
        b.replace(/<([^>]+)>\s*<([^>]+)>\s*(?:<([^>]*)>|\[([^\]]*)\])/g, function (_2, x, y, one, many) {
          var lo = parseInt(x, 16), hi = Math.min(parseInt(y, 16), lo + 65535);
          if (many != null) { (many.match(/<[^>]*>/g) || []).forEach(function (q, i) { map[lo + i] = u16(q.slice(1, -1)); }); return; }
          var base = u16(one); for (var c = lo; c <= hi; c++) map[c] = base.slice(0, -1) + String.fromCharCode(base.charCodeAt(base.length - 1) + c - lo);
        });
      });
      return { map: map, w: w };
    };
    var ref = function (d, k) { var r = d.match(new RegExp("/" + k + "\\s+(\\d+)\\s+\\d+\\s+R")); return r ? r[1] : null; };
    var dict = function (d, k) {   // the dictionary under a key, inline or by reference
      var r = ref(d, k); if (r) return (objs[r] || { d: "" }).d;
      var i = d.search(new RegExp("/" + k + "\\s*<<")); if (i < 0) return "";
      var j = d.indexOf("<<", i), n = 0, q = j; for (; q < d.length; q++) { if (d.substr(q, 2) === "<<") { n++; q++; } else if (d.substr(q, 2) === ">>") { n--; q++; if (!n) break; } }
      return d.slice(j, q + 1);
    };
    var FONTS = {}, font = function (id) {
      if (FONTS[id]) return FONTS[id];
      var o = objs[id] || { d: "" }, tu = ref(o.d, "ToUnicode"), wide = /\/Subtype\s*\/Type0/.test(o.d);
      var wd = {}, dw = 0.5, follow = function (d, k) { var r = ref(d, k); return r ? (objs[r] || { d: "" }).d : (d.match(new RegExp("/" + k + "\\s*(\\[[\\s\\S]*)")) || ["", ""])[1]; };
      if (wide) {
        var de = (follow(o.d, "DescendantFonts").match(/(\d+)\s+\d+\s+R/) || [])[1], dd = (objs[de] || { d: "" }).d, w = follow(dd, "W");
        dw = +((dd.match(/\/DW\s+(\d+)/) || [])[1] || 1000) / 1000;
        w.replace(/^\s*\[/, "").replace(/(\d+)\s*\[([^\]]*)\]|(\d+)\s+(\d+)\s+([\d.]+)(?!\s*\[)/g, function (_, c, list, a, b, v) {
          if (list != null) list.trim().split(/\s+/).forEach(function (q, i) { wd[+c + i] = +q / 1000; }); else for (var i = +a; i <= Math.min(+b, +a + 5000); i++) wd[i] = +v / 1000; });
      } else {
        var fc = +((o.d.match(/\/FirstChar\s+(\d+)/) || [])[1] || 0); ((follow(o.d, "Widths").match(/^\s*\[([^\]]*)\]/) || ["", ""])[1].match(/[\d.]+/g) || []).forEach(function (q, i) { wd[fc + i] = +q / 1000; });
      }
      var fin = function (f) { f.wd = wd; f.dw = dw; return f; };
      return (FONTS[id] = (tu ? bytes(objs[tu]).then(function (b) { return cmap(l1.decode(b)); }) : Promise.resolve({ map: null, w: wide ? 2 : 1 })).then(fin));
    };
    var W1252 = { 128: "€", 133: "…", 145: "‘", 146: "’", 147: "“", 148: "”", 149: "•", 150: "–", 151: "—", 153: "™" };
    var show = function (str, f) {
      if (!f) return str; var o = "";
      for (var i = 0; i < str.length; i += f.w) { var c = 0; for (var k = 0; k < f.w; k++) c = c * 256 + (str.charCodeAt(i + k) || 0); o += f.map ? (f.map[c] != null ? f.map[c] : "") : f.w === 1 ? (W1252[c] || String.fromCharCode(c)) : ""; }
      return o;
    };
    var span = function (str, f) { if (!f) return str.length * 0.5; var o = 0; for (var i = 0; i < str.length; i += f.w) { var c = 0; for (var k = 0; k < f.w; k++) c = c * 256 + (str.charCodeAt(i + k) || 0); o += f.wd[c] != null ? f.wd[c] : f.dw; } return o; };
    var lit = function (t) { return t.replace(/\\(\r\n|[\r\n]|[0-7]{1,3}|.)/g, function (_, c) { return /^[0-7]/.test(c) ? String.fromCharCode(parseInt(c, 8) & 255) : /^[\r\n]/.test(c) ? "" : ({ n: "\n", r: "\r", t: "\t", b: "", f: "" })[c] != null ? ({ n: "\n", r: "\r", t: "\t", b: "", f: "" })[c] : c; }); };
    var content = function (t, res, depth) {
      var fd = dict(res, "Font"), xd = dict(res, "XObject"), ids = {}, xs = {}, bits = [];
      fd.replace(/\/([^\s\/<>\[\]()]+)\s+(\d+)\s+\d+\s+R/g, function (_, n, id) { ids[n] = id; }); xd.replace(/\/([^\s\/<>\[\]()]+)\s+(\d+)\s+\d+\s+R/g, function (_, n, id) { xs[n] = id; });
      return Promise.all(Object.keys(ids).map(function (n) { return font(ids[n]).then(function (f) { ids[n] = f; }); })).then(function () {
        var tk = /\((?:\\[\s\S]|[^\\()]|\((?:\\[\s\S]|[^\\()]|\((?:\\[\s\S]|[^\\()])*\))*\))*\)|<[0-9A-Fa-f\s]*>|\[|\]|\/[^\s\/<>\[\]()]+|[-+]?\d*\.?\d+|[A-Za-z'"*]+[0-9]?/g, x, st = [], f = null, tm = [1, 0, 0, 1, 0, 0], lm = tm, lead = 0, fs = 1, ctm = [1, 0, 0, 1, 0, 0], stack = [], subs = [], n;
        var mul = function (a, b) { return [a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3], a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3], a[4] * b[0] + a[5] * b[2] + b[4], a[4] * b[1] + a[5] * b[3] + b[5]]; };
        var put = function (s, em) { if (!s) return; var p = mul(tm, ctm), size = Math.abs(fs * p[3]) || Math.abs(fs * p[1]) || 10; bits.push({ x: p[4], y: p[5], s: s, z: size, w: em * size }); tm = mul([1, 0, 0, 1, em * fs, 0], tm); };
        var nl = function (a, b) { lm = mul([1, 0, 0, 1, a, b], lm); tm = lm; };
        while ((x = tk.exec(t))) {
          var w = x[0], c = w[0];
          if (c === "(") st.push({ s: lit(w.slice(1, -1)) }); else if (c === "<") st.push({ s: hex(w.slice(1, -1)) }); else if (c === "/" || c === "[" || c === "]") st.push(w); else if (/[-+.\d]/.test(c)) st.push(+w);
          else {
            n = st.filter(function (q) { return typeof q === "number"; });
            if (w === "Tf") { f = ids[String(st[st.length - 2]).slice(1)] || null; fs = n[n.length - 1] || 1; }
            else if (w === "BT") { tm = lm = [1, 0, 0, 1, 0, 0]; } else if (w === "Tm" && n.length >= 6) tm = lm = n.slice(-6); else if (w === "Td") nl(n[0] || 0, n[1] || 0); else if (w === "TD") { lead = -(n[1] || 0); nl(n[0] || 0, n[1] || 0); }
            else if (w === "TL") lead = n[0] || 0; else if (w === "T*") nl(0, -lead); else if (w === "q") stack.push(ctm); else if (w === "Q") ctm = stack.pop() || ctm; else if (w === "cm" && n.length >= 6) ctm = mul(n.slice(-6), ctm);
            else if (w === "Tj" || w === "'" || w === '"') { if (w !== "Tj") nl(0, -lead); var q1 = st[st.length - 1]; if (q1 && q1.s != null) put(show(q1.s, f), span(q1.s, f)); }
            else if (w === "TJ") { var acc = "", em = 0; st.forEach(function (q) { if (q && q.s != null) { acc += show(q.s, f); em += span(q.s, f); } else if (typeof q === "number") { em -= q / 1000; if (q < -180 && !/\s$/.test(acc)) acc += " "; } }); put(acc, em); }
            else if (w === "Do" && depth < 4) { var id = xs[String(st[st.length - 1]).slice(1)], o = objs[id]; if (o && /\/Subtype\s*\/Form/.test(o.d)) (function (o2, m0) { subs.push(bytes(o2).then(function (b) { return content(l1.decode(b), dict(o2.d, "Resources") || res, depth + 1); }).then(function (r) { r.forEach(function (z) { bits.push({ x: z.x * m0[0] + m0[4], y: z.y * m0[3] + m0[5], s: z.s, z: z.z * Math.abs(m0[3] || 1), w: z.w * Math.abs(m0[0] || 1) }); }); })); })(o, ctm); }
            else if (w === "BI") { var ei = t.indexOf("EI", tk.lastIndex); if (ei > 0) tk.lastIndex = ei + 2; }
            st = [];
          }
        }
        return Promise.all(subs).then(function () { return bits; });
      });
    };
    var lines = function (bits) {   // words on one height make a line; a wide gap makes a column
      var rows = [];
      bits.forEach(function (b) { var r = rows.filter(function (q) { return Math.abs(q.y - b.y) < b.z * 0.4; })[0]; if (!r) rows.push(r = { y: b.y, b: [] }); r.b.push(b); });
      return rows.sort(function (p, q) { return q.y - p.y; }).map(function (r) {
        var o = "", end = null;
        r.b.map(function (b, i) { b.i = i; return b; }).sort(function (p, q) { return p.x - q.x || p.i - q.i; }).forEach(function (b) { if (end != null) { var g = b.x - end; o += g > b.z * 1.6 ? " | " : g > b.z * 0.12 && !/\s$/.test(o) && !/^\s/.test(b.s) ? " " : ""; } o += b.s; end = b.x + b.w; });
        return o.replace(/[ \t]+/g, " ").trim();
      }).filter(function (x) { return x && x !== "|"; }).join("\n");
    };
    return Promise.all(jobs).then(function () {
      var pages = [], seen = {}, inherit = function (d, k) { for (var i = 0; i < 12 && d; i++) { var v = dict(d, k); if (v) return v; var pa = ref(d, "Parent"); d = pa && objs[pa] ? objs[pa].d : ""; } return ""; };
      var walk = function (id) { var o = objs[id]; if (!o || seen[id]) return; seen[id] = 1; var ks = o.d.match(/\/Kids\s*\[([^\]]*)\]/); if (ks) ks[1].replace(/(\d+)\s+\d+\s+R/g, function (_, k) { walk(k); }); else if (/\/Type\s*\/Page\b/.test(o.d)) pages.push(o); };
      Object.keys(objs).forEach(function (k) { if (/\/Type\s*\/Catalog/.test(objs[k].d)) { var p = ref(objs[k].d, "Pages"); if (p) walk(p); } });
      if (!pages.length) Object.keys(objs).forEach(function (k) { if (/\/Type\s*\/Page\b(?!s)/.test(objs[k].d)) pages.push(objs[k]); });
      return Promise.all(pages.slice(0, 120).map(function (p, i) {
        var arr = p.d.match(/\/Contents\s*\[([^\]]*)\]/), ids = arr ? arr[1].match(/\d+(?=\s+\d+\s+R)/g) || [] : [ref(p.d, "Contents")].filter(Boolean);
        return Promise.all(ids.map(function (id) { return bytes(objs[id]).then(function (b) { return l1.decode(b); }); })).then(function (t) { return content(t.join("\n"), inherit(p.d, "Resources"), 0); }).then(function (b) { var s2 = lines(b); return s2 ? "## Page " + (i + 1) + "\n" + s2 : ""; });
      })).then(function (r) {
        var t = r.filter(Boolean).join("\n\n"), letters = (t.match(/[A-Za-zÀ-ỹ0-9]/g) || []).length;
        if (letters < 20 || letters < t.replace(/\s/g, "").length * 0.45) fail("I can't read words in this PDF. It may be a scan or pictures only. Upload the Word, Excel or PowerPoint version, or paste the text.");
        return t;
      });
    });
  };

  var plain = function (u) {
    var enc = u[0] === 255 && u[1] === 254 ? "utf-16le" : u[0] === 254 && u[1] === 255 ? "utf-16be" : "utf-8";
    return new TextDecoder(enc).decode(u);
  };
  var tidy = function (t) { return t.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000b-\u001f\u00ad\u200b\ufeff]/g, "").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim(); };
  window.PlanFile = {
    accept: ".docx,.xlsx,.xlsm,.pptx,.pdf,.csv,.tsv,.txt,.md",
    read: function (file) {
      var ext = (file.name.match(/\.([a-z0-9]+)$/i) || ["", ""])[1].toLowerCase();
      return Promise.resolve().then(function () {
        if (file.size > 40 * 1048576) fail("This file is over 40 MB. Upload a lighter copy, or paste the text.");
        if (/^(doc|xls|ppt)$/.test(ext)) fail("This is the old Office format (." + ext + "). Save it as ." + ext + "x and upload that copy.");
        if (/^(pages|numbers|key)$/.test(ext)) fail("Export it from " + { pages: "Pages as Word", numbers: "Numbers as Excel", key: "Keynote as PowerPoint" }[ext] + " and upload that copy.");
        if (!/^(docx|xlsx|xlsm|pptx|pdf|csv|tsv|txt|md)$/.test(ext)) fail("I can read Word, Excel, PowerPoint, PDF, CSV and text files. This one is ." + (ext || "unknown") + ".");
        return file.arrayBuffer();
      }).then(function (b) {
        var u = new Uint8Array(b);
        if (/^(docx|xlsx|xlsm|pptx)$/.test(ext)) { if (u[0] === 0xD0 && u[1] === 0xCF) fail("This file is locked with a password. Save a copy without it and upload that."); var z = unzip(u); return ext === "docx" ? docx(z) : ext === "pptx" ? pptx(z) : xlsx(z); }
        return ext === "pdf" ? pdf(u) : plain(u);
      }).then(function (t) {
        t = tidy(t); if (t.length < 20) fail("I found no words in this file. If they are inside a picture, paste them as text.");
        return { name: file.name, type: ext, text: t };
      }, function (e) { throw e.plain ? e : new Error("I couldn't open this file. Save it again and retry, or paste the text."); });
    },
    pack: function (text) {
      return new Response(new Blob([text]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer().then(function (b) { var u = new Uint8Array(b), s = ""; for (var i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); });
    }
  };
})();
