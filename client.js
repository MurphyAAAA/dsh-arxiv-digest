/**
 * Client 半：左栏 arXiv 图标 + 主面板页面。
 * 抓取 = 按所选方向拉取并暂存；导出 = 写进笔记目录。
 */
window.__ModuleLoader__.load({
  id: 'dsh-arxiv-digest',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useState, useEffect, useCallback } = React;

    const API = '/arxiv-digest/api';

    const WINDOW_OPTIONS = [
      { value: 'today', label: '今天 00:00 起' },
      { value: 'lastBatch', label: '上一批公告以来' },
      { value: 'last24h', label: '最近 24 小时' },
      { value: 'h48', label: '最近 48 小时' },
      { value: 'd7', label: '最近 7 天' },
    ];
    const SORT_OPTIONS = [
      { value: 'relevance', label: '按相关度' },
      { value: 'newest', label: '按时间最新' },
      { value: 'balanced', label: '相关度 × 新鲜度' },
    ];

    function windowValue(config) {
      const window = config?.window ?? { mode: 'today' };
      if (window.mode === 'hours') return `h${Number(window.hours) || 24}`;
      if (window.mode === 'days') return `d${Number(window.days) || 3}`;
      if (window.mode === 'lastBatch') return 'lastBatch';
      return window.mode === 'last24h' ? 'last24h' : 'today';
    }

    function windowFromValue(value) {
      if (value === 'lastBatch') return { mode: 'lastBatch' };
      if (value === 'last24h') return { mode: 'last24h' };
      if (value.startsWith('h')) return { mode: 'hours', hours: Number(value.slice(1)) || 24 };
      if (value.startsWith('d')) return { mode: 'days', days: Number(value.slice(1)) || 3 };
      return { mode: 'today' };
    }

    function windowLabel(value) {
      if (value === 'today') return '今天 00:00 起';
      if (value === 'lastBatch') return '上一批公告以来';
      if (value === 'last24h') return '最近 24 小时';
      if (value.startsWith('h')) return `最近 ${value.slice(1)} 小时`;
      if (value.startsWith('d')) return `最近 ${value.slice(1)} 天`;
      return value;
    }

    function windowOptions(config) {
      const options = WINDOW_OPTIONS.slice();
      const current = windowValue(config);
      if (!options.some((option) => option.value === current)) {
        options.push({ value: current, label: windowLabel(current) });
      }
      return options;
    }

    async function apiFetch(path, init) {
      const response = await fetch(API + path, {
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        ...init,
      });
      const text = await response.text();
      let payload = null;
      try {
        payload = text ? JSON.parse(text) : null;
      } catch {
        throw new Error(`接口返回了非 JSON 内容（HTTP ${response.status}）`);
      }
      if (!response.ok || payload?.ok === false) {
        throw new Error(payload?.error?.message || `请求失败（HTTP ${response.status}）`);
      }
      return payload;
    }

    const CSS = `
      .axd-page { display: flex; flex-direction: column; height: 100%; min-height: 0;
        background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); }
      .axd-head { display: flex; align-items: center; gap: 10px; padding: 18px 24px 12px;
        border-bottom: 1px solid var(--dsw-alias-border-l1); flex-wrap: wrap; }
      .axd-title { font-size: 17px; font-weight: 600; margin: 0 6px 0 0; }
      .axd-sub { color: var(--dsw-alias-label-secondary); font-size: 12px; }
      .axd-spacer { flex: 1 1 auto; }
      .axd-btn { border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1);
        color: var(--dsw-alias-label-primary); border-radius: 8px; padding: 6px 12px; font-size: 13px;
        cursor: pointer; line-height: 1.4; white-space: nowrap; }
      .axd-btn:not(.axd-btn-primary):hover:not(:disabled) { background: var(--dsw-alias-bg-layer-2); }
      .axd-btn:disabled { opacity: .5; cursor: default; }
      .axd-btn-primary { background: var(--dsw-alias-label-primary);
        border-color: var(--dsw-alias-label-primary); color: var(--dsw-alias-bg-base); font-weight: 600; }
      .axd-btn-primary:hover:not(:disabled) { background: var(--dsw-alias-label-primary);
        border-color: var(--dsw-alias-label-primary); color: var(--dsw-alias-bg-base); opacity: .85; }
      .axd-query { margin: 12px 24px 0; border: 1px solid var(--dsw-alias-border-l1); border-radius: 8px;
        padding: 8px 12px; font-size: 12px; color: var(--dsw-alias-label-secondary);
        background: var(--dsw-alias-bg-layer-1); }
      .axd-query summary { cursor: pointer; color: var(--dsw-alias-label-primary); }
      .axd-query-body { margin-top: 8px; display: flex; flex-direction: column; gap: 4px; }
      .axd-query-code { font-family: ui-monospace, monospace; font-size: 11px; word-break: break-all;
        color: var(--dsw-alias-label-secondary); }
      .axd-btn[data-active='true'] { background: var(--dsw-alias-bg-layer-2);
        border-color: var(--dsw-alias-border-l2); }
      .axd-select { border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1);
        color: var(--dsw-alias-label-primary); border-radius: 8px; padding: 6px 8px; font-size: 13px; }
      .axd-meta { padding: 10px 24px 0; color: var(--dsw-alias-label-secondary); font-size: 12px;
        display: flex; gap: 12px; flex-wrap: wrap; align-items: center; }
      .axd-banner { margin: 10px 24px 0; padding: 10px 14px; border-radius: 8px; font-size: 13px;
        display: flex; gap: 12px; align-items: center; flex-wrap: wrap;
        border: 1px solid var(--dsw-alias-state-warn-primary); color: var(--dsw-alias-label-primary);
        background: var(--dsw-alias-bg-layer-1); }
      .axd-banner-ok { border-color: var(--dsw-alias-state-success-primary); }
      .axd-scroll { flex: 1 1 auto; overflow: auto; padding: 12px 24px 32px; min-height: 0; }
      .axd-card { border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px; padding: 14px 16px;
        margin-bottom: 12px; background: var(--dsw-alias-bg-layer-1); }
      .axd-card h3 { margin: 0 0 6px; font-size: 14px; line-height: 1.45; font-weight: 600; }
      .axd-card h3 a { color: var(--dsw-alias-label-primary); text-decoration: none; }
      .axd-card h3 a:hover { color: var(--dsw-alias-brand-primary); }
      .axd-line { font-size: 12px; color: var(--dsw-alias-label-secondary); margin: 3px 0; }
      .axd-usum { font-size: 13px; line-height: 1.6; margin: 8px 0 0; color: var(--dsw-alias-label-primary); }
      .axd-more { background: none; border: none; color: var(--dsw-alias-brand-primary); cursor: pointer;
        font-size: 12px; padding: 0; margin-top: 4px; }
      .axd-links { display: flex; gap: 14px; margin-top: 8px; font-size: 12px; }
      .axd-links a { color: var(--dsw-alias-brand-primary); text-decoration: none; }
      .axd-empty { padding: 40px 8px; text-align: center; color: var(--dsw-alias-label-secondary); font-size: 13px;
        line-height: 1.9; }
      .axd-error { margin: 12px 24px 0; padding: 10px 14px; border-radius: 8px; font-size: 13px;
        border: 1px solid var(--dsw-alias-state-error-primary); color: var(--dsw-alias-state-error-primary); }
      .axd-tag { display: inline-block; font-size: 11px; padding: 1px 7px; border-radius: 999px;
        background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); margin-right: 6px; }
      .axd-settings { flex: 1 1 auto; overflow: auto; padding: 16px 24px 32px; min-height: 0; }
      .axd-group { border: 1px solid var(--dsw-alias-border-l1); border-radius: 8px; margin-bottom: 8px; }
      .axd-group-head { padding: 9px 12px; font-size: 13px; font-weight: 600; cursor: pointer;
        display: flex; gap: 8px; justify-content: space-between; background: var(--dsw-alias-bg-layer-1);
        border-radius: 8px; }
      .axd-area { margin: 10px 0 4px; font-size: 12px; color: var(--dsw-alias-label-secondary); }
      .axd-group-body { padding: 4px 12px 12px; }
      .axd-check { display: flex; gap: 8px; align-items: flex-start; font-size: 13px; padding: 4px 0; cursor: pointer; }
      .axd-check input { margin-top: 2px; }
      .axd-check-b { display: flex; flex-direction: column; gap: 1px; }
      .axd-intro { color: var(--dsw-alias-label-secondary); font-size: 11px; }
      .axd-row { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
      .axd-field { margin: 14px 0; }
      .axd-label { display: block; font-size: 12px; color: var(--dsw-alias-label-secondary); margin-bottom: 5px; }
      .axd-input { width: 100px; box-sizing: border-box; border: 1px solid var(--dsw-alias-border-l2);
        background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); border-radius: 8px;
        padding: 6px 9px; font-size: 13px; }
      .axd-foot { display: flex; gap: 8px; justify-content: flex-end; margin-top: 18px; }
      .axd-selected { margin: 0 0 12px; font-size: 12px; color: var(--dsw-alias-label-secondary); }
      .axd-split { display: grid; grid-template-columns: minmax(260px, 340px) 1fr; gap: 18px; align-items: start; }
      .axd-split .axd-tree { max-height: 460px; overflow: auto; }
      .axd-zh { font-size: 13px; line-height: 1.7; margin-top: 8px; padding: 8px 10px;
        border-left: 2px solid var(--dsw-alias-border-l2); color: var(--dsw-alias-label-primary);
        background: var(--dsw-alias-bg-layer-2); border-radius: 0 6px 6px 0; }
      .axd-toolbar { display: flex; align-items: center; gap: 8px; padding: 10px 24px 0; flex-wrap: wrap; }
      .axd-card-head { display: flex; gap: 10px; align-items: flex-start; }
      .axd-card-head h3 { margin: 0; }
      .axd-card-head input { margin-top: 3px; }
      .axd-btn-sm { padding: 4px 10px; font-size: 12px; }
      .axd-search { width: 100%; box-sizing: border-box; border: 1px solid var(--dsw-alias-border-l2);
        background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); border-radius: 8px;
        padding: 7px 10px; font-size: 13px; margin-bottom: 12px; }
      .axd-tree { border: 1px solid var(--dsw-alias-border-l1); border-radius: 8px; overflow: hidden; }
      .axd-row-d { display: flex; align-items: center; gap: 8px; padding: 9px 12px; cursor: pointer;
        background: var(--dsw-alias-bg-layer-1); border-top: 1px solid var(--dsw-alias-border-l1);
        font-size: 13px; font-weight: 600; }
      .axd-row-a { display: flex; align-items: center; gap: 8px; padding: 7px 12px 7px 30px; cursor: pointer;
        font-size: 12px; color: var(--dsw-alias-label-secondary);
        border-top: 1px solid var(--dsw-alias-border-l1); }
      .axd-row-a:hover, .axd-row-d:hover { background: var(--dsw-alias-bg-layer-2); }
      .axd-row-g { display: flex; align-items: center; gap: 8px; padding: 6px 12px 6px 46px; cursor: pointer;
        font-size: 12px; color: var(--dsw-alias-label-secondary); border-top: 1px solid var(--dsw-alias-border-l1); }
      .axd-row-g:hover { background: var(--dsw-alias-bg-layer-2); }
      .axd-progress { margin: 10px 24px 0; display: flex; align-items: center; gap: 10px; font-size: 12px;
        color: var(--dsw-alias-label-secondary); }
      .axd-bar { flex: 1 1 auto; height: 4px; border-radius: 999px; overflow: hidden;
        background: var(--dsw-alias-bg-layer-2); }
      .axd-bar > i { display: block; height: 100%; width: 40%; background: var(--dsw-alias-label-primary);
        border-radius: 999px; animation: axd-slide 1.1s ease-in-out infinite; }
      @keyframes axd-slide { 0% { transform: translateX(-100%); } 100% { transform: translateX(250%); } }
      .axd-caret { width: 10px; display: inline-block; text-align: center; color: var(--dsw-alias-label-secondary); }
      .axd-grow { flex: 1 1 auto; }
      .axd-count { font-size: 11px; color: var(--dsw-alias-label-secondary); }
      .axd-facet { display: flex; gap: 8px; align-items: flex-start; padding: 6px 12px 6px 44px;
        font-size: 13px; cursor: pointer; }
      .axd-facet:hover { background: var(--dsw-alias-bg-layer-2); }
      .axd-kw { font-size: 11px; color: var(--dsw-alias-label-secondary); margin-top: 2px; line-height: 1.5; }
    `;

    function Icon({ size = 20, active = false }) {
      return h(
        'svg',
        {
          viewBox: '0 0 24 24',
          width: size,
          height: size,
          'aria-hidden': true,
          style: { display: 'block' },
          fill: 'none',
          stroke: active ? 'var(--dsw-alias-brand-primary)' : 'currentColor',
          strokeWidth: 1.7,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        },
        h('rect', { x: 3.5, y: 4.5, width: 17, height: 15, rx: 2.5 }),
        h('path', { d: 'M3.5 9.5h17' }),
        h('path', { d: 'M8 13.5h5' }),
        h('path', { d: 'M8 16.5h8' }),
      );
    }

    function formatLocal(iso) {
      if (!iso) return '—';
      const date = new Date(iso);
      if (Number.isNaN(date.getTime())) return iso;
      const shifted = new Date(date.getTime() + 8 * 3600 * 1000);
      const pad = (value) => String(value).padStart(2, '0');
      return `${shifted.getUTCFullYear()}-${pad(shifted.getUTCMonth() + 1)}-${pad(
        shifted.getUTCDate(),
      )} ${pad(shifted.getUTCHours())}:${pad(shifted.getUTCMinutes())}`;
    }

    function PaperCard({ paper, checked, onToggle }) {
      const [expanded, setExpanded] = useState(false);
      const long = paper.summary.length > 220;
      const summary = expanded || !long ? paper.summary : `${paper.summary.slice(0, 220)}…`;
      const authors =
        paper.authors.length > 4
          ? `${paper.authors.slice(0, 4).join('、')} 等 ${paper.authors.length} 人`
          : paper.authors.join('、');
      const facets = (paper.facets ?? []).map((facet) => `${facet.name} ${facet.score}`).join(' · ');
      const [translated, setTranslated] = useState('');
      const [translating, setTranslating] = useState(false);
      const [translateError, setTranslateError] = useState('');
      const runTranslate = async () => {
        if (translated || translating) return;
        setTranslating(true);
        setTranslateError('');
        try {
          const payload = await apiFetch('/translate', {
            method: 'POST',
            body: JSON.stringify({ text: paper.summary }),
          });
          setTranslated(payload?.text ?? '');
        } catch (error) {
          setTranslateError(error.message);
        } finally {
          setTranslating(false);
        }
      };
      return h(
        'article',
        { className: 'axd-card' },
        h(
          'div',
          { className: 'axd-card-head' },
          h('input', { type: 'checkbox', checked, onChange: onToggle, 'aria-label': '选择这篇' }),
          h('h3', null, h('a', { href: paper.absUrl, target: '_blank', rel: 'noreferrer' }, paper.title)),
        ),
        h(
          'div',
          { className: 'axd-line' },
          h('span', { className: 'axd-tag' }, paper.primary || paper.categories[0] || '—'),
          (paper.score > 0 ? `得分 ${paper.score}` : '按分类命中') + ` · ${paper.published.slice(0, 10)}`,
          authors ? ` · ${authors}` : '',
        ),
        facets ? h('div', { className: 'axd-line' }, `命中：${facets}`) : null,
        h('p', { className: 'axd-usum' }, summary),
        long
          ? h(
              'button',
              { className: 'axd-more', onClick: () => setExpanded((value) => !value), type: 'button' },
              expanded ? '收起' : '展开摘要',
            )
          : null,
        h(
          'div',
          { className: 'axd-usum-translate' },
          translated
            ? h('div', { className: 'axd-zh' }, translated)
            : h(
                'div',
                { className: 'axd-row' },
                h(
                  'button',
                  { className: 'axd-more', type: 'button', onClick: runTranslate, disabled: translating },
                  translating ? '翻译中…' : '译成中文',
                ),
                translateError ? h('span', { className: 'axd-kw' }, translateError) : null,
              ),
        ),
        h(
          'div',
          { className: 'axd-links' },
          h('a', { href: paper.absUrl, target: '_blank', rel: 'noreferrer' }, 'abs'),
          h('a', { href: paper.pdfUrl, target: '_blank', rel: 'noreferrer' }, 'pdf'),
          paper.hasCode ? h('span', { className: 'axd-tag' }, '有代码') : null,
        ),
      );
    }

    function Settings({ data, onClose, onSaved }) {
      const [draft, setDraft] = useState(() => JSON.parse(JSON.stringify(data.config)));
      const [baseline, setBaseline] = useState(() => JSON.stringify(data.config));
      const [openGroups, setOpenGroups] = useState(() => new Set(['cs']));
      const [termQuery, setTermQuery] = useState('');
      const [customTerm, setCustomTerm] = useState('');
      const [openTerms, setOpenTerms] = useState(() => new Set());
      const toggleTermOpen = (id) =>
        setOpenTerms((current) => {
          const next = new Set(current);
          if (next.has(id)) next.delete(id);
          else next.add(id);
          return next;
        });
      const [status, setStatus] = useState('');
      const [saving, setSaving] = useState(false);

      const dirty = JSON.stringify(draft) !== baseline;
      const scope = new Set(draft.scope?.categories ?? []);
      const terms = draft.terms ?? [];
      const termSet = new Set(terms);

      const allTerms = [];
      const seenTerm = new Set();
      for (const group of data.termGroups ?? []) {
        for (const term of group.terms ?? []) {
          const key = term.toLowerCase();
          if (seenTerm.has(key)) continue;
          seenTerm.add(key);
          allTerms.push({ term, group: group.group, topic: group.name });
        }
      }
      const q = termQuery.trim().toLowerCase();
      const visibleTerms = q
        ? allTerms.filter((item) => item.term.toLowerCase().includes(q) || item.group.toLowerCase().includes(q))
        : allTerms;

      const toggleCategory = (id) => {
        setDraft((current) => {
          const list = current.scope?.categories ?? [];
          const next = list.includes(id) ? list.filter((item) => item !== id) : [...list, id];
          return { ...current, scope: { categories: next } };
        });
      };

      const toggleTerm = (term) => {
        setDraft((current) => {
          const list = current.terms ?? [];
          const next = list.includes(term) ? list.filter((item) => item !== term) : [...list, term];
          return { ...current, terms: next };
        });
      };

      const addCustom = () => {
        const term = customTerm.trim();
        if (!term) return;
        setDraft((current) =>
          (current.terms ?? []).includes(term)
            ? current
            : { ...current, terms: [...(current.terms ?? []), term] },
        );
        setCustomTerm('');
      };

      const save = async () => {
        setSaving(true);
        setStatus('');
        try {
          const response = await apiFetch('/config', { method: 'POST', body: JSON.stringify({ config: draft }) });
          const saved = response?.config ?? draft;
          setDraft(saved);
          setBaseline(JSON.stringify(saved));
          await onSaved();
          setStatus('已保存');
        } catch (error) {
          setStatus(`保存失败：${error.message}`);
        } finally {
          setSaving(false);
        }
      };

      const toggleOpen = (id) =>
        setOpenGroups((current) => {
          const next = new Set(current);
          if (next.has(id)) next.delete(id);
          else next.add(id);
          return next;
        });

      return h(
        'div',
        { className: 'axd-settings' },
        h(
          'div',
          { className: 'axd-banner', style: { margin: '0 0 14px' } },
          h(
            'span',
            null,
            dirty
              ? '这一页的改动还没保存——点最下面的「保存设置」才生效；返回会丢弃。'
              : '这一页的改动需要点最下面的「保存设置」才生效。',
          ),
        ),
        h(
          'div',
          { className: 'axd-split' },
          h('div', null,
            h('div', { className: 'axd-label' }, `范围（arXiv 官方分类，已选 ${scope.size}）`),
            h(
              'div',
              { className: 'axd-tree' },
              (data.tree ?? []).map((group) => {
                const open = openGroups.has(group.id);
                const count = group.categories.filter((category) => scope.has(category.id)).length;
                return h(
                  'div',
                  { key: group.id },
                  h(
                    'div',
                    { className: 'axd-row-d' },
                    h('span', { className: 'axd-caret', onClick: () => toggleOpen(group.id) }, open ? '▾' : '▸'),
                    h('span', { className: 'axd-grow', onClick: () => toggleOpen(group.id) }, group.name),
                    h(
                      'span',
                      { className: 'axd-count', onClick: () => toggleOpen(group.id) },
                      `${group.categories.length} 个分类 · 已选 ${count}`,
                    ),
                  ),
                  open
                    ? h(
                        'div',
                        { className: 'axd-group-body' },
                        group.categories.map((category) =>
                          h(
                            'label',
                            { key: category.id, className: 'axd-check' },
                            h('input', {
                              type: 'checkbox',
                              checked: scope.has(category.id),
                              onChange: () => toggleCategory(category.id),
                              style: { marginTop: 2 },
                            }),
                            h(
                              'span',
                              { className: 'axd-check-b' },
                              h('span', null, category.id),
                              h('span', { className: 'axd-kw' }, category.name),
                            ),
                          ),
                        ),
                      )
                    : null,
                );
              }),
            ),
          ),
          h('div', null,
            h('div', { className: 'axd-label', style: { marginTop: 18 } }, `检索词（已选 ${terms.length}，勾哪个就搜哪个）`),
            terms.length > 0
              ? h(
                  'div',
                  { className: 'axd-row', style: { marginBottom: 8 } },
                  terms.map((term) =>
                    h(
                      'button',
                      {
                        key: term,
                        className: 'axd-btn axd-btn-sm',
                        type: 'button',
                        onClick: () => toggleTerm(term),
                      },
                      `${term}  ×`,
                    ),
                  ),
                  h(
                    'button',
                    {
                      className: 'axd-btn axd-btn-sm',
                      type: 'button',
                      onClick: () => setDraft((current) => ({ ...current, terms: [] })),
                    },
                    '清空',
                  ),
                )
              : h(
                  'div',
                  { className: 'axd-kw', style: { marginBottom: 8 } },
                  '没选词 = 只按范围浏览该分类当天的全部论文。',
                ),
            h(
              'div',
              { className: 'axd-row', style: { marginBottom: 8 } },
              h(
                'button',
                {
                  className: 'axd-btn',
                  type: 'button',
                  'data-active': String(draft.match === 'or'),
                  onClick: () => setDraft((current) => ({ ...current, match: 'or' })),
                },
                '任一命中（或）',
              ),
              h(
                'button',
                {
                  className: 'axd-btn',
                  type: 'button',
                  'data-active': String(draft.match === 'and'),
                  onClick: () => setDraft((current) => ({ ...current, match: 'and' })),
                },
                '全部命中（且）',
              ),
            ),
            h('input', {
              className: 'axd-search',
              placeholder: '在词表里搜，比如 hate speech、sarcasm、meme',
              value: termQuery,
              onChange: (event) => setTermQuery(event.target.value),
            }),
            (() => {
              try {
              const allAreas = Array.isArray(data.termTree) ? data.termTree : [];
              const scopeSet = new Set(draft.scope?.categories ?? []);
              // 主题库：主题 id 全局唯一，所以同一主题被多个分类共有时会自动合并
              const topicById = new Map();
              for (const area of data.termTree ?? []) {
                for (const topic of area.topics) {
                  const entry = topicById.get(topic.id) ?? {
                    id: topic.id,
                    name: topic.name,
                    terms: new Set(),
                    categories: new Set(),
                  };
                  for (const term of topic.terms) entry.terms.add(term);
                  for (const category of topic.categories ?? []) entry.categories.add(category);
                  topicById.set(topic.id, entry);
                }
              }
              const libraryAll = new Set();
              for (const topic of topicById.values()) {
                for (const term of topic.terms) libraryAll.add(term.toLowerCase());
              }
              const categoryNames = new Map();
              for (const group of data.tree ?? []) {
                for (const category of group.categories) categoryNames.set(category.id, category.name);
              }
              // 词表就是主题本身：主题 → 词。多个分类共有的主题只出现一次。
              const selectedCategories = new Set(draft.scope?.categories ?? []);
              const tree = [...topicById.values()]
                .filter((topic) => [...topic.categories].some((category) => selectedCategories.has(category)))
                .map((topic) => ({
                  id: topic.id,
                  name: `${topic.name}　${[...topic.categories]
                    .filter((category) => selectedCategories.has(category))
                    .join('/')}`,
                  topics: [{ id: `${topic.id}::terms`, name: '', terms: [...topic.terms] }],
                }));
              tree.push({
                id: '__all__',
                name: '全部词表（任何范围都能用）',
                topics: [
                  {
                    id: '__all__::all',
                    name: '全部',
                    terms: [...new Set([...topicById.values()].flatMap((topic) => [...topic.terms]))],
                  },
                ],
              });
              const custom = terms.filter((term) => !libraryAll.has(term.toLowerCase()));
              const noScope = scopeSet.size === 0;
              const termState = (list) => {
                const count = list.filter((term) => termSet.has(term)).length;
                return { count, total: list.length, checked: list.length > 0 && count === list.length, partial: count > 0 && count < list.length };
              };
              const toggleList = (list) => {
                const state = termState(list);
                setDraft((current) => {
                  const currentTerms = current.terms ?? [];
                  if (state.checked) {
                    return { ...current, terms: currentTerms.filter((term) => !list.includes(term)) };
                  }
                  const next = [...currentTerms];
                  for (const term of list) if (!next.includes(term)) next.push(term);
                  return { ...current, terms: next };
                });
              };
              const box = (list) => {
                const state = termState(list);
                return h('input', {
                  type: 'checkbox',
                  checked: state.checked,
                  ref: (el) => {
                    if (el) el.indeterminate = state.partial;
                  },
                  onClick: (event) => event.stopPropagation(),
                  onChange: () => toggleList(list),
                });
              };

              return h(
                'div',
                {
                  key: noScope ? 'no-scope' : (draft.scope?.categories ?? []).join('|'),
                  style: {
                    maxHeight: 320,
                    overflow: 'auto',
                    border: '1px solid var(--dsw-alias-border-l1)',
                    borderRadius: 8,
                    padding: '6px 8px',
                  },
                },
                noScope
                  ? h(
                      'div',
                      { className: 'axd-kw' },
                      '先在左边选至少一个 arXiv 分类，右边才会列出这些分类下可用的检索词。',
                    )
                  : null,
                custom.length > 0
                  ? h(
                      'div',
                      { style: { marginBottom: 6 } },
                      h(
                        'div',
                        { className: 'axd-row-a' },
                        box(custom),
                        h('span', { className: 'axd-grow' }, `我加的词（${custom.length}）`),
                      ),
                      h(
                        'div',
                        { className: 'axd-group-body' },
                        custom.map((term) =>
                          h(
                            'label',
                            { key: term, className: 'axd-check' },
                            h('input', {
                              type: 'checkbox',
                              checked: termSet.has(term),
                              onChange: () => toggleTerm(term),
                              style: { marginTop: 2 },
                            }),
                            h('span', { className: 'axd-check-b' }, h('span', null, term)),
                          ),
                        ),
                      ),
                    )
                  : null,
                !noScope && tree.length === 0
                ? h('div', { className: 'axd-kw' }, '当前范围下没有内置词表，可以直接在下面手输检索词。')
                : null,
              tree.map((area) => {
                  const areaTerms = area.topics.flatMap((topic) => topic.terms);
                  const shownTopics = area.topics
                    .map((topic) => ({
                      ...topic,
                      terms: q ? topic.terms.filter((term) => term.toLowerCase().includes(q)) : topic.terms,
                    }))
                    .filter((topic) => topic.terms.length > 0);
                  if (q && shownTopics.length === 0 && !area.name.toLowerCase().includes(q)) return null;
                  const open = q ? true : openTerms.has(area.id);
                  return h(
                    'div',
                    { key: area.id, style: { marginBottom: 4 } },
                    h(
                      'div',
                      { className: 'axd-row-d', style: { background: 'transparent', borderTop: 'none' } },
                      box(areaTerms),
                      h(
                        'span',
                        {
                          className: 'axd-caret',
                          onClick: () => toggleTermOpen(area.id),
                        },
                        open ? '▾' : '▸',
                      ),
                      h('span', { className: 'axd-grow', onClick: () => toggleTermOpen(area.id) }, area.name),
                      h(
                        'span',
                        { className: 'axd-count', onClick: () => toggleTermOpen(area.id) },
                        `${termState(areaTerms).count}/${areaTerms.length}`,
                      ),
                    ),
                    open
                      ? shownTopics.map((topic) =>
                          topic.name === ''
                            ? h(
                                'div',
                                { key: topic.id, className: 'axd-group-body', style: { paddingLeft: 34 } },
                                topic.terms.map((term) =>
                                  h(
                                    'label',
                                    { key: term, className: 'axd-check' },
                                    h('input', {
                                      type: 'checkbox',
                                      checked: termSet.has(term),
                                      onChange: () => toggleTerm(term),
                                      style: { marginTop: 2 },
                                    }),
                                    h('span', { className: 'axd-check-b' }, h('span', null, term)),
                                  ),
                                ),
                              )
                            : h(
                            'div',
                            { key: topic.id, style: { paddingLeft: 14 } },
                            h(
                              'div',
                              { className: 'axd-row-a' },
                              box(topic.terms),
                              h(
                                'span',
                                {
                                  className: 'axd-caret',
                                  onClick: () => toggleTermOpen(topic.id),
                                },
                                (q ? true : openTerms.has(topic.id)) ? '▾' : '▸',
                              ),
                              h(
                                'span',
                                { className: 'axd-grow', onClick: () => toggleTermOpen(topic.id) },
                                topic.name,
                              ),
                              h(
                                'span',
                                { className: 'axd-count', onClick: () => toggleTermOpen(topic.id) },
                                `${termState(topic.terms).count}/${topic.terms.length}`,
                              ),
                            ),
                            (q ? true : openTerms.has(topic.id))
                              ? h(
                                  'div',
                                  { className: 'axd-group-body', style: { paddingLeft: 20 } },
                                  topic.terms.map((term) =>
                                    h(
                                      'label',
                                      { key: term, className: 'axd-check' },
                                      h('input', {
                                        type: 'checkbox',
                                        checked: termSet.has(term),
                                        onChange: () => toggleTerm(term),
                                        style: { marginTop: 2 },
                                      }),
                                      h('span', { className: 'axd-check-b' }, h('span', null, term)),
                                    ),
                                  ),
                                )
                              : null,
                          ),
                        )
                      : null,
                  );
                }),
              );
              } catch (error) {
                return h(
                  'div',
                  { className: 'axd-error', style: { margin: '6px 0' } },
                  `词表渲染出错：${error?.message ?? error}`,
                );
              }
            })(),
            h(
              'div',
              { className: 'axd-row', style: { marginTop: 8 } },
              h('input', {
                className: 'axd-input',
                style: { width: 240 },
                placeholder: '词表里没有？自己加一个词',
                value: customTerm,
                onChange: (event) => setCustomTerm(event.target.value),
                onKeyDown: (event) => {
                  if (event.key === 'Enter') addCustom();
                },
              }),
              h('button', { className: 'axd-btn', type: 'button', onClick: addCustom }, '加入检索词'),
            ),

          ),
        ),
        h('div', { className: 'axd-label', style: { marginTop: 18 } }, '抓取与数量'),
        h(
          'div',
          { className: 'axd-row' },
          h(
            'div',
            null,
            h('label', { className: 'axd-label' }, '时间窗口（下次抓取生效）'),
            h(
              'select',
              {
                className: 'axd-select',
                value: windowValue(draft),
                onChange: (event) =>
                  setDraft((current) => ({ ...current, window: windowFromValue(event.target.value) })),
              },
              windowOptions(draft).map((option) =>
                h('option', { key: option.value, value: option.value }, option.label),
              ),
            ),
          ),
          h(
            'div',
            null,
            h('label', { className: 'axd-label' }, '最多展示（0 = 不限）'),
            h('input', {
              className: 'axd-input',
              type: 'number',
              min: 0,
              value: draft.maxItems,
              onChange: (event) =>
                setDraft((current) => ({ ...current, maxItems: Math.max(0, Number(event.target.value) || 0) })),
            }),
          ),
          h(
            'div',
            null,
            h('label', { className: 'axd-label' }, '每次抓取上限（篇）'),
            h('input', {
              className: 'axd-input',
              type: 'number',
              min: 50,
              max: 2000,
              step: 50,
              value: draft.scanPerRequest,
              onChange: (event) =>
                setDraft((current) => ({
                  ...current,
                  scanPerRequest: Math.max(50, Math.min(2000, Number(event.target.value) || 400)),
                })),
            }),
          ),
          h(
            'div',
            null,
            h('label', { className: 'axd-label' }, '去重回看（天，0 = 不去重）'),
            h('input', {
              className: 'axd-input',
              type: 'number',
              min: 0,
              value: draft.dedupeDays,
              onChange: (event) =>
                setDraft((current) => ({ ...current, dedupeDays: Math.max(0, Number(event.target.value) || 0) })),
            }),
          ),
        ),
        h(
          'div',
          { className: 'axd-kw', style: { marginTop: 8 } },
          '检索式就是你选的东西本身：范围 → cat:xxx，词 → all:"词"。不选词就是浏览该分类。',
        ),
        status ? h('div', { className: 'axd-sub', style: { marginTop: 10 } }, status) : null,
        h(
          'div',
          { className: 'axd-foot' },
          h(
            'button',
            { className: 'axd-btn axd-btn-primary', type: 'button', disabled: saving || !dirty, onClick: save },
            saving ? '保存中…' : dirty ? '保存设置' : '已保存',
          ),
        ),
      );
    }

    function QueryInfo({ data, staged }) {
      const [open, setOpen] = useState(false);
      if (!staged) return null;
      const stats = staged.stats ?? {};
      return h(
        'details',
        { className: 'axd-query', open },
        h(
          'summary',
          { onClick: (event) => { event.preventDefault(); setOpen(!open); } },
          '这次是怎么检索的',
        ),
        h(
          'div',
          { className: 'axd-query-body' },
          h('div', null, `范围：${(staged.categories ?? []).join(', ') || '—'}`),
          h(
            'div',
            null,
            (staged.terms ?? []).length > 0
              ? `检索词（${stats.match === 'and' ? '全部命中' : '任一命中'}）：${(staged.terms ?? []).join('、')}`
              : '检索词：无（浏览范围内全部论文）',
          ),
          h('div', null, `请求数：${stats.queryCount ?? 0}｜抓取 ${stats.scanned ?? 0} 篇`),
          h('div', { className: 'axd-query-code' }, stats.query ?? ''),
        ),
      );
    }

    function Page() {
      const [data, setData] = useState(null);
      const [error, setError] = useState('');
      const [notice, setNotice] = useState('');
      const [booted, setBooted] = useState(false);
      const [exporting, setExporting] = useState(false);
      const [view, setView] = useState('list');
      const [picked, setPicked] = useState(null);
      const [cancelling, setCancelling] = useState(false);

      const load = useCallback(async () => {
        try {
          const next = await apiFetch('/state');
          setData(next);
          if (next.job?.state === 'error') setError(next.job.error || '抓取失败');
          if (next.job?.state === 'running') setError('');
        } catch (cause) {
          setError(cause.message);
        }
      }, []);

      useEffect(() => {
        load().finally(() => setBooted(true));
      }, [load]);

      const running = data?.job?.state === 'running';
      useEffect(() => {
        if (!running) return undefined;
        const timer = setInterval(load, 900);
        return () => clearInterval(timer);
      }, [running, load]);

      const staged = data?.staged ?? null;
      const papers = staged?.papers ?? [];
      const stagedId = staged?.id;
      const allIds = papers.map((paper) => paper.id);
      const [sortChoice, setSortChoice] = useState(null);
      const sortKey = sortChoice ?? data?.config?.sort ?? 'relevance';
      const ageHours = (paper) => Math.max(0, (Date.now() - new Date(paper.published).getTime()) / 3600000);
      const sorted = papers.slice().sort((a, b) => {
        const byDate = new Date(b.published) - new Date(a.published);
        if (sortKey === 'newest') return byDate || b.score - a.score;
        if (sortKey === 'balanced') {
          const ra = a.score * (1 + Math.max(0, 1 - ageHours(a) / 72));
          const rb = b.score * (1 + Math.max(0, 1 - ageHours(b) / 72));
          return rb - ra || byDate;
        }
        return b.score - a.score || byDate;
      });
      const changeSort = (value) => {
        setSortChoice(value);
        const config = { ...(data?.config ?? {}), sort: value };
        setData((current) => (current ? { ...current, config } : current));
        apiFetch('/config', { method: 'POST', body: JSON.stringify({ config }) }).catch(() => {});
      };

      useEffect(() => {
        setPicked(null);
      }, [stagedId]);

      const selected = picked === null ? new Set(allIds) : picked;
      const selectedCount = papers.filter((paper) => selected.has(paper.id)).length;

      const togglePaper = (id) => {
        const next = new Set(selected);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        setPicked(next);
      };

      const refresh = useCallback(async () => {
        setError('');
        setNotice('');
        setPicked(null);
        try {
          setData(await apiFetch('/refresh', { method: 'POST', body: '{}' }));
        } catch (cause) {
          setError(cause.message);
        }
      }, []);

      const cancel = useCallback(async () => {
        setCancelling(true);
        try {
          setData(await apiFetch('/cancel', { method: 'POST', body: '{}' }));
        } catch (cause) {
          setError(cause.message);
        } finally {
          setCancelling(false);
        }
      }, []);

      const exportNow = useCallback(async () => {
        if (selectedCount === 0) return;
        setExporting(true);
        setError('');
        try {
          const ids = papers.filter((paper) => selected.has(paper.id)).map((paper) => paper.id);
          const payload = await apiFetch('/export', {
            method: 'POST',
            body: JSON.stringify({ ids }),
          });
          setData(payload);
          setNotice(
            `已写入 ${payload?.files?.dailyFile ?? '笔记目录'}${payload?.files?.added ? `（新增 ${payload.files.added} 篇）` : ''}`,
          );
        } catch (cause) {
          setError(cause.message);
        } finally {
          setExporting(false);
        }
      }, [papers, selected, selectedCount]);

      const stats = staged?.stats ?? null;
      const today = data?.today ?? null;

      if (view === 'settings' && data) {
        return h(
          'div',
          { className: 'axd-page' },
          h('style', null, CSS),
          h(
            'div',
            { className: 'axd-head' },
            h('h1', { className: 'axd-title' }, '设置'),
            h('div', { className: 'axd-spacer' }),
            h('button', { className: 'axd-btn', type: 'button', onClick: () => setView('list') }, '返回列表'),
          ),
          h(Settings, {
            data,
            onClose: () => setView('list'),
            onSaved: async () => {
              await load();
            },
          }),
        );
      }

      const head = h(
        'div',
        { className: 'axd-head' },
        h('h1', { className: 'axd-title' }, 'arXiv 日报'),
        h(
          'select',
          {
            className: 'axd-select',
            value: sortKey,
            onChange: (event) => changeSort(event.target.value),
            title: '对已抓取的结果立即重新排序',
            style: papers.length > 0 ? undefined : { display: 'none' },
          },
          SORT_OPTIONS.map((option) => h('option', { key: option.value, value: option.value }, option.label)),
        ),
        h('div', { className: 'axd-spacer' }),
        h(
          'button',
          { className: 'axd-btn', type: 'button', onClick: () => setView('settings') },
          '设置',
        ),
        running
          ? h(
              'button',
              { className: 'axd-btn', type: 'button', disabled: cancelling, onClick: cancel },
              cancelling ? '取消中…' : '取消抓取',
            )
          : h(
              'button',
              { className: 'axd-btn axd-btn-primary', type: 'button', disabled: !data, onClick: refresh },
              '抓取',
            ),
      );

      const progress = running
        ? h(
            'div',
            { className: 'axd-progress' },
            h('div', { className: 'axd-bar' }, h('i', null)),
            h('span', null, `${data.job.phase || '处理中'}… ${((data.job.elapsedMs || 0) / 1000).toFixed(1)}s`),
          )
        : null;

      const meta = h(
        'div',
        { className: 'axd-meta' },
        stats
          ? h(
              'span',
              null,
              `${stats.label}｜扫描 ${stats.scanned} 篇 → 展示 ${stats.kept} 篇` +
                (stats.alreadyExported ? `（另有 ${stats.alreadyExported} 篇之前导出过，跳过）` : '') +
                `｜${stats.sortLabel}｜用时 ${(stats.durationMs / 1000).toFixed(1)}s`,
            )
          : h(
              'span',
              null,
              today
                ? `今天已导出 ${today.papers ?? 0} 篇（${formatLocal(today.exportedAt)}）——点「抓取」看看有什么新的。`
                : '还没有数据。先点「设置」选方向，再点「抓取」。抓取只暂存，导出才写笔记。',
            ),
      );

      const banner = staged
        ? h(
            'div',
            { className: 'axd-banner' },
            h(
              'span',
              null,
              staged.exportedAt
                ? `这份结果已经导出过（${formatLocal(staged.exportedAt)}）。`
                : `暂存了 ${papers.length} 篇，勾选要保留的再点「导出选中」。`,
            ),
          )
        : null;

      const toolbar =
        papers.length > 0
          ? h(
              'div',
              { className: 'axd-toolbar' },
              h('span', { className: 'axd-sub' }, `已选 ${selectedCount} / ${papers.length}`),
              h(
                'button',
                { className: 'axd-btn axd-btn-sm', type: 'button', onClick: () => setPicked(new Set(allIds)) },
                '全选',
              ),
              h(
                'button',
                { className: 'axd-btn axd-btn-sm', type: 'button', onClick: () => setPicked(new Set()) },
                '全不选',
              ),
              h('div', { className: 'axd-spacer' }),
              h(
                'button',
                {
                  className: 'axd-btn axd-btn-primary',
                  type: 'button',
                  disabled: exporting || selectedCount === 0,
                  onClick: exportNow,
                },
                exporting ? '导出中…' : `导出选中 ${selectedCount} 篇`,
              ),
            )
          : null;

      return h(
        'div',
        { className: 'axd-page' },
        h('style', null, CSS),
        head,
        progress,
        error ? h('div', { className: 'axd-error' }, error) : null,
        notice ? h('div', { className: 'axd-banner axd-banner-ok' }, notice) : null,
        banner,
        meta,
        toolbar,
        h(QueryInfo, { data, staged }),
        h(
          'div',
          { className: 'axd-scroll' },
          !booted ? h('div', { className: 'axd-empty' }, '加载中…') : null,
          booted && !running && data && papers.length === 0
            ? h(
                'div',
                { className: 'axd-empty' },
                stats?.latestPublished
                  ? `抓取了 ${stats.scanned} 篇，最新一篇发布于 ${formatLocal(stats.latestPublished)}；这个窗口内没有符合条件的论文。`
                  : '这个窗口内没有符合条件的论文。',
                h(
                  'div',
                  { style: { marginTop: 10, fontSize: 12 } },
                  'arXiv 在美东时间 20:00（北京时间次日 09:00）公布一批，周末不公布。',
                ),
              )
            : null,
          sorted.map((paper) =>
            h(PaperCard, {
              key: paper.id,
              paper,
              checked: selected.has(paper.id),
              onToggle: () => togglePaper(paper.id),
            }),
          ),
        ),
      );
    }

    return {
      inject: ['slots'],
      apply(ctx) {
        const disposers = [];
        disposers.push(
          ctx.slots.inject('sidebar.panellist', () =>
            ctx.slots.register(
              { name: 'sidebar.panellist', id: 'arxiv-digest', order: 30, label: 'arXiv 日报' },
              Icon,
            ),
          ),
        );
        disposers.push(
          ctx.slots.inject('main', () =>
            ctx.slots.register({ name: 'main', key: 'arxiv-digest' }, Page),
          ),
        );
        return () => {
          for (const dispose of disposers) {
            try {
              dispose();
            } catch {
              /* 忽略重复释放 */
            }
          }
        };
      },
    };
  },
});
