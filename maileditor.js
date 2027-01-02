/* The drag-and-drop email editor of the Template hub, and the compiler that turns its layout into Klaviyo HTML.
   MailEditor.compile(model, cfg, edit)  -> HTML. The same compiler as mailkit/layout.py, word for word: change both together.
   MailEditor.open(options)              -> the full-screen editor. See the options at `open`.
   A layout: {v, s: [section {id,bg,pt,pb,px,rows: [row {id,cols,gap,pt,pb,line,stack}]}]}, col {id,w|fix,va,px,bg,els}, element {id,t,…}. */
(function () {
  "use strict";
  // ------------------------------------------------------------------------------------------------ the compiler
  var r0 = function (x) { return Math.floor(x + .5); };
  var num = function (x) { return String(Math.floor(x * 100 + .5) / 100); };
  var esc = function (s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#x27;"); };
  var phone = function (sz) { return sz >= 44 ? r0(sz * .81) : sz >= 20 ? r0(sz * .85) : sz; };
  var tiny = function (m) { return m >= 20 ? r0(m * .86) : m >= 15 ? m - 1 : m; };
  var or = function (v, d) { return v == null ? d : v; };

  var Compiler = function (cfg, edit) { this.cfg = cfg; this.K = cfg.K; this.edit = edit; this.fonts = {}; this.icons = {}; };
  var CP = Compiler.prototype;
  CP.d = function (k, x) { return this.edit ? " data-" + k + '="' + esc(x.id) + '"' : ""; };
  CP.link = function (u) { return u ? (Object.prototype.hasOwnProperty.call(this.cfg.links, u) ? this.cfg.links[u] : u) : ""; };
  CP.a = function (u, inner) { u = this.link(u); return u ? '<a href="' + esc(u) + '" target="_blank" rel="noopener" style="display:block;text-decoration:none;color:inherit;">' + inner + "</a>" : inner; };
  CP.src = function (e, show) {
    var p = this.cfg.photos[e.src] || { url: e.src }, url = p.url, nat = e.nat || p.nat, crop = e.crop || p.crop;
    if (url.indexOf("cdn.shopify.com") < 0 || url.indexOf("?") > -1 || !nat) return url;
    var w = nat[0], q = [];
    if (crop) { w = Math.max(1, r0(crop.w * nat[0])); q = ["crop=region", "crop_left=" + r0(crop.l * nat[0]), "crop_top=" + r0(crop.t * nat[1]), "crop_width=" + w, "crop_height=" + Math.max(1, r0(crop.h * nat[1]))]; }
    var want = Math.min(w, show > 300 ? 1200 : show > 160 ? 800 : 400);
    if (want < w) q.push("width=" + want);
    if (/\.webp$/.test(url)) q.push("format=jpg");
    return url + (q.length ? "?" + q.join("&") : "");
  };
  var mar = function (al) { return al === "center" ? "0 auto" : al === "right" ? "0 0 0 auto" : "0"; };
  CP.text = function (e) {
    var K = this.K, s = K.STY[e.st || "body"], g = function (k) { return e[k] != null ? e[k] : s[k]; }, sz = g("sz"), lh = g("lh"), m = e.msz || phone(sz), t = tiny(m), cls = "";
    if (m !== sz || t !== m) { cls = ("f" + num(sz) + "-" + num(m) + "-" + r0(lh * 100)).replace(/\./g, "_"); this.fonts[cls] = [m, r0(m * lh), t, r0(t * lh)]; cls = " " + cls; }
    var tag = e.st === "h1" || e.st === "h2" ? e.st : "p", c = e.c || "ink";
    return "<" + tag + ' class="c-' + c + " bal" + cls + '" style="margin:0;' + K.SEN + "font-size:" + num(sz) + "px;line-height:" + r0(sz * lh) + "px;font-weight:" + g("wt") + ";" +
      (g("ls") ? "letter-spacing:" + num(g("ls")) + "px;" : "") + (g("caps") ? "text-transform:uppercase;" : "") + "color:" + K.PAL[c] + ';">' + e.html + "</" + tag + ">";
  };
  CP.img = function (e, avail) {
    var w = or(e.w, 100), show = r0(avail * w / 100), p = this.cfg.photos[e.src] || {}, al = e.al || "center";
    return this.a(e.url, '<img src="' + esc(this.src(e, show)) + '" width="' + show + '" alt="' + esc(e.alt || p.alt || "") + '" style="display:block;width:' + num(w) + "%;height:auto;border:0;margin:" + mar(al) + ";" +
      (e.r ? "border-radius:" + num(e.r) + "px;" : "") + this.K.SEN + "font-size:13px;color:" + this.K.PAL.brown + ';"/>');
  };
  CP.icon = function (e) {
    var w = or(e.w, 72), m = e.mw || r0(w * .86), cls = ("i" + num(w) + "-" + num(m)).replace(/\./g, "_"); this.icons[cls] = [m, r0(m * .87)];
    return this.a(e.url, '<img src="' + esc(this.cfg.icon.replace("{name}", e.name)) + '" width="' + num(w) + '" alt="" class="' + cls + '" style="display:block;width:' + num(w) + "px;height:auto;border:0;margin:" + mar(e.al || "center") + ';"/>');
  };
  CP.btn = function (e) {
    var P = this.K.PAL, k = this.K.BTN[e.kind || "dark"], bg = k[0], fg = k[1], bd = k[2], sz = or(e.sz, 15), al = e.al || "center", full = e.full ? ' width="100%"' : "";
    return '<table role="presentation" class="btn" align="' + al + '"' + full + ' cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;margin:' + mar(al) + ";" + (full ? "width:100%;" : "") + '"><tr>' +
      '<td align="center"' + (bg ? ' class="b-' + bg + '" bgcolor="' + P[bg] + '"' : "") + ' style="' + (bg ? "background-color:" + P[bg] + ";" : "") + (bd ? "border:1.5px solid " + P[bd] + ";" : "") +
      '"><a class="c-' + fg + '" href="' + esc(this.link(e.url)) + '" target="_blank" rel="noopener" style="display:block;padding:' + r0(sz * 1.13) + "px " + r0(sz * 2.53) + "px;" + this.K.SEN + "font-size:" + num(sz) + "px;line-height:" + r0(sz * 1.33) + "px;" +
      "font-weight:700;letter-spacing:.8px;text-transform:uppercase;color:" + P[fg] + ';text-decoration:none;">' + esc(e.text) + "</a></td></tr></table>";
  };
  CP.price = function (e) {
    var P = this.K.PAL, sz = or(e.sz, 22), al = e.al || "center", c = e.c || "ink", mu = c === "cream" || c === "white" ? "tan2" : "muted";
    return '<p style="margin:0;' + this.K.SEN + "line-height:" + r0(sz + 8) + "px;text-align:" + al + ';white-space:nowrap;">' +
      (e.was ? '<span class="c-' + mu + '" style="font-size:' + num(sz - 4) + "px;color:" + P[mu] + ';text-decoration:line-through;">' + esc(e.was) + "</span>&nbsp; " : "") +
      '<span class="c-' + c + '" style="font-size:' + num(sz) + "px;font-weight:700;color:" + P[c] + ';">' + esc(e.now) + "</span></p>";
  };
  CP.stars = function (e) { var c = e.c || "brown"; return '<p class="c-' + c + '" style="margin:0;font-size:17px;line-height:20px;letter-spacing:3px;color:' + this.K.PAL[c] + ';">&#9733;&#9733;&#9733;&#9733;&#9733;</p>'; };
  CP.line = function (e) {
    var c = this.K.PAL[e.c || "line"], al = e.al || "center";
    if (e.v) return '<table role="presentation" align="' + al + '" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;margin:' + (al === "center" ? "0 auto" : "0") + ';"><tr><td width="1" height="' + num(e.v) + '" bgcolor="' + c + '" style="width:1px;height:' + num(e.v) + "px;background-color:" + c + ';font-size:0;line-height:0;">&nbsp;</td></tr></table>';
    var h = or(e.h, 1), w = num(or(e.w, 100));
    return '<table role="presentation" align="' + al + '" width="' + w + '%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;width:' + w + '%;"><tr><td height="' + num(h) + '" bgcolor="' + c + '" style="height:' + num(h) + "px;background-color:" + c + ";font-size:0;line-height:" + num(h) + 'px;">&nbsp;</td></tr></table>';
  };
  CP.gap = function (e) { return '<div style="height:' + num(e.h) + "px;line-height:" + num(e.h) + 'px;font-size:0;">&nbsp;</div>'; };
  var hid = function (x) { return x.hide === "m" ? [' class="hm"', ""] : x.hide === "d" ? [' class="hd"', "display:none;mso-hide:all;"] : ["", ""]; };
  CP.el = function (e, avail) {
    var h = hid(e), al = e.al || "center", z = e.t === "img" || e.t === "icon" || e.t === "gap" ? "font-size:0;line-height:0;" : "";
    return "<tr" + h[0] + this.d("e", e) + (h[1] ? ' style="' + h[1] + '"' : "") + '><td align="' + al + '" style="padding:' + num(e.pt || 0) + "px 0 " + num(e.pb || 0) + "px;text-align:" + al + ";" + z + '">' + this[e.t](e, avail) + "</td></tr>";
  };
  CP.row = function (r, avail) {
    var self = this, P = this.K.PAL, fixed = r.cols.reduce(function (a, c) { return a + (c.fix || 0); }, 0), free = avail - fixed, g = r.gap || 0, top = r.line ? "border-top:1px solid " + P.line + ";" : "";
    var cells = r.cols.map(function (c) {
      var w = c.fix ? c.fix : free * or(c.w, 100) / 100, px = (c.px || 0) + g / 2, pw = num(or(c.w, 100));
      var attr = c.fix ? 'width="' + num(c.fix) + '"' : !fixed ? 'width="' + pw + '%"' : "", css = c.fix ? "width:" + num(c.fix) + "px;" : !fixed ? "width:" + pw + "%;" : "";
      var cls = [r.stack ? "stk" : "", c.bg ? "b-" + c.bg : "", c.fix ? "x" + num(c.fix) : ""].filter(Boolean).join(" "), inner = c.els.map(function (e) { return self.el(e, w - 2 * px); }).join("");
      return "<td" + self.d("c", c) + " " + (attr ? attr + " " : "") + 'valign="' + (c.va || "top") + '"' + (cls ? ' class="' + cls + '"' : "") + (c.bg ? ' bgcolor="' + P[c.bg] + '"' : "") +
        ' style="' + css + "padding:" + num(r.pt || 0) + "px " + num(px) + "px " + num(r.pb || 0) + "px;" + top + (c.bg ? "background-color:" + P[c.bg] + ";" : "") + '">' +
        (inner ? '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">' + inner + "</table>" : "&nbsp;") + "</td>";
    }).join("");
    return '<table role="presentation"' + this.d("r", r) + ' width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;"><tr>' + cells + "</tr></table>";
  };
  CP.section = function (s) {
    var self = this, px = s.px || 0, bg = s.bg || "cream", h = hid(s), c = this.K.PAL[bg];
    return "<tr" + h[0] + this.d("s", s) + (h[1] ? ' style="' + h[1] + '"' : "") + '><td class="b-' + bg + '" bgcolor="' + c + '" align="center" style="background-color:' + c + ";padding:" + num(s.pt || 0) + "px " + num(px) + "px " + num(s.pb || 0) + 'px;text-align:center;">' +
      s.rows.map(function (r) { return self.row(r, 600 - 2 * px); }).join("") + "</td></tr>";
  };
  CP.css = function () {
    var K = this.K, out = K.BASE + "@media only screen and (max-width:600px){\n" + K.PHONE, F = this.fonts, I = this.icons, fk = Object.keys(F).sort(), ik = Object.keys(I).sort();
    fk.forEach(function (k) { out += "." + k + "{font-size:" + num(F[k][0]) + "px!important;line-height:" + F[k][1] + "px!important}\n"; });
    ik.forEach(function (k) { out += "." + k + "{width:" + num(I[k][0]) + "px!important}\n"; });
    out += "}\n@media only screen and (max-width:374px){\n" + K.TINY;
    fk.forEach(function (k) { out += "." + k + "{font-size:" + num(F[k][2]) + "px!important;line-height:" + F[k][3] + "px!important}\n"; });
    ik.forEach(function (k) { out += "." + k + "{width:" + num(I[k][1]) + "px!important}\n"; });
    return out + "}\n" + K.DARK;
  };
  CP.html = function (m) {
    var self = this, K = this.K, P = K.PAL, c = this.cfg, body = m.doc.s.map(function (s) { return self.section(s); }).join("\n");
    if (m.doc.plain) return K.HEAD.replace("%SUBJECT%", function () { return esc(m.subject); }).replace("%CSS%", function () { return K.PLAIN; }) +
      '<body style="margin:0;padding:0;background-color:#FFFFFF;">\n' +
      '<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:#FFFFFF;">' + esc(m.preview) + K.PAD + "</div>\n" +
      '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;"><tr><td align="left" style="padding:0;">' +
      '<table role="presentation" class="wrap" width="600" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;width:600px;max-width:600px;">' + body + "</table></td></tr></table>\n" +
      K.PLAINFOOT + "\n</body></html>\n";
    var top = (m.bar.trim() ? '<tr><td class="b-ink c-cream" bgcolor="' + P.ink + '" align="center" style="background-color:' + P.ink + ";padding:9px 12px;" + K.SEN + "font-size:13px;line-height:18px;font-weight:700;letter-spacing:.6px;color:" + P.cream + ';text-align:center;">' + esc(m.bar) + "</td></tr>" : "") +
      '<tr><td class="b-cream" bgcolor="' + P.cream + '" style="background-color:' + P.cream + ';padding:0 0 16px;font-size:0;line-height:0;"><a href="' + c.shop + '/" target="_blank" rel="noopener" style="text-decoration:none;">' +
      '<img src="' + c.header + '" width="600" alt="' + esc(c.header_alt) + '" style="display:block;width:100%;height:auto;border:0;"/></a></td></tr>';
    var css = this.css(), sub = esc(m.subject);
    return K.HEAD.replace("%SUBJECT%", function () { return sub; }).replace("%CSS%", function () { return css; }) +
      '<body class="b-cream" style="margin:0;padding:0;background-color:' + P.cream + ';">\n' +
      '<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:' + P.cream + ';">' + esc(m.preview) + K.PAD + "</div>\n" +
      '<table role="presentation" class="b-cream" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;background-color:' + P.cream + ';"><tr><td align="center" style="padding:0;">' +
      '<table role="presentation" class="wrap b-cream" width="600" cellpadding="0" cellspacing="0" border="0" bgcolor="' + P.cream + '" style="border-collapse:collapse;width:600px;max-width:600px;background-color:' + P.cream + ';">' + top + body + "</table></td></tr></table>\n" +
      c.footer + "\n</body></html>\n";
  };
  var compile = function (m, cfg, edit) { return new Compiler(cfg, edit).html(m); };

  // ------------------------------------------------------------------------------------------------ helpers
  var el = function (tag, cls, html) { var x = document.createElement(tag); if (cls) x.className = cls; if (html != null) x.innerHTML = html; return x; };
  var clone = function (x) { return JSON.parse(JSON.stringify(x)); };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var plain = function (html) { var d = new DOMParser().parseFromString(String(html).replace(/<br\s*\/?>/g, " "), "text/html"); return (d.body.textContent || "").replace(/\s+/g, " ").trim(); };
  var SVG = function (d) { return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + "</svg>"; };
  var IC = {
    undo: SVG('<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>'), redo: SVG('<path d="m15 14 5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>'),
    up: SVG('<path d="m6 14 6-6 6 6"/>'), down: SVG('<path d="m6 10 6 6 6-6"/>'), dup: SVG('<rect x="9" y="9" width="11" height="11" rx="1.5"/><path d="M15 9V5.5A1.5 1.5 0 0 0 13.500 4h-8A1.500 1.500 0 0 0 4 5.500v8A1.500 1.500 0 0 0 5.500 15H9"/>'),
    del: SVG('<path d="M5 7h14M10 7V4.500h4V7M7 7l1 13h8l1-13"/>'), crop: SVG('<path d="M7 3v14h14M3 7h14v14"/>'), swap: SVG('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 16 5-5 4 4 3-3 6 6"/>'),
    pen: SVG('<path d="m4 20 1-4L16.500 4.500l3 3L8 19z"/>'), out: SVG('<rect x="4" y="4" width="16" height="16" rx="1.500" stroke-dasharray="3 3"/><path d="M12 16V9m-3 3 3-3 3 3"/>'), x: SVG('<path d="M6 6l12 12M18 6 6 18"/>'),
    left: SVG('<path d="M4 6h16M4 12h10M4 18h13"/>'), center: SVG('<path d="M4 6h16M7 12h10M5.500 18h13"/>'), right: SVG('<path d="M4 6h16M10 12h10M7 18h13"/>'), back: SVG('<path d="m14 6-6 6 6 6"/>'),
    text: SVG('<path d="M5 6V4.500h14V6M12 4.500v15M9 19.500h6"/>'), head: SVG('<path d="M6 5v14M18 5v14M6 12h12"/>'), btn: SVG('<rect x="3" y="8" width="18" height="8" rx="1"/><path d="M8 12h8"/>'), icon: SVG('<ellipse cx="12" cy="12" rx="7" ry="9"/><path d="M12 8c-2.500 2.500-2.500 5 0 8 2.500-3 2.500-5.500 0-8z"/>'),
    price: SVG('<path d="M15.500 7.500c-.8-1.200-2-1.700-3.500-1.700-2 0-3.500 1-3.500 2.900 0 4.200 7.300 2 7.300 6.300 0 2-1.700 3.100-3.800 3.100-1.700 0-3.100-.6-4-2M12 3.500v17"/>'), stars: SVG('<path d="m12 4 2.500 5.200 5.700.8-4.100 4 1 5.700L12 17l-5.100 2.700 1-5.700-4.100-4 5.700-.8z"/>'),
    line: SVG('<path d="M4 12h16"/>'), gap: SVG('<path d="M4 5h16M4 19h16M12 8.500v7m-2-5 2-2 2 2m-4 3 2 2 2-2"/>'), c2: SVG('<rect x="3" y="5" width="8" height="14" rx="1"/><rect x="13" y="5" width="8" height="14" rx="1"/>'), c3: SVG('<rect x="2.500" y="5" width="5" height="14" rx="1"/><rect x="9.500" y="5" width="5" height="14" rx="1"/><rect x="16.500" y="5" width="5" height="14" rx="1"/>'),
    pt: SVG('<rect x="3" y="5" width="8" height="14" rx="1"/><path d="M14 8h7M14 12h7M14 16h4"/>'), sec: SVG('<rect x="3" y="4" width="18" height="16" rx="1.500"/><path d="M3 9h18"/>')
  };
  var NAMES = { text: "Text", img: "Picture", icon: "Icon", btn: "Button", price: "Price", stars: "Stars", line: "Line", gap: "Space" };
  var CN = { ink: "Black", brown: "Brown", deep: "Deep brown", cream: "Cream", sand: "Sand", muted: "Soft grey", line: "Beige line", tan: "Tan", tan2: "Pale tan", white: "White" };
  var LN = { both: "Both jars in the cart, on subscription", trio: "Both jars + 3in1 Soap in the cart, on subscription", subscription: "Subscription page", scrub: "Coffee Body Scrub", aloe: "Aloe Soothing Gel", "scrub-refill": "Coffee Scrub refill", "aloe-refill": "Aloe Gel refill", soap: "3in1 Soap" };

  /* open({host, model: {doc, subject, preview, bar}, orig, cfg, name, blocks: [{name, sec}], thumb(key), resolve(url) -> Promise(url), rules: {banned, prices, words}, mobileW,
           settings(node) draws the date and approval fields, bar: [{label, primary, fn}], onChange(model), onClose()}) -> {model(), refresh(), close()} */
  var open = function (o) {
    var cfg = o.cfg, K = cfg.K, M = clone(o.model), sel = null, editing = null, width = 600, zoom = 1, tab = "add", undo = [], redo = [], last = JSON.stringify(M), clip = null, q = "", tag = "", dead = false, frameReady = false, seq = 0;
    var root = el("div", "me"); root.innerHTML = '<div class="me-top"><button class="me-b" data-a="close">' + IC.back + '<span>Templates</span></button><b class="me-name"></b><span class="me-sp"></span>' +
      '<button class="me-i" data-a="undo" title="Undo (⌘Z)" aria-label="Undo">' + IC.undo + '</button><button class="me-i" data-a="redo" title="Redo (⇧⌘Z)" aria-label="Redo">' + IC.redo + "</button>" +
      '<div class="me-seg"><button data-w="600" aria-pressed="true">Desktop</button><button data-w="390" aria-pressed="false">Phone</button></div><select class="me-zoom" aria-label="Zoom"><option value="fit">Fit</option><option value="0.5">50%</option><option value="0.75">75%</option><option value="1">100%</option><option value="1.25">125%</option><option value="1.5">150%</option></select><span class="me-acts"></span></div>' +
      '<div class="me-main"><div class="me-l"><div class="me-tabs" role="tablist"><button data-mt="add">Add</button><button data-mt="blocks">Blocks</button><button data-mt="pics">Pictures</button><button data-mt="layers">Layers</button></div><div class="me-lb"></div></div>' +
      '<div class="me-c"><div class="me-pg"><iframe title="Email" tabindex="-1"></iframe><div class="me-ov"><div class="me-hov"></div><div class="me-sel"><i class="me-tagx"></i></div><div class="me-drop"></div></div></div></div><div class="me-r"></div></div><div class="me-tb"></div>';
    root.querySelector(".me-name").textContent = o.name; o.host.innerHTML = ""; o.host.appendChild(root);
    var $ = function (s) { return root.querySelector(s); }, fr = $("iframe"), pg = $(".me-pg"), cv = $(".me-c"), ov = $(".me-ov"), hov = $(".me-hov"), sb = $(".me-sel"), drop = $(".me-drop"), tb = $(".me-tb"), R = $(".me-r"), L = $(".me-lb");
    (o.bar || []).forEach(function (b) { var x = el("button", "me-b" + (b.primary ? " pri" : "")); x.textContent = b.label; x.onclick = function () { stopEdit(); b.fn(clone(M), x); }; $(".me-acts").appendChild(x); });

    // ---- the document
    var nid = function () { return "e" + Date.now().toString(36).slice(-5) + (seq++).toString(36) + Math.random().toString(36).slice(2, 5); };
    var renew = function (x) { x.id = nid(); ["rows", "cols", "els"].forEach(function (k) { (x[k] || []).forEach(renew); }); return x; };
    var find = function (id) {
      if (!id) return null;
      for (var a = 0; a < M.doc.s.length; a++) { var s = M.doc.s[a]; if (s.id === id) return { k: "s", x: s, list: M.doc.s, i: a, s: s };
        for (var b = 0; b < s.rows.length; b++) { var r = s.rows[b]; if (r.id === id) return { k: "r", x: r, list: s.rows, i: b, s: s, r: r };
          for (var c = 0; c < r.cols.length; c++) { var co = r.cols[c]; if (co.id === id) return { k: "c", x: co, list: r.cols, i: c, s: s, r: r, c: co };
            for (var d = 0; d < co.els.length; d++) if (co.els[d].id === id) return { k: "e", x: co.els[d], list: co.els, i: d, s: s, r: r, c: co }; } } }
      return null;
    };
    var each = function (fn) { M.doc.s.forEach(function (s) { s.rows.forEach(function (r) { r.cols.forEach(function (c) { c.els.forEach(function (e) { fn(e, c, r, s); }); }); }); }); };
    var tidy = function () {   // empty columns, rows and sections go; the columns that stay share the width
      M.doc.s = M.doc.s.filter(function (s) {
        s.rows = s.rows.filter(function (r) {
          var keep = r.cols.filter(function (c) { return c.els.length; });
          if (keep.length && keep.length < r.cols.length) { r.cols = keep; if (keep.length === 1 && keep[0].fix) { delete keep[0].fix; keep[0].w = 100; } }
          var fl = keep.filter(function (c) { return !c.fix; }), tot = fl.reduce(function (a, c) { return a + or(c.w, 100); }, 0);
          if (fl.length && Math.abs(tot - 100) > .5) fl.forEach(function (c) { c.w = Math.floor(or(c.w, 100) * 100 / tot * 100 + .5) / 100; });
          return keep.length;
        }); return s.rows.length; });
    };
    var availOf = function (f) {   // the width an element has, in the desktop email
      var w = 600 - 2 * (f.s.px || 0), fixed = f.r.cols.reduce(function (a, c) { return a + (c.fix || 0); }, 0);
      return (f.c.fix ? f.c.fix : (w - fixed) * or(f.c.w, 100) / 100) - 2 * (f.c.px || 0) - (f.r.gap || 0);
    };
    var commit = function (soft) {   // one step in the history; soft = typing or dragging a slider, merged with the step before
      tidy(); var now = JSON.stringify(M); if (now === last) return;
      if (!(soft && commit.t && Date.now() - commit.t < 900)) { undo.push(last); if (undo.length > 120) undo.shift(); }
      commit.t = soft ? Date.now() : 0; last = now; redo = []; o.onChange(clone(M)); draw(); btns();
    };
    var step = function (from, to) { stopEdit(); if (!from.length) return; to.push(last); last = from.pop(); M = JSON.parse(last); if (!find(sel)) sel = null; o.onChange(clone(M)); draw(); btns(); panel(); left(); };
    var btns = function () { $('[data-a="undo"]').disabled = !undo.length; $('[data-a="redo"]').disabled = !redo.length; };

    // ---- drawing
    var urls = {};
    var local = function (html) {   // pictures that are not on Shopify yet come from this dashboard: draw first, swap them when they are ready
      html.replace(/src="([^"]+)"/g, function (_, u) {
        u = u.replace(/&amp;/g, "&"); if (urls[u]) return; urls[u] = u;
        o.resolve(u).then(function (v) { if (v && v !== u) { urls[u] = v; clearTimeout(local.t); local.t = setTimeout(function () { if (!dead) draw(); }, 80); } }, function () {});
      });
      return html.replace(/src="([^"]+)"/g, function (all, u) { u = u.replace(/&amp;/g, "&"); return urls[u] !== u ? 'src="' + esc(urls[u]) + '"' : all; });
    };
    var EDIT = "html,body{overflow:hidden!important;cursor:default}[contenteditable]{outline:none;cursor:text;min-width:20px}[contenteditable]:empty:before{content:'Type here';opacity:.4}a{pointer-events:none}@media (min-width:601px){.hm{}.hd{display:table-row!important;opacity:.35}}@media (max-width:600px){.hm{display:table-row!important;opacity:.35}}";
    var draw = function () {
      if (editing) { place(); return; }
      var html = local(compile(M, cfg, true).replace(/\{% unsubscribe_link %\}/g, "#"));
      if (!frameReady) { if (frameReady === null) return; frameReady = null; fr.onload = function () { frameReady = true; fr.onload = null; fit(); draw(); }; fr.srcdoc = html.replace("</head>", "<style>" + EDIT + "</style></head>").replace(/(<body[^>]*>)[\s\S]*<\/body>/, "$1</body>"); return; }
      var d = new DOMParser().parseFromString(html, "text/html"), D = fr.contentDocument; if (!D || !D.body) return;
      var st = D.head.querySelectorAll("style"), css = d.head.querySelectorAll("style")[0].textContent; if (st[0].textContent !== css) st[0].textContent = css;
      D.body.innerHTML = d.body.innerHTML; if (cfg.header_nat) [].forEach.call(D.images, function (i) { if (i.getAttribute("src") === cfg.header) i.style.aspectRatio = cfg.header_nat.join(" / "); });
      each(function (e) {   // hold each picture's place while it loads
        var n = e.t === "img" && natOf(e), c = n && cropOf(e), i = n && D.querySelector('[data-e="' + e.id + '"] img'); if (i) i.style.aspectRatio = c.w * n[0] + " / " + c.h * n[1]; });
      [].forEach.call(D.images, function (i) { if (!i.complete) i.onload = i.onerror = grow; }); grow();
    };
    var grow = function () { var D = fr.contentDocument; if (!D || !D.body) return; var h = Math.max(300, Math.ceil((D.querySelector("body > table") || D.body).getBoundingClientRect().height + (D.querySelectorAll("body > table")[1] ? D.querySelectorAll("body > table")[1].getBoundingClientRect().height : 0))); fr.style.height = h + "px"; pg.style.height = h * zoom + "px"; ov.style.height = h * zoom + "px"; place(); };
    var fit = function () {
      var z = $(".me-zoom").value, room = cv.clientWidth - (cv.clientWidth < 520 ? 16 : 72); zoom = z === "fit" ? Math.min(1.15, room / width) : +z;
      fr.setAttribute("width", width); fr.style.width = width + "px"; fr.style.transform = "scale(" + zoom + ")"; pg.style.width = width * zoom + "px"; ov.style.width = width * zoom + "px"; setTimeout(grow, 30);
    };
    var node = function (id) { var D = fr.contentDocument; return D && id ? D.querySelector('[data-e="' + id + '"],[data-r="' + id + '"],[data-c="' + id + '"],[data-s="' + id + '"]') : null; };
    var rectOf = function (id) {   // on the overlay, in screen pixels
      var n = node(id), f = find(id); if (!n || !f) return null;
      if (f.k === "e") { var t = f.x.t; n = t === "img" || t === "icon" ? n.querySelector("img") || n : t === "btn" || t === "line" ? n.querySelector("table") || n : n.querySelector("td > *") || n; }
      var r = n.getBoundingClientRect(); return { x: r.left * zoom, y: r.top * zoom, w: r.width * zoom, h: r.height * zoom };
    };
    var box = function (b, r, pad) { if (!r) { b.style.display = "none"; return; } pad = pad || 0; b.style.display = "block"; b.style.left = r.x - pad + "px"; b.style.top = r.y - pad + "px"; b.style.width = r.w + 2 * pad + "px"; b.style.height = r.h + 2 * pad + "px"; };
    var HAND = { img: ["nw", "ne", "sw", "se", "n", "s", "e", "w"], icon: ["nw", "ne", "sw", "se"], text: ["nw", "ne", "sw", "se"], btn: ["nw", "ne", "sw", "se"], price: ["nw", "ne", "sw", "se"], stars: [], line: ["e", "w"], gap: ["s"] };
    var place = function () {
      var f = find(sel), r = f && rectOf(sel); box(sb, r, f && f.k === "e" ? 3 : 0); [].slice.call(sb.querySelectorAll(".me-h")).forEach(function (h) { h.remove(); }); [].slice.call(ov.querySelectorAll(".me-div")).forEach(function (h) { h.remove(); });
      if (!r) { tb.style.display = "none"; return; }
      sb.className = "me-sel k-" + f.k + (editing ? " ed" : ""); sb.querySelector(".me-tagx").textContent = f.k === "e" ? NAMES[f.x.t] : f.k === "s" ? "Section" : f.k === "r" ? "Row" : "Column";
      var hs = editing ? [] : f.k === "e" ? (f.x.t === "line" && f.x.v ? ["s"] : HAND[f.x.t]) : f.k === "s" ? ["n", "s"] : [];
      if (f.k === "e" && f.x.t === "img" && !natOf(f.x)) hs = hs.filter(function (h) { return h.length === 2 || h === "e" || h === "w"; });
      hs.forEach(function (h) { var x = el("b", "me-h " + h); x.setAttribute("data-h", h); sb.appendChild(x); });
      if (f.r && f.r.cols.length > 1 && !editing && !(f.r.stack && width < 600)) f.r.cols.slice(0, -1).forEach(function (c, i) { var a = rectOf(c.id); if (!a) return; var x = el("div", "me-div"); x.setAttribute("data-div", i); x.setAttribute("data-row", f.r.id); x.style.left = a.x + a.w - 5 + "px"; x.style.top = a.y + "px"; x.style.height = a.h + "px"; ov.appendChild(x); });
      bar(f, r);
    };
    var bar = function (f, r) {
      var c = cv.getBoundingClientRect(), p = pg.getBoundingClientRect(), y = p.top + r.y - 52, b = function (a, ic, t) { return '<button data-a="' + a + '" title="' + t + '" aria-label="' + t + '">' + ic + "</button>"; }, t = f.k === "e" ? f.x.t : "";
      tb.innerHTML = editing ? b("b", "<b>B</b>", "Bold") + b("i", "<i>I</i>", "Italic") + b("u", "<u>U</u>", "Underline") + b("link", "Link", "Link the chosen words") + b("color", '<span class="me-dot"></span>', "Colour the chosen words") + b("done", "Done", "Finish typing") :
        (t === "text" ? b("edit", IC.pen, "Edit the words") : "") + (t === "img" ? b("swap", IC.swap, "Replace the picture") + (natOf(f.x) ? b("crop", IC.crop, "Crop") : "") : "") + b("up", IC.up, "Move up") + b("down", IC.down, "Move down") + b("dup", IC.dup, "Duplicate (⌘D)") + b("parent", IC.out, f.k === "e" ? "Select the row around it" : "Select the section") + b("del", IC.del, "Delete (⌫)");
      tb.style.display = "flex"; var w = tb.offsetWidth; if (y < c.top + 6) y = Math.min(p.top + r.y + r.h + 10, c.bottom - 50); if (y < c.top + 6) y = c.top + 6;
      if (p.top + r.y + r.h < c.top || p.top + r.y > c.bottom) { tb.style.display = "none"; return; }
      tb.style.top = y + "px"; tb.style.left = clamp(p.left + r.x + r.w / 2 - w / 2, c.left + 6, Math.max(c.left + 6, c.right - w - 6)) + "px";
    };
    cv.addEventListener("scroll", function () { place(); box(hov, null); });

    // ---- choosing
    var hit = function (ev) {
      var p = pg.getBoundingClientRect(), D = fr.contentDocument; if (!D) return null; var x = (ev.clientX - p.left) / zoom, y = (ev.clientY - p.top) / zoom, n = D.elementFromPoint(x, y);
      // links have no pointer events in here, so look at the elements under the point ourselves
      var e = n && n.closest("[data-e]"); if (e) return e.getAttribute("data-e");
      var s = n && n.closest("[data-r],[data-s]"); return s ? s.getAttribute("data-r") || s.getAttribute("data-s") : null;
    };
    var select = function (id, keep) { if (editing && editing.id !== id) stopEdit(); sel = id; place(); if (!keep) panel(); if (tab === "layers") left(); if (id && root.classList.contains("nar")) root.classList.remove("lopen"); };
    ov.addEventListener("pointermove", function (ev) { if (drag || editing) return; var id = hit(ev); box(hov, id && id !== sel ? rectOf(id) : null); });
    ov.addEventListener("pointerleave", function () { box(hov, null); });
    ov.addEventListener("dblclick", function (ev) { var f = find(hit(ev)); if (f && f.k === "e") { if (f.x.t === "text") startEdit(f.x.id); else if (f.x.t === "img") { select(f.x.id); natOf(f.x) ? crop(f.x) : 0; } else { select(f.x.id); var i = R.querySelector("input,textarea"); if (i) i.focus(); } } });

    // ---- typing on the page
    var startEdit = function (id) {
      var f = find(id); if (!f || f.x.t !== "text") return; stopEdit(); select(id); var n = node(id), t = n && n.querySelector("h1,h2,p"); if (!t) return;
      editing = { id: id, n: t }; ov.classList.add("typing"); t.setAttribute("contenteditable", "true"); fr.contentWindow.focus(); t.focus();
      var D = fr.contentDocument, g = D.createRange(), s = D.getSelection(); g.selectNodeContents(t); s.removeAllRanges(); s.addRange(g); try { D.execCommand("styleWithCSS", false, false); } catch (e) {}
      t.oninput = function () { var x = find(id); if (x) { x.x.html = words(t); last0(); } var bb = Math.ceil(t.getBoundingClientRect().height); if (bb !== editing.h) { editing.h = bb; grow(); } };
      t.onpaste = function (e) { e.preventDefault(); D.execCommand("insertText", false, (e.clipboardData.getData("text/plain") || "").replace(/\s*\n\s*/g, " ")); };
      t.onkeydown = function (e) { if (e.key === "Escape") { e.preventDefault(); stopEdit(); } else if (e.key === "Enter") { e.preventDefault(); D.execCommand("insertLineBreak"); } e.stopPropagation(); };
      place();
    };
    var last0 = function () { var now = JSON.stringify(M); if (now === last) return; if (!editing.pushed) { undo.push(last); editing.pushed = 1; redo = []; } last = now; o.onChange(clone(M)); btns(); };
    var stopEdit = function () {
      if (!editing) return; var e = editing, f = find(e.id); editing = null; ov.classList.remove("typing"); e.n.removeAttribute("contenteditable"); fr.contentWindow.getSelection().removeAllRanges(); fr.blur();
      if (f && !plain(f.x.html)) { f.list.splice(f.i, 1); sel = null; tidy(); last = JSON.stringify(M); o.onChange(clone(M)); }
      draw(); panel();
    };
    var words = function (n) {   // only bold, italic, underline, links, line breaks and our colours stay
      var out = "", walk = function (x) {
        if (x.nodeType === 3) { out += x.data.replace(/\u00a0/g, " ").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); return; } if (x.nodeType !== 1) return;
        var t = { STRONG: "B", EM: "I" }[x.tagName] || x.tagName, c = (x.getAttribute("class") || "").replace("c-", ""), a = "", z = "";
        if (t === "BR") { out += "<br/>"; return; }
        if (t === "B" || t === "I" || t === "U") { a = "<" + t.toLowerCase() + ">"; z = "</" + t.toLowerCase() + ">"; }
        else if (t === "A" && /^(https:\/\/|mailto:|\{\{)/.test(x.getAttribute("href") || "")) { a = '<a href="' + esc(x.getAttribute("href")) + '" target="_blank" rel="noopener" style="color:inherit;text-decoration:underline;">'; z = "</a>"; }
        else if (t === "SPAN" && K.PAL[c]) { a = '<span class="c-' + c + '" style="color:' + K.PAL[c] + ';">'; z = "</span>"; }
        else if (t === "DIV" && out) out += "<br/>";
        out += a; [].forEach.call(x.childNodes, walk); out += z;
      };
      [].forEach.call(n.childNodes, walk); return out.replace(/[ \t\r\n]+/g, " ").trim().replace(/(<br\/>)+$/, "");
    };
    var typed = function () { editing.n.oninput(); };
    var paint = function (c) {
      var D = fr.contentDocument, s = D.getSelection(); if (!s.rangeCount || s.isCollapsed) { say("Choose some words first"); return; } var g = s.getRangeAt(0), sp = D.createElement("span"); sp.className = "c-" + c; sp.style.color = K.PAL[c];
      var inner = g.extractContents(); [].forEach.call(inner.querySelectorAll("span"), function (y) { while (y.firstChild) y.parentNode.insertBefore(y.firstChild, y); y.remove(); }); sp.appendChild(inner); g.insertNode(sp); typed();
    };
    var say = function (t) { if (o.toast) o.toast(t); };

    // ---- moving, resizing
    var drag = null, ghost = null;
    var natOf = function (e) { var p = cfg.photos[e.src]; return e.nat || (p && p.nat) || null; };
    var canCrop = function (e) { var p = cfg.photos[e.src] || { url: e.src }; return natOf(e) && p.url.indexOf("cdn.shopify.com") > -1 && p.url.indexOf("?") < 0; };
    var cropOf = function (e) { var p = cfg.photos[e.src]; return clone(e.crop || (p && p.crop) || { l: 0, t: 0, w: 1, h: 1 }); };
    ov.addEventListener("pointerdown", function (ev) {
      if (ev.button) return; if (editing) { stopEdit(); return; } root.focus({ preventScroll: true });
      var h = ev.target.getAttribute("data-h"), dv = ev.target.getAttribute("data-div"), id;
      if (h) { start(ev, { m: "size", h: h, id: sel, f0: clone(find(sel).x), r: rectOf(sel) }); return; }
      if (dv != null) { var rw = find(ev.target.getAttribute("data-row")).x; start(ev, { m: "cols", i: +dv, row: rw.id, w0: rw.cols.map(function (c) { return or(c.fix, c.w); }), px: rw.cols.map(function (c) { return rectOf(c.id).w; }) }); return; }
      id = hit(ev); var cur = find(sel);
      if (cur && cur.k !== "e" && id) { var g = rectOf(sel), p = pg.getBoundingClientRect(), x = ev.clientX - p.left, y = ev.clientY - p.top; if (x >= g.x && x <= g.x + g.w && y >= g.y && y <= g.y + g.h) { start(ev, { m: "move", id: sel, tap: id }); return; } }
      if (!id) { select(null); return; } if (id !== sel) select(id); start(ev, { m: "move", id: id });
    });
    var start = function (ev, d) { drag = d; d.x = ev.clientX; d.y = ev.clientY; d.snap = JSON.stringify(M); d.on = d.m !== "move" && d.m !== "new"; box(hov, null); document.addEventListener("pointermove", move); document.addEventListener("pointerup", end); document.addEventListener("pointercancel", cancel); document.addEventListener("keydown", esc_, true); ev.preventDefault(); };
    var esc_ = function (e) { if (e.key === "Escape" && drag) { e.stopPropagation(); e.preventDefault(); cancel(); } };
    var stop = function () { document.removeEventListener("pointermove", move); document.removeEventListener("pointerup", end); document.removeEventListener("pointercancel", cancel); document.removeEventListener("keydown", esc_, true); clearInterval(auto); auto = null; if (ghost) ghost.remove(); ghost = null; drop.style.display = "none"; root.classList.remove("moving"); drag = null; };
    var cancel = function () { if (drag && drag.on && drag.m !== "move" && drag.m !== "new") { M = JSON.parse(drag.snap); draw(); } stop(); place(); };
    var auto = null, live = 0;
    var move = function (ev) {
      if (!drag) return; var dx = ev.clientX - drag.x, dy = ev.clientY - drag.y; drag.ex = ev.clientX; drag.ey = ev.clientY;
      if (!drag.on) { if (Math.abs(dx) + Math.abs(dy) < 5) return; drag.on = true; root.classList.add("moving"); if (root.classList.contains("nar")) root.classList.remove("lopen"); tb.style.display = "none";
        ghost = el("div", "me-ghost"); var f = drag.m === "move" ? find(drag.id) : null; ghost.textContent = f ? (f.k === "e" ? (f.x.t === "text" ? plain(f.x.html).slice(0, 34) : NAMES[f.x.t]) : f.k === "s" ? "Section" : f.k === "r" ? "Row" : "Column") : drag.label; document.body.appendChild(ghost);
        auto = setInterval(function () { var c = cv.getBoundingClientRect(), v = drag.ey < c.top + 60 ? -14 : drag.ey > c.bottom - 60 ? 14 : 0; if (v && drag.ex > c.left && drag.ex < c.right) { cv.scrollTop += v; target(); } }, 16); }
      if (ghost) { ghost.style.left = ev.clientX + 12 + "px"; ghost.style.top = ev.clientY + 10 + "px"; target(); return; }
      dx /= zoom; dy /= zoom; (drag.m === "cols" ? sizeCols : size)(dx, dy); if (!live) live = requestAnimationFrame(function () { live = 0; draw(); });
    };
    var size = function (dx, dy) {
      var f = find(drag.id), x = f.x, a = drag.f0, h = drag.h, sx = h.indexOf("e") > -1 ? 1 : h.indexOf("w") > -1 ? -1 : 0, two = (a.al || "center") === "center" ? 2 : 1, ph = width < 600;
      if (f.k === "s") { if (h === "s") x.pb = clamp(r0((a.pb || 0) + dy), 0, 160); else x.pt = clamp(r0((a.pt || 0) - dy), 0, 160); return; }
      var w0 = drag.r.w / zoom, k = Math.max(.1, (w0 + dx * sx * two) / w0);
      if (h.length === 2 && x.t !== "img" && x.t !== "icon") { var h0 = drag.r.h / zoom, sy = h.indexOf("s") > -1 ? 1 : -1; k = Math.max(k, 0) && (Math.abs(dx) > Math.abs(dy) ? k : Math.max(.1, (h0 + dy * sy) / h0)); }
      if (x.t === "img") {
        if (h === "n" || h === "s") { var n = natOf(a), c = cropOf(a), full = w0 * (c.h * n[1]) / (c.w * n[0]), dh = (h === "s" ? dy : -dy) * c.h / full; if (h === "s") c.h = clamp(c.h + dh, .05, 1 - c.t); else { var t2 = clamp(c.t - dh, 0, c.t + c.h - .05); c.h += c.t - t2; c.t = t2; } x.crop = rnd(c); return; }
        var v = clamp(or(a.w, 100) * k, 10, 100); x.w = v > 97 ? 100 : r0(v); return;
      }
      if (x.t === "icon") { if (ph) x.mw = clamp(r0((a.mw || r0(or(a.w, 72) * .86)) * k), 16, 200); else { x.w = clamp(r0(or(a.w, 72) * k), 20, 240); delete x.mw; } return; }
      if (x.t === "text") { var base = or(a.sz, K.STY[a.st || "body"].sz); if (ph) x.msz = clamp(r0((a.msz || phone(base)) * k), 10, 72); else { x.sz = clamp(r0(base * k), 10, 96); delete x.msz; } return; }
      if (x.t === "btn") { x.sz = clamp(r0(or(a.sz, 15) * k), 11, 26); return; }
      if (x.t === "price") { x.sz = clamp(r0(or(a.sz, 22) * k), 13, 72); return; }
      if (x.t === "line") { if (a.v) x.v = clamp(r0(a.v + dy), 4, 120); else x.w = clamp(r0(or(a.w, 100) * k), 5, 100); return; }
      if (x.t === "gap") x.h = clamp(r0(a.h + dy), 4, 200);
    };
    var rnd = function (c) { ["l", "t", "w", "h"].forEach(function (k) { c[k] = Math.floor(c[k] * 10000 + .5) / 10000; }); return c; };
    var sizeCols = function (dx) {
      var r = find(drag.row).x, i = drag.i, a = r.cols[i], b = r.cols[i + 1];
      if (a.fix) { a.fix = clamp(r0(drag.w0[i] + dx), 24, 400); return; } if (b.fix) { b.fix = clamp(r0(drag.w0[i + 1] - dx), 24, 400); return; }
      var sum = drag.w0[i] + drag.w0[i + 1], pw = drag.px[i] + drag.px[i + 1], v = clamp(drag.w0[i] + dx * zoom / pw * sum, Math.min(12, sum / 3), sum - Math.min(12, sum / 3)); [25, 33.33, 40, 50, 60, 66.67, 75].forEach(function (s) { if (Math.abs(v - s) < 1.3) v = s; });
      a.w = Math.floor(v * 100 + .5) / 100; b.w = Math.floor((sum - a.w) * 100 + .5) / 100;
    };
    // where the thing would land: {how: in (a column, at i) | side (beside an element) | row (in a section, at i) | sec (at i)}
    var target = function () {
      var p = pg.getBoundingClientRect(), c = cv.getBoundingClientRect(), x = drag.ex - p.left, y = drag.ey - p.top, what = drag.m === "new" ? drag.what : find(drag.id).k, T = null, g = null; drag.T = null;
      if (drag.ex < c.left || drag.ex > c.right || drag.ey < c.top || drag.ey > c.bottom || x < -40 || x > width * zoom + 40) { drop.style.display = "none"; return; }
      x = clamp(x, 1, width * zoom - 1); var S = M.doc.s.map(function (s) { return { s: s, r: rectOf(s.id) }; }).filter(function (q) { return q.r; }); if (!S.length) return;
      var si = 0; S.forEach(function (q, i) { if (y >= q.r.y) si = i; }); var A = S[si], line = function (X, Y, W, v) { g = v ? { x: X - 2, y: Y, w: 4, h: W } : { x: X, y: Y - 2, w: W, h: 4 }; };
      if (what === "s") { var at = y > A.r.y + A.r.h / 2 ? si + 1 : si; T = { how: "sec", i: at }; line(0, at > si ? A.r.y + A.r.h : A.r.y, width * zoom); }
      else {
        var rows = A.s.rows.map(function (r) { return { r: r, b: rectOf(r.id) }; }).filter(function (q) { return q.b; }), ri = 0; rows.forEach(function (q, i) { if (y >= q.b.y) ri = i; }); var B = rows[ri];
        if (!B || y < rows[0].b.y - 2 || y > B.b.y + B.b.h + 2 || what === "r") { var at2 = !B ? 0 : y > B.b.y + B.b.h / 2 ? ri + 1 : ri; T = { how: "row", s: A.s.id, i: at2 }; line(A.r.x + 6, B ? (at2 > ri ? B.b.y + B.b.h : B.b.y) : A.r.y + A.r.h / 2, A.r.w - 12); }
        else {
          var cols = B.r.cols.map(function (q) { return { c: q, b: rectOf(q.id) }; }), C = cols[0]; cols.forEach(function (q) { if (x >= q.b.x && y >= q.b.y - 1) C = q; });
          var els = C.c.els.map(function (e) { var n = node(e.id).getBoundingClientRect(); return { e: e, b: { x: n.left * zoom, y: n.top * zoom, w: n.width * zoom, h: n.height * zoom } }; }), ei = 0; els.forEach(function (q, i) { if (y >= q.b.y) ei = i; }); var E = els[ei], rel = (x - C.b.x) / C.b.w, wide = C.b.w / zoom;
          var self = drag.m === "move" && find(drag.id), only = self && self.c && self.c.id === C.c.id && C.c.els.length === 1;
          if (what === "e" && E && !only && wide > 150 && B.r.cols.length < 4 && (rel < .16 || rel > .84) && !(self && E.e.id === self.x.id)) { T = { how: "side", e: E.e.id, before: rel < .16 }; line(rel < .16 ? C.b.x + 3 : C.b.x + C.b.w - 3, B.r.cols.length > 1 ? C.b.y : E.b.y, B.r.cols.length > 1 ? C.b.h : E.b.h, true); }
          else { var at3 = !E ? 0 : y > E.b.y + E.b.h / 2 ? ei + 1 : ei; T = { how: "in", c: C.c.id, i: at3 }; line(C.b.x + 4, E ? (at3 > ei ? E.b.y + E.b.h : E.b.y) : C.b.y + 4, C.b.w - 8); }
        }
      }
      drag.T = T; box(drop, g);
    };
    var land = function (T, thing, what) {   // put `thing` (already out of the document) at T
      var f;
      if (T.how === "sec") { M.doc.s.splice(T.i, 0, thing); return; }
      if (T.how === "row") { find(T.s).x.rows.splice(T.i, 0, what === "r" ? thing : { id: nid(), pt: 8, pb: 8, cols: [{ id: nid(), w: 100, els: [thing] }] }); return; }
      if (T.how === "in") { find(T.c).x.els.splice(T.i, 0, thing); return; }
      f = find(T.e); var nc = { id: nid(), w: 50, va: "middle", els: [thing] };
      if (f.r.cols.length === 1) {   // split the row at this element, so only the two of them sit side by side
        var up = f.c.els.slice(0, f.i), dn = f.c.els.slice(f.i + 1), R0 = f.r, at = f.s.rows.indexOf(R0), out = [], mk = function (els) { return { id: nid(), cols: [Object.assign(clone(Object.assign({}, f.c, { els: [] })), { id: nid(), els: els })] }; };
        if (up.length) out.push(mk(up)); var mid = { id: nid(), gap: Math.max(R0.gap || 0, 16), cols: [{ id: nid(), w: 50, va: "middle", els: [f.x] }] }; mid.cols.splice(T.before ? 0 : 1, 0, nc); out.push(mid); if (dn.length) out.push(mk(dn));
        if (R0.pt) out[0].pt = R0.pt; if (R0.pb) out[out.length - 1].pb = R0.pb; if (R0.line) out[0].line = 1; [].splice.apply(f.s.rows, [at, 1].concat(out));
      } else { var free = f.r.cols.filter(function (c) { return !c.fix; }).length; nc.w = Math.floor(10000 / (free + 1) + .5) / 100; f.r.cols.forEach(function (c) { if (!c.fix) c.w = c.w * free / (free + 1); }); f.r.cols.splice(f.r.cols.indexOf(f.c) + (T.before ? 0 : 1), 0, nc); }
    };
    var end = function (ev) {
      var d = drag, T = d.T; stop();
      if (!d.on) { if (d.tap) { select(d.tap); } else if (d.m === "new") d.click(); return; }
      if (d.m === "move") {
        if (!T) { place(); return; } var f = find(d.id), x = f.x, k = f.k;
        if (k === "c") { place(); return; }
        // taking it out moves what comes after it one place up
        var same = T.how === "in" ? T.c === (f.c && f.c.id) && k === "e" : T.how === "row" ? k === "r" && T.s === f.s.id : T.how === "sec"; if (same && T.i > f.i) T.i--;
        f.list.splice(f.i, 1); land(T, x, k); sel = x.id;
      } else if (d.m === "new") { if (!T) { place(); return; } var t = d.make(); land(T, t, d.what); sel = t.id; }
      commit(); place(); panel(); if (tab === "layers") left();
    };

    // ---- actions
    var addAt = function (thing, what) {   // a click in the panel: right after what is chosen, else at the end
      var f = find(sel);
      if (what === "s") M.doc.s.splice(f ? M.doc.s.indexOf(f.s) + 1 : M.doc.s.length, 0, thing);
      else if (!f) M.doc.s.push({ id: nid(), bg: "cream", pt: 24, pb: 24, px: 28, rows: [what === "r" ? thing : { id: nid(), cols: [{ id: nid(), w: 100, els: [thing] }] }] });
      else if (what === "r") f.s.rows.splice(f.r ? f.s.rows.indexOf(f.r) + 1 : f.s.rows.length, 0, thing);
      else if (f.k === "e") f.list.splice(f.i + 1, 0, thing); else if (f.k === "c") f.x.els.push(thing); else (f.r ? f.r.cols[0].els : (f.s.rows.push({ id: nid(), cols: [{ id: nid(), w: 100, els: [] }] }), f.s.rows[f.s.rows.length - 1].cols[0].els)).push(thing);
      sel = thing.id; root.classList.remove("lopen"); commit(); panel(); setTimeout(reveal, 200); if (tab === "layers") left();
    };
    var reveal = function () { var r = rectOf(sel); if (r && (r.y < cv.scrollTop || r.y + Math.min(r.h, 200) > cv.scrollTop + cv.clientHeight - 80)) cv.scrollTo({ top: Math.max(0, r.y - 120), behavior: "smooth" }); };
    var act = function (a) {
      var f = find(sel);
      if (a === "undo") return step(undo, redo); if (a === "redo") return step(redo, undo); if (a === "close") { stopEdit(); close(); o.onClose(); return; }
      if (editing) {
        var D = fr.contentDocument; if (a === "done") return stopEdit(); if (a === "b" || a === "i" || a === "u") { D.execCommand({ b: "bold", i: "italic", u: "underline" }[a]); typed(); return; }
        if (a === "color") { pop(Object.keys(K.PAL).map(function (c) { return '<button class="me-sw" data-pc="' + c + '" title="' + CN[c] + '" aria-label="' + CN[c] + '" style="background:' + K.PAL[c] + '"></button>'; }).join("")); return; }
        if (a === "link") { var s = D.getSelection(); if (!s.rangeCount || s.isCollapsed) { say("Choose some words first"); return; } editing.g = s.getRangeAt(0).cloneRange(); pop('<input class="me-in" placeholder="https://…" aria-label="Link"><button class="me-b" data-lk="1">Link</button><button class="me-b" data-lk="0">Remove</button>'); tb.querySelector(".me-in").focus(); return; }
        return;
      }
      if (!f) return;
      if (a === "edit") return startEdit(sel); if (a === "swap") { setTab("pics"); say("Choose a picture on the left"); return; } if (a === "crop") return crop(f.x);
      if (a === "parent") { select(f.k === "e" ? (f.r.cols.length === 1 && f.s.rows.length === 1 ? f.s.id : f.r.id) : f.s.id); return; }
      if (a === "del") { var nx = f.list[f.i + 1] || f.list[f.i - 1]; f.list.splice(f.i, 1); sel = nx && f.k !== "c" ? nx.id : null; if (!M.doc.s.length || !hasEls()) { step0(); say("An email needs at least one block"); return; } }
      if (a === "dup") { var y = renew(clone(f.x)); f.list.splice(f.i + 1, 0, y); if (f.k === "c") f.list.forEach(function (c) { if (!c.fix) c.w = 100 / f.list.length; }); sel = y.id; }
      if (a === "up" || a === "down") {
        var d = a === "up" ? -1 : 1, j = f.i + d;
        if (f.k === "c" ? j < 0 || j >= f.list.length : false) return;
        if (j >= 0 && j < f.list.length) { f.list.splice(f.i, 1); f.list.splice(j, 0, f.x); }
        else if (f.k === "e") {   // out of its column: into the next row, or a row of its own in the next section
          var ri = f.s.rows.indexOf(f.r) + d, si = M.doc.s.indexOf(f.s) + d, to = f.s.rows[ri] || (M.doc.s[si] && M.doc.s[si].rows[d < 0 ? M.doc.s[si].rows.length - 1 : 0]); if (!to) return; f.list.splice(f.i, 1); if (to.cols.length === 1) to.cols[0].els.splice(d < 0 ? to.cols[0].els.length : 0, 0, f.x); else { var hs = M.doc.s.filter(function (s) { return s.rows.indexOf(to) > -1; })[0]; hs.rows.splice(hs.rows.indexOf(to) + (d < 0 ? 1 : 0), 0, { id: nid(), cols: [{ id: nid(), w: 100, els: [f.x] }] }); } }
        else if (f.k === "r") { var s2 = M.doc.s[M.doc.s.indexOf(f.s) + d]; if (!s2) return; f.list.splice(f.i, 1); s2.rows.splice(d < 0 ? s2.rows.length : 0, 0, f.x); } else return;
      }
      commit(); place(); panel(); if (tab === "layers") left(); setTimeout(reveal, 150);
    };
    var hasEls = function () { var n = 0; each(function () { n++; }); return n; }, step0 = function () { M = JSON.parse(last); draw(); panel(); };
    var pop = function (html) { tb.innerHTML = html; };
    tb.addEventListener("pointerdown", function (e) { if (editing && e.target.tagName !== "INPUT") e.preventDefault(); });
    root.addEventListener("click", function (e) {
      var t = e.target.closest("button"); if (!t || t.disabled) return; var a = t.getAttribute("data-a");
      if (a) { act(a); return; }
      if (t.hasAttribute("data-pc")) { paint(t.getAttribute("data-pc")); place(); return; }
      if (t.hasAttribute("data-lk")) { var u = tb.querySelector(".me-in").value.trim(), D = fr.contentDocument, s = D.getSelection(); if (t.getAttribute("data-lk") === "1" && !/^(https:\/\/|mailto:)/.test(u)) { say("Start the link with https://"); return; } fr.contentWindow.focus(); editing.n.focus(); s.removeAllRanges(); s.addRange(editing.g); D.execCommand(t.getAttribute("data-lk") === "1" ? "createLink" : "unlink", false, u); typed(); place(); return; }
      if (t.hasAttribute("data-w")) { stopEdit(); width = +t.getAttribute("data-w"); [].forEach.call(t.parentNode.children, function (b) { b.setAttribute("aria-pressed", b === t); }); fit(); panel(); return; }
      if (t.hasAttribute("data-mt")) { if (root.classList.contains("nar") && tab === t.getAttribute("data-mt") && root.classList.contains("lopen")) { root.classList.remove("lopen"); return; } setTab(t.getAttribute("data-mt")); }
    });
    $(".me-zoom").onchange = function () { fit(); };
    var keys = function (e) {
      if (dead || crop.on) return; var t = e.target, typing = t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable), c = e.metaKey || e.ctrlKey, k = e.key.toLowerCase();
      if (c && k === "z" && !typing) { e.preventDefault(); act(e.shiftKey ? "redo" : "undo"); return; } if (typing || editing) return;
      if (c && k === "y") { e.preventDefault(); act("redo"); } else if (c && k === "d") { e.preventDefault(); act("dup"); }
      else if (c && (k === "c" || k === "x")) { var f = find(sel); if (f && f.k !== "c") { clip = { k: f.k, x: clone(f.x) }; if (k === "x") act("del"); e.preventDefault(); } } else if (c && k === "v" && clip) { e.preventDefault(); addAt(renew(clone(clip.x)), clip.k); }
      else if (k === "delete" || k === "backspace") { if (sel) { e.preventDefault(); act("del"); } } else if (k === "escape") { var g = find(sel); if (g && g.k !== "s") act("parent"); else select(null); }
      else if (k === "enter" && sel) { e.preventDefault(); startEdit(sel); } else if ((k === "arrowup" || k === "arrowdown") && sel) { e.preventDefault(); act(k === "arrowup" ? "up" : "down"); }
    };
    document.addEventListener("keydown", keys);

    // ---- crop
    var crop = function (e) {
      if (!canCrop(e)) { say("This picture can't be cropped here. Put it on Shopify first"); return; }
      var n = natOf(e), c = cropOf(e), p = cfg.photos[e.src] || { url: e.src }, asp = 0, d = el("div", "me-crop"), RT = [["Free", 0], ["Square", 1], ["4:5", .8], ["3:4", .75], ["3:2", 1.5], ["16:9", 1.7778], ["Wide", 2.2]];
      d.innerHTML = '<div class="me-cd" role="dialog" aria-label="Crop"><div class="me-cw"><img alt=""><div class="me-cr"><b class="me-h nw" data-h="nw"></b><b class="me-h ne" data-h="ne"></b><b class="me-h sw" data-h="sw"></b><b class="me-h se" data-h="se"></b><b class="me-h n" data-h="n"></b><b class="me-h s" data-h="s"></b><b class="me-h e" data-h="e"></b><b class="me-h w" data-h="w"></b></div></div><div class="me-cb">' +
        RT.map(function (r, i) { return '<button class="me-chip" data-r="' + i + '" aria-pressed="' + !i + '">' + r[0] + "</button>"; }).join("") + '<span class="me-sp"></span><button class="me-b" data-k="all">Whole picture</button><button class="me-b" data-k="no">Cancel</button><button class="me-b pri" data-k="ok">Crop</button></div></div>';
      root.appendChild(d); crop.on = true; var im = d.querySelector("img"), bx = d.querySelector(".me-cr"), W, H, sc = Math.min((root.clientWidth - 60) / n[0], (root.clientHeight - 190) / n[1], 1.5); W = n[0] * sc; H = n[1] * sc; im.style.width = W + "px"; im.style.height = H + "px"; o.resolve(p.url + "?width=1200").then(function (u) { im.src = u; }, function () { im.src = p.url; });
      var show = function () { bx.style.left = c.l * W + "px"; bx.style.top = c.t * H + "px"; bx.style.width = c.w * W + "px"; bx.style.height = c.h * H + "px"; }; show();
      var set = function (a) { asp = a; if (a) { var cx = c.l + c.w / 2, cy = c.t + c.h / 2, w = c.w * n[0], h = c.h * n[1]; if (w / h > a) w = h * a; else h = w / a; var gr = Math.min(n[0] / w, n[1] / h, Math.sqrt((c.w * n[0] * c.h * n[1]) / (w * h))); w *= gr; h *= gr; c.w = w / n[0]; c.h = h / n[1]; c.l = clamp(cx - c.w / 2, 0, 1 - c.w); c.t = clamp(cy - c.h / 2, 0, 1 - c.h); } show(); };
      bx.onpointerdown = function (ev) {
        ev.preventDefault(); bx.setPointerCapture(ev.pointerId); var h = ev.target.getAttribute("data-h"), x0 = ev.clientX, y0 = ev.clientY, a = clone(c);
        bx.onpointermove = function (m) {
          var dx = (m.clientX - x0) / W, dy = (m.clientY - y0) / H; if (!h) { c.l = clamp(a.l + dx, 0, 1 - a.w); c.t = clamp(a.t + dy, 0, 1 - a.h); show(); return; }
          var l = a.l, t = a.t, r = a.l + a.w, b = a.t + a.h; if (h.indexOf("w") > -1) l = clamp(l + dx, 0, r - .05); if (h.indexOf("e") > -1) r = clamp(r + dx, l + .05, 1); if (h.indexOf("n") > -1) t = clamp(t + dy, 0, b - .05); if (h.indexOf("s") > -1) b = clamp(b + dy, t + .05, 1);
          if (asp) { var side = h === "e" || h === "w" || h.length === 2, wpx = (r - l) * n[0], hpx = (b - t) * n[1]; if (side) hpx = wpx / asp; else wpx = hpx * asp; var top = h.indexOf("n") > -1, lf = h.indexOf("w") > -1, mw = (lf ? a.l + a.w : 1 - a.l) * n[0], mh = (top ? a.t + a.h : 1 - a.t) * n[1], q2 = Math.min(1, mw / wpx, mh / hpx); wpx *= q2; hpx *= q2; if (lf) l = a.l + a.w - wpx / n[0]; else { l = a.l; r = l + wpx / n[0]; } if (top) t = a.t + a.h - hpx / n[1]; else { t = a.t; b = t + hpx / n[1]; } if (lf) r = a.l + a.w; if (top) b = a.t + a.h; }
          c = { l: l, t: t, w: r - l, h: b - t }; show(); };
        bx.onpointerup = bx.onpointercancel = function () { bx.onpointermove = null; };
      };
      var done = function () { d.remove(); crop.on = false; document.removeEventListener("keydown", ky, true); }, ok = function () { var f = find(e.id); if (f) { if (c.w > .995 && c.h > .995) { if ((cfg.photos[e.src] || {}).crop) f.x.crop = { l: 0, t: 0, w: 1, h: 1 }; else delete f.x.crop; } else f.x.crop = rnd(c); } done(); commit(); panel(); };
      var ky = function (ev) { if (ev.key === "Escape") { ev.stopPropagation(); done(); } if (ev.key === "Enter") { ev.preventDefault(); ok(); } }; document.addEventListener("keydown", ky, true);
      d.onclick = function (ev) { var t = ev.target.closest("button"); if (!t) return; ev.stopPropagation(); if (t.hasAttribute("data-r")) { [].forEach.call(d.querySelectorAll("[data-r]"), function (b) { b.setAttribute("aria-pressed", b === t); }); set(RT[+t.getAttribute("data-r")][1]); } var k = t.getAttribute("data-k"); if (k === "all") { c = { l: 0, t: 0, w: 1, h: 1 }; set(asp); } if (k === "no") done(); if (k === "ok") ok(); };
    };

    // ---- the left panel
    var T_ = function (st, html, x) { return Object.assign({ id: nid(), t: "text", st: st, html: html, c: "ink" }, x || {}); };
    var firstPic = function (tagx) { return Object.keys(cfg.photos).filter(function (k) { return (cfg.photos[k].shape === "pack") === (tagx === "pack"); })[0]; };
    var icn = function (n) { return { id: nid(), t: "icon", name: n, w: 72, mw: 62 }; }, col = function (w, els, x) { return Object.assign({ id: nid(), w: w, els: els }, x || {}); }, three = function () { return cfg.icons.slice(0, 3); };
    var ADD = [["Heading", "head", "e", function () { return T_("h2", "New Heading"); }], ["Text", "text", "e", function () { return T_("body", "Write one short line here."); }], ["Small caps line", "text", "e", function () { return T_("eyebrow", "Small line", { c: "brown" }); }], ["Picture", "swap", "e", function () { return { id: nid(), t: "img", src: firstPic() }; }],
      ["Button", "btn", "e", function () { return { id: nid(), t: "btn", text: "Shop now", url: "subscription", kind: "dark", pt: 8, pb: 8 }; }], ["Icon", "icon", "e", function () { return icn(cfg.icons[0]); }], ["Price", "price", "e", function () { return { id: nid(), t: "price", now: "$37.80", was: "$42.00", sz: 22, c: "ink" }; }], ["Stars", "stars", "e", function () { return { id: nid(), t: "stars", c: "brown" }; }],
      ["Line", "line", "e", function () { return { id: nid(), t: "line", c: "line", w: 100, h: 1, pt: 10, pb: 10 }; }], ["Space", "gap", "e", function () { return { id: nid(), t: "gap", h: 24 }; }],
      ["Picture + text", "pt", "r", function () { return { id: nid(), cols: [col(50, [{ id: nid(), t: "img", src: firstPic() }], { va: "middle" }), col(50, [T_("h3", "Short Headline"), T_("small", "One line that explains it.", { pt: 6 })], { va: "middle", px: 14 })] }; }], ["2 pictures", "c2", "r", function () { return { id: nid(), gap: 8, cols: [0, 1].map(function () { return col(50, [{ id: nid(), t: "img", src: firstPic() }]); }) }; }],
      ["3 icons", "c3", "r", function () { return { id: nid(), gap: 10, cols: three().map(function (n) { return col(33.33, [icn(n), T_("label", "Benefit", { pt: 10 }), T_("small", "why it matters", { c: "muted", pt: 3 })]); }) }; }], ["Section", "sec", "s", function () { return { id: nid(), bg: "sand", pt: 36, pb: 36, px: 28, rows: [{ id: nid(), cols: [col(100, [T_("eyebrow", "Small line", { c: "brown", pb: 10 }), T_("h2", "New Section"), T_("body", "Write one short line here.", { pt: 12 })])] }] }; }]];
    var dragNew = function (b, what, label, make, click) { b.addEventListener("pointerdown", function (ev) { if (ev.button) return; stopEdit(); if (ev.pointerType === "touch") { b.onclick = function () { b.onclick = null; click(); }; return; } start(ev, { m: "new", what: what, label: label, make: make, click: click }); }); b.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); click(); } }); };
    var setTab = function (t) { tab = t; if (root.classList.contains("nar")) root.classList.add("lopen"); left(); };
    var usePic = function (k) { var f = find(sel); if (f && f.k === "e" && f.x.t === "img") { f.x.src = k; delete f.x.crop; delete f.x.nat; delete f.x.alt; commit(); panel(); } else addAt({ id: nid(), t: "img", src: k }, "e"); };
    var left = function () {
      [].forEach.call(root.querySelectorAll("[data-mt]"), function (b) { b.setAttribute("aria-selected", b.getAttribute("data-mt") === tab); }); L.innerHTML = "";
      if (tab === "add") { L.appendChild(el("p", "me-hint", "Drag onto the email, or click to add below what is selected.")); var g = el("div", "me-add"); ADD.forEach(function (a) { var b = el("button", "", IC[a[1]] + "<span>" + a[0] + "</span>"); dragNew(b, a[2], a[0], a[3], function () { addAt(a[3](), a[2]); }); g.appendChild(b); }); L.appendChild(g); }
      if (tab === "blocks") {
        L.appendChild(el("p", "me-hint", "Finished sections from every template. Drag one in; it arrives as a copy.")); var g2 = el("div", "me-bl");
        (o.blocks || []).forEach(function (b) { var x = el("button", ""), pv = el("div", "me-pv"), sh = pv.attachShadow({ mode: "open" }), mk = function () { return renew(clone(b.sec)); }; sh.innerHTML = '<div style="width:600px;transform:scale(.44);transform-origin:0 0;pointer-events:none"><table width="600" cellpadding="0" cellspacing="0" style="border-collapse:collapse;width:600px">' + new Compiler(cfg).section(b.sec) + "</table></div>";
          x.appendChild(pv); x.appendChild(el("span", "", esc(b.name))); dragNew(x, "s", b.name, mk, function () { addAt(mk(), "s"); }); g2.appendChild(x);
          [].forEach.call(sh.querySelectorAll("img"), function (i) { var u = i.getAttribute("src"); i.loading = "lazy"; o.resolve(u).then(function (v) { if (v !== u) i.src = v; }, function () {}); });
          setTimeout(function () { var t = sh.querySelector("table"); pv.style.height = Math.min(230, t.offsetHeight * .44) + "px"; }, 350); }); L.appendChild(g2);
      }
      if (tab === "pics") {
        var f = find(sel), rep = f && f.k === "e" && f.x.t === "img", tags = {}; Object.keys(cfg.photos).forEach(function (k) { (cfg.photos[k].tags || []).forEach(function (t) { tags[t] = 1; }); });
        L.appendChild(el("p", "me-hint", rep ? "<b>Click a picture to replace the selected one</b>, or drag one in as new." : "Drag a picture onto the email, or click to add it."));
        var s = el("input", "me-in"); s.placeholder = "Search: saddle, hands, aloe…"; s.value = q; s.setAttribute("aria-label", "Search pictures"); L.appendChild(s);
        var ch = el("div", "me-chips"); [""].concat(Object.keys(tags).sort()).forEach(function (t) { var b = el("button", "me-chip", esc(t || "All")); b.setAttribute("aria-pressed", tag === t); b.onclick = function () { tag = t; left(); }; ch.appendChild(b); }); L.appendChild(ch);
        var g3 = el("div", "me-pics"), fill = function () { g3.innerHTML = ""; var w = q.toLowerCase().split(/\s+/).filter(Boolean); Object.keys(cfg.photos).filter(function (k) { var p = cfg.photos[k], h = (k + " " + p.alt + " " + (p.tags || []).join(" ")).toLowerCase(); return (!tag || (p.tags || []).indexOf(tag) > -1) && w.every(function (y) { return h.indexOf(y) > -1; }); }).forEach(function (k) {
          var p = cfg.photos[k], b = el("button", ""), i = el("img"); i.title = p.alt; i.loading = "lazy"; i.draggable = false; o.resolve(new Compiler(cfg).src({ src: k }, 160)).then(function (u) { i.alt = p.alt; i.src = u; }); b.appendChild(i); dragNew(b, "e", "Picture", function () { return { id: nid(), t: "img", src: k }; }, function () { usePic(k); }); g3.appendChild(b); }); if (!g3.children.length) g3.appendChild(el("p", "me-hint", "No picture matches.")); };
        s.oninput = function () { q = s.value; fill(); }; fill(); L.appendChild(g3);
        var ln = el("div", "me-lnk", '<input class="me-in" placeholder="Or paste a picture link, https://…" aria-label="Picture link"><button class="me-b">Use</button>'); ln.querySelector("button").onclick = function () { var u = ln.querySelector("input").value.trim(); if (!/^https:\/\/\S{8,}$/.test(u)) { say("Paste a full picture link that starts with https://"); return; } var im = new Image(); im.onerror = function () { say("That link doesn't open a picture"); }; im.onload = function () { var bare = u.indexOf("cdn.shopify.com") > -1 ? u.split("?")[0] : u, go = function (nat) { usePic(bare); var y = find(sel); if (y && y.x.t === "img") { y.x.nat = nat; commit(true); panel(); } }; if (bare === u) go([im.naturalWidth, im.naturalHeight]); else { var i2 = new Image(); i2.onload = function () { go([i2.naturalWidth, i2.naturalHeight]); }; i2.src = bare; } }; im.src = u; }; L.appendChild(ln);
      }
      if (tab === "layers") {
        L.appendChild(el("p", "me-hint", "The email from top to bottom. Click to select, drag on the page to move.")); var ul = el("div", "me-lay");
        M.doc.s.forEach(function (s, i) { var add = function (id, cls, name) { var b = el("button", cls); b.textContent = name; b.setAttribute("aria-current", id === sel); b.onclick = function () { select(id); reveal(); }; ul.appendChild(b); }; add(s.id, "l0", "Section " + (i + 1) + " · " + CN[s.bg || "cream"]);
          s.rows.forEach(function (r) { r.cols.forEach(function (c) { c.els.forEach(function (e) { add(e.id, "l1", e.t === "text" ? plain(e.html).slice(0, 40) : e.t === "btn" ? "Button: " + e.text : e.t === "img" ? "Picture: " + ((cfg.photos[e.src] || {}).alt || "link").slice(0, 30) : e.t === "price" ? "Price " + e.now : e.t === "icon" ? "Icon: " + e.name : NAMES[e.t]); }); }); }); }); L.appendChild(ul);
      }
    };

    // ---- the right panel
    var panel = function () {
      var f = find(sel), top = R.scrollTop, was = panel.id; panel.id = sel; R.innerHTML = ""; if (!f) { mail(); return; } var x = f.x, P = R;
      var h = function (t) { P.appendChild(el("h4", "", esc(t))); }, row = function (label, n) { var l = el("label", "me-f"); l.appendChild(el("span", "", esc(label))); l.appendChild(n); P.appendChild(l); return n; };
      var put = function (o_, k, v, dv, soft) { if (v === dv || v === "" || v == null) delete o_[k]; else o_[k] = v; commit(soft); place(); };
      var inp = function (label, v, fn, ph, area) { var i = el(area ? "textarea" : "input", "me-in"); i.value = v || ""; if (ph) i.placeholder = ph; i.oninput = function () { fn(i.value); }; return row(label, i); };
      var rng = function (label, v, a, b, fn, st) { var w = el("div", "me-rng"), i = el("input"), n = el("input", "me-n"); i.type = "range"; n.type = "number"; [i, n].forEach(function (z) { z.min = a; z.max = b; z.step = st || 1; z.value = v; }); i.setAttribute("aria-label", label); i.oninput = function () { n.value = i.value; fn(+i.value, true); }; n.onchange = function () { var y = clamp(+n.value || a, a, b); n.value = i.value = y; fn(y); }; w.appendChild(i); w.appendChild(n); return row(label, w); };
      var seg = function (label, v, opts, fn) { var w = el("div", "me-seg"); opts.forEach(function (q_) { var b = el("button", "", q_[1]); b.title = q_[2] || q_[1]; b.setAttribute("aria-label", b.title); b.setAttribute("aria-pressed", v === q_[0]); b.onclick = function () { fn(q_[0]); panel(); }; w.appendChild(b); }); var d = el("div", "me-f"); d.appendChild(el("span", "", esc(label))); d.appendChild(w); P.appendChild(d); };
      var sw = function (label, v, list, fn) { var w = el("div", "me-sws"); list.forEach(function (c) { var b = el("button", "me-sw" + (c ? "" : " no")); if (c) b.style.background = K.PAL[c]; b.title = c ? CN[c] : "None"; b.setAttribute("aria-label", b.title); b.setAttribute("aria-pressed", v === c); b.onclick = function () { fn(c); panel(); }; w.appendChild(b); }); var d = el("div", "me-f"); d.appendChild(el("span", "", esc(label))); d.appendChild(w); P.appendChild(d); };
      var chk = function (label, v, fn) { var l = el("label", "me-ck"), i = el("input"); i.type = "checkbox"; i.checked = v; i.onchange = function () { fn(i.checked); }; l.appendChild(i); l.appendChild(el("span", "", esc(label))); P.appendChild(l); };
      var pickOne = function (label, v, opts, fn) { var s = el("select", "me-in"); opts.forEach(function (q_) { var p = el("option"); p.value = q_[0]; p.textContent = q_[1]; if (q_[0] === v) p.selected = true; s.appendChild(p); }); s.onchange = function () { fn(s.value); }; return row(label, s); };
      var lnk = function (none) { var known = Object.keys(cfg.links), v = x.url || "", cust = v && known.indexOf(v) < 0; pickOne("Opens", cust ? "+" : v, (none ? [["", "Nothing"]] : []).concat(known.map(function (k) { return [k, LN[k] || k]; }), [["+", "Another link…"]]), function (n) { if (n === "+") { x.url = cust ? v : "https://"; panel(); var i = R.querySelector("[data-cu]"); if (i) i.focus(); } else { put(x, "url", n); panel(); } }); if (cust) { var i = inp("Link", v, function (n) { if (/^https:\/\/\S+\.\S+/.test(n.trim())) put(x, "url", n.trim(), null, true); }, "https://…"); i.setAttribute("data-cu", 1); } };
      var align = function () { seg("Position", x.al || "center", [["left", IC.left, "Left"], ["center", IC.center, "Centre"], ["right", IC.right, "Right"]], function (v) { put(x, "al", v, "center"); }); };
      var ph = width < 600, all = ["ink", "brown", "deep", "muted", "cream", "tan", "tan2", "white"], bgs = ["cream", "sand", "deep", "ink", "brown", "white", "tan"];
      if (f.k === "e") {
        h(NAMES[x.t]); var S = K.STY[x.st || "body"];
        if (x.t === "text") {
          var ed = el("button", "me-b wide", IC.pen + "<span>Edit the words</span>"); ed.onclick = function () { startEdit(x.id); }; P.appendChild(ed); P.appendChild(el("p", "me-hint", "Or double-click the words on the email."));
          pickOne("Style", x.st || "body", [["h1", "Big headline"], ["h2", "Headline"], ["h3", "Small headline"], ["label", "Label"], ["body", "Text"], ["small", "Small text"], ["eyebrow", "Small caps line"]], function (v) { x.st = v; ["sz", "msz", "wt", "lh", "ls", "caps"].forEach(function (k) { delete x[k]; }); commit(); panel(); });
          rng("Size, desktop", or(x.sz, S.sz), 10, 96, function (v, s) { delete x.msz; put(x, "sz", v, S.sz, s); }); rng("Size, phone", x.msz || phone(or(x.sz, S.sz)), 10, 72, function (v, s) { put(x, "msz", v, null, s); });
          seg("Weight", or(x.wt, S.wt), [[400, "Regular"], [600, "Medium"], [700, "Bold"]], function (v) { put(x, "wt", v, S.wt); }); align(); sw("Colour", x.c || "ink", all, function (v) { x.c = v; commit(); });
          rng("Line height", or(x.lh, S.lh), .9, 2.2, function (v, s) { put(x, "lh", v, S.lh, s); }, .01); rng("Letter spacing", or(x.ls, S.ls), -3, 8, function (v, s) { put(x, "ls", v, S.ls, s); }, .1); chk("ALL CAPS", !!or(x.caps, S.caps), function (v) { put(x, "caps", v ? 1 : 0, S.caps); });
        }
        if (x.t === "img") {
          var pr = el("div", "me-two"), b1 = el("button", "me-b", IC.swap + "<span>Replace</span>"), b2 = el("button", "me-b", IC.crop + "<span>Crop</span>"); b1.onclick = function () { act("swap"); }; b2.onclick = function () { crop(x); }; b2.disabled = !canCrop(x); pr.appendChild(b1); pr.appendChild(b2); P.appendChild(pr);
          rng("Width, %", or(x.w, 100), 10, 100, function (v, s) { put(x, "w", v, 100, s); }); rng("Round corners", x.r || 0, 0, 300, function (v, s) { put(x, "r", v, 0, s); }); align(); lnk(true); inp("Description, read aloud and shown when pictures are off", x.alt || (cfg.photos[x.src] || {}).alt, function (v) { put(x, "alt", v, (cfg.photos[x.src] || {}).alt, true); });
        }
        if (x.t === "btn") { inp("Words", x.text, function (v) { x.text = v || " "; commit(true); place(); }); lnk(); seg("Look", x.kind || "dark", [["dark", "Black"], ["cream", "Cream"], ["brown", "Brown"], ["line", "Outline"]], function (v) { put(x, "kind", v); }); rng("Size", or(x.sz, 15), 11, 26, function (v, s) { put(x, "sz", v, 15, s); }); chk("Full width", !!x.full, function (v) { put(x, "full", v ? 1 : null); }); align(); }
        if (x.t === "icon") { var g = el("div", "me-ics"); cfg.icons.forEach(function (n) { var b = el("button"), i = el("img"); b.title = n.replace(/-/g, " "); b.setAttribute("aria-label", b.title); o.resolve(cfg.icon.replace("{name}", n)).then(function (u) { i.src = u; }); b.appendChild(i); b.setAttribute("aria-pressed", n === x.name); b.onclick = function () { x.name = n; commit(); panel(); }; g.appendChild(b); }); P.appendChild(g); rng("Size, desktop", or(x.w, 72), 20, 240, function (v, s) { delete x.mw; put(x, "w", v, null, s); }); rng("Size, phone", x.mw || r0(or(x.w, 72) * .86), 16, 200, function (v, s) { put(x, "mw", v, null, s); }); align(); lnk(true); }
        if (x.t === "price") { inp("Price now", x.now, function (v) { x.now = v || " "; commit(true); place(); }); inp("Price before, struck through", x.was, function (v) { put(x, "was", v, null, true); }); rng("Size", or(x.sz, 22), 13, 72, function (v, s) { put(x, "sz", v, null, s); }); align(); sw("Colour", x.c || "ink", all, function (v) { x.c = v; commit(); }); }
        if (x.t === "stars") { align(); sw("Colour", x.c || "brown", all, function (v) { x.c = v; commit(); }); }
        if (x.t === "line") { if (x.v) rng("Height", x.v, 4, 120, function (v, s) { put(x, "v", v, null, s); }); else { rng("Length, %", or(x.w, 100), 5, 100, function (v, s) { put(x, "w", v, null, s); }); rng("Thickness", or(x.h, 1), 1, 12, function (v, s) { put(x, "h", v, null, s); }); } align(); sw("Colour", x.c || "line", ["line"].concat(all), function (v) { x.c = v; commit(); }); }
        if (x.t === "gap") rng("Height", x.h, 4, 200, function (v, s) { put(x, "h", v, null, s); });
        else { rng("Space above", x.pt || 0, 0, 160, function (v, s) { put(x, "pt", v, 0, s); }); rng("Space below", x.pb || 0, 0, 160, function (v, s) { put(x, "pb", v, 0, s); }); }
      }
      if (f.k === "s") { h("Section"); sw("Background", x.bg || "cream", bgs, function (v) { x.bg = v; recolor(x); commit(); }); rng("Space at the top", x.pt || 0, 0, 160, function (v, s) { x.pt = v; commit(s); place(); }); rng("Space at the bottom", x.pb || 0, 0, 160, function (v, s) { x.pb = v; commit(s); place(); }); rng("Space at the sides", x.px || 0, 0, 80, function (v, s) { x.px = v; commit(s); place(); }); }
      if (f.k !== "s" && f.r && (f.k !== "e" || f.r.cols.length > 1)) {
        var rr = f.r; h(rr.cols.length > 1 ? "Columns" : "Row"); if (rr.cols.length > 1) { P.appendChild(el("p", "me-hint", "Drag the line between two columns to change their width.")); if (f.c) seg("In its column", f.c.va || "top", [["top", "Top"], ["middle", "Middle"], ["bottom", "Bottom"]], function (v) { put(f.c, "va", v, "top"); });
          rng("Space between", rr.gap || 0, 0, 60, function (v, s) { put(rr, "gap", v, 0, s); }); chk("One under the other on phones", !!rr.stack, function (v) { put(rr, "stack", v ? 1 : null); }); var fl = el("button", "me-b wide", "Swap the columns"); fl.onclick = function () { rr.cols.reverse(); commit(); place(); }; P.appendChild(fl); if (f.c) sw("Column background", f.c.bg || "", [""].concat(bgs), function (v) { put(f.c, "bg", v); }); }
        rng("Space above the row", rr.pt || 0, 0, 120, function (v, s) { put(rr, "pt", v, 0, s); }); rng("Space below the row", rr.pb || 0, 0, 120, function (v, s) { put(rr, "pb", v, 0, s); }); chk("Thin line above", !!rr.line, function (v) { put(rr, "line", v ? 1 : null); });
      }
      if (f.k === "e" || f.k === "s") seg("Show on", x.hide || "", [["", "Both"], ["m", "Desktop"], ["d", "Phone"]], function (v) { put(x, "hide", v); });
      R.scrollTop = was === sel ? top : 0;
    };
    var recolor = function (s) { var dark = { deep: 1, ink: 1, brown: 1 }[s.bg], a = dark ? { ink: "cream", deep: "cream", brown: "tan", muted: "tan2" } : { cream: "ink", white: "ink", tan: "brown", tan2: "muted" }; s.rows.forEach(function (r) { r.cols.forEach(function (c) { if (!c.bg) c.els.forEach(function (e) { if (e.c && a[e.c]) e.c = a[e.c]; if (e.t === "btn") e.kind = dark ? (e.kind === "dark" || !e.kind || e.kind === "line" ? "cream" : e.kind) : e.kind === "cream" ? "dark" : e.kind; }); }); }); };
    var issues = function () {
      var out = [], txt = [], n = 0, r = o.rules || {}, alt = 0, sm = 0; each(function (e) { if (e.t === "text") { txt.push(plain(e.html)); if (or(e.sz, K.STY[e.st || "body"].sz) < 12) sm++; } if (e.t === "btn") txt.push(e.text); if (e.t === "price") txt.push((e.was || "") + " " + e.now); if (e.t === "img" && !e.alt && !(cfg.photos[e.src] || {}).alt) alt++; });
      var t = txt.concat([M.subject, M.preview, M.bar]).join(" \n "); n = txt.join(" ").split(/\s+/).filter(Boolean).length; if (n > (r.words || 160)) out.push(n + " words. Short emails sell better: aim for " + (r.words || 160) + " or fewer"); if (r.banned) { var b = {}; (t.match(new RegExp(r.banned, "gi")) || []).forEach(function (w) { b[w.toLowerCase()] = 1; }); Object.keys(b).forEach(function (w) { out.push("“" + w + "” is on the brand's banned list"); }); }
      if (r.prices) (t.match(/\$\d[\d,]*(\.\d\d)?(?![\d+])/g) || []).forEach(function (p) { if (r.prices.indexOf(+p.slice(1).replace(/,/g, "")) < 0) out.push(p + " is not a catalog or Subscribe & Save price"); }); if (alt) out.push(alt + " picture" + (alt > 1 ? "s have" : " has") + " no description"); if (sm) out.push("Text under 12 px is hard to read on phones"); if (M.subject.length > 45) out.push("The subject line is cut off after about 45 characters"); if (compile(M, cfg).length > 1e5) out.push("Gmail cuts emails over 102 KB: remove a section"); return out;
    };
    var mail = function () {
      R.appendChild(el("h4", "", "The email")); var f = function (label, k, mx) { var l = el("label", "me-f"), s = el("span", "", esc(label) + " <small></small>"), i = el("input", "me-in"), c = function () { s.querySelector("small").textContent = M[k].length + "/" + mx; }; i.value = M[k]; c(); i.oninput = function () { M[k] = i.value; c(); commit(true); }; i.onchange = chkk; l.appendChild(s); l.appendChild(i); R.appendChild(l); };
      f("Subject line", "subject", 45); f("Preview text", "preview", 90); f("Black bar at the top", "bar", 60); var w = el("div", "me-chk"); R.appendChild(w); var chkk = function () { var q_ = issues(); w.innerHTML = q_.length ? "<b>Worth a look</b><ul>" + q_.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul>" : "<b>All checks pass.</b> Words, prices, pictures and size are fine."; w.classList.toggle("ok", !q_.length); }; chkk();
      if (o.settings) { var d = el("div", "me-set"); R.appendChild(d); o.settings(d); }
    };

    var ro = new ResizeObserver(function () { root.classList.toggle("nar", root.clientWidth < 900); fit(); }); ro.observe(cv); ro.observe(root);
    var close = function () { dead = true; ro.disconnect(); document.removeEventListener("keydown", keys); stop(); root.remove(); };
    root.tabIndex = -1; root.classList.toggle("nar", o.host.clientWidth < 900 || window.innerWidth < 900); left(); panel(); btns(); fit(); draw();
    return { model: function () { stopEdit(); return clone(M); }, set: function (m) { stopEdit(); undo.push(last); M = clone(m); last = JSON.stringify(M); sel = null; o.onChange(clone(M)); draw(); panel(); left(); btns(); }, close: close, select: select, issues: issues };
  };
  (typeof window !== "undefined" ? window : globalThis).MailEditor = { compile: compile, open: open };
  if (typeof module !== "undefined") module.exports = { compile: compile };
})();
