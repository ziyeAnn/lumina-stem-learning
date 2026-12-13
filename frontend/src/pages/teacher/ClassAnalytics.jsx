import { useEffect, useMemo, useState } from 'react';
import ReactECharts from 'echarts-for-react';
import PropTypes from 'prop-types';
import { useI18n } from '../../i18n/index.jsx';
import './classroom-analytics.css';

const COLORS = ['#6875e8', '#7bbcf0', '#f5d77b', '#efa4a8', '#a6b0c2'];
const pct = n => `${Math.round(Math.max(0, Math.min(1, Number(n || 0))) * 100)}%`;

function Panel({ title, subtitle, children, wide = false }) {
  return <section className={`lm-chart-card${wide ? ' lm-span-two' : ''}`}><div className="lm-chart-head"><div><h3>{title}</h3>{subtitle && <p>{subtitle}</p>}</div></div>{children}</section>;
}
Panel.propTypes = { title: PropTypes.string.isRequired, subtitle: PropTypes.string, children: PropTypes.node, wide: PropTypes.bool };

export default function ClassAnalytics({ onBack, classroomId }) {
  const { language } = useI18n();
  const zh = language === 'zh';
  const tx = (cn, en) => zh ? cn : en;
  const [data, setData] = useState(null), [className, setClassName] = useState('');
  const [loading, setLoading] = useState(true), [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true); setError('');
      try {
        const token = localStorage.getItem('agenticTutorAuthToken');
        const headers = token ? { Authorization: `Bearer ${token}` } : {};
        const [a, c] = await Promise.all([
          fetch(`/analytics/class?classroom_id=${encodeURIComponent(classroomId)}`, { headers }),
          fetch('/teacher/classrooms', { headers }),
        ]);
        const result = await a.json().catch(() => ({}));
        if (!a.ok) throw new Error(result.detail || `Request failed (${a.status})`);
        let title = '';
        if (c.ok) { const classes = await c.json().catch(() => []); title = classes.find(x => Number(x.id) === Number(classroomId))?.name || ''; }
        if (active) { setData(result); setClassName(title); }
      } catch (e) { if (active) setError(e.message || tx('班级数据加载失败。', 'Could not load class analytics.')); }
      finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, [classroomId]);

  const summary = data?.class_summary || {};
  const mastery = Array.isArray(data?.mastery) ? data.mastery : [];
  const distribution = Array.isArray(data?.mastery_distribution) ? data.mastery_distribution : [];
  const activity = Array.isArray(data?.activity_trend) ? data.activity_trend : [];
  const misconceptions = Array.isArray(data?.misconceptions) ? data.misconceptions : [];
  const profile = data?.learning_profile || {};
  const recommendation = data?.teacher_recommendation || {};

  const trendOption = useMemo(() => ({
    color: ['#6875e8', '#2da879'], tooltip: { trigger: 'axis', backgroundColor: '#172940', borderWidth: 0, textStyle: { color: '#fff' } },
    legend: { top: 0, right: 5, textStyle: { color: '#78859a', fontSize: 10 }, itemWidth: 8, itemHeight: 8 },
    grid: { left: 40, right: 45, top: 39, bottom: 29 },
    xAxis: { type: 'category', boundaryGap: false, data: activity.map(x => x.date?.slice(5) || ''), axisLine: { lineStyle: { color: '#e6eaf1' } }, axisTick: { show: false }, axisLabel: { color: '#8995a7', fontSize: 9 } },
    yAxis: [{ type: 'value', name: tx('活跃人数', 'Active'), minInterval: 1, splitLine: { lineStyle: { color: '#f0f2f6' } }, axisLabel: { color: '#8995a7', fontSize: 9 } }, { type: 'value', name: tx('提交次数', 'Submissions'), minInterval: 1, splitLine: { show: false }, axisLabel: { color: '#8995a7', fontSize: 9 } }],
    series: [{ name: tx('活跃学生', 'Active learners'), type: 'line', smooth: true, symbol: 'circle', symbolSize: 6, data: activity.map(x => x.active_students || 0), areaStyle: { opacity: .08 }, lineStyle: { width: 3 } }, { name: tx('提交次数', 'Submissions'), type: 'line', yAxisIndex: 1, smooth: true, symbol: 'circle', symbolSize: 5, data: activity.map(x => x.submissions || 0), lineStyle: { width: 2 } }],
  }), [activity, zh]);

  const donutOption = useMemo(() => ({
    color: COLORS, tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)', backgroundColor: '#172940', borderWidth: 0, textStyle: { color: '#fff' } },
    legend: { orient: 'vertical', right: 0, top: 'center', itemWidth: 9, itemHeight: 9, textStyle: { color: '#66758b', fontSize: 10 } },
    series: [{ type: 'pie', radius: ['53%', '74%'], center: ['31%', '53%'], itemStyle: { borderColor: '#fff', borderWidth: 3, borderRadius: 5 }, label: { show: true, position: 'center', formatter: `{total|${summary.total_students || 0}}\n{caption|${tx('学生', 'Students')}}`, rich: { total: { fontSize: 22, fontWeight: 800, color: '#1c2e45', lineHeight: 27 }, caption: { fontSize: 9, color: '#8995a7' } } }, data: distribution.map(x => ({ name: zh ? x.label_zh : x.label_en, value: x.count || 0 })) }],
  }), [distribution, summary.total_students, zh]);

  const masteryOption = useMemo(() => ({
    color: ['#6875e8'], tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, formatter: p => `${p[0]?.name}: ${Math.round(p[0]?.value || 0)}%`, backgroundColor: '#172940', borderWidth: 0, textStyle: { color: '#fff' } },
    grid: { left: 100, right: 34, top: 8, bottom: 22 },
    xAxis: { type: 'value', min: 0, max: 100, axisLabel: { color: '#8995a7', formatter: '{value}%', fontSize: 9 }, splitLine: { lineStyle: { color: '#eef1f6' } } },
    yAxis: { type: 'category', inverse: true, data: mastery.slice(0, 7).map(x => x.concept), axisLabel: { color: '#5d6b81', fontSize: 9, width: 88, overflow: 'truncate' }, axisTick: { show: false }, axisLine: { show: false } },
    series: [{ type: 'bar', barWidth: 13, showBackground: true, backgroundStyle: { color: '#f0f2f8', borderRadius: 8 }, itemStyle: { borderRadius: [0, 8, 8, 0] }, label: { show: true, position: 'right', formatter: '{c}%', color: '#34445b', fontSize: 9, fontWeight: 700 }, data: mastery.slice(0, 7).map(x => Math.round(Number(x.average_mastery || 0) * 100)) }],
  }), [mastery]);

  const radarOption = useMemo(() => {
    const values = [profile.mastery, profile.engagement, profile.low_confusion, profile.challenge_tolerance].map(x => Math.round(Math.max(0, Math.min(1, Number(x || 0))) * 100));
    return { radar: { center: ['50%', '53%'], radius: '65%', indicator: [{ name: tx('知识掌握', 'Mastery'), max: 100 }, { name: tx('学习参与', 'Engagement'), max: 100 }, { name: tx('低困惑度', 'Low confusion'), max: 100 }, { name: tx('挑战适应', 'Challenge tolerance'), max: 100 }], axisName: { color: '#64738a', fontSize: 9 }, splitArea: { areaStyle: { color: ['#fbfcff', '#f5f7fc'] } }, splitLine: { lineStyle: { color: '#e5eaf2' } }, axisLine: { lineStyle: { color: '#e5eaf2' } } }, series: [{ type: 'radar', data: [{ value: values, name: tx('本班', 'This class'), areaStyle: { color: 'rgba(104,117,232,.18)' }, lineStyle: { color: '#6875e8', width: 2 }, itemStyle: { color: '#6875e8' } }] }] };
  }, [profile, zh]);

  if (loading) return <div className="lm-analytics-page"><div className="lm-empty"><span className="lm-spinner"/><p>{tx('正在加载班级学习分析…', 'Loading class analytics…')}</p></div></div>;
  if (error) return <div className="lm-analytics-page"><div className="lm-empty"><h3>{tx('无法加载班级分析', 'Unable to load class analytics')}</h3><p>{error}</p><button className="lm-primary-btn" onClick={() => window.location.reload()}>{tx('重新加载', 'Reload')}</button></div></div>;

  const priority = ['high', 'medium', 'low'].includes(recommendation.priority) ? recommendation.priority : 'low';
  const priorityText = priority === 'high' ? tx('高优先级', 'HIGH PRIORITY') : priority === 'medium' ? tx('中优先级', 'MEDIUM PRIORITY') : tx('低优先级', 'LOW PRIORITY');

  return <main className="lm-analytics-page" data-no-translate="true">
    <header className="lm-analytics-heading"><div><span className="lm-eyebrow">COHORT INTELLIGENCE</span><h1>{tx('班级学习分析', 'Class Analytics')}</h1><p>{className ? `${className} · ` : ''}{tx('全面洞察班级学习表现、知识掌握与常见误解，助力精准教学与个性化指导。', 'Explore class performance, concept mastery and recurring misconceptions to guide targeted instruction.')}</p></div><button className="lm-back-btn" onClick={onBack}>← {tx('返回班级中心', 'Back to Class Center')}</button></header>
    <div className="lm-kpi-grid">
      <article className="lm-kpi-card"><div className="lm-kpi-top"><span>{tx('学生人数', 'Students')}</span><span className="lm-kpi-icon">♙</span></div><div className="lm-kpi-value">{summary.total_students ?? 0}</div><div className="lm-kpi-note">{tx('当前班级成员', 'Current classroom members')}</div></article>
      <article className="lm-kpi-card"><div className="lm-kpi-top"><span>{tx('平均困惑度', 'Average confusion')}</span><span className="lm-kpi-icon amber">?</span></div><div className="lm-kpi-value">{pct(summary.average_confusion)}</div><div className="lm-kpi-note">{tx('基于学习者当前状态', 'Based on current learner states')}</div></article>
      <article className="lm-kpi-card"><div className="lm-kpi-top"><span>{tx('平均参与度', 'Average engagement')}</span><span className="lm-kpi-icon green">⌁</span></div><div className="lm-kpi-value">{pct(summary.average_engagement)}</div><div className="lm-kpi-note">{tx('基于学习者当前参与状态', 'Based on current learner engagement')}</div></article>
      <article className="lm-kpi-card"><div className="lm-kpi-top"><span>{tx('提交次数', 'Submissions')}</span><span className="lm-kpi-icon blue">▤</span></div><div className="lm-kpi-value">{summary.total_submissions ?? 0}</div><div className="lm-kpi-note">{tx('该班级关联课程的提交记录', 'Submissions for linked classroom courses')}</div></article>
    </div>
    <div className="lm-chart-grid">
      <Panel title={tx('近期学习活动趋势', 'Recent Learning Activity')} subtitle={tx('按日期查看活跃学生人数与作业提交次数。', 'Daily active learners and assignment submissions.')}>{activity.length ? <ReactECharts option={trendOption} notMerge lazyUpdate style={{ height: 255, width: '100%' }}/> : <div className="lm-chart empty">{tx('暂无近期提交记录。', 'No recent submission activity yet.')}</div>}</Panel>
      <Panel title={tx('班级知识掌握分布', 'Class Mastery Distribution')} subtitle={tx('按学生平均掌握度分组；未跟踪学生单独列出。', 'Learners grouped by average mastery; untracked learners are shown separately.')}>{distribution.some(x => x.count > 0) ? <ReactECharts option={donutOption} notMerge lazyUpdate style={{ height: 255, width: '100%' }}/> : <div className="lm-chart empty">{tx('暂无知识掌握记录。', 'No mastery records yet.')}</div>}</Panel>
      <Panel title={tx('知识点掌握情况', 'Concept Mastery')} subtitle={tx('按班级平均掌握度排序，优先关注薄弱知识点。', 'Class-average mastery by concept; lower scores indicate areas to review.')}>{mastery.length ? <ReactECharts option={masteryOption} notMerge lazyUpdate style={{ height: 260, width: '100%' }}/> : <div className="lm-chart empty">{tx('暂无知识点掌握数据。', 'No concept mastery data yet.')}</div>}</Panel>
      <Panel title={tx('班级学习画像', 'Class Learning Profile')} subtitle={tx('根据掌握度、参与度、困惑度与挑战适应度生成。', 'Based on mastery, engagement, confusion and challenge tolerance.')}>{Object.keys(profile).length ? <ReactECharts option={radarOption} notMerge lazyUpdate style={{ height: 260, width: '100%' }}/> : <div className="lm-chart empty">{tx('暂无学习画像数据。', 'No learner profile data yet.')}</div>}</Panel>
      <Panel title={tx('常见错误概念', 'Recurring Misconceptions')} subtitle={tx('定位需要集中讲解或练习的知识难点。', 'Identify concepts that may need targeted explanation or practice.')} wide>{misconceptions.length ? <div className="lm-misconception-list">{misconceptions.slice(0, 6).map((x, i) => <div className="lm-misconception-row" key={`${x.misconception}-${i}`}><strong>{x.misconception?.replaceAll('_', ' ') || tx('未分类问题', 'Unspecified misconception')}</strong><span>{x.affected_students ?? 0} {tx('名学生', 'learners')} · {x.total_occurrences ?? 0} {tx('次记录', 'occurrences')}</span><div className="lm-misconception-track"><i style={{ width: `${Math.max(4, Math.min(100, Number(x.affected_ratio || 0) * 100))}%` }}/></div></div>)}</div> : <div className="lm-chart empty">{tx('尚未发现重复出现的错误概念。', 'No recurring misconceptions recorded.')}</div>}</Panel>
    </div>
    <section className="lm-recommendation"><span className="lm-recommendation-icon">✦</span><div><div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}><h3>{tx('教学建议', 'Teaching Recommendation')}</h3><span className={`lm-priority ${priority}`}>{priorityText}</span></div><p>{recommendation.summary || tx('当前暂无额外观察结果。', 'No additional observations are available yet.')}</p><p>{recommendation.recommendation || tx('继续关注学生的知识掌握、困惑度与参与度变化。', 'Continue monitoring mastery, confusion and engagement.')}</p></div></section>
  </main>;
}
ClassAnalytics.propTypes = { onBack: PropTypes.func, classroomId: PropTypes.number.isRequired };
