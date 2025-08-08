/* Imports (CommonJS) */
const gulp = require('gulp');
const { series, parallel, src, dest } = gulp;
const plumber = require('gulp-plumber');
const concat = require('gulp-concat');
const htmlmin = require('gulp-htmlmin');
const cleancss = require('gulp-clean-css');
const terser = require('gulp-terser');
const gzip = require('gulp-gzip');
const { deleteAsync } = require('del');
const markdown = require('gulp-markdown-github-style');
const rename = require('gulp-rename');
const using = require('gulp-using');
// Note: gulp-imagemin is ESM; dynamically import it inside the task
const purgecss = require('gulp-purgecss');

/* HTML Task */
gulp.task('html', function () {
  return gulp
    .src(['html/*.html'])
    .pipe(using())
    .pipe(plumber())
    .pipe(
      htmlmin({
        collapseWhitespace: true,
        removeComments: true,
        minifyCSS: true,
        minifyJS: true,
      })
    )
    .pipe(gzip())
    .pipe(gulp.dest('data/www'));
});

/* CSS Task */
gulp.task('css-core', function () {
  return gulp
    .src(['html/css/bootstrap.css', 'html/css/style.css'])
    .pipe(plumber())
    .pipe(using())
    .pipe(
      purgecss({
        content: ['html/**/*.html', 'html/js/**/*.js'],
        safelist: {
          standard: [
            /^(?:(?:col|row|container)(?:-.+)*)$/,
            /^(?:navbar|navbar-.*|icon-bar|collapse|in|active)$/,
            /^(?:btn|btn-.*|hidden|show)$/,
            /^(?:form|form-.*|control-label|form-control|help-block)$/,
            /^(?:alert|alert-.*)$/,
            /^(?:modal|modal-.*|fade)$/,
            /^(?:progress|progress-.*)$/,
            /^(?:table|table-.*)$/,
            /^(?:dropdown|open)$/,
            /^(?:pull-.*)$/,
          ],
        },
      })
    )
    .pipe(cleancss())
    .pipe(gzip())
    .pipe(gulp.dest('data/www/css'));
});

gulp.task('css-dropzone', function () {
  return gulp
    .src(['html/css/dropzone.css'])
    .pipe(plumber())
    .pipe(using())
    .pipe(cleancss())
    .pipe(gzip())
    .pipe(gulp.dest('data/www/css'));
});

gulp.task('css', gulp.parallel('css-core', 'css-dropzone'));

/* JS Task */
gulp.task('js', function () {
  return gulp
    .src(['html/js/*.js', '!html/js/jqColorPicker.js']) // exclude unused
    .pipe(plumber())
    .pipe(using())
    .pipe(
      terser({
        compress: {
          passes: 5,
          dead_code: true,
        },
        mangle: {
          toplevel: false,
          keep_fnames: false,
          keep_classnames: false,
        },
        output: {
          comments: false,
        },
      })
    )
    .pipe(gzip())
    .pipe(using())
    .pipe(gulp.dest('data/www/js'));
});

/* json Task */
gulp.task('json', function () {
  return gulp
    .src('html/*.json')
    .pipe(using())
    .pipe(plumber())
    .pipe(gulp.dest('data'));
});

/* Image Task */
gulp.task('image', async function () {
  const mod = await import('gulp-imagemin');
  const imagemin = mod.default;
  const { gifsicle, mozjpeg, optipng, svgo } = mod;
  return gulp
    .src(['html/**/*.{png,ico,svg,jpg,jpeg,gif}'])
    .pipe(using())
    .pipe(plumber())
    .pipe(
      imagemin([
        gifsicle({ interlaced: true }),
        mozjpeg({ quality: 78, progressive: true }),
        optipng({ optimizationLevel: 5 }),
        svgo({
          plugins: [
            { name: 'removeViewBox', active: false },
            { name: 'cleanupIDs', active: true },
          ],
        }),
      ])
    )
    .pipe(gulp.dest('data/www'));
});

/* Clean Task */
gulp.task('clean', function () {
  return deleteAsync(['data/www/*']);
});

/* Markdown to HTML Task */
gulp.task('md', function (done) {
  gulp
    .src('README.md')
    .pipe(plumber())
    .pipe(rename('ESPixelStick.html'))
    .pipe(markdown())
    .pipe(gulp.dest('dist'));
  gulp
    .src('Changelog.md')
    .pipe(plumber())
    .pipe(rename('Changelog.html'))
    .pipe(markdown())
    .pipe(gulp.dest('dist'));
  gulp
    .src('dist/README.md')
    .pipe(plumber())
    .pipe(rename('README.html'))
    .pipe(markdown())
    .pipe(gulp.dest('dist'));
  done();
});

/* CI specific stuff */
gulp.task('ci', function (done) {
  gulp
    .src(['.ci/warning.md', 'dist/README.md'])
    .pipe(plumber())
    .pipe(concat('README.html'))
    .pipe(markdown())
    .pipe(gulp.dest('dist'));
  done();
});

/* Watch Task */
gulp.task('watch', function () {
  gulp.watch('html/*.html', gulp.series('html'));
  gulp.watch('html/**/*.css', gulp.series('css'));
  gulp.watch('html/**/*.min.js', gulp.series('minjs'));
  gulp.watch('html/**/*.js', gulp.series('js'));
});

/* Default Task */
gulp.task('default', gulp.series(['clean', 'html', 'css', 'js', 'image', 'json']));