
import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import {
  symptomsAPI,
  analyticsAPI,
  getApiErrorMessage,
} from '../services/api';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Area,
  AreaChart,
} from 'recharts';

const Dashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [symptoms, setSymptoms] = useState([]);
  const [analytics, setAnalytics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [symptomsError, setSymptomsError] = useState('');
  const [analyticsError, setAnalyticsError] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('dashboard');
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  const [newSymptom, setNewSymptom] = useState({
    symptom_description: '',
    severity: 5,
  });

  const [submitError, setSubmitError] = useState('');

  const fetchData = useCallback(async (showLoader = false) => {
    if (showLoader) {
      setLoading(true);
    }

    try {
      const [symptomsResult, analyticsResult] =
        await Promise.allSettled([
          symptomsAPI.getMyHistory(),
          analyticsAPI.getMyAnalytics(),
        ]);

      if (symptomsResult.status === 'fulfilled') {
        const data = symptomsResult.value?.data;

        if (Array.isArray(data)) {
          setSymptoms(data);
          setSymptomsError('');
        } else {
          setSymptoms([]);
          setSymptomsError(
            'Received an unexpected response when loading symptom history.'
          );
        }
      } else {
        setSymptomsError(
          getApiErrorMessage(
            symptomsResult.reason,
            'Failed to load symptom history. Please try again.'
          )
        );
      }

      if (analyticsResult.status === 'fulfilled') {
        const data = analyticsResult.value?.data;

        if (Array.isArray(data)) {
          setAnalytics(data);
          setAnalyticsError('');
        } else {
          setAnalytics([]);
          setAnalyticsError(
            'Received an unexpected response when loading analytics.'
          );
        }
      } else {
        setAnalyticsError(
          getApiErrorMessage(
            analyticsResult.reason,
            'Failed to load analytics data. Please try again.'
          )
        );
      }
    } catch (error) {
      const message = getApiErrorMessage(
        error,
        'Failed to load dashboard data. Please try again.'
      );

      setSymptomsError(message);
      setAnalyticsError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => fetchData());
  }, [fetchData]);

  const openAddModal = () => {
    setSubmitError('');
    setSuccessMessage('');
    setShowAddModal(true);
  };

  const closeAddModal = () => {
    if (submitting) return;

    setSubmitError('');
    setShowAddModal(false);
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handleAddSymptom = async (e) => {
    e.preventDefault();
    setSubmitError('');

    const trimmedDescription =
      newSymptom.symptom_description.trim();

    if (!trimmedDescription) {
      setSubmitError('Please enter a symptom description.');
      return;
    }

    const severityValue = Number(newSymptom.severity);

    if (
      !Number.isInteger(severityValue) ||
      severityValue < 1 ||
      severityValue > 10
    ) {
      setSubmitError(
        'Severity must be a whole number between 1 and 10.'
      );
      return;
    }

    setSubmitting(true);

    try {
      const response = await symptomsAPI.create({
        symptom_description: trimmedDescription,
        severity: severityValue,
      });

      if (!response?.data || !response.data.id) {
        setSubmitError(
          'Received an unexpected response from the server.'
        );
        return;
      }

      setShowAddModal(false);
      setNewSymptom({
        symptom_description: '',
        severity: 5,
      });
      setSuccessMessage('Symptom added successfully.');

      await fetchData();
    } catch (error) {
      setSubmitError(
        getApiErrorMessage(
          error,
          'Failed to add symptom. Please try again.'
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const handleMenuClick = (section) => {
    setActiveSection(section);
    setSidebarOpen(false);
  };

  const getSeverityDistribution = () => {
    const distribution = {
      Low: 0,
      Medium: 0,
      High: 0,
    };

    symptoms.forEach((symptom) => {
      if (symptom.severity <= 3) {
        distribution.Low++;
      } else if (symptom.severity <= 7) {
        distribution.Medium++;
      } else {
        distribution.High++;
      }
    });

    return [
      {
        name: 'Low (1-3)',
        count: distribution.Low,
        fill: '#10b981',
      },
      {
        name: 'Medium (4-7)',
        count: distribution.Medium,
        fill: '#f59e0b',
      },
      {
        name: 'High (8-10)',
        count: distribution.High,
        fill: '#ef4444',
      },
    ];
  };

  const renderErrorBanner = (message) => (
    <div
      className="alert alert-error"
      role="alert"
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: '1rem',
        flexWrap: 'wrap',
      }}
    >
      <span>{message}</span>

      <button
        type="button"
        onClick={() => fetchData(true)}
        className="btn btn-secondary"
      >
        Retry
      </button>
    </div>
  );

  const renderContent = () => {
    switch (activeSection) {
      case 'dashboard':
        return (
          <>
            <div className="dashboard-header-modern">
              <div>
                <h2 className="welcome-text">
                  Welcome back, {user?.full_name?.split(' ')[0]}!
                </h2>
                <p className="subtitle-text">
                  Here's your health overview
                </p>
              </div>

              <button
                onClick={openAddModal}
                className="btn-modern-primary btn-add-desktop"
              >
                + Add Symptom
              </button>
            </div>

            {symptomsError && renderErrorBanner(symptomsError)}

            {analyticsError &&
              analyticsError !== symptomsError &&
              renderErrorBanner(analyticsError)}

            {successMessage && (
              <div className="alert alert-success" role="status">
                {successMessage}
              </div>
            )}

            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-icon">■</div>
                <div className="stat-info">
                  <h3>Total Logs</h3>
                  <p className="stat-value">
                    {symptomsError ? '—' : symptoms.length}
                  </p>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-icon">■</div>
                <div className="stat-info">
                  <h3>Days Tracked</h3>
                  <p className="stat-value">
                    {analyticsError ? '—' : analytics.length}
                  </p>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-icon">■</div>
                <div className="stat-info">
                  <h3>Avg Severity</h3>
                  <p className="stat-value">
                    {analyticsError
                      ? '—'
                      : analytics.length > 0
                        ? (
                            analytics.reduce(
                              (sum, day) =>
                                sum + day.average_severity,
                              0
                            ) / analytics.length
                          ).toFixed(1)
                        : '0.0'}
                  </p>
                </div>
              </div>
            </div>

            {analytics.length > 0 ? (
              <>
                <div className="chart-card">
                  <h2>Average Severity Trend (Last 30 Days)</h2>

                  <ResponsiveContainer width="100%" height={300}>
                    <AreaChart data={analytics}>
                      <defs>
                        <linearGradient
                          id="colorSeverity"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="5%"
                            stopColor="#2563eb"
                            stopOpacity={0.3}
                          />
                          <stop
                            offset="95%"
                            stopColor="#2563eb"
                            stopOpacity={0}
                          />
                        </linearGradient>
                      </defs>

                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="#e5e7eb"
                      />

                      <XAxis
                        dataKey="date"
                        stroke="#6b7280"
                        style={{ fontSize: '0.75rem' }}
                      />

                      <YAxis
                        domain={[0, 10]}
                        stroke="#6b7280"
                        style={{ fontSize: '0.75rem' }}
                      />

                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#fff',
                          border: '2px solid #000',
                          borderRadius: '8px',
                          fontSize: '0.875rem',
                        }}
                      />

                      <Area
                        type="monotone"
                        dataKey="average_severity"
                        stroke="#2563eb"
                        strokeWidth={3}
                        fill="url(#colorSeverity)"
                        name="Avg Severity"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>

                <div className="chart-card">
                  <h2>Severity Distribution</h2>

                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={getSeverityDistribution()}>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="#e5e7eb"
                      />

                      <XAxis
                        dataKey="name"
                        stroke="#6b7280"
                        style={{ fontSize: '0.75rem' }}
                      />

                      <YAxis
                        stroke="#6b7280"
                        style={{ fontSize: '0.75rem' }}
                      />

                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#fff',
                          border: '2px solid #000',
                          borderRadius: '8px',
                          fontSize: '0.875rem',
                        }}
                      />

                      <Bar
                        dataKey="count"
                        fill="#2563eb"
                        radius={[8, 8, 0, 0]}
                        name="Symptoms"
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </>
            ) : (
              !symptomsError &&
              !analyticsError && (
                <div className="empty-state-card">
                  <p>
                    No symptom logs yet. Click "+ Add Symptom" to start
                    tracking your health trends!
                  </p>
                </div>
              )
            )}
          </>
        );

      case 'symptoms': {
        // Sort a copy so the original React state is not mutated.
        // Oldest records appear first and newest records appear last.
        const sortedSymptoms = [...symptoms].sort(
          (a, b) =>
            new Date(a.timestamp).getTime() -
            new Date(b.timestamp).getTime()
        );

        return (
          <>
            <div className="dashboard-header-modern">
              <div>
                <h2 className="welcome-text">My Symptoms</h2>
                <p className="subtitle-text">
                  View and manage all your symptom logs
                </p>
              </div>

              <button
                onClick={openAddModal}
                className="btn-modern-primary btn-add-desktop"
              >
                + Add Symptom
              </button>
            </div>

            {symptomsError && renderErrorBanner(symptomsError)}

            <div className="symptoms-card">
              <h2>All Symptom Logs ({symptoms.length})</h2>

              {symptomsError && symptoms.length === 0 ? (
                <div className="empty-state">
                  <p>
                    Unable to display symptom logs right now.
                  </p>
                </div>
              ) : symptoms.length === 0 ? (
                <div className="empty-state">
                  <p>
                    No symptoms logged yet. Click "Add Symptom" to
                    get started!
                  </p>
                </div>
              ) : (
                <div
                  style={{
                    width: '100%',
                    overflowX: 'auto',
                    marginTop: '16px',
                  }}
                >
                  <table
                    style={{
                      width: '100%',
                      borderCollapse: 'collapse',
                      textAlign: 'left',
                      minWidth: '550px',
                    }}
                  >
                    <thead>
                      <tr
                        style={{
                          borderBottom: '2px solid #e5e7eb',
                          backgroundColor: '#f8fafc',
                        }}
                      >
                        <th style={{ padding: '14px' }}>
                          Date & Time
                        </th>
                        <th style={{ padding: '14px' }}>
                          Symptom Description
                        </th>
                        <th style={{ padding: '14px' }}>
                          Severity
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {sortedSymptoms.map((symptom) => (
                        <tr
                          key={symptom.id}
                          style={{
                            borderBottom: '1px solid #e5e7eb',
                          }}
                        >
                          <td
                            style={{
                              padding: '14px',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {formatDate(symptom.timestamp)}
                          </td>

                          <td style={{ padding: '14px' }}>
                            {symptom.symptom_description}
                          </td>

                          <td style={{ padding: '14px' }}>
                            <span
                              className={`severity-badge severity-${symptom.severity}`}
                            >
                              {symptom.severity}/10
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        );
      }

      case 'analytics':
        return (
          <>
            <div className="dashboard-header-modern">
              <div>
                <h2 className="welcome-text">Analytics</h2>
                <p className="subtitle-text">
                  Track your symptom trends over time
                </p>
              </div>
            </div>

            {analyticsError && renderErrorBanner(analyticsError)}

            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-icon">📊</div>
                <div className="stat-info">
                  <h3>Total Logs</h3>
                  <p className="stat-value">
                    {symptomsError ? '—' : symptoms.length}
                  </p>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-icon">📅</div>
                <div className="stat-info">
                  <h3>Days Tracked</h3>
                  <p className="stat-value">
                    {analyticsError ? '—' : analytics.length}
                  </p>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-icon">📈</div>
                <div className="stat-info">
                  <h3>Avg Severity</h3>
                  <p className="stat-value">
                    {analyticsError
                      ? '—'
                      : analytics.length > 0
                        ? (
                            analytics.reduce(
                              (sum, day) =>
                                sum + day.average_severity,
                              0
                            ) / analytics.length
                          ).toFixed(1)
                        : '0.0'}
                  </p>
                </div>
              </div>
            </div>

            {analyticsError && analytics.length === 0 ? (
              <div className="empty-state-card">
                <p>Unable to display analytics right now.</p>
              </div>
            ) : analytics.length > 0 ? (
              <div className="chart-card">
                <h2>Symptom Severity Trend (Last 30 Days)</h2>

                <ResponsiveContainer width="100%" height={400}>
                  <LineChart data={analytics}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis domain={[0, 10]} />
                    <Tooltip />

                    <Line
                      type="monotone"
                      dataKey="average_severity"
                      stroke="#2563eb"
                      strokeWidth={3}
                      dot={{ fill: '#2563eb', r: 5 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="empty-state-card">
                <p>
                  No analytics data available yet. Start logging
                  symptoms to see trends!
                </p>
              </div>
            )}
          </>
        );

      case 'settings':
        return (
          <>
            <div className="dashboard-header-modern">
              <div>
                <h2 className="welcome-text">Settings</h2>
                <p className="subtitle-text">
                  Manage your account preferences
                </p>
              </div>
            </div>

            <div className="settings-section">
              <div className="settings-card">
                <h3>Account Information</h3>

                <div className="settings-item">
                  <label>Full Name</label>
                  <p>{user?.full_name}</p>
                </div>

                <div className="settings-item">
                  <label>Patient ID</label>
                  <p>{user?.patient_id}</p>
                </div>

                <div className="settings-item">
                  <label>Username</label>
                  <p>{user?.username}</p>
                </div>

                <div className="settings-item">
                  <label>Email</label>
                  <p>{user?.email}</p>
                </div>
              </div>

              <div className="settings-card">
                <h3>Preferences</h3>

                <div className="settings-item">
                  <label>Notifications</label>
                  <p className="text-muted">Feature coming soon</p>
                </div>

                <div className="settings-item">
                  <label>Data Export</label>
                  <p className="text-muted">Feature coming soon</p>
                </div>
              </div>
            </div>
          </>
        );

      default:
        return null;
    }
  };

  if (loading) {
    return (
      <div className="dashboard-modern">
        <div className="loading">Loading...</div>
      </div>
    );
  }

  return (
    <div className="dashboard-modern">
      {/* Sidebar */}
      <aside className={`sidebar-modern ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <span className="logo-icon">+</span>
            <h2>HealthTrack</h2>
          </div>

          <button
            className="sidebar-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            ✕
          </button>
        </div>

        <div className="sidebar-user">
          <div className="user-avatar">
            {user?.full_name?.charAt(0).toUpperCase()}
          </div>

          <div className="user-details">
            <p className="user-name">{user?.full_name}</p>
            <p className="user-id">ID: {user?.patient_id}</p>
          </div>
        </div>

        <nav className="sidebar-nav">
          <button
            onClick={() => handleMenuClick('dashboard')}
            className={`nav-item ${
              activeSection === 'dashboard' ? 'active' : ''
            }`}
          >
            <span className="nav-icon">◆</span>
            <span>Dashboard</span>
          </button>

          <button
            onClick={() => handleMenuClick('symptoms')}
            className={`nav-item ${
              activeSection === 'symptoms' ? 'active' : ''
            }`}
          >
            <span className="nav-icon">◇</span>
            <span>My Symptoms</span>
          </button>

          <button
            onClick={() => handleMenuClick('analytics')}
            className={`nav-item ${
              activeSection === 'analytics' ? 'active' : ''
            }`}
          >
            <span className="nav-icon">◆</span>
            <span>Analytics</span>
          </button>

          <button
            onClick={() => handleMenuClick('settings')}
            className={`nav-item ${
              activeSection === 'settings' ? 'active' : ''
            }`}
          >
            <span className="nav-icon">◇</span>
            <span>Settings</span>
          </button>
        </nav>

        <div className="sidebar-footer">
          <button onClick={handleLogout} className="btn-logout">
            <span className="nav-icon">←</span>
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main Content */}
      <main className="dashboard-main">
        <div className="dashboard-topbar">
          <button
            className="hamburger-btn"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            aria-label="Toggle sidebar"
          >
            <span></span>
            <span></span>
            <span></span>
          </button>

          <h1 className="page-title">
            {activeSection.charAt(0).toUpperCase() +
              activeSection.slice(1)}
          </h1>

          <button
            onClick={openAddModal}
            className="btn-add-mobile"
          >
            +
          </button>
        </div>

        <div className="dashboard-content-modern">
          {renderContent()}
        </div>
      </main>

      {/* Add Symptom Modal */}
      {showAddModal && (
        <div className="modal-overlay" onClick={closeAddModal}>
          <div
            className="modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h2>Add New Symptom</h2>

              <button
                onClick={closeAddModal}
                className="close-btn"
                disabled={submitting}
              >
                ×
              </button>
            </div>

            {submitError && (
              <div className="alert alert-error">
                {submitError}
              </div>
            )}

            <form
              onSubmit={handleAddSymptom}
              className="modal-form"
            >
              <div className="form-group">
                <label htmlFor="symptom_description">
                  Symptom Description
                </label>

                <textarea
                  id="symptom_description"
                  value={newSymptom.symptom_description}
                  onChange={(e) =>
                    setNewSymptom({
                      ...newSymptom,
                      symptom_description: e.target.value,
                    })
                  }
                  placeholder="Describe your symptom (e.g., Headache with nausea)"
                  required
                  rows={3}
                />
              </div>

              <div className="form-group">
                <label htmlFor="severity">
                  Severity: {newSymptom.severity}/10
                </label>

                <input
                  type="range"
                  id="severity"
                  min="1"
                  max="10"
                  value={newSymptom.severity}
                  onChange={(e) =>
                    setNewSymptom({
                      ...newSymptom,
                      severity: parseInt(e.target.value, 10),
                    })
                  }
                  className="severity-slider"
                />

                <div className="severity-labels">
                  <span>Mild</span>
                  <span>Moderate</span>
                  <span>Severe</span>
                </div>
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  onClick={closeAddModal}
                  className="btn btn-secondary"
                  disabled={submitting}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? (
                    <span className="btn-loader">
                      <span className="spinner"></span>
                      Adding...
                    </span>
                  ) : (
                    'Add Symptom'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
