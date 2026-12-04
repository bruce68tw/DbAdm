const gulp = require("gulp");
const clean = require("gulp-clean");
const concat = require("gulp-concat");
//const uglify = require("gulp-uglify");
//const rename = require("gulp-rename");
const esbuild = require("esbuild");
const fs = require("fs");
const cleanCSS = require("gulp-clean-css");
const terser = require("gulp-terser");
const sourcemaps = require("gulp-sourcemaps");
const path = require("path");
//const tsconfigPaths = require("esbuild-plugin-tsconfig-paths");

const dirSrc = "_src/";

//傳入 -a:build all, -i:build api, 否則只 build tsView
const isAll = process.argv.includes('-a'); 
const isApi = process.argv.includes('-i'); 

// Clean
function cleanTask() {
    return gulp.src([
        "wwwroot/base.min.js",
        "wwwroot/lib.min.js",
        "wwwroot/base.min.css",
        "wwwroot/lib.min.css",
        "wwwroot/jsBase.min.js"
    ], {
        read: false,
        allowEmpty: true
    })
        .pipe(clean());
}

// tsBase to w3/base.min.js
async function doTsBase() {
    await esbuild.build({
        entryPoints: [`${dirSrc}forBoth.ts`],
        //temp minify to false
        //minify: false,
        minify: true,
        bundle: true,   //重要!! merged to base.min.js
        sourcemap: true,
        treeShaking: false, //true會清空未使用類別
        outfile: "wwwroot/base.min.js",
        format: "iife",
        //format: "esm",
        platform: "browser",
        target: ["es2019"]
    });
}

// jsBase to w3/jsBase.min.js
// 專案參照 api 時提供輕量 javascript library
function doJsBase() {
    return gulp.src(`${dirSrc}jsBase/*.js`)
        .pipe(sourcemaps.init())
        .pipe(concat("jsBase.min.js"))
        .pipe(terser())
        .pipe(sourcemaps.write("."))
        .pipe(gulp.dest("wwwroot"));
}

// tsView to w3/jsView
async function doTsView() {
    const dir = `${dirSrc}tsView`
    //const src = "_src/tsView";
    const files = fs.readdirSync(dir)
        .filter(x => x.endsWith(".ts"));

    for (const file of files) {
        const name = path.basename(file, ".ts");
        await esbuild.build({
            entryPoints: [`${dir}/${file}`],
            //temp minify to false
            //minify: false,
            minify: true,
            bundle: false,  //重要!! (false)single file, 如果true會merge base
            treeShaking: false,
            sourcemap: true,
            outfile: `wwwroot/jsView/${name}.js`,   //檔名不使用min, 因為需要import .js
            //format: "esm",	//重要!!
            format: "iife",
            platform: "browser",
            target: ["es2019"]
        });
    }
}

// ext/*.ts to w3/ext/*.js
async function doTsExt() {
    const dir = `${dirSrc}ext`
    const files = fs.readdirSync(dir)
        .filter(x => x.endsWith(".ts"));

    //組態參考 doTsView
    for (const file of files) {
        const name = path.basename(file, ".ts");
        await esbuild.build({
            entryPoints: [`${dir}/${file}`],
            minify: true,
            bundle: false,  //重要!! (false)single file, 如果true會merge base
            treeShaking: false,
            sourcemap: true,
            outfile: `wwwroot/ext/${name}.js`,   //檔名不使用min, 因為需要import .js
            format: "iife",
            platform: "browser",
            target: ["es2019"]
        });
    }
}

// jsLib to w3/lib.min.js
function doJsLib() {
    //JS 順序很重要, pjax在dayjs上面, 全部使用 UMD 版本
    //terser 會進行壓縮
    const dir = `${dirSrc}jsLib/`;
    return gulp.src([
            `${dir}jquery-3.7.1.min.js`,
            `${dir}bootstrap.bundle-5.2.3.min.js`,
            `${dir}bootstrap-datepicker-1.9.0.min.js`,
            `${dir}datatables-2.3.2.min.js`,
            `${dir}dataTables.bootstrap5-2.3.2.min.js`,
            `${dir}jquery.validate-1.19.3-bruce.js`,
            `${dir}jquery.pjax-2.0.1-bruce.js`,
            `${dir}dayjs-1.11.21.min.js`,
            //`${dir}customParseFormat-1.11.21.js`,
            `${dir}mustache-3.1.0.min.js`,
            `${dir}chart-4.4.1.min.js`,
            `${dir}chartjs-plugin-datalabels-2.1.0.min.js` //顯示label
            //`${dir}svg-3.2.min.js`,
            //`${dir}svg.draggable-3.0.3.min.js`
        ])
        .pipe(sourcemaps.init())
        .pipe(concat("lib.min.js"))
        .pipe(terser())
        .pipe(sourcemaps.write("."))
        .pipe(gulp.dest("wwwroot"));
}

// cssBase to w3/base.min.css
function doCssBase() {
    return gulp.src(`${dirSrc}cssBase/*.css`)
        .pipe(sourcemaps.init())
        .pipe(concat("base.min.css"))
        .pipe(cleanCSS())
        .pipe(sourcemaps.write("."))
        .pipe(gulp.dest("wwwroot"));
}

// cssLib to w3/lib.min.css
function doCssLib() {
    const dir = `${dirSrc}cssLib/`;
    return gulp.src([
        `${dir}bootstrap-5.2.3.css`,
        `${dir}datatables-2.3.2.css`,
        //`${dir}dataTables.dataTables-2.3.2.min.css`,
        //`${dir}dataTables.bootstrap5-2.3.2.min.css`,
        `${dir}bootstrap-datepicker-1.9.css`,
        //`${dir}summernote-bs5.css`,
        `${dir}icomoon.css`
        ])
        .pipe(concat("lib.min.css"))
        .pipe(cleanCSS())
        .pipe(gulp.dest("wwwroot"));
}

// locale to w3/locale/zh-TW.js...(不必壓縮)
function doLang(lang) {
    const dir = `wwwroot/locale`;
    return function () {
        return gulp.src(`${dir}/${lang}/*.js`)
            .pipe(concat(`${lang}.min.js`))
            .pipe(terser())
            .pipe(gulp.dest(dir));
    };
}

// copy locale to w3/locale
function zz_doLocale() {
    return gulp.src(`${dirSrc}locale/**/*`)
        .pipe(gulp.dest("wwwroot/locale"));
}

// icomoon.ttf 會損壞, 改用 package.json
// copy font to w3/font
function zz_doFont() {
    return gulp.src(`${dirSrc}font/**/*`)
        .pipe(gulp.dest("wwwroot/font"));
}

/*
// Watch
function watch() {
    gulp.watch(
        ["_src/tsView/*.ts"],
        doTsView
    );
}
*/

// Build
//傳入 a 表示build all(-a)
const build = isAll ? gulp.series(
        cleanTask,
        doTsBase,
        doJsBase,
        doTsView,
        doTsExt,
        doJsLib,
        doCssBase,
        doCssLib,
        //doLocale,
        doLang('zh-TW'),
        doLang('zh-CN'),
        doLang('en-US'),
        //doFont
    ) : 
    isApi ? gulp.series(
        doJsBase,
        doLang('zh-TW'),
        doLang('zh-CN'),
        doLang('en-US'),
        //doFont
    ) :
    gulp.series(
        doTsView,
    );

// Export
exports.clean = cleanTask;
exports.tsBase = doTsBase;
exports.jsBase = doJsBase;
exports.tsView = doTsView;
exports.cssBase = doCssBase;
//exports.locale = doLocale;
exports.build = build;
exports.watch =
    gulp.series(
        build,
        //watch
    );
exports.default = build;
