import { useMemo } from 'react';
import ReactECharts from 'echarts-for-react';
import PropTypes from 'prop-types';
import { useI18n } from '../../i18n/index.jsx';
import './classroom-analytics.css';

function Panel({ title, subtitle, children }) {
    return (
        <section className="lm-chart-card">
            <div className="lm-chart-head">
                <div>
                    <h3>{title}</h3>
                    {subtitle && <p>{subtitle}</p>}
                </div>
            </div>
            {children}
        </section>
    );
}

Panel.propTypes = {
    title: PropTypes.string.isRequired,
    subtitle: PropTypes.string,
    children: PropTypes.node
};

export default function StudentAnalyticsCharts({ analytics }) {
    const { language } = useI18n();
    const zh = language === 'zh';
    const tx = (a, b) => zh ? a : b;

    const mastery = Array.isArray(analytics?.mastery) ? analytics.mastery : [];
    const submissions = Array.isArray(analytics?.submissions) ? analytics.submissions : [];

    const masteryOption = useMemo(() => ({
        color: ['#6875e8'],
        tooltip: {
            trigger: 'axis',
            axisPointer: { type: 'shadow' },
            formatter: params => `${params[0]?.name || ''}: ${Math.round(params[0]?.value || 0)}%`
        },
        grid: { left: 105, right: 38, top: 12, bottom: 18 },
        xAxis: {
            type: 'value',
            min: 0,
            max: 100,
            axisLabel: { formatter: '{value}%', color: '#8995a7', fontSize: 10 },
            splitLine: { lineStyle: { color: '#eef1f6' } }
        },
        yAxis: {
            type: 'category',
            inverse: true,
            data: mastery.map(item => item.concept),
            axisLabel: { color: '#64738a', fontSize: 10, width: 95, overflow: 'truncate' },
            axisLine: { show: false },
            axisTick: { show: false }
        },
        series: [{
            type: 'bar',
            barMaxWidth: 17,
            showBackground: true,
            backgroundStyle: { color: '#f0f2f8', borderRadius: 8 },
            itemStyle: { borderRadius: [0, 8, 8, 0] },
            label: {
                show: true,
                position: 'right',
                formatter: '{c}%',
                color: '#34445b',
                fontSize: 10,
                fontWeight: 700
            },
            data: mastery.map(item => Math.round(Number(item.score || 0) * 100))
        }]
    }), [mastery]);

    const activity = useMemo(() => {
        const map = new Map();
        submissions.forEach(item => {
            if (item.created_at) {
                const date = String(item.created_at).slice(0, 10);
                map.set(date, (map.get(date) || 0) + 1);
            }
        });
        return [...map.entries()]
            .sort((a, b) => a[0].localeCompare(b[0]))
            .slice(-14);
    }, [submissions]);

    const activityOption = useMemo(() => ({
        color: ['#6875e8'],
        tooltip: { trigger: 'axis' },
        grid: { left: 38, right: 18, top: 18, bottom: 30 },
        xAxis: {
            type: 'category',
            data: activity.map(item => item[0].slice(5)),
            axisLabel: { color: '#8995a7', fontSize: 10 },
            axisLine: { lineStyle: { color: '#e6eaf1' } },
            axisTick: { show: false }
        },
        yAxis: {
            type: 'value',
            minInterval: 1,
            axisLabel: { color: '#8995a7', fontSize: 10 },
            splitLine: { lineStyle: { color: '#eef1f6' } }
        },
        series: [{
            name: tx('提交次数', 'Submissions'),
            type: 'line',
            smooth: true,
            symbol: 'circle',
            symbolSize: 7,
            data: activity.map(item => item[1]),
            areaStyle: { opacity: 0.1 },
            lineStyle: { width: 3 }
        }]
    }), [activity, zh]);

    const masteryChartHeight = Math.max(245, mastery.length * 31 + 52);

    return (
        <div className="lm-chart-grid lm-student-chart-grid">
            <Panel
                title={tx('知识点掌握情况', 'Concept Mastery')}
                subtitle={tx('各知识点当前估计掌握度。', 'Estimated mastery for tracked concepts.')}
            >
                {mastery.length ? (
                    <ReactECharts
                        option={masteryOption}
                        notMerge
                        lazyUpdate
                        style={{ height: masteryChartHeight, width: '100%' }}
                    />
                ) : (
                    <div className="lm-chart empty">
                        {tx('暂无知识掌握记录。', 'No mastery records yet.')}
                    </div>
                )}
            </Panel>

            <Panel
                title={tx('近期作业提交趋势', 'Recent Submission Activity')}
                subtitle={tx('根据已记录的作业提交时间统计。', 'Based on recorded assignment timestamps.')}
            >
                {activity.length ? (
                    <ReactECharts
                        option={activityOption}
                        notMerge
                        lazyUpdate
                        style={{ height: 245, width: '100%' }}
                    />
                ) : (
                    <div className="lm-chart empty">
                        {tx('暂无可用于绘制趋势图的提交记录。', 'No submission history available.')}
                    </div>
                )}
            </Panel>
        </div>
    );
}

StudentAnalyticsCharts.propTypes = {
    analytics: PropTypes.object
};

export function LearnerRadarChart({ analytics }) {
    const { language } = useI18n();
    const zh = language === 'zh';
    const tx = (a, b) => zh ? a : b;

    const mastery = Array.isArray(analytics?.mastery) ? analytics.mastery : [];
    const profile = analytics?.profile || {};

    const radarOption = useMemo(() => {
        const averageMastery = mastery.length
            ? mastery.reduce((sum, item) => sum + Number(item.score || 0), 0) / mastery.length
            : 0;

        const values = [
            averageMastery,
            Number(profile.engagement || 0),
            1 - Number(profile.confusion_level || 0),
            Number(profile.challenge_tolerance ?? 0.5)
        ].map(value => Math.round(Math.max(0, Math.min(1, value)) * 100));

        return {
            tooltip: { trigger: 'item' },
            radar: {
                center: ['50%', '53%'],
                radius: '62%',
                indicator: [
                    { name: tx('知识掌握', 'Mastery'), max: 100 },
                    { name: tx('学习参与', 'Engagement'), max: 100 },
                    { name: tx('低困惑度', 'Low confusion'), max: 100 },
                    { name: tx('挑战适应', 'Challenge tolerance'), max: 100 }
                ],
                axisName: { color: '#64738a', fontSize: 11 },
                splitArea: { areaStyle: { color: ['#fbfcff', '#f5f7fc'] } },
                splitLine: { lineStyle: { color: '#e5eaf2' } },
                axisLine: { lineStyle: { color: '#e5eaf2' } }
            },
            series: [{
                type: 'radar',
                data: [{
                    value: values,
                    name: tx('当前学习画像', 'Current profile'),
                    areaStyle: { color: 'rgba(104,117,232,.18)' },
                    lineStyle: { color: '#6875e8', width: 2 },
                    itemStyle: { color: '#6875e8' }
                }]
            }]
        };
    }, [mastery, profile, zh]);

    return (
        <Panel
            title={tx('学习者状态画像', 'Learner Profile')}
            subtitle={tx(
                '结合掌握度、参与度、困惑度和挑战适应度。',
                'Combines mastery, engagement, confusion and challenge tolerance.'
            )}
        >
            {analytics?.profile ? (
                <ReactECharts
                    option={radarOption}
                    notMerge
                    lazyUpdate
                    style={{ height: 285, width: '100%' }}
                />
            ) : (
                <div className="lm-chart empty">
                    {tx('暂无学习画像数据。', 'No learner profile data yet.')}
                </div>
            )}
        </Panel>
    );
}

LearnerRadarChart.propTypes = {
    analytics: PropTypes.object
};
