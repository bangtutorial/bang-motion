/*
  ae_build.jsx - bangun animasi bang-motion di After Effects dari ae_data.jsx (hasil convert.js).

  Jalankan di AE: File > Scripts > Run Script File... (project baru).
  Butuh di folder yang sama: ae_data.jsx, dan file audio (nama sesuai KDATA.audio) bila ada.

  Hasil: comp utama (nama dari <title> halaman) berisi audio, precomp per view (opacity + blur),
  text layer per kata, dan overlay. Semua gerak = keyframe bake per frame. Layer dipotong (in/out)
  ke rentang tampilnya. Font: nama PostScript dari FONT_MAP di convert.js; pasang font web-nya
  atau jalankan convert dengan --arial.

  Catatan API yang sudah terbukti di AE 2024-2026:
    - parent lewat setParentWithJump (bukan .parent = x, yang mengompensasi transform anak)
    - properti persen dijepit 0..100 sebelum setValuesAtTimes
    - matchName efek: "ADBE Ramp" (Gradient Ramp), "ADBE Gaussian Blur 2"
*/

(function () {
    var dir = new File($.fileName).parent;
    var dataFile = new File(dir.fsName + "/ae_data.jsx");
    if (!dataFile.exists) { alert("ae_data.jsx tidak ditemukan di " + dir.fsName); return; }

    var t0 = new Date().getTime();
    $.evalFile(dataFile);           // -> KDATA
    var D = KDATA;
    var FPS = D.fps, DUR = D.dur, W = D.W, H = D.H;

    app.beginUndoGroup("Build " + D.name);
    var proj = app.project || app.newProject();
    var stats = { layers: 0, keys: 0 };

    // ================= POLISH AE-native (HTML = storyboard, AE = versi sempurna) =================
    // Timing dan komposisi tetap dari rekaman; yang ditingkatkan hanya kualitas bentuk dan efek.
    // Lingkaran/ellipse di bawah grup bernama ini -> gumpalan (4 ellipse + Merge Paths + Turbulent Displace).
    // Gumpalan = murni vektor (5 ellipse bervariasi + rotasi wiggle), TANPA efek raster: Turbulent
    // Displace di 80 layer membuat preview tak bisa diputar. Efek raster hanya untuk layer tunggal besar.
    var SMOKE_PARENTS = ["plume", "smoke", "asap", "puffs", "kepulan", "column", "cloud", "splash", "foam", "buih"];
    // Path gradient tunggal (batang kolom abu, dapur magma) di bawah grup ini -> Turbulent Displace (tepi bergolak).
    var BILLOW_PARENTS = ["column", "kolom", "magma"];
    // Garis stroke (petir, saluran magma) di bawah grup ini -> Glow.
    var GLOW_STROKE_PARENTS = ["column", "bolt", "petir", "lightning", "magma"];
    // Ellipse besar di bawah grup ini (awan jamur, inti) boleh dapat Turbulent Displace (maks. beberapa layer).
    var BILLOW_ELLIPSE_PARENTS = ["column", "kolom"];
    // Kamera 3D: null kamera rekaman diganti kamera AE yang identik di bidang z=0; grup di DEPTH
    // diberi kedalaman -> paralaks nyata. Hanya untuk objek yang tidak menyentuh cakrawala.
    var USE_3D_CAMERA = true;
    var DEPTH = { side: { stars: 2500, stratus: 1200, clouds: 700 }, coast: { ashfall: -150 } };
    // Saklar motion blur per layer selalu dinyalakan; saklar COMP hanya bila true (preview 8-16x lebih berat).
    // Untuk render final cukup centang Motion Blur di comp / Render Settings.
    var MOTION_BLUR = false;
    function nameIn(list, name) { if (!name) return false; for (var i = 0; i < list.length; i++) if (String(name).toLowerCase().indexOf(list[i]) === 0) return true; return false; }
    function isSmokeParent(name) { return nameIn(SMOKE_PARENTS, name); }

    // ---------------- util keyframe ----------------
    function times(ks) { var a = []; for (var i = 0; i < ks.length; i++) a.push(ks[i][0]); return a; }
    function vals(ks, fn) { var a = []; for (var i = 0; i < ks.length; i++) a.push(fn ? fn(ks[i][1]) : ks[i][1]); return a; }
    function isPct(prop) { return /Opacity|Trim End|Trim Start/.test(prop.matchName); }
    function clampPct(v) { return v < 0 ? 0 : (v > 100 ? 100 : v); }
    function setKeys(prop, ks, fn) {
        if (!ks || ks.length === 0) return;
        var pct = isPct(prop);
        if (ks.length === 1) { var v1 = fn ? fn(ks[0][1]) : ks[0][1]; prop.setValue(pct ? clampPct(v1) : v1); return; }
        var vs = vals(ks, fn);
        if (pct) for (var i = 0; i < vs.length; i++) vs[i] = clampPct(vs[i]);
        prop.setValuesAtTimes(times(ks), vs);
        stats.keys += ks.length;
    }
    function holdKeys(prop, ks, fn) {
        setKeys(prop, ks, fn);
        if (ks && ks.length > 1) for (var i = 1; i <= prop.numKeys; i++) prop.setInterpolationTypeAtKey(i, KeyframeInterpolationType.HOLD, KeyframeInterpolationType.HOLD);
    }
    // potong durasi layer ke rentang saat nilai > 0; layer yang tak pernah tampil dimatikan
    function trimToKeys(layer, ks) {
        if (!ks || ks.length < 2) return;
        var first = -1, last = -1;
        for (var i = 0; i < ks.length; i++) { if (ks[i][1] > 0) { if (first < 0) first = i; last = i; } }
        if (first < 0) { layer.enabled = false; return; }
        var inT = first > 0 ? ks[first - 1][0] : 0;
        var outT = last < ks.length - 1 ? ks[last + 1][0] : DUR;
        if (outT <= inT) outT = inT + 1 / FPS;
        try { layer.inPoint = inT; layer.outPoint = outT; } catch (e) {}
    }
    function mkShape(sub) { var s = new Shape(); s.vertices = sub.v; s.inTangents = sub.i; s.outTangents = sub.o; s.closed = sub.closed; return s; }
    function setPathKeys(prop, ks, subIndex) { setKeys(prop, ks, function (subs) { return mkShape(subs[subIndex]); }); }
    function applyXf(layer, xf) {
        if (!xf || !xf.length) return;
        var tr = layer.property("ADBE Transform Group");
        setKeys(tr.property("ADBE Position"), xf, function (v) { return v.pos; });
        setKeys(tr.property("ADBE Scale"), xf, function (v) { return v.scale; });
        setKeys(tr.property("ADBE Rotate Z"), xf, function (v) { return v.rot; });
    }
    function addBlur(layer, ks) {
        if (!ks || ks.length < 2) return;
        var gb = layer.property("ADBE Effect Parade").addProperty("ADBE Gaussian Blur 2");
        setKeys(gb.property("ADBE Gaussian Blur 2-0001"), ks);
    }

    // ---------------- shape helpers ----------------
    function addGroup(contents, name) { var g = contents.addProperty("ADBE Vector Group"); g.name = name; return g; }
    function addFill(gc, colorKs, opKs) {
        var f = gc.addProperty("ADBE Vector Graphic - Fill");
        setKeys(f.property("ADBE Vector Fill Color"), colorKs, function (c) { return [c[0], c[1], c[2], 1]; });
        setKeys(f.property("ADBE Vector Fill Opacity"), opKs);
    }
    function addStroke(gc, lay) {
        var s = gc.addProperty("ADBE Vector Graphic - Stroke");
        setKeys(s.property("ADBE Vector Stroke Color"), lay.stroke, function (c) { return [c[0], c[1], c[2], 1]; });
        setKeys(s.property("ADBE Vector Stroke Opacity"), lay.strokeOp);
        setKeys(s.property("ADBE Vector Stroke Width"), lay.sw);
        if (lay.linecap === "round") s.property("ADBE Vector Stroke Line Cap").setValue(2);
        if (lay.linejoin === "round") s.property("ADBE Vector Stroke Line Join").setValue(2);
        if (lay.dash) {
            try {
                var parts = lay.dash.split(/[\s,]+/), dashes = s.property("ADBE Vector Stroke Dashes");
                dashes.addProperty("ADBE Vector Stroke Dash 1").setValue(parseFloat(parts[0]));
                dashes.addProperty("ADBE Vector Stroke Gap 1").setValue(parseFloat(parts[1] || parts[0]));
            } catch (e) {}
        }
    }
    function addGeometry(contents, lay, name) {
        var g = addGroup(contents, name);
        var gc = g.property("ADBE Vectors Group");
        if (lay.ellipse) {
            var el = gc.addProperty("ADBE Vector Shape - Ellipse");
            setKeys(el.property("ADBE Vector Ellipse Size"), lay.ellipse, function (v) { return [v[2] * 2, v[3] * 2]; });
            setKeys(el.property("ADBE Vector Ellipse Position"), lay.ellipse, function (v) { return [v[0], v[1]]; });
        } else if (lay.rect) {
            var rc = gc.addProperty("ADBE Vector Shape - Rect");
            setKeys(rc.property("ADBE Vector Rect Size"), lay.rect, function (v) { return [v[2], v[3]]; });
            setKeys(rc.property("ADBE Vector Rect Position"), lay.rect, function (v) { return [v[0] + v[2] / 2, v[1] + v[3] / 2]; });
            setKeys(rc.property("ADBE Vector Rect Roundness"), lay.rect, function (v) { return v[4] || 0; });
        } else if (lay.path) {
            var nSub = lay.path[0][1].length;
            for (var si = 0; si < nSub; si++) { var p = gc.addProperty("ADBE Vector Shape - Group"); setPathKeys(p.property("ADBE Vector Shape"), lay.path, si); }
        }
        if (lay.trim) { var tp = gc.addProperty("ADBE Vector Filter - Trim"); setKeys(tp.property("ADBE Vector Trim End"), lay.trim); }
        if (lay.fill) addFill(gc, lay.fill, lay.fillOp);
        if (lay.stroke) addStroke(gc, lay);
        var tr = g.property("ADBE Vector Transform Group");
        if (lay.xf && lay.xf.length) {
            setKeys(tr.property("ADBE Vector Position"), lay.xf, function (v) { return v.pos; });
            setKeys(tr.property("ADBE Vector Scale"), lay.xf, function (v) { return v.scale; });
            setKeys(tr.property("ADBE Vector Rotation"), lay.xf, function (v) { return v.rot; });
        }
        setKeys(tr.property("ADBE Vector Group Opacity"), lay.opacity);
        return g;
    }
    function ellipseShape(cx, cy, rx, ry) {
        var K = 0.5522847498, s = new Shape();
        s.vertices = [[cx + rx, cy], [cx, cy + ry], [cx - rx, cy], [cx, cy - ry]];
        s.inTangents = [[0, -ry * K], [rx * K, 0], [0, ry * K], [-rx * K, 0]];
        s.outTangents = [[0, ry * K], [-rx * K, 0], [0, -ry * K], [rx * K, 0]];
        s.closed = true; return s;
    }
    function addClipMask(layer, clip) {
        if (!clip) return;
        var m = layer.property("ADBE Mask Parade").addProperty("ADBE Mask Atom"); m.name = "clip";
        if (clip.ellipse) { var e = clip.ellipse; m.property("ADBE Mask Shape").setValue(ellipseShape(e[0], e[1], e[2], e[3])); }
        else if (clip.rect) { var r = clip.rect, s = new Shape(); s.vertices = [[r[0], r[1]], [r[0] + r[2], r[1]], [r[0] + r[2], r[1] + r[3]], [r[0], r[1] + r[3]]]; s.inTangents = [[0, 0], [0, 0], [0, 0], [0, 0]]; s.outTangents = s.inTangents; s.closed = true; m.property("ADBE Mask Shape").setValue(s); }
    }
    function newShapeLayer(comp, name) {
        var L = comp.layers.addShape(); L.name = name;
        var tr = L.property("ADBE Transform Group");
        tr.property("ADBE Anchor Point").setValue([0, 0]); tr.property("ADBE Position").setValue([0, 0]);
        stats.layers++; return L;
    }
    function fontDoc(prop, font, size, tracking, color, justify) {
        var doc = prop.value; doc.resetCharStyle();
        try { doc.font = font; } catch (e) {}
        doc.fontSize = size; doc.applyFill = true; doc.fillColor = color; doc.applyStroke = false; doc.tracking = tracking || 0;
        doc.justification = justify === "right" ? ParagraphJustification.RIGHT_JUSTIFY : (justify === "center" ? ParagraphJustification.CENTER_JUSTIFY : ParagraphJustification.LEFT_JUSTIFY);
        return doc;
    }
    function setTextKeys(prop, textKs, font, size, tracking, color, justify) {
        if (!textKs || !textKs.length) return;
        var base = fontDoc(prop, font, size, tracking, color, justify); base.text = textKs[0][1]; prop.setValue(base);
        if (textKs.length > 1) {
            for (var i = 0; i < textKs.length; i++) { var d = prop.value; d.text = textKs[i][1]; prop.setValueAtTime(textKs[i][0], d); }
            for (var k = 1; k <= prop.numKeys; k++) prop.setInterpolationTypeAtKey(k, KeyframeInterpolationType.HOLD, KeyframeInterpolationType.HOLD);
            stats.keys += textKs.length;
        }
    }

    // ---------------- per view ----------------
    function buildView(view) {
        var comp = proj.items.addComp("view_" + view.id, W, H, 1, DUR, FPS);
        var byName = {}, created = [];
        var depth = (USE_3D_CAMERA && DEPTH[view.id]) ? DEPTH[view.id] : null;
        var camLay = null;   // null kamera rekaman (grup akar bernama *cam* yang bergerak) -> diganti kamera AE
        for (var i = 0; i < view.layers.length; i++) {
            var lay = view.layers[i], L = null;
            if (lay.kind === "null") {
                L = comp.layers.addNull(DUR); L.name = lay.name;
                L.property("ADBE Transform Group").property("ADBE Anchor Point").setValue([0, 0]);
                L.property("ADBE Transform Group").property("ADBE Position").setValue([0, 0]);
                var isCam = depth && !camLay && !lay.parentName && /cam/i.test(lay.name) && lay.xf && lay.xf.length > 1;
                if (isCam) { camLay = lay; } else { applyXf(L, lay.xf); }
                byName[lay.name] = L; stats.layers++;
            } else if (lay.kind === "shapes") {
                L = newShapeLayer(comp, lay.name);
                var contents = L.property("ADBE Root Vectors Group");
                for (var gi = lay.groups.length - 1; gi >= 0; gi--) addGeometry(contents, lay.groups[gi], lay.groups[gi].name);
                addClipMask(L, lay.groups[0].clip);
            } else if (lay.kind === "shape" && lay.ellipse && isSmokeParent(lay.parentName)) {
                // POLISH AE-native: kepulan asap = gumpalan 4 ellipse (Merge Paths) + Turbulent Displace + blur.
                // Posisi & ukuran dari rekaman (grup: position = cx,cy; scale = r), timing tidak berubah.
                L = newShapeLayer(comp, lay.name);
                var blob = addGroup(L.property("ADBE Root Vectors Group"), "blob"), bc = blob.property("ADBE Vectors Group");
                // 5 ellipse dengan variasi per layer (hash dari nomor layer) -> tiap kepulan beda bentuk.
                var seed = (i * 7919) % 97 / 97, seed2 = (i * 104729) % 89 / 89;
                var parts = [[0, 0, 2], [-0.45 - seed * 0.15, -0.25 + seed2 * 0.1, 1.3 + seed * 0.2], [0.4 + seed2 * 0.15, -0.35 - seed * 0.1, 1.2 + seed2 * 0.2], [0.05, 0.3, 1.1], [-0.15 + seed * 0.3, -0.55, 0.9 + seed2 * 0.2]];
                for (var pi = 0; pi < parts.length; pi++) {
                    var pe = bc.addProperty("ADBE Vector Shape - Ellipse");
                    pe.property("ADBE Vector Ellipse Size").setValue([parts[pi][2], parts[pi][2]]);
                    pe.property("ADBE Vector Ellipse Position").setValue([parts[pi][0], parts[pi][1]]);
                }
                try { bc.addProperty("ADBE Vector Filter - Merge").property("ADBE Vector Merge Type").setValue(1); } catch (eM) {}
                if (lay.fill) addFill(bc, lay.fill, lay.fillOp);
                var btr = blob.property("ADBE Vector Transform Group");
                setKeys(btr.property("ADBE Vector Position"), lay.ellipse, function (v) { return [v[0], v[1]]; });
                setKeys(btr.property("ADBE Vector Scale"), lay.ellipse, function (v) { return [v[2] * 100, v[3] * 100]; });
                // hidup tanpa efek raster: rotasi pelan acak
                try { btr.property("ADBE Vector Rotation").expression = "wiggle(0.4, 12) + " + Math.round(seed * 360); } catch (eW) {}
                if (nameIn(BILLOW_ELLIPSE_PARENTS, lay.parentName)) {
                    // awan jamur / inti: hanya beberapa layer besar, boleh raster
                    var maxR = 1;
                    for (var ri = 0; ri < lay.ellipse.length; ri++) maxR = Math.max(maxR, lay.ellipse[ri][1][2], lay.ellipse[ri][1][3]);
                    var amt = Math.max(20, Math.min(80, maxR * 0.3));
                    try {
                        var td = L.property("ADBE Effect Parade").addProperty("ADBE Turbulent Displace");
                        td.property("ADBE Turbulent Displace-0002").setValue(amt);
                        td.property("ADBE Turbulent Displace-0003").setValue(Math.max(60, amt * 3));
                        td.property("ADBE Turbulent Displace-0006").expression = "time * 40";
                    } catch (eT) {}
                }
                applyXf(L, lay.xf);
                setKeys(L.property("ADBE Transform Group").property("ADBE Opacity"), lay.opacity);
                trimToKeys(L, lay.opacity);
            } else if (lay.kind === "shape") {
                L = newShapeLayer(comp, lay.name);
                addGeometry(L.property("ADBE Root Vectors Group"), { ellipse: lay.ellipse, rect: lay.rect, path: lay.path, fill: lay.fill, fillOp: lay.fillOp, stroke: lay.stroke, strokeOp: lay.strokeOp, sw: lay.sw, linecap: lay.linecap, linejoin: lay.linejoin, dash: lay.dash, trim: lay.trim }, lay.name);
                if (lay.stroke && lay.path && nameIn(GLOW_STROKE_PARENTS, lay.parentName)) {
                    // petir: garis bercahaya
                    try {
                        var gl = L.property("ADBE Effect Parade").addProperty("ADBE Glo2");
                        gl.property("ADBE Glo2-0001").setValue(2);    // berdasarkan alpha
                        gl.property("ADBE Glo2-0002").setValue(50);   // threshold %
                        gl.property("ADBE Glo2-0003").setValue(30);   // radius
                        gl.property("ADBE Glo2-0004").setValue(2);    // intensity
                    } catch (eG) {}
                }
                applyXf(L, lay.xf);
                setKeys(L.property("ADBE Transform Group").property("ADBE Opacity"), lay.opacity);
                trimToKeys(L, lay.opacity); addClipMask(L, lay.clip);
            } else if (lay.kind === "glow") {
                // glow: solid 3x comp + mask ellipse ber-feather (tanpa blur: dipotong buffer & lambat).
                // Koordinat comp -> koordinat layer: geser (SW - W)/2, (SH - H)/2.
                var SW = Math.min(30000, W * 3), SH = Math.min(30000, H * 3), ox = (SW - W) / 2, oy = (SH - H) / 2;
                L = comp.layers.addSolid(lay.color, lay.name, SW, SH, 1, DUR); stats.layers++;
                var gm = L.property("ADBE Mask Parade").addProperty("ADBE Mask Atom"); gm.name = "glow";
                setKeys(gm.property("ADBE Mask Shape"), lay.circle, function (c) { return ellipseShape(c[0] + ox, c[1] + oy, c[2] * 0.7, c[2] * 0.7); });
                setKeys(gm.property("ADBE Mask Feather"), lay.circle, function (c) { return [c[2] * 0.7, c[2] * 0.7]; });
                setKeys(L.property("ADBE Transform Group").property("ADBE Opacity"), lay.opacity);
                trimToKeys(L, lay.opacity);
            } else if (lay.kind === "gsolid") {
                // pita gradient: solid seukuran comp + Gradient Ramp (koordinat comp = koordinat layer) + mask rect
                L = comp.layers.addSolid([1, 1, 1], lay.name, W, H, 1, DUR); stats.layers++;
                var bm = L.property("ADBE Mask Parade").addProperty("ADBE Mask Atom"); bm.name = "band";
                setKeys(bm.property("ADBE Mask Shape"), lay.mask, function (r) { var s = new Shape(); s.vertices = [[r[0], r[1]], [r[0] + r[2], r[1]], [r[0] + r[2], r[1] + r[3]], [r[0], r[1] + r[3]]]; s.inTangents = [[0, 0], [0, 0], [0, 0], [0, 0]]; s.outTangents = s.inTangents; s.closed = true; return s; });
                var rp = L.property("ADBE Effect Parade").addProperty("ADBE Ramp");
                setKeys(rp.property("ADBE Ramp-0001"), lay.ramp, function (r) { return r.start; });
                setKeys(rp.property("ADBE Ramp-0002"), lay.ramp, function (r) { return [r.c0[0], r.c0[1], r.c0[2], 1]; });
                setKeys(rp.property("ADBE Ramp-0003"), lay.ramp, function (r) { return r.end; });
                setKeys(rp.property("ADBE Ramp-0004"), lay.ramp, function (r) { return [r.c1[0], r.c1[1], r.c1[2], 1]; });
                rp.property("ADBE Ramp-0005").setValue(1);
                setKeys(L.property("ADBE Transform Group").property("ADBE Opacity"), lay.opacity);
                trimToKeys(L, lay.opacity);
            } else if (lay.kind === "gshape") {
                L = newShapeLayer(comp, lay.name);
                var g = addGroup(L.property("ADBE Root Vectors Group"), lay.name), ggc = g.property("ADBE Vectors Group");
                var nSub = lay.path[0][1].length;
                for (var si = 0; si < nSub; si++) { var p = ggc.addProperty("ADBE Vector Shape - Group"); setPathKeys(p.property("ADBE Vector Shape"), lay.path, si); }
                ggc.addProperty("ADBE Vector Graphic - Fill").property("ADBE Vector Fill Color").setValue([1, 1, 1, 1]);
                var ramp = L.property("ADBE Effect Parade").addProperty("ADBE Ramp");
                setKeys(ramp.property("ADBE Ramp-0001"), lay.ramp, function (r) { return r.start; });
                setKeys(ramp.property("ADBE Ramp-0002"), lay.ramp, function (r) { return [r.c0[0], r.c0[1], r.c0[2], 1]; });
                setKeys(ramp.property("ADBE Ramp-0003"), lay.ramp, function (r) { return r.end; });
                setKeys(ramp.property("ADBE Ramp-0004"), lay.ramp, function (r) { return [r.c1[0], r.c1[1], r.c1[2], 1]; });
                ramp.property("ADBE Ramp-0005").setValue(lay.ramp[0][1].shape === 2 ? 2 : 1);
                if (nameIn(BILLOW_PARENTS, lay.parentName)) {
                    // batang kolom abu: tepi bergolak
                    try {
                        var tb = L.property("ADBE Effect Parade").addProperty("ADBE Turbulent Displace");
                        tb.property("ADBE Turbulent Displace-0002").setValue(60);
                        tb.property("ADBE Turbulent Displace-0003").setValue(160);
                        tb.property("ADBE Turbulent Displace-0006").expression = "time * 40";
                    } catch (eT2) {}
                }
                setKeys(L.property("ADBE Transform Group").property("ADBE Opacity"), lay.opacity);
                trimToKeys(L, lay.opacity); addClipMask(L, lay.clip);
            } else if (lay.kind === "text") {
                L = comp.layers.addText(lay.text.length ? lay.text[0][1] : " "); L.name = lay.name; stats.layers++;
                setTextKeys(L.property("ADBE Text Properties").property("ADBE Text Document"), lay.text, lay.font, lay.size, lay.tracking, lay.color, lay.anchor === "end" ? "right" : (lay.anchor === "middle" ? "center" : "left"));
                var trT = L.property("ADBE Transform Group");
                trT.property("ADBE Anchor Point").setValue([0, 0]);
                if (lay.xf && lay.xf.length) {
                    setKeys(trT.property("ADBE Position"), lay.xf, function (v) { return v.pos; });
                    setKeys(trT.property("ADBE Scale"), lay.xf, function (v) { return v.scale; });
                    setKeys(trT.property("ADBE Rotate Z"), lay.xf, function (v) { return v.rot; });
                    var p0 = lay.pos.length ? lay.pos[0][1] : [0, 0];
                    trT.property("ADBE Anchor Point").setValue([-p0[0], -p0[1]]);   // x,y teks lewat anchor negatif
                } else { setKeys(trT.property("ADBE Position"), lay.pos); }
                setKeys(trT.property("ADBE Opacity"), lay.opacity); trimToKeys(L, lay.opacity);
            }
            if (L) created.push({ L: L, lay: lay });
        }
        // parent di akhir. setParentWithJump = transform anak dibiarkan (anak ikut parent);
        // `.parent = x` justru mengompensasi transform agar posisi layar tidak berubah.
        function isBaked(k) { return k === "gshape" || k === "glow" || k === "gsolid"; }   // sudah di ruang comp, 2D
        for (var c = 0; c < created.length; c++) {
            var it = created[c];
            try { it.L.motionBlur = true; } catch (eMB) {}   // saklar layer; efeknya hanya bila comp motion blur nyala
            if (isBaked(it.lay.kind)) continue;
            // Continuously Rasterize: tanpa ini shape/text layer di-rasterisasi seukuran comp SEBELUM
            // transform induk, sehingga terpotong saat null induk diskalakan (langit hilang, zoom-out kosong).
            if (it.lay.kind !== "null") { try { it.L.collapseTransformation = true; } catch (eC) {} }
            if (it.lay.parentName && byName[it.lay.parentName]) it.L.setParentWithJump(byName[it.lay.parentName]);
        }
        if (camLay) {
            // Kamera AE yang identik dengan transform 2D rekaman di bidang z=0:
            //   layar = s * dunia + t  ->  titik dunia di pusat layar = (W/2 - t)/s, jarak kamera = F/s.
            // Layer di DEPTH mendapat z -> paralaks nyata. gshape (ruang comp) tetap 2D.
            var F = W;
            for (var d3 = 0; d3 < created.length; d3++) {
                var c3 = created[d3];
                if (isBaked(c3.lay.kind)) continue;
                try { c3.L.threeDLayer = true; } catch (e3) {}
            }
            for (var dn in depth) {
                if (!depth.hasOwnProperty(dn) || !byName[dn]) continue;
                var pz = byName[dn].property("ADBE Transform Group").property("ADBE Position");
                try {
                    if (pz.numKeys > 0) { for (var kz = 1; kz <= pz.numKeys; kz++) { var pv = pz.keyValue(kz); pz.setValueAtKey(kz, [pv[0], pv[1], depth[dn]]); } }
                    else { var pv0 = pz.value; pz.setValue([pv0[0], pv0[1], depth[dn]]); }
                } catch (eZ) {}
            }
            var cam = comp.layers.addCamera("Camera", [W / 2, H / 2]);
            try { cam.autoOrient = AutoOrientType.NO_AUTO_ORIENT; } catch (eO) {}
            try { cam.property("ADBE Camera Options Group").property("ADBE Camera Zoom").setValue(F); } catch (eF) {}
            setKeys(cam.property("ADBE Transform Group").property("ADBE Position"), camLay.xf, function (v) {
                var s = Math.max(0.0001, v.scale[0] / 100);
                return [(W / 2 - v.pos[0]) / s, (H / 2 - v.pos[1]) / s, -F / s];
            });
            cam.moveToBeginning();
        }
        if (MOTION_BLUR) { try { comp.motionBlur = true; } catch (eMC) {} }
        return comp;
    }

    // ---------------- comp utama ----------------
    var main = proj.items.addComp(D.name, W, H, 1, DUR, FPS);
    main.bgColor = D.bg || [0, 0, 0];
    if (MOTION_BLUR) { try { main.motionBlur = true; } catch (eMM) {} }

    var audio = D.audio ? new File(dir.fsName + "/" + D.audio) : null;
    if (audio && audio.exists) { try { var al = main.layers.add(proj.importFile(new ImportOptions(audio))); al.name = "VO"; al.moveToEnd(); } catch (eA) {} }

    for (var vi = 0; vi < D.views.length; vi++) {
        var view = D.views[vi], vl = main.layers.add(buildView(view));
        vl.name = view.id;
        holdKeys(vl.property("ADBE Transform Group").property("ADBE Opacity"), view.visible);
        trimToKeys(vl, view.visible); addBlur(vl, view.blur);
    }

    // overlay div -> solid berwarna background-color (dekorasi CSS lain tidak dibawa; gambar sebagai SVG)
    for (var oi = 0; oi < D.overlays.length; oi++) {
        var ov = D.overlays[oi];
        if (!ov.bgA || ov.w <= 0 || ov.h <= 0) continue;
        var sol = main.layers.addSolid(ov.bg, ov.id, Math.min(ov.w, 30000), Math.min(ov.h, 30000), 1, DUR);
        var tr = sol.property("ADBE Transform Group"), cx0 = ov.left + ov.w / 2, cy0 = ov.top + ov.h / 2;
        tr.property("ADBE Position").setValue([cx0, cy0]);
        setKeys(tr.property("ADBE Position"), ov.xf, function (v) { return [cx0 + v.pos[0], cy0 + v.pos[1]]; });
        setKeys(tr.property("ADBE Scale"), ov.xf, function (v) { return v.scale; });
        setKeys(tr.property("ADBE Opacity"), ov.opacity); trimToKeys(sol, ov.opacity); addBlur(sol, ov.blur);
    }

    // teks HTML per kata: X dihitung ulang dari lebar teks di AE; Y dan delta animasi dari rekaman
    var made = [];
    for (var ui = 0; ui < D.units.length; ui++) {
        var u = D.units[ui];
        var TL = main.layers.addText(u.text.length ? u.text[0][1] : " "); TL.name = u.name; stats.layers++;
        setTextKeys(TL.property("ADBE Text Properties").property("ADBE Text Document"), u.text, u.font, u.size, u.tracking, u.color, u.right ? "right" : "left");
        var tMeasure = u.text.length ? u.text[u.text.length - 1][0] : 0;
        var mw = Math.max(1, TL.sourceRectAtTime(tMeasure, false).width);
        if (u.right && u.w > mw) mw = u.w;
        made.push({ L: TL, u: u, w: mw });
    }
    var ci = 0;
    while (ci < made.length) {
        var cj = ci; while (cj < made.length && made[cj].u.container === made[ci].u.container) cj++;
        var total = 0; for (var a = ci; a < cj; a++) total += made[a].w + (a < cj - 1 ? made[a].u.gap : 0);
        var x = made[ci].u.centered ? (W - total) / 2 : made[ci].u.contLeft;
        for (var b = ci; b < cj; b++) {
            var it2 = made[b], uu = it2.u, restX = x + it2.w / 2, restY = uu.rest[1];
            var t2 = it2.L.property("ADBE Transform Group");
            t2.property("ADBE Anchor Point").setValue([uu.right ? -it2.w / 2 : it2.w / 2, uu.anchorLocal[1]]);
            setKeys(t2.property("ADBE Position"), uu.xf, function (v) { return [restX + v.pos[0], restY + v.pos[1]]; });
            setKeys(t2.property("ADBE Scale"), uu.xf, function (v) { return v.scale; });
            setKeys(t2.property("ADBE Rotate Z"), uu.xf, function (v) { return v.rot; });
            setKeys(t2.property("ADBE Opacity"), uu.opacity); trimToKeys(it2.L, uu.opacity); addBlur(it2.L, uu.blur);
            x += it2.w + uu.gap;
        }
        ci = cj;
    }

    main.openInViewer();
    app.endUndoGroup();
    alert(D.name + " selesai dibangun.\n" + stats.layers + " layer, " + stats.keys + " keyframe, " + Math.round((new Date().getTime() - t0) / 1000) + " detik.");
})();
