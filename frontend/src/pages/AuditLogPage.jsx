import React, { useState, useEffect, useRef } from 'react';
import { Filter, Search, Calendar } from 'lucide-react';
import { getExecutions } from '../api/axios';
import AuditLog from '../components/AuditLog';
import useGsapEntrance from '../hooks/useGsapEntrance';

const AuditLogPage = () => {
  const [executions,  setExecutions]  = useState([]);
  const [total,       setTotal]       = useState(0);
  const [page,        setPage]        = useState(1);
  const [totalPages,  setTotalPages]  = useState(1);
  const [loading,     setLoading]     = useState(true);

  // Filter state
  const [status,    setStatus]   = useState('');
  const [search,    setSearch]   = useState('');
  const [dateFrom,  setDateFrom] = useState('');
  const [dateTo,    setDateTo]   = useState('');

  const searchTimer = useRef(null);

  useGsapEntrance('.audit-row', { stagger: 0.04 });

  const fetchExecutions = async (p = page, s = status, q = search, df = dateFrom, dt = dateTo) => {
    setLoading(true);
    try {
      const params = { page: p, limit: 10 };
      if (s)  params.status    = s;
      if (df) params.date_from = df;
      if (dt) params.date_to   = dt;
      const res = await getExecutions(params);
      const d   = res.data || res;
      setExecutions(d.executions || []);
      setTotal(d.total || 0);
      setTotalPages(d.totalPages || 1);
    } catch {
      // handled by axios
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchExecutions(); }, []);

  const handleApply = () => {
    setPage(1);
    fetchExecutions(1, status, search, dateFrom, dateTo);
  };

  return (
    <div className="page-wrapper">
      {/* Header */}
      <div style={{ marginBottom: 32 }}>
        <h1 className="page-title">Audit Log</h1>
        <p className="page-subtitle">Complete execution history across all workflows</p>
      </div>

      {/* Filters bar */}
      <div className="glass-panel" style={{ padding: 20, marginBottom: 20 }}>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          {/* Status */}
          <div className="form-group" style={{ flex: 1, minWidth: 150 }}>
            <label className="form-label"><Filter size={12} /> Status</label>
            <select className="glass-input" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All Statuses</option>
              <option value="completed">Completed</option>
              <option value="failed">Failed</option>
              <option value="in_progress">In Progress</option>
              <option value="canceled">Canceled</option>
              <option value="pending">Pending</option>
            </select>
          </div>

          {/* Date from */}
          <div className="form-group" style={{ flex: 1, minWidth: 150 }}>
            <label className="form-label"><Calendar size={12} /> Date From</label>
            <input type="date" className="glass-input" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} style={{ colorScheme: 'dark' }} />
          </div>

          {/* Date to */}
          <div className="form-group" style={{ flex: 1, minWidth: 150 }}>
            <label className="form-label"><Calendar size={12} /> Date To</label>
            <input type="date" className="glass-input" value={dateTo} onChange={(e) => setDateTo(e.target.value)} style={{ colorScheme: 'dark' }} />
          </div>

          {/* Apply */}
          <button className="btn-primary" onClick={handleApply} style={{ flexShrink: 0, alignSelf: 'flex-end' }}>
            <Search size={14} /> Apply Filters
          </button>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 200 }}>
          <div className="spinner" style={{ width: 32, height: 32 }} />
        </div>
      ) : executions.length === 0 ? (
        <div className="glass-panel">
          <div className="empty-state">
            <Search size={48} />
            <h3>No executions found</h3>
            <p>Try adjusting your filters or execute a workflow to get started</p>
          </div>
        </div>
      ) : (
        <AuditLog
          executions={executions}
          total={total}
          page={page}
          totalPages={totalPages}
          onPageChange={(p) => { setPage(p); fetchExecutions(p, status, search, dateFrom, dateTo); }}
        />
      )}
    </div>
  );
};

export default AuditLogPage;
