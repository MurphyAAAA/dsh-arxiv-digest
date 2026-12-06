/**
 * Client 半：左栏 arXiv 图标 + 主面板页面。
 * 运行在浏览器里，通过本地 HTTP 路由与 Host 半通信。
 */
window.__ModuleLoader__.load({
  id: 'dsh-arxiv-digest',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useState, useEffect, useMemo, useCallback } = React;

    const API = '/arxiv-digest/api';

    const WINDOW_OPTIONS = [
      { value: 'today', label: '今天 00:00 起', window: { mode: 'today' } },
      { value: 'last24h', label: '最近 24 小时', window: { mode: 'last24h' } },
      { value: 'h48', label: '最近 48 小时', window: { mode: 'hours', hours: 48 } },
      { value: 'd7', label: '最近 7 天', window: { mode: 'days', days: 7 } },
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
      .axd-head { display: flex; align-items: center; gap: 12px; padding: 18px 24px 12px;
        border-bottom: 1px solid var(--dsw-alias-border-l1); flex-wrap: wrap; }
      .axd-title { font-size: 17px; font-weight: 600; margin: 0; }
      .axd-sub { color: var(--dsw-alias-label-secondary); font-size: 12px; }
      .axd-spacer { flex: 1 1 auto; }
      .axd-btn { border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1);
        color: var(--dsw-alias-label-primary); border-radius: 8px; padding: 6px 12px; font-size: 13px;
        cursor: pointer; line-height: 1.4; }
      .axd-btn:hover:not(:disabled) { background: var(--dsw-alias-bg-layer-2); }
      .axd-btn:disabled { opacity: .55; cursor: default; }
      .axd-btn-primary { background: var(--dsw-alias-brand-primary); border-color: var(--dsw-alias-brand-primary);
        color: #fff; }
      .axd-select { border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1);
        color: var(--dsw-alias-label-primary); border-radius: 8px; padding: 6px 8px; font-size: 13px; }
      .axd-meta { padding: 10px 24px; color: var(--dsw-alias-label-secondary); font-size: 12px;
        display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }
      .axd-chips { display: flex; gap: 8px; padding: 0 24px 12px; flex-wrap: wrap; }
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
      .axd-empty { padding: 48px 8px; text-align: center; color: var(--dsw-alias-label-secondary); font-size: 13px; }
      .axd-error { margin: 12px 24px; padding: 10px 14px; border-radius: 8px; font-size: 13px;
        border: 1px solid var(--dsw-alias-state-error-primary); color: var(--dsw-alias-state-error-primary); }
      .axd-tag { display: inline-block; font-size: 11px; padding: 1px 7px; border-radius: 999px;
        background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); margin-right: 6px; }
      .axd-settings { flex: 1 1 auto; overflow: auto; padding: 16px 24px 32px; min-height: 0; }
      .axd-grid { display: grid; grid-template-columns: minmax(180px, 220px) 1fr; gap: 18px; align-items: start; }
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
      .axd-textarea { min-height: 150px; resize: vertical; line-height: 1.5; }
      .axd-group { border: 1px solid var(--dsw-alias-border-l1); border-radius: 8px; margin-bottom: 8px; }
      .axd-group-head { padding: 8px 12px; font-size: 13px; cursor: pointer; display: flex; gap: 8px;
        justify-content: space-between; background: var(--dsw-alias-bg-layer-1); border-radius: 8px; }
      .axd-group-body { padding: 6px 12px 12px; }
      .axd-archive { margin: 6px 0 2px; font-size: 12px; color: var(--dsw-alias-label-secondary); }
      .axd-check { display: flex; gap: 8px; align-items: baseline; font-size: 12px; padding: 3px 0; cursor: pointer; }
      .axd-check span.axd-cat { color: var(--dsw-alias-label-secondary); font-family: ui-monospace, monospace; }
      .axd-row { display: flex; gap: 12px; }
      .axd-foot { display: flex; gap: 8px; justify-content: flex-end; margin-top: 18px; }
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
        h(
          'div',
          { className: 'axd-line' },
          `命中：${paper.hits.slice(0, 6).join('、') || '—'}`,
        ),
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
      const [openGroups, setOpenGroups] = useState(() => new Set());
      const [keywordText, setKeywordText] = useState({});
      const [status, setStatus] = useState('');
      const [saving, setSaving] = useState(false);

      const activeTopic = draft.topics.find((topic) => topic.id === activeId) ?? draft.topics[0];
      const taxonomy = data.taxonomy ?? [];

      const updateTopic = (mutate) => {
        setDraft((current) => ({
          ...current,
          topics: current.topics.map((topic) => (topic.id === activeId ? mutate(topic) : topic)),
        }));
      };

      const toggleCategory = (categoryId) => {
        if (!activeTopic) return;
        updateTopic((topic) => {
          const has = topic.categories.includes(categoryId);
          return {
            ...topic,
            categories: has
              ? topic.categories.filter((item) => item !== categoryId)
              : [...topic.categories, categoryId],
          };
        });
      };

      const addTopic = () => {
        const id = `topic-${Date.now().toString(36)}`;
        setDraft((current) => ({
          ...current,
          topics: [
            ...current.topics,
            { id, name: '新领域', categories: [], keywords: {} },
          ],
        }));
        setActiveId(id);
      };

      const removeTopic = (id) => {
        setDraft((current) => ({
          ...current,
          topics: current.topics.filter((topic) => topic.id !== id),
        }));
        if (id === activeId) setActiveId(draft.topics.find((topic) => topic.id !== id)?.id ?? '');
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

      const groupBody = (group) => {
        if (!openGroups.has(group.id)) return null;
        return h(
          'div',
          { className: 'axd-group-body' },
          group.archives.map((archive) =>
            h(
              'div',
              { key: archive.id },
              archive.name ? h('div', { className: 'axd-archive' }, archive.name) : null,
              archive.categories.map((category) =>
                h(
                  'label',
                  { key: category.id, className: 'axd-check' },
                  h('input', {
                    type: 'checkbox',
                    checked: activeTopic?.categories.includes(category.id) ?? false,
                    onChange: () => toggleCategory(category.id),
                  }),
                  h('span', { className: 'axd-cat' }, category.id),
                  h('span', null, category.name),
                ),
              ),
            ),
          ),
        );
      };

      return h(
        'div',
        { className: 'axd-settings' },
        h(
          'div',
          { className: 'axd-sub', style: { marginBottom: 12 } },
          '改动要点最下面的「保存配置」才会生效；返回会丢弃未保存的改动。',
        ),
        h('div', { className: 'axd-grid' },
          h(
            'div',
            null,
            h(
              'div',
              { className: 'axd-list' },
              draft.topics.map((topic) =>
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
              'button',
              { className: 'axd-btn', type: 'button', style: { marginTop: 8, width: '100%' }, onClick: addTopic },
              '+ 新增领域',
            ),
          ),
          activeTopic
            ? h(
                'div',
                null,
                h(
                  'div',
                  { className: 'axd-field' },
                  h('label', { className: 'axd-label' }, '领域名称'),
                  h('input', {
                    className: 'axd-input',
                    value: activeTopic.name,
                    onChange: (event) => updateTopic((topic) => ({ ...topic, name: event.target.value })),
                  }),
                ),
                h('div', { className: 'axd-row' },
                  h(
                    'div',
                    { className: 'axd-field', style: { flex: '1 1 120px' } },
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
                    { className: 'axd-field', style: { flex: '1 1 120px' } },
                    h('label', { className: 'axd-label' }, '每领域上限'),
                    h('input', {
                      className: 'axd-input',
                      type: 'number',
                      value: draft.maxPerTopic,
                      onChange: (event) =>
                        setDraft((current) => ({ ...current, maxPerTopic: Number(event.target.value) || 15 })),
                    }),
                  ),
                ),
                h('div', { className: 'axd-label' }, `arXiv 分类（已选 ${activeTopic.categories.length}）`),
                taxonomy.map((group) =>
                  h(
                    'div',
                    { key: group.id, className: 'axd-group' },
                    h(
                      'div',
                      {
                        className: 'axd-group-head',
                        onClick: () =>
                          setOpenGroups((current) => {
                            const next = new Set(current);
                            if (next.has(group.id)) next.delete(group.id);
                            else next.add(group.id);
                            return next;
                          }),
                      },
                      h('span', null, `${group.name}　${group.nameEn}`),
                      h(
                        'span',
                        null,
                        `${group.archives.reduce(
                          (sum, archive) =>
                            sum + archive.categories.filter((item) => activeTopic.categories.includes(item.id)).length,
                          0,
                        )} 选`,
                      ),
                    ),
                    groupBody(group),
                  ),
                ),
                h(
                  'div',
                  { className: 'axd-field', style: { marginTop: 14 } },
                  h('label', { className: 'axd-label' }, '关键词权重（每行 "词:权重"，标题命中按 2 倍算）'),
                  h('textarea', {
                    className: 'axd-textarea',
                    value: keywordText[activeTopic.id] ?? keywordsText(activeTopic.keywords),
                    onChange: (event) => {
                      const text = event.target.value;
                      setKeywordText((current) => ({ ...current, [activeTopic.id]: text }));
                      updateTopic((topic) => ({ ...topic, keywords: parseKeywords(text) }));
                    },
                  }),
                ),
              )
            : h('div', { className: 'axd-empty' }, '还没有领域，先新增一个。'),
        ),
        status ? h('div', { className: 'axd-sub', style: { marginTop: 12 } }, status) : null,
        h(
          'div',
          { className: 'axd-foot' },
          h('button', { className: 'axd-btn', type: 'button', onClick: onClose }, '返回'),
          h(
            'button',
            {
              className: 'axd-btn axd-btn-primary',
              type: 'button',
              disabled: saving,
              onClick: save,
            },
            saving ? '保存中…' : '保存配置',
          ),
        ),
      );
    }

    function Page() {
      const [data, setData] = useState(null);
      const [error, setError] = useState('');
      const [busy, setBusy] = useState(false);
      const [refreshing, setRefreshing] = useState(false);
      const [view, setView] = useState('list');
      const [filter, setFilter] = useState('all');
      const [day, setDay] = useState('');

      const load = useCallback(
        async (targetDay) => {
          setBusy(true);
          setError('');
          try {
            const query = targetDay ? `?day=${encodeURIComponent(targetDay)}` : '';
            const payload = await apiFetch(`/state${query}`);
            setData(payload);
          } catch (cause) {
            setError(cause.message);
          } finally {
            setBusy(false);
          }
        },
        [],
      );

      useEffect(() => {
        load(day || undefined);
      }, [load, day]);

      const refresh = useCallback(async () => {
        setRefreshing(true);
        setError('');
        try {
          const payload = await apiFetch('/refresh', { method: 'POST', body: '{}' });
          setData(payload);
          setDay('');
          const failed = payload?.result?.stats?.failed ?? [];
          if (failed.length > 0) {
            setError(`部分领域抓取失败：${failed.map((item) => item.topicName).join('、')}`);
          }
        } catch (cause) {
          setError(cause.message);
        } finally {
          setRefreshing(false);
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

      const groups = data?.saved?.groups ?? [];
      const total = groups.reduce((sum, group) => sum + group.papers.length, 0);
      const shown = filter === 'all' ? groups : groups.filter((group) => group.topicId === filter);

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
        h(
          'select',
          {
            className: 'axd-select',
            value: data?.day ?? '',
            onChange: (event) => setDay(event.target.value),
            style: (data?.days ?? []).length > 0 ? undefined : { display: 'none' },
          },
          (data?.days ?? []).map((item) => h('option', { key: item, value: item }, item)),
        ),
        h('div', { className: 'axd-spacer' }),
        h(
          'button',
          { className: 'axd-btn', type: 'button', onClick: () => setView(view === 'settings' ? 'list' : 'settings') },
          view === 'settings' ? '返回列表' : '领域设置',
        ),
        h(
          'button',
          {
            className: 'axd-btn axd-btn-primary',
            type: 'button',
            disabled: refreshing || !data,
            onClick: refresh,
          },
          refreshing ? '抓取中…' : '刷新',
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
              await load(day || undefined);
            },
          }),
        );
      }

      const stats = data?.saved?.stats;
      const meta = h(
        'div',
        { className: 'axd-meta' },
        stats
          ? h(
              'span',
              null,
              `窗口 ${formatLocal(data.saved.window?.start)} → ${formatLocal(data.saved.window?.end)}｜扫描 ${
                stats.scanned
              } 篇，命中 ${total} 篇${stats.durationMs ? `｜用时 ${(stats.durationMs / 1000).toFixed(1)}s` : ''}`,
            )
          : h('span', null, '还没有这个日期的数据，点「刷新」抓取。'),
        data?.saved?.generatedAt
          ? h('span', null, `生成于 ${formatLocal(data.saved.generatedAt)}`)
          : null,
      );

      return h(
        'div',
        { className: 'axd-page' },
        h('style', null, CSS),
        head,
        error ? h('div', { className: 'axd-error' }, error) : null,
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
          groups.map((group) =>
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
                  ? `扫描了 ${stats.scanned} 篇，最新一篇发布于 ${formatLocal(stats.latestPublished)}；这个窗口内没有新的。`
                  : '这个窗口内没有新论文。',
                h('div', { style: { marginTop: 10, fontSize: 12 } },
                  'arXiv 在美东时间 20:00（北京时间次日 09:00）公布一批，周末不公布，所以早上太早或周末刷新可能是空的。'),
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
