import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity, BarChart3, Eye, Heart, MessageCircle, Users,
  DollarSign, FileText, TrendingUp, RefreshCw, Download,
  Plus, CalendarDays, Globe, MousePointerClick
} from 'lucide-react';
import { supabase } from './lib/supabase';

const sections = [
  { id: 'overview', label: 'Overview', icon: BarChart3 },
  { id: 'traffic', label: 'Website Traffic', icon: Activity },
  { id: 'content', label: 'Content Performance', icon: FileText },
  { id: 'audience', label: 'Audience', icon: Users },
  { id: 'revenue', label: 'Revenue', icon: DollarSign },
  { id: 'reports', label: 'Reports', icon: CalendarDays },
  { id: 'growth', label: 'Growth', icon: TrendingUp },
];

const number = value => Number(value || 0).toLocaleString();
const money = (value, currency = 'USD') =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(Number(value || 0));

const pad = value => String(value).padStart(2, '0');
// Local calendar date (YYYY-MM-DD). toISOString() uses UTC and shifts the date in Rwanda (UTC+2).
const dateValue = date => {
  const d = new Date(date);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

// Supabase returns at most 1000 rows per request, so read big tables page by page.
const PAGE_SIZE = 1000;
async function fetchAll(buildQuery, maxRows = 50000) {
  const rows = [];
  for (let from = 0; from < maxRows; from += PAGE_SIZE) {
    const { data, error } = await buildQuery().range(from, from + PAGE_SIZE - 1);
    if (error) return { data: rows, error };
    rows.push(...(data || []));
    if (!data || data.length < PAGE_SIZE) break;
  }
  return { data: rows, error: null };
}

// Stops spreadsheet programs from running text that starts with = + - @ as a formula.
const csvCell = value => {
  let text = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(text)) text = "'" + text;
  return '"' + text.replace(/"/g, '""') + '"';
};

const percentChange = (current, previous) => {
  if (!previous) return current ? 'New' : '—';
  const change = ((current - previous) / previous) * 100;
  return `${change > 0 ? '+' : ''}${change.toFixed(1)}%`;
};

function Metric({ icon: Icon, label, value, note }) {
  return <article className="studio-metric">
    <span className="studio-metric-icon"><Icon size={19} /></span>
    <span className="studio-metric-label">{label}</span>
    <strong>{value}</strong>
    {note && <small>{note}</small>}
  </article>;
}

export default function StudioStatistics({ posts = [] }) {
  const [section, setSection] = useState('overview');
  const [period, setPeriod] = useState('7');
  const [trafficRange, setTrafficRange] = useState('daily');
  const [reportPeriod, setReportPeriod] = useState('daily');
  const [events, setEvents] = useState([]);
  const [revenue, setRevenue] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [views, setViews] = useState(0);
  const [likes, setLikes] = useState(0);
  const [comments, setComments] = useState(0);
  const [commentRows, setCommentRows] = useState([]);
  const [postViewRows, setPostViewRows] = useState([]);
  const [postLikeRows, setPostLikeRows] = useState([]);
  const [postCommentRows, setPostCommentRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [recentEvents, setRecentEvents] = useState([]);
  const [customerTotal, setCustomerTotal] = useState(0);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [revenueForm, setRevenueForm] = useState({
    source: 'AdSense', amount: '', currency: 'USD',
    description: '', revenue_date: dateValue(new Date()),
    impressions: '', clicks: ''
  });

  const loadData = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    setError('');

    const since = new Date();
    since.setDate(since.getDate() - 365);

    const recentSince = new Date(Date.now() - 10 * 60 * 1000).toISOString();

    const results = await Promise.all([
      // 0: page views / shares for the last 365 days (heartbeats are excluded, they only measure "online now")
      fetchAll(() => supabase.from('site_analytics_events')
        .select('visitor_id,session_id,event_type,page_path,page_title,created_at')
        .neq('event_type', 'heartbeat')
        .gte('created_at', since.toISOString())
        .order('created_at', { ascending: false })),
      // 1: revenue
      fetchAll(() => supabase.from('revenue_entries').select('*')
        .order('revenue_date', { ascending: false })
        .order('created_at', { ascending: false })),
      // 2: customers
      fetchAll(() => supabase.from('customer_profiles').select('user_id,created_at')
        .order('created_at', { ascending: false })),
      // 3-5: all-time totals
      supabase.from('post_views').select('id', { count: 'exact', head: true }),
      supabase.from('post_likes').select('id', { count: 'exact', head: true }),
      supabase.from('post_comments').select('id', { count: 'exact', head: true }),
      // 6: latest comments
      supabase.from('post_comments')
        .select('id,post_id,display_name,body,created_at,posts(title)')
        .order('created_at', { ascending: false }).limit(20),
      // 7-9: per-story rows
      fetchAll(() => supabase.from('post_views').select('post_id').order('created_at', { ascending: false })),
      fetchAll(() => supabase.from('post_likes').select('post_id').order('created_at', { ascending: false })),
      fetchAll(() => supabase.from('post_comments').select('post_id').order('created_at', { ascending: false })),
      // 10: who is online right now (any event in the last 10 minutes, heartbeats included)
      supabase.from('site_analytics_events').select('session_id,created_at')
        .gte('created_at', recentSince).limit(1000),
      // 11: total registered customers
      supabase.from('customer_profiles').select('user_id', { count: 'exact', head: true }),
    ]);

    const failed = results.find(result => result.error);
    if (failed) setError(failed.error.message);

    setEvents(results[0].data || []);
    setRevenue(results[1].data || []);
    setCustomers(results[2].data || []);
    setViews(results[3].count || 0);
    setLikes(results[4].count || 0);
    setComments(results[5].count || 0);
    setCommentRows(results[6].data || []);
    setPostViewRows(results[7].data || []);
    setPostLikeRows(results[8].data || []);
    setPostCommentRows(results[9].data || []);
    setRecentEvents(results[10].data || []);
    setCustomerTotal(results[11].count ?? (results[2].data || []).length);
    setLoaded(true);
    setLoading(false);
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const days = Number(period);
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);

  const filteredEvents = useMemo(
    () => events.filter(event => new Date(event.created_at) >= cutoff),
    [events, period]
  );

  const activeSessions = new Set(
    recentEvents.filter(event =>
      new Date(event.created_at) >= new Date(Date.now() - 5 * 60 * 1000)
    ).map(event => event.session_id)
  ).size;

  const pageViews = filteredEvents.filter(event => event.event_type === 'page_view').length;
  const visitors = new Set(filteredEvents.map(event => event.visitor_id)).size;
  const filteredCustomers = customers.filter(
    customer => new Date(customer.created_at) >= cutoff
  );

  const newCustomers = filteredCustomers.length;

  // Previous period of the same length, used for growth percentages.
  const previousCutoff = new Date(cutoff);
  previousCutoff.setDate(previousCutoff.getDate() - days);
  const previousEvents = events.filter(event => {
    const date = new Date(event.created_at);
    return date >= previousCutoff && date < cutoff;
  });
  const previousPageViews = previousEvents.filter(event => event.event_type === 'page_view').length;
  const previousVisitors = new Set(previousEvents.map(event => event.visitor_id)).size;
  const previousCustomers = customers.filter(customer => {
    const date = new Date(customer.created_at);
    return date >= previousCutoff && date < cutoff;
  }).length;
  const historyCovered = days * 2 <= 365;

  const visitorSessions = new Map();
  filteredEvents.forEach(event => {
    if (!event.visitor_id || !event.session_id) return;
    if (!visitorSessions.has(event.visitor_id)) {
      visitorSessions.set(event.visitor_id, new Set());
    }
    visitorSessions.get(event.visitor_id).add(event.session_id);
  });

  const returningVisitors = [...visitorSessions.values()]
    .filter(sessions => sessions.size >= 2).length;

  const customerGrowth = filteredCustomers.reduce((groups, customer) => {
    const key = dateValue(customer.created_at);
    groups[key] = (groups[key] || 0) + 1;
    return groups;
  }, {});

  const audienceActivity = filteredEvents.reduce((groups, event) => {
    groups[event.event_type] = (groups[event.event_type] || 0) + 1;
    return groups;
  }, {});

  const filteredRevenue = revenue.filter(
    item => new Date(item.revenue_date) >= cutoff
  );

  const revenueCurrencies = [...new Set(
    filteredRevenue.map(item => item.currency || 'USD')
  )];

  const revenueByCurrency = revenueCurrencies.map(currency => ({
    currency,
    total: filteredRevenue
      .filter(item => (item.currency || 'USD') === currency)
      .reduce((sum, item) => sum + Number(item.amount || 0), 0)
  }));

  const revenueTotal = revenueByCurrency
    .map(item => `${money(item.total, item.currency)}`)
    .join(' | ') || money(0);

  const revenueBySource = ['AdSense', 'Sponsorship', 'Other'].map(source => ({
    source,
    currencies: revenueCurrencies.map(currency => ({
      currency,
      total: filteredRevenue
        .filter(item => item.source === source && (item.currency || 'USD') === currency)
        .reduce((sum, item) => sum + Number(item.amount || 0), 0)
    })).filter(item => item.total !== 0)
  }));
  const formatRevenueCurrencies = items =>
    items.map(item => money(item.total, item.currency)).join(' | ') || money(0);

  const contentPerformance = useMemo(() => {
    const stats = posts.map(post => {
      const postViews = postViewRows.filter(row => row.post_id === post.id).length;
      const postLikes = postLikeRows.filter(row => row.post_id === post.id).length;
      const postComments = postCommentRows.filter(row => row.post_id === post.id).length;

      return {
        id: post.id,
        title: post.title,
        category: post.category || 'Uncategorized',
        views: postViews,
        likes: postLikes,
        comments: postComments,
        engagement: postViews
          ? ((postLikes + postComments) / postViews) * 100
          : 0
      };
    });

    return {
      all: stats,
      topViewed: [...stats].sort((a, b) => b.views - a.views).slice(0, 10),
      mostLiked: [...stats].sort((a, b) => b.likes - a.likes).slice(0, 10),
      mostCommented: [...stats].sort((a, b) => b.comments - a.comments).slice(0, 10),
      mostEngaging: [...stats].sort((a, b) => b.engagement - a.engagement).slice(0, 10)
    };
  }, [posts, postViewRows, postLikeRows, postCommentRows]);

  const topPages = Object.values(filteredEvents.reduce((acc, event) => {
    if (event.event_type !== 'page_view') return acc;
    const key = event.page_path || '/';
    acc[key] = acc[key] || { path: key, views: 0 };
    acc[key].views += 1;
    return acc;
  }, {})).sort((a, b) => b.views - a.views).slice(0, 8);

  const trafficHistory = useMemo(() => {
    const now = new Date();
    const buckets = [];

    if (trafficRange === 'daily') {
      for (let i = 6; i >= 0; i--) {
        const start = new Date(now);
        start.setHours(0, 0, 0, 0);
        start.setDate(start.getDate() - i);
        const end = new Date(start);
        end.setDate(end.getDate() + 1);
        buckets.push({
          start, end,
          label: start.toLocaleDateString('en-US', { weekday: 'short' })
        });
      }
    } else if (trafficRange === 'weekly') {
      const monday = new Date(now);
      monday.setHours(0, 0, 0, 0);
      monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));

      for (let i = 3; i >= 0; i--) {
        const start = new Date(monday);
        start.setDate(start.getDate() - i * 7);
        const end = new Date(start);
        end.setDate(end.getDate() + 7);
        buckets.push({
          start, end,
          label: start.toLocaleDateString('en-US', {
            month: 'short', day: 'numeric'
          })
        });
      }
    } else {
      for (let i = 11; i >= 0; i--) {
        const start = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const end = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
        buckets.push({
          start, end,
          label: start.toLocaleDateString('en-US', { month: 'short' })
        });
      }
    }

    return buckets.map(bucket => {
      const matching = events.filter(event => {
        const date = new Date(event.created_at);
        return event.event_type === 'page_view' &&
          date >= bucket.start && date < bucket.end;
      });

      return {
        label: bucket.label,
        pageViews: matching.length,
        visitors: new Set(matching.map(event => event.visitor_id)).size
      };
    });
  }, [events, trafficRange]);

  const trafficMax = Math.max(
    1,
    ...trafficHistory.flatMap(item => [item.pageViews, item.visitors])
  );
  const addRevenue = async event => {
    event.preventDefault();
    const amount = Number(revenueForm.amount);
    if (!supabase || revenueForm.amount === '' || !Number.isFinite(amount) || amount < 0) {
      setError('Enter a valid revenue amount (0 or more).');
      return;
    }
    setSaving(true);
    setError('');

    const payload = {
      ...revenueForm,
      amount,
      impressions: revenueForm.impressions === '' ? null : Number(revenueForm.impressions),
      clicks: revenueForm.clicks === '' ? null : Number(revenueForm.clicks),
      description: revenueForm.description.trim(),
    };

    const { error: saveError } = await supabase.from('revenue_entries').insert(payload);
    if (saveError) setError(saveError.message);
    else {
      setRevenueForm({
        source: 'AdSense', amount: '', currency: 'USD',
        description: '', revenue_date: dateValue(new Date()),
        impressions: '', clicks: ''
      });
      await loadData();
    }
    setSaving(false);
  };

  const exportReport = () => {
    const rows = [
      ['Date', 'Source', 'Amount', 'Currency', 'Description', 'Impressions', 'Clicks'],
      ...filteredRevenue.map(item => [
        item.revenue_date, item.source, item.amount, item.currency,
        item.description, item.impressions ?? '', item.clicks ?? ''
      ])
    ];
    const csv = '\ufeff' + rows.map(row => row.map(csvCell).join(',')).join('\n');
    const file = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = `realdocs-revenue-report-${dateValue(new Date())}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const reportRevenue = useMemo(() => {
    const now = new Date();
    return revenue.filter(item => {
      const date = new Date(item.revenue_date);
      if (reportPeriod === 'daily') return dateValue(date) === dateValue(now);
      if (reportPeriod === 'weekly') {
        const start = new Date(now);
        start.setDate(now.getDate() - 7);
        return date >= start;
      }
      if (reportPeriod === 'monthly') {
        return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
      }
      return date.getFullYear() === now.getFullYear();
    });
  }, [revenue, reportPeriod]);

  const reportCurrencies = [...new Set(
    reportRevenue.map(item => item.currency || 'USD')
  )];

  const reportTotal = reportCurrencies.map(currency => money(
    reportRevenue
      .filter(item => (item.currency || 'USD') === currency)
      .reduce((sum, item) => sum + Number(item.amount || 0), 0),
    currency
  )).join(' | ') || money(0);

  if (!loaded) return <section className="studio-statistics"><p>Loading REALDOCS Studio analytics...</p></section>;

  return <section className="studio-statistics">
    <header className="studio-heading">
      <div>
        <p className="eyebrow">REALDOCS STUDIO</p>
        <h2>Statistics Control Room</h2>
        <p>Understand traffic, content, audience and revenue performance.</p>
      </div>
      <button className="outline-button" onClick={loadData} disabled={loading}>
        <RefreshCw size={15} /> {loading ? 'Refreshing...' : 'Refresh data'}
      </button>
    </header>

    <nav className="studio-nav">
      {sections.map(item => {
        const Icon = item.icon;
        return <button key={item.id}
          className={section === item.id ? 'active' : ''}
          onClick={() => setSection(item.id)}>
          <Icon size={16} /> {item.label}
        </button>;
      })}
    </nav>

    {error && <p className="form-message">{error}</p>}

    <div className="studio-period">
      <span>Analytics period</span>
      <select value={period} onChange={event => setPeriod(event.target.value)}>
        <option value="7">Last 7 days</option>
        <option value="30">Last 30 days</option>
        <option value="90">Last 90 days</option>
        <option value="365">Last 12 months</option>
      </select>
    </div>

    {section === 'overview' && <>
      <div className="studio-metrics">
        <Metric icon={Activity} label="Active visitors (last 5 min)" value={number(activeSessions)} />
        <Metric icon={Eye} label="Page views" value={number(pageViews)} note="Selected period" />
        <Metric icon={Users} label="Unique visitors" value={number(visitors)} />
        <Metric icon={DollarSign} label="Recorded revenue" value={revenueTotal} note="Selected period" />
        <Metric icon={Heart} label="Story likes" value={number(likes)} />
        <Metric icon={MessageCircle} label="Comments" value={number(comments)} />
      </div>
      <div className="studio-panel">
        <h3>Revenue by source</h3>
        {revenueBySource.map(item => <div className="studio-data-row" key={item.source}>
          <span>{item.source}</span><strong>{formatRevenueCurrencies(item.currencies)}</strong>
        </div>)}
        {!filteredRevenue.length && <p>No revenue data recorded for this period.</p>}
      </div>
      <div className="studio-panel">
        <h3>Recent comments</h3>
        {commentRows.map(item => <article className="studio-comment" key={item.id}>
          <strong>{item.display_name || 'Reader'}</strong>
          <span>{item.posts?.title || 'Story'}</span>
          <p>{item.body}</p>
        </article>)}
        {!commentRows.length && <p>No comments available.</p>}
      </div>
    </>}

    {section === 'traffic' && <>
      <div className="studio-metrics">
        <Metric icon={Activity} label="Active visitors (last 5 min)" value={number(activeSessions)} />
        <Metric icon={Eye} label="Page views" value={number(pageViews)} />
        <Metric icon={Users} label="Unique visitors" value={number(visitors)} />
        <Metric icon={Globe} label="Tracked events" value={number(filteredEvents.length)} />
      </div>
      <div className="studio-panel studio-traffic-history">
        <h3>Traffic History</h3>
        <div className="studio-traffic-controls">
          <button className={trafficRange === 'daily' ? 'active' : ''} onClick={() => setTrafficRange('daily')}>Daily</button>
          <button className={trafficRange === 'weekly' ? 'active' : ''} onClick={() => setTrafficRange('weekly')}>Weekly</button>
          <button className={trafficRange === 'monthly' ? 'active' : ''} onClick={() => setTrafficRange('monthly')}>Monthly</button>
        </div>
        <div className="studio-traffic-legend">
          <span><i className="studio-traffic-page-key" /> Page Views</span>
          <span><i className="studio-traffic-visitor-key" /> Unique Visitors</span>
        </div>
        <div className="studio-traffic-chart">
          {trafficHistory.map((item, index) => (
            <div className="studio-traffic-column" key={`${item.label}-${index}`}>
              <div className="studio-traffic-bars">
                <span
                  className="studio-traffic-page-bar"
                  style={{ height: `${item.pageViews ? Math.max(5, item.pageViews / trafficMax * 100) : 0}%` }}
                  title={`${item.pageViews} page views`}
                />
                <span
                  className="studio-traffic-visitor-bar"
                  style={{ height: `${item.visitors ? Math.max(5, item.visitors / trafficMax * 100) : 0}%` }}
                  title={`${item.visitors} unique visitors`}
                />
              </div>
              <small>{item.label}</small>
              <strong>{number(item.pageViews)}</strong>
            </div>
          ))}
        </div>
        {!trafficHistory.some(item => item.pageViews > 0) &&
          <p>No traffic data for this period yet. New visits will appear here after analytics consent.</p>}
      </div>      <div className="studio-panel">
        <h3>Most visited pages</h3>
        {topPages.map(page => <div className="studio-data-row" key={page.path}>
          <span>{page.path}</span><strong>{number(page.views)} views</strong>
        </div>)}
        {!topPages.length && <p>No traffic data yet. Visitor analytics will appear after consent-based tracking is connected.</p>}
      </div>
    </>}

    {section === 'content' && <>
      <div className="studio-metrics">
        <Metric icon={FileText} label="Published stories" value={number(posts.length)} />
        <Metric icon={Eye} label="All-time views" value={number(views)} />
        <Metric icon={Heart} label="All-time likes" value={number(likes)} />
        <Metric icon={MessageCircle} label="All-time comments" value={number(comments)} />
      </div>
      <div className="studio-panel">
        <h3>Top Viewed Stories</h3>
        {contentPerformance.topViewed.filter(item => item.views > 0).map((item, index) => (
          <div className="studio-data-row" key={item.id}>
            <span>{index + 1}. {item.title}<small>{item.category}</small></span>
            <strong>{number(item.views)} views</strong>
          </div>
        ))}
        {!contentPerformance.topViewed.some(item => item.views > 0) &&
          <p>No story views recorded yet.</p>}
      </div>

      <div className="studio-panel">
        <h3>Most Liked Stories</h3>
        {contentPerformance.mostLiked.filter(item => item.likes > 0).map((item, index) => (
          <div className="studio-data-row" key={item.id}>
            <span>{index + 1}. {item.title}<small>{item.category}</small></span>
            <strong>{number(item.likes)} likes</strong>
          </div>
        ))}
        {!contentPerformance.mostLiked.some(item => item.likes > 0) &&
          <p>No story likes recorded yet.</p>}
      </div>

      <div className="studio-panel">
        <h3>Most Commented Stories</h3>
        {contentPerformance.mostCommented.filter(item => item.comments > 0).map((item, index) => (
          <div className="studio-data-row" key={item.id}>
            <span>{index + 1}. {item.title}<small>{item.category}</small></span>
            <strong>{number(item.comments)} comments</strong>
          </div>
        ))}
        {!contentPerformance.mostCommented.some(item => item.comments > 0) &&
          <p>No story comments recorded yet.</p>}
      </div>

      <div className="studio-panel">
        <h3>Engagement per Story</h3>
        {contentPerformance.mostEngaging.map(item => (
          <div className="studio-data-row" key={item.id}>
            <span>{item.title}<small>{item.category}</small></span>
            <strong>{item.views ? `${item.engagement.toFixed(1)}%` : '—'}</strong>
          </div>
        ))}
        {!contentPerformance.all.length &&
          <p>No published stories available.</p>}
        <p>Engagement rate = (Likes + Comments) / Views × 100.</p>
      </div>
    </>}

    {section === 'audience' && <>
      <div className="studio-metrics">
        <Metric icon={Users} label="Registered customers" value={number(customerTotal)} />
        <Metric icon={Plus} label="New customers" value={number(newCustomers)} note="Selected period" />
        <Metric icon={Activity} label="Unique visitors" value={number(visitors)} />
        <Metric icon={TrendingUp} label="Returning visitors" value={number(returningVisitors)} note="2+ sessions in selected period" />
      </div>

      <div className="studio-panel">
        <h3>Audience Growth</h3>
        {Object.entries(customerGrowth).sort(([a], [b]) => a.localeCompare(b)).map(([date, total]) =>
          <div className="studio-data-row" key={date}>
            <span>{date}</span>
            <strong>{number(total)} new customers</strong>
          </div>
        )}
        {!Object.keys(customerGrowth).length &&
          <p>No new customer registrations recorded during this period.</p>}
      </div>

      <div className="studio-panel">
        <h3>Visitor activity</h3>
        {Object.entries(audienceActivity).map(([type, total]) =>
          <div className="studio-data-row" key={type}>
            <span>{type.replace(/_/g, ' ')}</span>
            <strong>{number(total)}</strong>
          </div>
        )}
        {!Object.keys(audienceActivity).length &&
          <p>No visitor activity recorded during this period.</p>}
      </div>

      <div className="studio-panel">
        <h3>Audience data</h3>
        <p>Registered customer totals come from REALDOCS account records.</p>
        <p>Visitor activity includes only visitors who accepted analytics tracking.</p>
        <p>Returning visitors are identified by at least two distinct sessions in the selected period.</p>
      </div>
    </>}

    {section === 'revenue' && <>
      <div className="studio-metrics">
        <Metric icon={DollarSign} label="Total recorded revenue" value={revenueTotal} />
        {revenueBySource.map(item =>
          <Metric key={item.source} icon={DollarSign} label={item.source} value={formatRevenueCurrencies(item.currencies)} />
        )}
      </div>
      <div className="studio-panel studio-integration">
        <div><strong>Google AdSense automatic sync</strong><p>Not connected. Manual AdSense entries are available below.</p></div>
        <span>Not connected</span>
      </div>
      <form className="studio-panel studio-revenue-form" onSubmit={addRevenue}>
        <h3><Plus size={18} /> Record revenue</h3>
        <div className="settings-grid">
          <label>Revenue source<select value={revenueForm.source} onChange={e => setRevenueForm({ ...revenueForm, source: e.target.value })}>
            <option>AdSense</option><option>Sponsorship</option><option>Other</option>
          </select></label>
          <label>Amount<input type="number" min="0" step="0.01" required value={revenueForm.amount} onChange={e => setRevenueForm({ ...revenueForm, amount: e.target.value })} /></label>
          <label>Currency<select value={revenueForm.currency} onChange={e => setRevenueForm({ ...revenueForm, currency: e.target.value })}>
            <option>USD</option><option>RWF</option><option>EUR</option><option>GBP</option>
          </select></label>
          <label>Date<input type="date" required value={revenueForm.revenue_date} onChange={e => setRevenueForm({ ...revenueForm, revenue_date: e.target.value })} /></label>
          <label>Impressions<input type="number" min="0" value={revenueForm.impressions} onChange={e => setRevenueForm({ ...revenueForm, impressions: e.target.value })} /></label>
          <label>Clicks<input type="number" min="0" value={revenueForm.clicks} onChange={e => setRevenueForm({ ...revenueForm, clicks: e.target.value })} /></label>
          <label className="wide">Description<input value={revenueForm.description} onChange={e => setRevenueForm({ ...revenueForm, description: e.target.value })} placeholder="Optional details" /></label>
        </div>
        <button className="gold-button" disabled={saving}>{saving ? 'Saving...' : 'Save revenue entry'}</button>
      </form>
      <div className="studio-panel">
        <h3>Revenue history</h3>
        {revenue.slice(0, 100).map(item => <div className="studio-data-row" key={item.id}>
          <span>{item.source} — {item.revenue_date}<small>{item.description}</small></span>
          <strong>{money(item.amount, item.currency)}</strong>
        </div>)}
        {!revenue.length && <p>No revenue entries recorded yet.</p>}
        {revenue.length > 100 && <p>Showing the latest 100 of {number(revenue.length)} entries. Use Export revenue CSV for the full list.</p>}
      </div>
    </>}

    {section === 'reports' && <>
      <div className="studio-panel">
        <h3>Revenue reports</h3>
        <label>Report period<select value={reportPeriod} onChange={e => setReportPeriod(e.target.value)}>
          <option value="daily">Daily</option><option value="weekly">Weekly</option>
          <option value="monthly">Monthly</option><option value="yearly">Yearly</option>
        </select></label>
        <div className="studio-report-total"><span>Recorded revenue</span><strong>{reportTotal}</strong></div>
        <p>{reportRevenue.length} revenue entries in this report.</p>
        <button className="gold-button" onClick={exportReport}><Download size={16} /> Export revenue CSV</button>
      </div>
    </>}

    {section === 'growth' && <>
      <div className="studio-metrics">
        <Metric icon={Eye} label="Page views" value={number(pageViews)} note={historyCovered ? `${percentChange(pageViews, previousPageViews)} vs previous ${days} days` : 'Select 7, 30 or 90 days to compare'} />
        <Metric icon={Users} label="Unique visitors" value={number(visitors)} note={historyCovered ? `${percentChange(visitors, previousVisitors)} vs previous ${days} days` : 'Select 7, 30 or 90 days to compare'} />
        <Metric icon={Plus} label="New customers" value={number(newCustomers)} note={historyCovered ? `${percentChange(newCustomers, previousCustomers)} vs previous ${days} days` : 'Select 7, 30 or 90 days to compare'} />
        <Metric icon={DollarSign} label="Revenue in period" value={revenueTotal} />
        <Metric icon={FileText} label="Published stories" value={number(posts.length)} />
        <Metric icon={Users} label="Registered customers" value={number(customerTotal)} />
      </div>
      <div className="studio-panel">
        <h3>Growth indicators</h3>
        <p>Each percentage compares the selected period with the previous period of the same length. Data is available for the last 12 months.</p>
        <p>Revenue is not compared because entries can use different currencies.</p>
      </div>
    </>}
  </section>;
}











