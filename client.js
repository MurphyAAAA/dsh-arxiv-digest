/**
 * Client 半：左栏 arXiv 图标 + 主面板页面。
 * 抓取 = 拉数据并暂存在 Host 内存；导出 = 写进笔记目录。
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
      { value: 'last24h', label: '最近 24 小时' },
      { value: 'h48', label: '最近 48 小时' },
      { value: 'd7', label: '最近 7 天' },
    ];

    function windowValue(config) {
      const window = config?.window ?? { mode: 'today' };
      if (window.mode === 'hours') return `h${Number(window.hours) || 24}`;
      if (window.mode === 'days') return `d${Number(window.days) || 3}`;
      return window.mode === 'last24h' ? 'last24h' : 'today';
    }

    function windowFromValue(value) {
      if (value === 'last24h') return { mode: 'last24h' };
      if (value.startsWith('h')) return { mode: 'hours', hours: Number(value.slice(1)) || 24 };
      if (value.startsWith('d')) return { mode: 'days', days: Number(value.slice(1)) || 3 };
      return { mode: 'today' };
    }

    function windowLabel(value) {
      if (value === 'today') return '今天 00:00 起';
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
      .axd-btn:hover:not(:disabled) { background: var(--dsw-alias-bg-layer-2); }
      .axd-btn:disabled { opacity: .5; cursor: default; }
      .axd-btn-primary { background: var(--dsw-alias-brand-primary); border-color: var(--dsw-alias-brand-primary);
        color: #fff; }
      .axd-select { border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1);
        color: var(--dsw-alias-label-primary); border-radius: 8px; padding: 6px 8px; font-size: 13px; }
      .axd-meta { padding: 10px 24px 0; color: var(--dsw-alias-label-secondary); font-size: 12px;
        display: flex; gap: 12px; flex-wrap: wrap; align-items: center; }
      .axd-banner { margin: 10px 24px 0; padding: 10px 14px; border-radius: 8px; font-size: 13px;
        display: flex; gap: 12px; align-items: center; flex-wrap: wrap;
        border: 1px solid var(--dsw-alias-state-warn-primary); color: var(--dsw-alias-label-primary);
        background: var(--dsw-alias-bg-layer-1); }
      .axd-banner-ok { border-color: var(--dsw-alias-state-success-primary); }
      .axd-chips { display: flex; gap: 8px; padding: 12px 24px; flex-wrap: wrap; }
      .axd-chip { border: 1px solid var(--dsw-alias-border-l1); background: transparent; border-radius: 999px;
        padding: 4px 12px; font-size: 12px; color: var(--dsw-alias-label-secondary); cursor: pointer; }
      .axd-chip[data-active='true'] { background: var(--dsw-alias-bg-layer-2);
        color: var(--dsw-alias-label-primary); border-color: var(--dsw-alias-border-l2); }
      .axd-scroll { flex: 1 1 auto; overflow: auto; padding: 0 24px 32px; min-height: 0; }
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
      .axd-grid { display: grid; grid-template-columns: minmax(200px, 260px) 1fr; gap: 18px; align-items: start; }
      .axd-list { border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px; overflow: hidden; }
      .axd-list-item { padding: 8px 12px; font-size: 13px; cursor: pointer; display: flex; gap: 8px;
        justify-content: space-between; border-bottom: 1px solid var(--dsw-alias-border-l1); }
      .axd-list-item:last-child { border-bottom: none; }
      .axd-list-item[data-active='true'] { background: var(--dsw-alias-bg-layer-2); }
      .axd-field { margin-bottom: 14px; }
      .axd-label { display: block; font-size: 12px; color: var(--dsw-alias-label-secondary); margin-bottom: 5px; }
      .axd-input, .axd-textarea { width: 100%; box-sizing: border-box; border: 1px solid var(--dsw-alias-border-l2);
        background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); border-radius: 8px;
        padding: 7px 10px; font-size: 13px; font-family: inherit; }
      .axd-textarea { min-height: 120px; resize: vertical; line-height: 1.5; }
      .axd-group { border: 1px solid var(--dsw-alias-border-l1); border-radius: 8px; margin-bottom: 8px; }
      .axd-group-head { padding: 8px 12px; font-size: 13px; cursor: pointer; display: flex; gap: 8px;
        justify-content: space-between; background: var(--dsw-alias-bg-layer-1); border-radius: 8px; }
      .axd-group-body { padding: 6px 12px 12px; }
      .axd-check { display: flex; gap: 8px; align-items: flex-start; font-size: 12px; padding: 5px 0; cursor: pointer; }
      .axd-check input { margin-top: 2px; }
      .axd-check-b { display: flex; flex-direction: column; gap: 2px; }
      .axd-intro { color: var(--dsw-alias-label-secondary); font-size: 11px; }
      .axd-row { display: flex; gap: 10px; align-items: flex-end; flex-wrap: wrap; }
      .axd-foot { display: flex; gap: 8px; justify-content: flex-end; margin-top: 18px; }
      .axd-sec { margin-bottom: 18px; }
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

    function PaperCard({ paper }) {
      const [expanded, setExpanded] = useState(false);
      const long = paper.summary.length > 220;
      const summary = expanded || !long ? paper.summary : `${paper.summary.slice(0, 220)}…`;
      const authors =
        paper.authors.length > 4
          ? `${paper.authors.slice(0, 4).join('、')} 等 ${paper.authors.length} 人`
          : paper.authors.join('、');
      return h(
        'article',
        { className: 'axd-card' },
        h('h3', null, h('a', { href: paper.absUrl, target: '_blank', rel: 'noreferrer' }, paper.title)),
        h(
          'div',
          { className: 'axd-line' },
          h('span', { className: 'axd-tag' }, paper.primary || paper.categories[0] || '—'),
          `得分 ${paper.score} · ${paper.published.slice(0, 10)}`,
          authors ? ` · ${authors}` : '',
        ),
        h('div', { className: 'axd-line' }, `为什么选它：命中 ${paper.hits.slice(0, 8).join('、') || '—'}`),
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
          { className: 'axd-links' },
          h('a', { href: paper.absUrl, target: '_blank', rel: 'noreferrer' }, 'abs'),
          h('a', { href: paper.pdfUrl, target: '_blank', rel: 'noreferrer' }, 'pdf'),
          paper.hasCode ? h('span', { className: 'axd-tag' }, '有代码') : null,
        ),
      );
    }

    function parseKeywords(text) {
      const keywords = {};
      for (const line of String(text ?? '').split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        const match = trimmed.match(/^(.*?)\s*[:：]\s*(\d+(?:\.\d+)?)$/);
        if (match) keywords[match[1].trim()] = Number(match[2]);
        else keywords[trimmed] = 1;
      }
      return keywords;
    }

    function keywordsText(keywords) {
      return Object.entries(keywords)
        .map(([key, value]) => `${key}:${value}`)
        .join('\n');
    }

    function Settings({ data, onClose, onSaved }) {
      const [draft, setDraft] = useState(() => JSON.parse(JSON.stringify(data.config)));
      const [activeId, setActiveId] = useState(draft.topics[0]?.id ?? '');
      const [openDomains, setOpenDomains] = useState(() => new Set([data.domains?.[0]?.id].filter(Boolean)));
      const [keywordText, setKeywordText] = useState({});
      const [comboA, setComboA] = useState('ml.continual');
      const [comboB, setComboB] = useState('sec.malware');
      const [status, setStatus] = useState('');
      const [saving, setSaving] = useState(false);

      const activeTopic = draft.topics.find((topic) => topic.id === activeId) ?? draft.topics[0];
      const selectedIds = new Set(draft.topics.map((topic) => topic.id));

      const allCatalog = [];
      for (const domain of data.domains ?? []) {
        for (const topic of domain.topics) allCatalog.push({ domain, topic });
      }

      const toggleCatalog = (topic) => {
        setDraft((current) => {
          const has = current.topics.some((item) => item.id === topic.id);
          if (has) {
            return { ...current, topics: current.topics.filter((item) => item.id !== topic.id) };
          }
          return {
            ...current,
            topics: [
              ...current.topics,
              {
                id: topic.id,
                name: topic.name,
                groups: [{ name: topic.name, keywords: { ...topic.keywords } }],
                categories: [...topic.categories],
              },
            ],
          };
        });
        setActiveId(topic.id);
      };

      const addCombo = () => {
        const a = allCatalog.find((item) => item.topic.id === comboA)?.topic;
        const b = allCatalog.find((item) => item.topic.id === comboB)?.topic;
        if (!a || !b || a.id === b.id) {
          setStatus('组合要选两个不同的方向');
          return;
        }
        const id = `${a.id}__${b.id}`;
        if (selectedIds.has(id)) {
          setStatus('这个组合已经在列表里了');
          return;
        }
        setDraft((current) => ({
          ...current,
          topics: [
            ...current.topics,
            {
              id,
              name: `${a.name} × ${b.name}`,
              groups: [
                { name: a.name, keywords: { ...a.keywords } },
                { name: b.name, keywords: { ...b.keywords } },
              ],
              categories: [...new Set([...a.categories, ...b.categories])],
            },
          ],
        }));
        setActiveId(id);
        setStatus('');
      };

      const removeTopic = (id) => {
        setDraft((current) => ({ ...current, topics: current.topics.filter((topic) => topic.id !== id) }));
        if (id === activeId) setActiveId(draft.topics.find((topic) => topic.id !== id)?.id ?? '');
      };

      const updateGroupKeywords = (topicId, index, text) => {
        setKeywordText((current) => ({ ...current, [`${topicId}::${index}`]: text }));
        setDraft((current) => ({
          ...current,
          topics: current.topics.map((topic) =>
            topic.id !== topicId
              ? topic
              : {
                  ...topic,
                  groups: topic.groups.map((group, groupIndex) =>
                    groupIndex === index ? { ...group, keywords: parseKeywords(text) } : group,
                  ),
                },
          ),
        }));
      };

      const save = async () => {
        setSaving(true);
        setStatus('');
        try {
          await apiFetch('/config', { method: 'POST', body: JSON.stringify({ config: draft }) });
          await onSaved();
          setStatus('已保存');
        } catch (error) {
          setStatus(`保存失败：${error.message}`);
        } finally {
          setSaving(false);
        }
      };

      return h(
        'div',
        { className: 'axd-settings' },
        h(
          'div',
          { className: 'axd-sub', style: { marginBottom: 12 } },
          '方向 = 一组关键词。勾两个方向做一个组合，就是「A 且 B」的交集检索。改动要点最下面的「保存配置」。',
        ),
        h(
          'div',
          { className: 'axd-grid' },
          h(
            'div',
            null,
            h('div', { className: 'axd-label' }, `已选方向（${draft.topics.length}）`),
            h(
              'div',
              { className: 'axd-list' },
              draft.topics.length === 0
                ? h('div', { className: 'axd-list-item' }, '还没选')
                : draft.topics.map((topic) =>
                    h(
                      'div',
                      {
                        key: topic.id,
                        className: 'axd-list-item',
                        'data-active': String(topic.id === activeTopic?.id),
                        onClick: () => setActiveId(topic.id),
                      },
                      h('span', null, topic.name),
                      h(
                        'button',
                        {
                          className: 'axd-more',
                          type: 'button',
                          onClick: (event) => {
                            event.stopPropagation();
                            removeTopic(topic.id);
                          },
                        },
                        '删除',
                      ),
                    ),
                  ),
            ),
            h(
              'div',
              { className: 'axd-row', style: { marginTop: 12 } },
              h(
                'div',
                { className: 'axd-field', style: { flex: '1 1 80px' } },
                h('label', { className: 'axd-label' }, '最低得分'),
                h('input', {
                  className: 'axd-input',
                  type: 'number',
                  value: draft.minScore,
                  onChange: (event) =>
                    setDraft((current) => ({ ...current, minScore: Number(event.target.value) || 0 })),
                }),
              ),
              h(
                'div',
                { className: 'axd-field', style: { flex: '1 1 80px' } },
                h('label', { className: 'axd-label' }, '每方向上限'),
                h('input', {
                  className: 'axd-input',
                  type: 'number',
                  value: draft.maxPerTopic,
                  onChange: (event) =>
                    setDraft((current) => ({ ...current, maxPerTopic: Number(event.target.value) || 20 })),
                }),
              ),
            ),
          ),
          h(
            'div',
            null,
            h(
              'div',
              { className: 'axd-sec' },
              h('div', { className: 'axd-label' }, '组合方向（两步：A、B 各取一个方向，交集）'),
              h(
                'div',
                { className: 'axd-row' },
                h(
                  'select',
                  { className: 'axd-select', value: comboA, onChange: (event) => setComboA(event.target.value) },
                  allCatalog.map((item) => h('option', { key: item.topic.id, value: item.topic.id }, item.topic.name)),
                ),
                h('span', { className: 'axd-sub' }, '×'),
                h(
                  'select',
                  { className: 'axd-select', value: comboB, onChange: (event) => setComboB(event.target.value) },
                  allCatalog.map((item) => h('option', { key: item.topic.id, value: item.topic.id }, item.topic.name)),
                ),
                h('button', { className: 'axd-btn', type: 'button', onClick: addCombo }, '加入组合'),
              ),
            ),
            h(
              'div',
              { className: 'axd-sec' },
              h('div', { className: 'axd-label' }, '单个方向'),
              (data.domains ?? []).map((domain) =>
                h(
                  'div',
                  { key: domain.id, className: 'axd-group' },
                  h(
                    'div',
                    {
                      className: 'axd-group-head',
                      onClick: () =>
                        setOpenDomains((current) => {
                          const next = new Set(current);
                          if (next.has(domain.id)) next.delete(domain.id);
                          else next.add(domain.id);
                          return next;
                        }),
                    },
                    h('span', null, domain.name),
                    h(
                      'span',
                      { className: 'axd-intro' },
                      `${domain.topics.filter((topic) => selectedIds.has(topic.id)).length} 选`,
                    ),
                  ),
                  openDomains.has(domain.id)
                    ? h(
                        'div',
                        { className: 'axd-group-body' },
                        domain.intro
                          ? h('div', { className: 'axd-intro', style: { marginBottom: 6 } }, domain.intro)
                          : null,
                        domain.topics.map((topic) =>
                          h(
                            'label',
                            { key: topic.id, className: 'axd-check' },
                            h('input', {
                              type: 'checkbox',
                              checked: selectedIds.has(topic.id),
                              onChange: () => toggleCatalog(topic),
                            }),
                            h(
                              'span',
                              { className: 'axd-check-b' },
                              h('span', { style: { fontSize: 13 } }, topic.name),
                              h('span', { className: 'axd-intro' }, topic.intro),
                            ),
                          ),
                        ),
                      )
                    : null,
                ),
              ),
            ),
            activeTopic
              ? h(
                  'div',
                  null,
                  h('div', { className: 'axd-label' }, `「${activeTopic.name}」的关键词（组内取或，组间取与）`),
                  activeTopic.groups.map((group, index) =>
                    h(
                      'div',
                      { key: index, className: 'axd-field' },
                      activeTopic.groups.length > 1
                        ? h('div', { className: 'axd-sub' }, group.name)
                        : null,
                      h('textarea', {
                        className: 'axd-textarea',
                        value: keywordText[`${activeTopic.id}::${index}`] ?? keywordsText(group.keywords),
                        onChange: (event) => updateGroupKeywords(activeTopic.id, index, event.target.value),
                      }),
                    ),
                  ),
                )
              : null,
          ),
        ),
        status ? h('div', { className: 'axd-sub', style: { marginTop: 12 } }, status) : null,
        h(
          'div',
          { className: 'axd-foot' },
          h('button', { className: 'axd-btn', type: 'button', onClick: onClose }, '返回'),
          h(
            'button',
            { className: 'axd-btn axd-btn-primary', type: 'button', disabled: saving, onClick: save },
            saving ? '保存中…' : '保存配置',
          ),
        ),
      );
    }

    function Page() {
      const [data, setData] = useState(null);
      const [error, setError] = useState('');
      const [notice, setNotice] = useState('');
      const [busy, setBusy] = useState(false);
      const [refreshing, setRefreshing] = useState(false);
      const [exporting, setExporting] = useState(false);
      const [view, setView] = useState('list');
      const [filter, setFilter] = useState('all');

      const load = useCallback(async () => {
        setBusy(true);
        setError('');
        try {
          setData(await apiFetch('/state'));
        } catch (cause) {
          setError(cause.message);
        } finally {
          setBusy(false);
        }
      }, []);

      useEffect(() => {
        load();
      }, [load]);

      const refresh = useCallback(async () => {
        setRefreshing(true);
        setError('');
        setNotice('');
        try {
          const payload = await apiFetch('/refresh', { method: 'POST', body: '{}' });
          setData(payload);
          const failed = payload?.staged?.stats?.failed ?? [];
          if (failed.length > 0) {
            setError(`有方向抓取失败：${failed.map((item) => item.topicName).join('、')}`);
          }
        } catch (cause) {
          setError(cause.message);
        } finally {
          setRefreshing(false);
        }
      }, []);

      const exportNow = useCallback(async () => {
        setExporting(true);
        setError('');
        try {
          const payload = await apiFetch('/export', { method: 'POST', body: '{}' });
          setData(payload);
          setNotice(
            `已写入 ${payload?.files?.dailyFile ?? '笔记目录'}${payload?.files?.added ? `（新增 ${payload.files.added} 篇）` : ''}`,
          );
        } catch (cause) {
          setError(cause.message);
        } finally {
          setExporting(false);
        }
      }, []);

      const changeWindow = useCallback(
        async (value) => {
          if (!data) return;
          const nextConfig = { ...data.config, window: windowFromValue(value) };
          setData({ ...data, config: nextConfig });
          try {
            await apiFetch('/config', { method: 'POST', body: JSON.stringify({ config: nextConfig }) });
          } catch (cause) {
            setError(cause.message);
          }
        },
        [data],
      );

      const staged = data?.staged ?? null;
      const groups = staged?.groups ?? [];
      const stats = staged?.stats ?? null;
      const total = groups.reduce((sum, group) => sum + group.papers.length, 0);
      const shown = filter === 'all' ? groups : groups.filter((group) => group.topicId === filter);
      const today = data?.today ?? null;

      const head = h(
        'div',
        { className: 'axd-head' },
        h('h1', { className: 'axd-title' }, 'arXiv 日报'),
        h(
          'select',
          {
            className: 'axd-select',
            value: windowValue(data?.config),
            onChange: (event) => changeWindow(event.target.value),
            disabled: !data,
          },
          windowOptions(data?.config).map((option) =>
            h('option', { key: option.value, value: option.value }, option.label),
          ),
        ),
        h('div', { className: 'axd-spacer' }),
        h(
          'button',
          { className: 'axd-btn', type: 'button', onClick: () => setView(view === 'settings' ? 'list' : 'settings') },
          view === 'settings' ? '返回列表' : '方向设置',
        ),
        h(
          'button',
          { className: 'axd-btn', type: 'button', disabled: refreshing || !data, onClick: refresh },
          refreshing ? '抓取中…' : '抓取',
        ),
        h(
          'button',
          {
            className: 'axd-btn axd-btn-primary',
            type: 'button',
            disabled: exporting || !staged,
            title: staged ? '把暂存结果写进笔记目录' : '先抓取，再导出',
            onClick: exportNow,
          },
          exporting ? '导出中…' : '导出到笔记',
        ),
      );

      if (view === 'settings' && data) {
        return h(
          'div',
          { className: 'axd-page' },
          h('style', null, CSS),
          head,
          h(Settings, {
            data,
            onClose: () => setView('list'),
            onSaved: async () => {
              await load();
            },
          }),
        );
      }

      const meta = h(
        'div',
        { className: 'axd-meta' },
        stats
          ? h(
              'span',
              null,
              `扫描 ${stats.scanned} 篇 → 筛出 ${stats.kept ?? 0} 篇` +
                (stats.alreadyExported ? `（另有 ${stats.alreadyExported} 篇前几天的日报里出现过，跳过）` : '') +
                `｜窗口 ${formatLocal(staged.window?.start)} → ${formatLocal(staged.window?.end)}` +
                (stats.durationMs ? `｜用时 ${(stats.durationMs / 1000).toFixed(1)}s` : ''),
            )
          : h(
              'span',
              null,
              today
                ? `今天已导出 ${today.papers ?? 0} 篇（${formatLocal(today.exportedAt)}）——点「抓取」看看有什么新的。`
                : '还没有数据。点「抓取」会把 arXiv 上的新论文拉下来，只暂存，不写笔记。',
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
                ? `这份结果已经导出过（${formatLocal(staged.exportedAt)}），再导出会用当前结果重写今天的日报。`
                : `暂存了 ${total} 篇，还没写进笔记目录。`,
            ),
            h('div', { className: 'axd-spacer' }),
            h(
              'button',
              { className: 'axd-btn axd-btn-primary', type: 'button', disabled: exporting, onClick: exportNow },
              exporting ? '导出中…' : '导出到笔记',
            ),
          )
        : null;

      return h(
        'div',
        { className: 'axd-page' },
        h('style', null, CSS),
        head,
        error ? h('div', { className: 'axd-error' }, error) : null,
        notice ? h('div', { className: 'axd-banner axd-banner-ok' }, notice) : null,
        banner,
        meta,
        h(
          'div',
          { className: 'axd-chips' },
          h(
            'button',
            {
              type: 'button',
              className: 'axd-chip',
              'data-active': String(filter === 'all'),
              onClick: () => setFilter('all'),
            },
            `全部 ${total}`,
          ),
          groups
            .filter((group) => group.papers.length > 0)
            .map((group) =>
              h(
                'button',
                {
                  key: group.topicId,
                  type: 'button',
                  className: 'axd-chip',
                  'data-active': String(filter === group.topicId),
                  onClick: () => setFilter(group.topicId),
                },
                `${group.topicName} ${group.papers.length}`,
              ),
            ),
        ),
        h(
          'div',
          { className: 'axd-scroll' },
          busy && !data ? h('div', { className: 'axd-empty' }, '加载中…') : null,
          !busy && data && total === 0
            ? h(
                'div',
                { className: 'axd-empty' },
                stats?.latestPublished
                  ? `扫描了 ${stats.scanned} 篇，最新一篇发布于 ${formatLocal(stats.latestPublished)}；这个窗口内没有符合条件的新论文。`
                  : '这个窗口内没有新论文。',
                h(
                  'div',
                  { style: { marginTop: 10, fontSize: 12 } },
                  'arXiv 在美东时间 20:00（北京时间次日 09:00）公布一批，周末不公布，所以早上太早或周末抓取可能是空的。',
                ),
              )
            : null,
          shown.map((group) =>
            group.papers.length === 0
              ? null
              : h(
                  'section',
                  { key: group.topicId },
                  filter === 'all'
                    ? h(
                        'div',
                        { className: 'axd-sub', style: { padding: '6px 0 10px' } },
                        `${group.topicName}（${group.papers.length}）`,
                      )
                    : null,
                  group.papers.map((paper) => h(PaperCard, { key: paper.id, paper })),
                ),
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
