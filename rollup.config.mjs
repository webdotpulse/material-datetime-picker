import { copyFile, mkdir } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import terser from '@rollup/plugin-terser';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));
const banner = `/*! ${pkg.name} v${pkg.version} | ${pkg.license} License | ${pkg.homepage} */`;

/**
 * Copy the stylesheet next to the bundles.
 *
 * @returns {import('rollup').Plugin}
 */
function copyCss() {
  return {
    name: 'copy-css',
    async writeBundle() {
      await mkdir('dist', { recursive: true });
      await copyFile('lib/css/material-datetime-picker.css', 'dist/material-datetime-picker.css');
    }
  };
}

/** @type {Partial<import('rollup').OutputOptions>} */
const umd = {
  format: 'umd',
  name: 'MaterialDatetimePicker',
  exports: 'default',
  sourcemap: true,
  banner
};

/** @type {import('rollup').RollupOptions[]} */
export default [
  {
    // ES module for bundlers and <script type="module">
    input: 'lib/js/index.js',
    plugins: [copyCss()],
    output: { file: pkg.module, format: 'es', sourcemap: true, banner }
  },
  {
    // UMD for CommonJS and plain <script> tags (global: MaterialDatetimePicker)
    input: 'lib/js/umd.js',
    output: [
      { ...umd, file: pkg.main },
      { ...umd, file: pkg.unpkg, plugins: [terser()] }
    ]
  }
];
