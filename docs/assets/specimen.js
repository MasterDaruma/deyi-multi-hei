const weights = {300: '300 细体', 400: '400 常规', 500: '500 中等'};
const presets = {
  title: '沿着河岸散步',
  body: '周末早上，可以沿着河岸走到旧街。桥下有几棵榕树，树荫一直延伸到石阶。过了桥，街口的咖啡店刚开门，里面还很安静。',
  mixed: '河岸散步 · A Walk by the River\n春季 2026 / Spring 2026',
};
const sizes = [64, 36, 24, 16];
const rowHeights = [106, 75, 62, 53];
const glyphPageSize = 96;
const byId = id => document.getElementById(id);
const textInput = byId('preview-text');
const testerInputs = [...byId('tester-weights').querySelectorAll('input')];
const presetButtons = [...document.querySelectorAll('[data-preset]')];
const setButtons = [...byId('glyph-sets').querySelectorAll('button')];
const glyphInputs = [...byId('glyph-weights').querySelectorAll('input')];
const tabs = [...document.querySelectorAll('.tabs a')];
const shareStatus = byId('share-status');
const manualShare = byId('manual-share');
const table = byId('scale');
let glyphSets;
let glyphRequest;
let activeSet = 'upper';
let activeGlyph = 'G';
let glyphPage = 0;
let glyphWeight = '400';
let sampleCells = [];

function element(tag, className, value) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (value !== undefined) node.textContent = value;
  return node;
}

function selectedWeights() {
  return testerInputs.filter(input => input.checked).map(input => input.value);
}

function syncWeightLabels(inputs) {
  for (const input of inputs) input.closest('label').classList.toggle('on', input.checked);
}

function updatePreviewText() {
  for (const cell of sampleCells) cell.textContent = textInput.value;
  for (const button of presetButtons) {
    const active = presets[button.dataset.preset] === textInput.value;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  }
  shareStatus.hidden = true;
  manualShare.hidden = true;
}

function renderScale() {
  const selected = selectedWeights();
  for (const input of testerInputs) input.disabled = selected.length === 1 && input.checked;
  syncWeightLabels(testerInputs);
  byId('weight-count').textContent = '已选 ' + selected.length + ' 项字重';
  table.style.setProperty('--table-min', selected.length > 1 ? (64 + 240 * selected.length) + 'px' : '0px');

  const columns = element('colgroup');
  for (let i = 0; i <= selected.length; i += 1) columns.append(element('col'));
  const header = element('thead');
  const heading = element('tr', 'scalehead');
  const sizeHeading = element('th', '', '字号');
  sizeHeading.scope = 'col';
  heading.append(sizeHeading);
  for (const weight of selected) {
    const cell = element('th');
    cell.scope = 'col';
    cell.append(element('b', weight === '500' ? 'accent' : '', weights[weight]));
    heading.append(cell);
  }
  header.append(heading);
  const body = element('tbody');
  sampleCells = [];
  sizes.forEach((size, index) => {
    const row = element('tr', 'sample-row');
    row.style.height = rowHeights[index] + 'px';
    const label = element('th', 'size', size + ' px');
    label.scope = 'row';
    row.append(label);
    for (const weight of selected) {
      const cell = element('td', 'sample');
      cell.style.fontSize = size + 'px';
      cell.style.fontWeight = weight;
      row.append(cell);
      sampleCells.push(cell);
    }
    body.append(row);
  });
  table.replaceChildren(columns, header, body);
  updatePreviewText();
}

function readSharedPreview() {
  const params = new URLSearchParams(location.search);
  if (params.has('text')) textInput.value = params.get('text');
  const selected = (params.get('weights') ?? '').split(',').filter(weight => Object.hasOwn(weights, weight));
  if (selected.length) for (const input of testerInputs) input.checked = selected.includes(input.value);
}

async function copyPreview() {
  const url = new URL(location.href);
  url.hash = 'tester';
  url.searchParams.set('text', textInput.value);
  url.searchParams.set('weights', selectedWeights().join(','));
  try {
    await navigator.clipboard.writeText(url.href);
    shareStatus.textContent = '已复制预览链接';
  } catch {
    const field = byId('share-url');
    field.value = url.href;
    manualShare.hidden = false;
    field.select();
    shareStatus.textContent = '请复制选中的链接';
  }
  shareStatus.hidden = false;
}

function formatCode(character) {
  return 'U+' + character.codePointAt(0).toString(16).toUpperCase().padStart(4, '0');
}

function selectGlyph(character) {
  activeGlyph = character;
  byId('glyph-character').textContent = character;
  byId('glyph-code').textContent = formatCode(character);
  byId('glyph-weight-label').textContent = weights[glyphWeight];
  for (const button of byId('glyph-grid').querySelectorAll('button')) {
    const selected = button.dataset.glyph === character;
    button.classList.toggle('active', selected);
    button.setAttribute('aria-pressed', String(selected));
  }
}

function renderGlyphs() {
  if (!glyphSets) return;
  const characters = Array.from(glyphSets[activeSet]);
  const title = setButtons.find(button => button.dataset.set === activeSet);
  byId('glyph-title').textContent = title.textContent;
  byId('glyph-count').textContent = characters.length + ' 个字形';
  const totalPages = Math.ceil(characters.length / glyphPageSize);
  const start = glyphPage * glyphPageSize;
  const page = characters.slice(start, start + glyphPageSize);
  const grid = byId('glyph-grid');
  grid.style.fontWeight = glyphWeight;
  byId('glyph-character').style.fontWeight = glyphWeight;
  const cells = page.map(character => {
    const cell = element('button', 'glyph', character);
    cell.type = 'button';
    cell.dataset.glyph = character;
    cell.setAttribute('aria-label', character + ' ' + formatCode(character));
    return cell;
  });
  const padding = (8 - cells.length % 8) % 8;
  for (let i = 0; i < padding; i += 1) cells.push(element('span', 'glyph empty'));
  grid.replaceChildren(...cells);
  byId('glyph-pages').hidden = totalPages <= 1;
  byId('page-count').textContent = (glyphPage + 1) + ' / ' + totalPages;
  byId('prev').disabled = glyphPage === 0;
  byId('next').disabled = glyphPage + 1 >= totalPages;
  selectGlyph(page.includes(activeGlyph) ? activeGlyph : page[0]);
  byId('glyph-detail').hidden = false;
}

async function loadGlyphs() {
  if (glyphSets) return;
  byId('glyph-error').hidden = true;
  try {
    glyphRequest ??= fetch(new URL('glyphs.json', import.meta.url)).then(response => {
      if (!response.ok) throw new Error('Glyph data unavailable');
      return response.json();
    });
    glyphSets = await glyphRequest;
    renderGlyphs();
  } catch {
    glyphRequest = undefined;
    byId('glyph-error').hidden = false;
  }
}

function showTab() {
  const glyphs = location.hash === '#glyphs';
  byId('tester').hidden = glyphs;
  byId('glyphs').hidden = !glyphs;
  for (const tab of tabs) {
    const active = (tab.hash === '#glyphs') === glyphs;
    tab.classList.toggle('active', active);
    if (active) tab.setAttribute('aria-current', 'page');
    else tab.removeAttribute('aria-current');
  }
  if (glyphs) loadGlyphs();
}

for (const link of [...tabs, document.querySelector('.brand')]) {
  link.addEventListener('click', event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    showTab();
  });
}
window.addEventListener('hashchange', showTab);
window.addEventListener('popstate', showTab);
for (const button of presetButtons) {
  button.addEventListener('click', () => {
    textInput.value = presets[button.dataset.preset];
    updatePreviewText();
  });
}
textInput.addEventListener('input', updatePreviewText);
for (const input of testerInputs) input.addEventListener('change', renderScale);
byId('share').addEventListener('click', copyPreview);
for (const button of setButtons) {
  button.addEventListener('click', () => {
    activeSet = button.dataset.set;
    glyphPage = 0;
    activeGlyph = '';
    for (const option of setButtons) {
      const active = option === button;
      option.classList.toggle('on', active);
      option.setAttribute('aria-pressed', String(active));
    }
    renderGlyphs();
  });
}
for (const input of glyphInputs) {
  input.addEventListener('change', () => {
    glyphWeight = input.value;
    syncWeightLabels(glyphInputs);
    renderGlyphs();
  });
}
byId('glyph-grid').addEventListener('click', event => {
  const button = event.target.closest('[data-glyph]');
  if (button) selectGlyph(button.dataset.glyph);
});
for (const [id, offset] of [['prev', -1], ['next', 1]]) {
  byId(id).addEventListener('click', () => {
    glyphPage += offset;
    renderGlyphs();
    const button = byId(id);
    if (button.disabled) byId(offset === 1 ? 'prev' : 'next').focus();
  });
}

readSharedPreview();
renderScale();
byId('glyph-detail').hidden = true;
for (const button of setButtons) button.setAttribute('aria-pressed', String(button.dataset.set === activeSet));
showTab();
Promise.all(Object.keys(weights).map(weight => document.fonts.load(weight + ' 24px Deyi', '得意多重黑')))
  .then(fonts => { byId('font-error').hidden = fonts.every(matches => matches.length > 0); })
  .catch(() => { byId('font-error').hidden = false; });
