'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const asset = fs.readFileSync(path.join(__dirname, '../assets/js/frontend.js'), 'utf8');

function runMenu(width) {
    const window = { width };
    const document = {};
    const headings = ['Starters', 'Salads', 'Pasta', 'Handhelds', 'Mains'];
    // Both HTML-origin and structured menus expose the same public section wrappers.
    const menus = ['html', 'structured'].map(kind => ({
        kind,
        sections: headings.map(text => ({ heading: { text }, hidden: false })),
    }));
    const resize = [];
    function collection(values = []) {
        return {
            length: values.length,
            ready(fn) { fn($); },
            each(fn) { values.forEach((x, i) => fn.call(x, i)); return this; },
            find(selector) {
                if (selector === '.menu-section') return collection(values.flatMap(x => x.sections || []));
                if (selector === 'h2') return collection(values.map(x => x.heading).filter(Boolean));
                return collection();
            },
            text() { return values[0]?.text || ''; },
            attr(name, value) {
                if (value === undefined) return values[0]?.[name];
                values.forEach(x => { x[name] = value; });
                return this;
            },
            on(event, callback) {
                if (values[0] === window && event === 'resize') resize.push(callback);
                return this;
            },
            prepend() { return this; },
            append() { return this; },
            hover() { return this; },
            width() { return window.width; },
            slice(from) { return collection(values.slice(from)); },
            hide() { values.forEach(x => { x.hidden = true; }); return this; },
            remove() { return this; },
        };
    }
    function $(value) {
        if (value === '.menumatic-menu') return collection(menus);
        if (typeof value === 'string') return collection();
        return collection([value]);
    }
    vm.runInNewContext(asset, { jQuery: $, document, window });
    function visible() {
        return menus.map(m => m.sections.filter(s => !s.hidden).map(s => s.heading.text));
    }
    function setWidth(w) {
        window.width = w;
        resize.forEach(fn => fn());
    }
    return { visible, setWidth, headings };
}

for (const width of [320, 390, 1280]) {
    test(`both menu renders keep all five sections visible at ${width}px`, () => {
        const m = runMenu(width);
        assert.deepEqual(m.visible(), [m.headings, m.headings]);
    });
}

test('shrinking and widening do not hide menu sections', () => {
    const m = runMenu(1280);
    for (const width of [390, 320, 1280]) {
        m.setWidth(width);
        assert.deepEqual(m.visible(), [m.headings, m.headings]);
    }
});
