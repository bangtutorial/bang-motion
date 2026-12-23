/*
  dom_build.jsx - bangun explainer bang-motion MODE KOLASE (rig #world, cutout foto, dokumen HTML, teks per kata)
  di After Effects dari ae_data.jsx hasil dom-convert.js.

  Jalankan di AE: File > Scripts > Run Script File... (project baru). Butuh di folder yang sama: ae_data.jsx,
  audio (KDATA.audio); gambar diimpor dari path relatif proyek (folder induk ae/).

  Hasil: satu comp berisi kamera 3D (dari transform #world), footage per cutout (multiply / Drop Shadow / Tint),
  shape layer per kotak (dokumen, stempel, blok, highlighter) dan grid kertas (Repeater), text layer per kata /
  per blok teks (point text / box text), shape layer per anotasi SVG (mask untuk draw-on), solid fade putih.
  Semua gerak = keyframe bake per frame; layer dipotong ke rentang tampil. Font: nama PostScript dari FONT_MAP
  dom-convert.js (pasang font web-nya, atau konversi ulang dengan --arial).
*/
(function () {
    var dir = new File($.fileName).parent;
    var dataFile = new File(dir.fsName + "/ae_data.jsx");
    if (!dataFile.exists) { alert("ae_data.jsx tidak ditemukan di " + dir.fsName); return; }
    var t0 = new Date().getTime();
    $.evalFile(dataFile);
    var D = KDATA;
    var FPS = D.fps, DUR = D.dur, W = D.W, H = D.H;
    var USE_3D_CAMERA = true;      // false: null 2D "world" + parent (hasil sama, tanpa kamera)
    var MOTION_BLUR = false;
    var proj = app.project || app.newProject();
    app.beginUndoGroup("Build " + D.name);
    var stats = { layers: 0, keys: 0 };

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
    function holdAll(prop) { for (var i = 1; i <= prop.numKeys; i++) prop.setInterpolationTypeAtKey(i, KeyframeInterpolationType.HOLD, KeyframeInterpolationType.HOLD); }
    function trimToKeys(layer, ks) {
        if (!ks || ks.length < 2) return;
        var first = -1, last = -1;
        for (var i = 0; i < ks.length; i++) { if (ks[i][1] > 0) { if (first < 0) first = i; last = i; } }
        if (first < 0) { layer.enabled = false; return; }
        var inT = first > 0 ? ks[first - 1][0] : 0, outT = last < ks.length - 1 ? ks[last + 1][0] : DUR;
        if (outT <= inT) outT = inT + 1 / FPS;
        try { layer.inPoint = inT; layer.outPoint = outT; } catch (e) {}
    }
    var is3D = USE_3D_CAMERA && D.cam && D.cam.length;
    // nilai 2D; layer dijadikan 3D SESUDAH keyframe diisi (AE menambah z=0 sendiri; nilai 3 elemen pada properti 2D ditolak)
    function applyXf(layer, xf) {
        if (!xf || !xf.length) return;
        var tr = layer.property("ADBE Transform Group");
        setKeys(tr.property("ADBE Position"), xf, function (v) { return v.pos; });
        setKeys(tr.property("ADBE Scale"), xf, function (v) { return v.scale; });
        setKeys(tr.property("ADBE Rotate Z"), xf, function (v) { return v.rot; });
    }
    function addBlur(layer, ks) {
        if (!ks || ks.length < 2) return;
        var any = false; for (var i = 0; i < ks.length; i++) if (ks[i][1][0] > 0) any = true;
        if (!any) return;
        var gb = layer.property("ADBE Effect Parade").addProperty("ADBE Gaussian Blur 2");
        setKeys(gb.property("ADBE Gaussian Blur 2-0001"), ks, function (v) { return v[0]; });
        var dim = 1; for (var j = 0; j < ks.length; j++) if (ks[j][1][0] > 0) { dim = ks[j][1][1]; break; }
        try { gb.property("ADBE Gaussian Blur 2-0002").setValue(dim); } catch (e) {}
    }
    function addShadows(layer, list) {
        if (!list) return;
        for (var i = 0; i < list.length; i++) {
            try {
                var sh = layer.property("ADBE Effect Parade").addProperty("ADBE Drop Shadow");
                sh.property("ADBE Drop Shadow-0001").setValue([list[i].rgb[0], list[i].rgb[1], list[i].rgb[2], 1]);
                sh.property("ADBE Drop Shadow-0002").setValue(list[i].op * 2.55);
                sh.property("ADBE Drop Shadow-0003").setValue(list[i].dir);
                sh.property("ADBE Drop Shadow-0004").setValue(list[i].dist);
                sh.property("ADBE Drop Shadow-0005").setValue(list[i].soft);
            } catch (e) {}
        }
    }
    function rectShape(x0, y0, x1, y1) { var s = new Shape(); s.vertices = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; s.inTangents = [[0, 0], [0, 0], [0, 0], [0, 0]]; s.outTangents = s.inTangents; s.closed = true; return s; }
    function addClip(layer, ks) {
        if (!ks) return;
        var m = layer.property("ADBE Mask Parade").addProperty("ADBE Mask Atom"); m.name = "clip";
        setKeys(m.property("ADBE Mask Shape"), ks, function (c) { return rectShape(c[0], c[1], c[2], c[3]); });
        holdAll(m.property("ADBE Mask Shape"));
    }
    function ellipseShape(cx, cy, rx, ry) {
        var K = 0.5522847498, s = new Shape();
        s.vertices = [[cx + rx, cy], [cx, cy + ry], [cx - rx, cy], [cx, cy - ry]];
        s.inTangents = [[0, -ry * K], [rx * K, 0], [0, ry * K], [-rx * K, 0]];
        s.outTangents = [[0, ry * K], [-rx * K, 0], [0, -ry * K], [rx * K, 0]];
        s.closed = true; return s;
    }
    function mkShape(sub) { var s = new Shape(); s.vertices = sub.v; s.inTangents = sub.i; s.outTangents = sub.o; s.closed = sub.closed; return s; }
    function newShapeLayer(comp, name) {
        var L = comp.layers.addShape(); L.name = name;
        var tr = L.property("ADBE Transform Group");
        tr.property("ADBE Anchor Point").setValue([0, 0]); tr.property("ADBE Position").setValue([0, 0]);
        stats.layers++; return L;
    }
    function addFillStroke(gc, lay) {
        if (lay.fill) { var f = gc.addProperty("ADBE Vector Graphic - Fill"); f.property("ADBE Vector Fill Color").setValue([lay.fill[0], lay.fill[1], lay.fill[2], 1]); f.property("ADBE Vector Fill Opacity").setValue(clampPct(lay.fillA)); }
        if (lay.stroke && lay.sw > 0) {
            var s = gc.addProperty("ADBE Vector Graphic - Stroke");
            s.property("ADBE Vector Stroke Color").setValue([lay.stroke[0], lay.stroke[1], lay.stroke[2], 1]);
            s.property("ADBE Vector Stroke Opacity").setValue(clampPct(lay.strokeA));
            s.property("ADBE Vector Stroke Width").setValue(lay.sw);
            if (lay.linecap === "round") s.property("ADBE Vector Stroke Line Cap").setValue(2);
            if (lay.linejoin === "round") s.property("ADBE Vector Stroke Line Join").setValue(2);
            if (lay.dash) {
                try { var parts = String(lay.dash).replace(/px/g, "").split(/[\s,]+/), dashes = s.property("ADBE Vector Stroke Dashes");
                    dashes.addProperty("ADBE Vector Stroke Dash 1").setValue(parseFloat(parts[0])); dashes.addProperty("ADBE Vector Stroke Gap 1").setValue(parseFloat(parts[1] || parts[0])); } catch (e) {}
            }
        }
    }
    function fontDoc(prop, lay) {
        var doc = prop.value; doc.resetCharStyle();
        try { doc.font = lay.font; } catch (e) {}
        doc.fontSize = lay.size; doc.applyFill = true; doc.fillColor = lay.color; doc.applyStroke = false; doc.tracking = lay.tracking || 0;
        if (lay.multi) { try { doc.autoLeading = false; doc.leading = lay.leading; } catch (e2) {} }
        // point text: posisi = tepi kiri span, jadi selalu rata kiri; box text mengikuti text-align
        doc.justification = !lay.multi ? ParagraphJustification.LEFT_JUSTIFY : (lay.align === "right" ? ParagraphJustification.RIGHT_JUSTIFY : (lay.align === "center" ? ParagraphJustification.CENTER_JUSTIFY : ParagraphJustification.LEFT_JUSTIFY));
        return doc;
    }
    function finishLayer(L, lay) {
        applyXf(L, lay.xf);
        setKeys(L.property("ADBE Transform Group").property("ADBE Opacity"), lay.opacity);
        trimToKeys(L, lay.opacity); addBlur(L, lay.blur); addClip(L, lay.clip);
        try { L.motionBlur = true; } catch (e) {}
        if (is3D) { try { L.threeDLayer = true; } catch (e3) {} }
        else if (worldNull) { try { L.collapseTransformation = true; } catch (eC) {} L.setParentWithJump(worldNull); }
    }

    // ---------------- comp ----------------
    var comp = proj.items.addComp(D.name, W, H, 1, DUR, FPS);
    comp.bgColor = D.bg || [1, 1, 1];
    var audio = D.audio ? new File(dir.fsName + "/" + D.audio) : null;
    if (audio && audio.exists) { try { al = comp.layers.add(proj.importFile(new ImportOptions(audio))); al.name = "VO"; } catch (eA) {} }
    var worldNull = null, gridLayer = null, al = null;
    if (!is3D) {
        worldNull = comp.layers.addNull(DUR); worldNull.name = "world";
        var wt = worldNull.property("ADBE Transform Group"); wt.property("ADBE Anchor Point").setValue([0, 0]); wt.property("ADBE Position").setValue([0, 0]);
        if (D.cam && D.cam.length) {
            setKeys(wt.property("ADBE Position"), D.cam, function (m) { return [m[4], m[5]]; });
            setKeys(wt.property("ADBE Scale"), D.cam, function (m) { return [Math.sqrt(m[0] * m[0] + m[1] * m[1]) * 100, Math.sqrt(m[2] * m[2] + m[3] * m[3]) * 100]; });
        }
    }
    var footage = {};
    function importImg(src) {
        if (footage[src]) return footage[src];
        var f = new File(dir.parent.fsName + "/" + src);
        if (!f.exists) { footage[src] = null; return null; }
        try { footage[src] = proj.importFile(new ImportOptions(f)); } catch (e) { footage[src] = null; }
        return footage[src];
    }

    for (var i = 0; i < D.layers.length; i++) {
        var lay = D.layers[i], L = null;
        if (lay.kind === "grid") {
            L = newShapeLayer(comp, "grid " + lay.name);
            var root = L.property("ADBE Root Vectors Group");
            // Urutan render Contents: grup yang dibuat lebih dulu berada di atas. Garis dibuat dulu,
            // kertas putih terakhir (paling bawah) — kalau terbalik, garis tertutup kertas.
            var lw = lay.lw || 1;
            var dirs = [["kolom", lw, lay.h, lay.step[0], lay.w, [lay.step[0], 0]], ["baris", lay.w, lw, lay.step[1], lay.h, [0, lay.step[1]]]];
            for (var gi = 0; gi < 2; gi++) {
                var dd = dirs[gi], g = root.addProperty("ADBE Vector Group"); g.name = dd[0];
                var gc = g.property("ADBE Vectors Group");
                var r = gc.addProperty("ADBE Vector Shape - Rect"); r.property("ADBE Vector Rect Size").setValue([dd[1], dd[2]]);
                r.property("ADBE Vector Rect Position").setValue(gi === 0 ? [lay.left + lw / 2, lay.top + lay.h / 2] : [lay.left + lay.w / 2, lay.top + lw / 2]);
                var lf = gc.addProperty("ADBE Vector Graphic - Fill"); lf.property("ADBE Vector Fill Color").setValue([lay.line[0], lay.line[1], lay.line[2], 1]); lf.property("ADBE Vector Fill Opacity").setValue(clampPct(lay.lineA));
                try { var rep = gc.addProperty("ADBE Vector Filter - Repeater"); rep.property("ADBE Vector Repeater Copies").setValue(Math.floor(dd[4] / dd[3]) + 1);
                    rep.property("ADBE Vector Repeater Transform").property("ADBE Vector Repeater Position").setValue(dd[5]); } catch (eR) {}
            }
            var gBg = root.addProperty("ADBE Vector Group"); gBg.name = "kertas";
            var bgc = gBg.property("ADBE Vectors Group");
            var rc = bgc.addProperty("ADBE Vector Shape - Rect"); rc.property("ADBE Vector Rect Size").setValue([lay.w, lay.h]); rc.property("ADBE Vector Rect Position").setValue([lay.left + lay.w / 2, lay.top + lay.h / 2]);
            var bf = bgc.addProperty("ADBE Vector Graphic - Fill"); bf.property("ADBE Vector Fill Color").setValue([lay.bg[0], lay.bg[1], lay.bg[2], 1]);
            finishLayer(L, { xf: [[0, { pos: [0, 0], rot: 0, scale: [100, 100] }]], opacity: [[0, 100]] });
            gridLayer = L;
        } else if (lay.kind === "fade") {
            L = comp.layers.addSolid(lay.color, "fade", lay.w, lay.h, 1, DUR); stats.layers++;
            var fm = L.property("ADBE Mask Parade").addProperty("ADBE Mask Atom"); fm.name = "lubang";
            fm.property("ADBE Mask Shape").setValue(ellipseShape(lay.cx, lay.cy, lay.rx, lay.ry));
            fm.property("ADBE Mask Feather").setValue([lay.fx, lay.fy]);
            try { fm.inverted = true; } catch (eI) {}
            L.property("ADBE Transform Group").property("ADBE Opacity").setValue(clampPct(lay.opacity));
        } else if (lay.kind === "img") {
            var ft = importImg(lay.src);
            if (!ft) { continue; }
            L = comp.layers.add(ft); L.name = lay.name; stats.layers++;
            L.property("ADBE Transform Group").property("ADBE Anchor Point").setValue([0, 0]);
            if (lay.mul) { try { L.blendingMode = BlendingMode.MULTIPLY; } catch (eB) {} }
            if (lay.gray > 0) { try { var tn = L.property("ADBE Effect Parade").addProperty("ADBE Tint"); tn.property("ADBE Tint-0003").setValue(lay.gray); } catch (eT) {} }
            addShadows(L, lay.shadow);
            finishLayer(L, lay);
        } else if (lay.kind === "rect") {
            L = newShapeLayer(comp, lay.name);
            var rg = L.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group"); rg.name = "kotak";
            var rgc = rg.property("ADBE Vectors Group");
            var rr = rgc.addProperty("ADBE Vector Shape - Rect"), inset = lay.sw > 0 ? lay.sw / 2 : 0;
            rr.property("ADBE Vector Rect Size").setValue([lay.w - 2 * inset, lay.h - 2 * inset]);
            rr.property("ADBE Vector Rect Position").setValue([lay.w / 2, lay.h / 2]);
            rr.property("ADBE Vector Rect Roundness").setValue(Math.max(0, lay.radius - inset));
            addFillStroke(rgc, lay);
            addShadows(L, lay.shadow);
            finishLayer(L, lay);
        } else if (lay.kind === "text") {
            var txt0 = lay.text.length ? lay.text[0][1] : " ";
            L = lay.multi ? comp.layers.addBoxText([lay.box[0], lay.box[1]], txt0) : comp.layers.addText(txt0);
            L.name = lay.name; stats.layers++;
            var tp = L.property("ADBE Text Properties").property("ADBE Text Document");
            var base = fontDoc(tp, lay); base.text = txt0; tp.setValue(base);
            if (lay.scramble) {
                // huruf acak deterministik (seedRandom per 0,1 dtk); karakter terkunci setelah lock[i].
                // template ditulis sebagai kode karakter supaya tanda kutip / baris baru tidak perlu di-escape.
                var sc = lay.scramble, codes = [];
                for (var cc = 0; cc < sc.tpl.length; cc++) codes.push(sc.tpl.charCodeAt(cc));
                var lockJs = "[" + sc.lock.join(",") + "]";
                try {
                    tp.expression = 'var C=[' + codes.join(',') + '];var lock=' + lockJs + ';var A="ABCDEFGHIJKLMNOPQRSTUVWXYZ";' +
                        'seedRandom(Math.floor(time/' + sc.step + '),true);var out="";' +
                        'for(var i=0;i<C.length;i++){var ch=String.fromCharCode(C[i]);var keep=(C[i]==32||C[i]==13||C[i]==10||C[i]==46||time>=lock[i]);' +
                        'out+=keep?ch:A.charAt(Math.floor(random()*26));}out';
                } catch (eX) {}
            } else if (lay.text.length > 1) {
                for (var ti = 0; ti < lay.text.length; ti++) { var dd2 = tp.value; dd2.text = lay.text[ti][1]; tp.setValueAtTime(lay.text[ti][0], dd2); }
                holdAll(tp); stats.keys += lay.text.length;
            }
            var ta = L.property("ADBE Transform Group").property("ADBE Anchor Point");
            if (lay.multi) { try { var sr = L.sourceRectAtTime(0, false); ta.setValue([sr.left, sr.top - Math.max(0, (lay.leading - lay.size) / 2)]); } catch (eS) { ta.setValue([0, 0]); } }
            else ta.setValue([0, 0]);
            finishLayer(L, lay);
        } else if (lay.kind === "svg") {
            L = newShapeLayer(comp, lay.name);
            var sg = L.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group"); sg.name = "bentuk";
            var sgc = sg.property("ADBE Vectors Group");
            if (lay.ellipse) { var el = sgc.addProperty("ADBE Vector Shape - Ellipse"); el.property("ADBE Vector Ellipse Size").setValue([lay.ellipse[2] * 2, lay.ellipse[3] * 2]); el.property("ADBE Vector Ellipse Position").setValue([lay.ellipse[0], lay.ellipse[1]]); }
            else if (lay.rect) { var sr2 = sgc.addProperty("ADBE Vector Shape - Rect"); sr2.property("ADBE Vector Rect Size").setValue([lay.rect[2], lay.rect[3]]); sr2.property("ADBE Vector Rect Position").setValue([lay.rect[0] + lay.rect[2] / 2, lay.rect[1] + lay.rect[3] / 2]); sr2.property("ADBE Vector Rect Roundness").setValue(lay.rect[4] || 0); }
            else { for (var si = 0; si < lay.path.length; si++) { var p = sgc.addProperty("ADBE Vector Shape - Group"); p.property("ADBE Vector Shape").setValue(mkShape(lay.path[si])); } }
            addFillStroke(sgc, lay);
            var gt = sg.property("ADBE Vector Transform Group");
            if (lay.gxf && lay.gxf.length) {
                setKeys(gt.property("ADBE Vector Position"), lay.gxf, function (v) { return v.pos; });
                setKeys(gt.property("ADBE Vector Scale"), lay.gxf, function (v) { return v.scale; });
                setKeys(gt.property("ADBE Vector Rotation"), lay.gxf, function (v) { return v.rot; });
            }
            finishLayer(L, lay);
        }
    }

    // ---------------- kamera: identik dengan transform 2D #world di bidang z=0 ----------------
    if (is3D) {
        var F = W;
        var cam = comp.layers.addCamera("Camera", [W / 2, H / 2]);
        try { cam.autoOrient = AutoOrientType.NO_AUTO_ORIENT; } catch (eO) {}
        try { cam.property("ADBE Camera Options Group").property("ADBE Camera Zoom").setValue(F); } catch (eF) {}
        setKeys(cam.property("ADBE Transform Group").property("ADBE Position"), D.cam, function (m) {
            var s = Math.max(0.0001, Math.sqrt(m[0] * m[0] + m[1] * m[1]));
            return [(W / 2 - m[4]) / s, (H / 2 - m[5]) / s, -F / s];
        });
        cam.moveToBeginning();
    }
    if (gridLayer) { try { gridLayer.moveToEnd(); } catch (eG) {} }
    if (al) { try { al.moveToEnd(); } catch (eAl) {} }
    if (MOTION_BLUR) { try { comp.motionBlur = true; } catch (eMC) {} }
    comp.openInViewer();
    app.endUndoGroup();
    alert(D.name + " selesai dibangun.\n" + stats.layers + " layer, " + stats.keys + " keyframe, " + Math.round((new Date().getTime() - t0) / 1000) + " detik.");
})();
