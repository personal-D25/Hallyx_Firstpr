import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Network } from 'lucide-react';
import { getWorkflows } from '../api/axios';
import WorkflowTable from '../components/WorkflowTable';
import useGsapEntrance from '../hooks/useGsapEntrance';

const WorkflowListPage = () => {
  const navigate      = useNavigate();
  const [workflows,   setWorkflows]   = useState([]);
  const [total,       setTotal]       = useState(0);
  const [page,        setPage]        = useState(1);
  const [totalPages,  setTotalPages]  = useState(1);
  const [loading,     setLoading]     = useState(true);
  const [search,      setSearch]      = useState('');
  const [filter,      setFilter]      = useState('');
  const searchTimer                   = useRef(null);

  useGsapEntrance('.workflow-row', { stagger: 0.06 });

  const fetchWorkflows = useCallback(async (p = page, s = search, f = filter) => {
    setLoading(true);
    try {
      const params = { page: p, limit: 10 };
      if (s)     params.search    = s;
      if (f)     params.is_active = f;
      const res = await getWorkflows(params);
      const d   = res.data || res;
      setWorkflows(d.workflows || []);
      setTotal(d.total || 0);
      setTotalPages(d.totalPages || 1);
    } catch {
      // handled by axios
    } finally {
      setLoading(false);
    }
  }, [page, search, filter]);

  useEffect(() => { fetchWorkflows(page, search, filter); }, [page, filter]);

  const handleSearch = (val) => {
    setSearch(val);
    clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => { setPage(1); fetchWorkflows(1, val, filter); }, 300);
  };

  const handleFilter = (val) => {
    setFilter(val);
    setPage(1);
  };

  return (
    <div className="page-wrapper">
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 32 }}>
        <div>
          <h1 className="page-title">Workflows</h1>
          <p className="page-subtitle">Manage, configure, and execute your automated workflows</p>
        </div>
        <button className="btn-primary" onClick={() => navigate('/workflows/new')} style={{ marginTop: 4 }}>
          <Plus size={16} /> Create Workflow
        </button>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
          <Search size={14} color="var(--text-muted)" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
          <input
            className="glass-input"
            placeholder="Search workflows..."
            value={search}
            onChange={(e) => handleSearch(e.target.value)}
            style={{ paddingLeft: 36 }}
          />
        </div>
        <select
          className="glass-input"
          value={filter}
          onChange={(e) => handleFilter(e.target.value)}
          style={{ width: 160 }}
        >
          <option value="">All Workflows</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
      </div>

      {/* Content */}
      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 200 }}>
          <div className="spinner" style={{ width: 32, height: 32 }} />
        </div>
      ) : workflows.length === 0 ? (
        <div className="glass-panel" style={{ padding: 0 }}>
          <div className="empty-state">
            <Network size={48} />
            <h3>No workflows yet</h3>
            <p>Create your first workflow to get started with automation</p>
            <button className="btn-primary" onClick={() => navigate('/workflows/new')}>
              <Plus size={16} /> Create your first workflow
            </button>
          </div>
        </div>
      ) : (
        <WorkflowTable
          workflows={workflows}
          total={total}
          page={page}
          totalPages={totalPages}
          onPageChange={(p) => setPage(p)}
          onRefresh={() => fetchWorkflows(page, search, filter)}
        />
      )}
    </div>
  );
};

export default WorkflowListPage;
