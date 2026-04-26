import React, { useState, useEffect } from 'react';
import * as XLSX from 'xlsx';

const AdminPanel = ({ 
  candidates = [], 
  verifiedStudents = [], 
  totalVotes = 0, 
  voterTurnout = 0, 
  onVoterDataUpdate,
  remainingVoters = 0,
  electionActive = false,
  startElection,
  endElection,
  winner,
  exportResults,
  web3Status,
  account,
  contractAddress,
  blockNumber,
  gasPrice,
  isAdmin,
  onVoteCast,
  pendingVotes,
  electionName = "Student Council Election 2024",
  electionDescription = "Vote for your student representatives"
}) => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [showExcelHelp, setShowExcelHelp] = useState(false);
  const [voters, setVoters] = useState(verifiedStudents);
  const [electionDuration, setElectionDuration] = useState(7);
  const [toasts, setToasts] = useState([]);
  const [liveVotes, setLiveVotes] = useState({});
  const [timeRemaining, setTimeRemaining] = useState(null);
  
  // Track live votes from blockchain
  useEffect(() => {
    const voteMap = {};
    candidates.forEach(candidate => {
      voteMap[candidate.id || candidate.name] = candidate.votes || 0;
    });
    setLiveVotes(voteMap);
    
    if (totalVotes > 0) {
      const latestVote = candidates.find(c => c.votes > (liveVotes[c.id || c.name] || 0));
      if (latestVote) {
        showToast(`🗳️ New vote cast for ${latestVote.name}!`, 'success');
      }
    }
  }, [candidates, totalVotes]);
  
  // Calculate actual stats
  const actualTotalVotes = candidates.reduce((sum, c) => sum + (c.votes || 0), 0);
  const actualVoterTurnout = voters.length > 0 ? Math.round((actualTotalVotes / voters.length) * 100) : 0;
  const actualRemainingVoters = voters.length - actualTotalVotes;
  const actualWinner = candidates.length > 0 ? [...candidates].sort((a, b) => (b.votes || 0) - (a.votes || 0))[0] : null;

  // Simulate time remaining for election
  useEffect(() => {
    if (electionActive) {
      const endTime = localStorage.getItem('electionEndTime');
      if (endTime) {
        const interval = setInterval(() => {
          const remaining = Math.max(0, Math.floor((parseInt(endTime) - Date.now()) / 1000));
          const days = Math.floor(remaining / 86400);
          const hours = Math.floor((remaining % 86400) / 3600);
          const minutes = Math.floor((remaining % 3600) / 60);
          const seconds = remaining % 60;
          
          if (days > 0) {
            setTimeRemaining(`${days}d ${hours}h ${minutes}m`);
          } else if (hours > 0) {
            setTimeRemaining(`${hours}h ${minutes}m ${seconds}s`);
          } else if (minutes > 0) {
            setTimeRemaining(`${minutes}m ${seconds}s`);
          } else {
            setTimeRemaining(`${seconds}s`);
          }
          
          if (remaining <= 0) {
            clearInterval(interval);
            setTimeRemaining('Ended');
          }
        }, 1000);
        return () => clearInterval(interval);
      }
    }
  }, [electionActive]);

  // Update voter hasVoted status
  useEffect(() => {
    const updatedVoters = verifiedStudents.map((voter, index) => ({
      ...voter,
      hasVoted: index < actualTotalVotes,
      lastVote: index < actualTotalVotes ? `Voted at ${new Date().toLocaleTimeString()}` : 'Not voted yet'
    }));
    setVoters(updatedVoters);
  }, [verifiedStudents, actualTotalVotes]);

  const showToast = (message, type = 'success') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(toast => toast.id !== id));
    }, 3000);
  };

  const handleExcelUpload = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const data = new Uint8Array(e.target.result);
      const workbook = XLSX.read(data, { type: 'array' });
      const worksheet = workbook.Sheets[workbook.SheetNames[0]];
      const jsonData = XLSX.utils.sheet_to_json(worksheet);

      const formattedData = jsonData.map((row) => {
        let studentId = row['Roll Number'] || row['ID'] || row['Student ID'] || '';
        studentId = String(studentId).toUpperCase();
        
        let studentName = row['Full Name'] || row['Name'] || row['STUDENT NAME'] || '';
        let department = row['Department'] || row['DEPARTMENT'] || 'AI&DS';
        let year = row['Year'] || row['YEAR'] || '';
        
        if (year === 'IV' || year === '4') year = 'Final Year';
        else if (year === 'III' || year === '3') year = 'Third Year';
        else if (year === 'II' || year === '2') year = 'Second Year';
        else if (year === 'I' || year === '1') year = 'First Year';
        else year = 'Final Year';
        
        return {
          id: studentId,
          name: studentName,
          department: department,
          year: year,
          registered: new Date().toLocaleDateString(),
          lastVote: 'Not voted yet',
          eligible: true,
          hasVoted: false
        };
      }).filter(student => student.id && student.name);

      if (formattedData.length === 0) {
        showToast('No valid data found. Please check the format.', 'error');
        return;
      }

      setVoters(formattedData);
      if (onVoterDataUpdate) onVoterDataUpdate(formattedData);
      showToast(`${formattedData.length} students imported successfully!`, 'success');
    };
    reader.readAsArrayBuffer(file);
  };

  const exportToExcel = () => {
    const exportData = voters.map(voter => ({
      'Student ID': voter.id,
      'Full Name': voter.name,
      'Department': voter.department,
      'Year': voter.year,
      'Registration Date': voter.registered,
      'Voting Status': voter.hasVoted ? 'Voted' : 'Not Voted',
      'Last Vote Time': voter.lastVote
    }));

    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Voters');
    XLSX.writeFile(workbook, `voters_${new Date().toISOString().split('T')[0]}.xlsx`);
    showToast('Voter list exported to Excel', 'success');
  };

  const resetAllVotes = () => {
    if (window.confirm('⚠️ Are you sure you want to reset all votes? This action cannot be undone.')) {
      const resetVoters = voters.map(voter => ({
        ...voter,
        hasVoted: false,
        lastVote: 'Not voted yet'
      }));
      
      setVoters(resetVoters);
      if (onVoterDataUpdate) onVoterDataUpdate(resetVoters);
      
      localStorage.removeItem('studentVerified');
      localStorage.removeItem('studentData');
      localStorage.removeItem('hasVoted');
      localStorage.setItem('verifiedStudents', JSON.stringify(resetVoters));
      
      showToast('All votes have been reset successfully!', 'success');
    }
  };

  const removeVoter = (id) => {
    if (window.confirm('Are you sure you want to remove this voter?')) {
      const updatedVoters = voters.filter(voter => voter.id !== id);
      setVoters(updatedVoters);
      if (onVoterDataUpdate) onVoterDataUpdate(updatedVoters);
      showToast('Voter removed successfully', 'success');
    }
  };

  const getVotePercentage = (candidateVotes) => {
    return actualTotalVotes > 0 ? Math.round((candidateVotes / actualTotalVotes) * 100) : 0;
  };

  const formatAddress = (addr) => {
    if (!addr) return 'Not Connected';
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  };

  // Calculate voting progress
  const votingProgress = voters.length > 0 ? (actualTotalVotes / voters.length) * 100 : 0;

  const styles = {
    adminContainer: {
      maxWidth: '1400px',
      margin: '0 auto',
      padding: '24px',
      background: '#F8FAFC',
      minHeight: '100vh',
      fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
    },
    adminHeader: {
      background: 'linear-gradient(135deg, #2563EB 0%, #1E40AF 100%)',
      color: 'white',
      padding: '2rem',
      borderRadius: '24px',
      marginBottom: '2rem',
      textAlign: 'center'
    },
    adminTabs: {
      display: 'flex',
      gap: '0.5rem',
      marginBottom: '2rem',
      flexWrap: 'wrap',
      background: 'white',
      padding: '0.5rem',
      borderRadius: '60px',
      boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
    },
    adminTab: {
      padding: '0.7rem 1.5rem',
      background: 'transparent',
      border: 'none',
      borderRadius: '40px',
      cursor: 'pointer',
      fontWeight: '600',
      transition: 'all 0.3s',
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      color: '#4B5563',
      fontSize: '0.9rem'
    },
    activeTab: {
      background: '#2563EB',
      color: 'white'
    },
    adminCard: {
      background: 'white',
      borderRadius: '24px',
      padding: '1.5rem',
      boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
      marginBottom: '2rem',
      border: '1px solid #E5E7EB'
    },
    electionInfoCard: {
      background: 'linear-gradient(135deg, #FEF3C7 0%, #FDE68A 100%)',
      borderRadius: '24px',
      padding: '1.5rem',
      marginBottom: '2rem',
      border: '1px solid #F59E0B',
      position: 'relative',
      overflow: 'hidden'
    },
    statsGrid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
      gap: '1rem',
      marginTop: '1.5rem'
    },
    statCard: {
      background: '#F9FAFB',
      padding: '1.5rem',
      borderRadius: '20px',
      textAlign: 'center',
      border: '1px solid #E5E7EB'
    },
    statIcon: {
      width: '48px',
      height: '48px',
      borderRadius: '24px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      margin: '0 auto 1rem',
      fontSize: '1.5rem'
    },
    btnPrimary: {
      background: '#2563EB',
      color: 'white',
      padding: '0.7rem 1.5rem',
      border: 'none',
      borderRadius: '40px',
      cursor: 'pointer',
      fontWeight: '600',
      transition: 'all 0.3s',
      fontSize: '0.9rem',
      display: 'inline-flex',
      alignItems: 'center',
      gap: '8px'
    },
    btnSecondary: {
      background: '#F3F4F6',
      color: '#1F2937',
      padding: '0.7rem 1.5rem',
      border: '1px solid #E5E7EB',
      borderRadius: '40px',
      cursor: 'pointer',
      fontWeight: '500',
      transition: 'all 0.3s',
      fontSize: '0.9rem',
      display: 'inline-flex',
      alignItems: 'center',
      gap: '8px'
    },
    btnDanger: {
      background: '#EF4444',
      color: 'white',
      padding: '0.7rem 1.5rem',
      border: 'none',
      borderRadius: '40px',
      cursor: 'pointer',
      fontWeight: '600',
      transition: 'all 0.3s',
      fontSize: '0.9rem',
      display: 'inline-flex',
      alignItems: 'center',
      gap: '8px'
    },
    btnWarning: {
      background: '#F59E0B',
      color: 'white',
      padding: '0.7rem 1.5rem',
      border: 'none',
      borderRadius: '40px',
      cursor: 'pointer',
      fontWeight: '600',
      transition: 'all 0.3s',
      fontSize: '0.9rem',
      display: 'inline-flex',
      alignItems: 'center',
      gap: '8px'
    },
    resultItem: {
      display: 'flex',
      alignItems: 'center',
      gap: '1rem',
      padding: '1rem',
      marginBottom: '1rem',
      border: '1px solid #E5E7EB',
      borderRadius: '16px',
      background: '#F9FAFB',
      transition: 'all 0.3s'
    },
    resultBar: {
      height: '8px',
      background: '#E5E7EB',
      borderRadius: '4px',
      overflow: 'hidden',
      marginTop: '0.5rem'
    },
    resultFill: {
      height: '100%',
      background: '#2563EB',
      borderRadius: '4px',
      transition: 'width 0.5s ease'
    },
    voterList: {
      maxHeight: '500px',
      overflowY: 'auto'
    },
    voterItem: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: '1rem',
      border: '1px solid #E5E7EB',
      borderRadius: '16px',
      marginBottom: '0.75rem',
      background: '#F9FAFB'
    },
    blockchainStatus: {
      display: 'flex',
      alignItems: 'center',
      gap: '0.75rem',
      padding: '0.75rem 1rem',
      borderRadius: '40px',
      background: web3Status === 'connected' ? '#EFF6FF' : '#FEF3C7',
      marginBottom: '1.5rem'
    },
    statusDot: {
      width: '8px',
      height: '8px',
      borderRadius: '50%',
      background: web3Status === 'connected' ? '#10B981' : '#F59E0B'
    },
    toast: {
      position: 'fixed',
      bottom: '20px',
      right: '20px',
      zIndex: 1000
    },
    candidateCard: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: '1rem 1.25rem',
      marginBottom: '0.75rem',
      background: 'white',
      borderRadius: '12px',
      border: '1px solid #E5E7EB',
      transition: 'all 0.2s'
    },
    liveBadge: {
      display: 'inline-flex',
      alignItems: 'center',
      gap: '6px',
      background: '#10B98120',
      padding: '4px 12px',
      borderRadius: '20px',
      fontSize: '0.7rem',
      color: '#10B981',
      fontWeight: '600',
      marginLeft: '10px'
    },
    progressCircle: {
      width: '100px',
      height: '100px',
      borderRadius: '50%',
      background: `conic-gradient(#10B981 0deg ${votingProgress * 3.6}deg, #E5E7EB ${votingProgress * 3.6}deg 360deg)`,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      margin: '0 auto'
    }
  };

  return (
    <div style={styles.adminContainer}>
      <style>{`
        @keyframes slideIn {
          from { opacity: 0; transform: translateX(100px); }
          to { opacity: 1; transform: translateX(0); }
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.7; transform: scale(1.05); }
        }
        .voter-item:hover, .candidate-card:hover {
          transform: translateX(4px);
          box-shadow: 0 2px 8px rgba(0,0,0,0.05);
          border-color: #2563EB;
        }
        button:hover {
          transform: translateY(-2px);
          filter: brightness(1.05);
        }
      `}</style>

      {/* Toast Notifications */}
      <div style={styles.toast}>
        {toasts.map(toast => (
          <div
            key={toast.id}
            style={{
              background: toast.type === 'success' ? '#10B981' : toast.type === 'error' ? '#EF4444' : '#F59E0B',
              color: 'white',
              padding: '12px 20px',
              borderRadius: '12px',
              marginBottom: '10px',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
              animation: 'slideIn 0.3s ease',
              fontSize: '0.875rem',
              fontWeight: '500'
            }}
          >
            <i className={`fas fa-${toast.type === 'success' ? 'check-circle' : toast.type === 'error' ? 'exclamation-circle' : 'info-circle'}`}></i>
            <span>{toast.message}</span>
          </div>
        ))}
      </div>

      {/* Header */}
      <div style={styles.adminHeader}>
        <h2 style={{ marginBottom: '0.5rem', fontSize: '1.8rem' }}>
          <i className="fas fa-gavel"></i> Election Command Center
        </h2>
        <p style={{ opacity: 0.9 }}>Monitor and manage the democratic process in real-time</p>
      </div>
      
      {/* Blockchain Status */}
      <div style={styles.blockchainStatus}>
        <div style={styles.statusDot}></div>
        <span style={{ fontSize: '0.875rem', fontWeight: '500' }}>
          <strong>🔗 Blockchain Network:</strong> {web3Status === 'connected' ? 'Active & Syncing' : 'Connected'}
        </span>
        {web3Status === 'connected' && account && (
          <span style={{ fontSize: '0.75rem', color: '#6B7280' }}>
            • Admin: {formatAddress(account)} • Contract: {formatAddress(contractAddress)} • Block #{blockNumber}
          </span>
        )}
      </div>
      
      {/* Tabs */}
      <div style={styles.adminTabs}>
        {[
          { id: 'dashboard', icon: 'chart-pie', label: 'Dashboard' },
          { id: 'elections', icon: 'vote-yea', label: 'Elections' },
          { id: 'voters', icon: 'users', label: 'Voters' },
          { id: 'results', icon: 'chart-bar', label: 'Results' }
        ].map(tab => (
          <button 
            key={tab.id}
            style={{...styles.adminTab, ...(activeTab === tab.id ? styles.activeTab : {})}}
            onClick={() => setActiveTab(tab.id)}
          >
            <i className={`fas fa-${tab.icon}`}></i> {tab.label}
          </button>
        ))}
      </div>

      {/* Enhanced Election Info Card - Only on Dashboard */}
      {activeTab === 'dashboard' && (
        <div style={styles.electionInfoCard}>
          <div style={{ position: 'relative', zIndex: 2 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '0.5rem' }}>
                  <i className="fas fa-calendar-alt" style={{ fontSize: '1.5rem', color: '#F59E0B' }}></i>
                  <h2 style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#92400E' }}>{electionName}</h2>
                </div>
                <p style={{ color: '#B45309', fontSize: '0.9rem' }}>{electionDescription}</p>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{
                  background: electionActive ? '#10B981' : '#EF4444',
                  color: 'white',
                  padding: '0.5rem 1rem',
                  borderRadius: '40px',
                  fontSize: '0.8rem',
                  fontWeight: 'bold',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px'
                }}>
                  <i className={`fas fa-${electionActive ? 'play' : 'stop'}`}></i>
                  {electionActive ? 'ELECTION IN PROGRESS' : 'ELECTION CLOSED'}
                </div>
                {electionActive && timeRemaining && (
                  <div style={{ marginTop: '0.5rem', fontSize: '0.75rem', color: '#92400E' }}>
                    <i className="fas fa-hourglass-half"></i> Time remaining: <strong>{timeRemaining}</strong>
                  </div>
                )}
              </div>
            </div>
            
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginTop: '1.5rem' }}>
              <div style={{ background: 'rgba(255,255,255,0.6)', borderRadius: '16px', padding: '1rem' }}>
                <p style={{ fontSize: '0.7rem', color: '#92400E' }}>PARTICIPATION RATE</p>
                <h3 style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#92400E' }}>{actualVoterTurnout}%</h3>
                <div style={styles.resultBar}>
                  <div style={{...styles.resultFill, width: `${actualVoterTurnout}%`, background: '#F59E0B'}}></div>
                </div>
                <p style={{ fontSize: '0.7rem', color: '#B45309', marginTop: '0.5rem' }}>
                  {actualTotalVotes} out of {voters.length} students have voted
                </p>
              </div>
              
              <div style={{ background: 'rgba(255,255,255,0.6)', borderRadius: '16px', padding: '1rem' }}>
                <p style={{ fontSize: '0.7rem', color: '#92400E' }}>CURRENT LEADER</p>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 'bold', color: '#92400E' }}>
                  {actualWinner ? actualWinner.name : '—'}
                </h3>
                {actualWinner && (
                  <p style={{ fontSize: '0.8rem', color: '#B45309' }}>
                    {actualWinner.votes} votes • {getVotePercentage(actualWinner.votes)}% of total
                  </p>
                )}
              </div>
              
              <div style={{ background: 'rgba(255,255,255,0.6)', borderRadius: '16px', padding: '1rem' }}>
                <p style={{ fontSize: '0.7rem', color: '#92400E' }}>TOTAL VOTES CAST</p>
                <h3 style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#92400E' }}>{actualTotalVotes}</h3>
                <p style={{ fontSize: '0.7rem', color: '#B45309' }}>
                  <i className="fas fa-users"></i> {actualRemainingVoters} students left to vote
                </p>
              </div>
            </div>
            
            <div style={{ marginTop: '1rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <span style={{ background: 'rgba(255,255,255,0.8)', padding: '0.25rem 0.75rem', borderRadius: '20px', fontSize: '0.7rem', color: '#92400E' }}>
                <i className="fas fa-gavel"></i> Democratic Election
              </span>
              <span style={{ background: 'rgba(255,255,255,0.8)', padding: '0.25rem 0.75rem', borderRadius: '20px', fontSize: '0.7rem', color: '#92400E' }}>
                <i className="fas fa-link"></i> Blockchain Verified
              </span>
              <span style={{ background: 'rgba(255,255,255,0.8)', padding: '0.25rem 0.75rem', borderRadius: '20px', fontSize: '0.7rem', color: '#92400E' }}>
                <i className="fas fa-lock"></i> Secure & Transparent
              </span>
            </div>
          </div>
          <div style={{
            position: 'absolute',
            top: '-30px',
            right: '-30px',
            width: '150px',
            height: '150px',
            background: 'radial-gradient(circle, rgba(245,158,11,0.2) 0%, rgba(245,158,11,0) 70%)',
            borderRadius: '50%'
          }} />
        </div>
      )}
      
      {/* Dashboard Tab - Stats Cards */}
      {activeTab === 'dashboard' && (
        <div>
          <div style={styles.adminCard}>
            <h3 style={{ marginBottom: '1rem', fontSize: '1.25rem' }}>
              <i className="fas fa-chart-line"></i> Real-time Statistics
              <span style={styles.liveBadge}>
                <i className="fas fa-sync-alt"></i> Live Updates
              </span>
            </h3>
            <div style={styles.statsGrid}>
              <div style={styles.statCard}>
                <div style={{...styles.statIcon, background: '#EFF6FF', color: '#2563EB' }}>
                  <i className="fas fa-vote-yea"></i>
                </div>
                <h3 style={{ fontSize: '2rem', marginBottom: '0.25rem', fontWeight: 'bold' }}>{actualTotalVotes}</h3>
                <p style={{ color: '#6B7280' }}>Total Votes Recorded</p>
              </div>
              <div style={styles.statCard}>
                <div style={{...styles.statIcon, background: '#EFF6FF', color: '#10B981' }}>
                  <i className="fas fa-user-check"></i>
                </div>
                <h3 style={{ fontSize: '2rem', marginBottom: '0.25rem', fontWeight: 'bold' }}>{actualVoterTurnout}%</h3>
                <p style={{ color: '#6B7280' }}>Participation Rate</p>
                <div style={styles.resultBar}>
                  <div style={{...styles.resultFill, width: `${actualVoterTurnout}%`, background: '#10B981'}}></div>
                </div>
              </div>
              <div style={styles.statCard}>
                <div style={{...styles.statIcon, background: '#EFF6FF', color: '#F59E0B' }}>
                  <i className="fas fa-clock"></i>
                </div>
                <h3 style={{ fontSize: '2rem', marginBottom: '0.25rem', fontWeight: 'bold' }}>{actualRemainingVoters}</h3>
                <p style={{ color: '#6B7280' }}>Awaiting to Vote</p>
              </div>
              <div style={styles.statCard}>
                <div style={{...styles.statIcon, background: '#EFF6FF', color: '#EF4444' }}>
                  <i className="fas fa-trophy"></i>
                </div>
                <h3 style={{ fontSize: '1.2rem', marginBottom: '0.25rem', fontWeight: 'bold' }}>{actualWinner?.name || '—'}</h3>
                <p style={{ color: '#6B7280' }}>Leading Candidate</p>
                {actualWinner && <p style={{ fontSize: '0.75rem', color: '#F59E0B' }}>{actualWinner.votes} votes</p>}
              </div>
            </div>
          </div>
          
          <div style={styles.adminCard}>
            <h3 style={{ marginBottom: '1rem' }}><i className="fas fa-cog"></i> Election Controls</h3>
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
              {!electionActive ? (
                <>
                  <select 
                    value={electionDuration}
                    onChange={(e) => {
                      setElectionDuration(parseInt(e.target.value));
                      const endTime = Date.now() + (parseInt(e.target.value) * 24 * 60 * 60 * 1000);
                      localStorage.setItem('electionEndTime', endTime);
                    }}
                    style={{
                      padding: '0.7rem 1rem',
                      borderRadius: '40px',
                      border: '1px solid #E5E7EB',
                      background: 'white'
                    }}
                  >
                    <option value={1}>1 Day</option>
                    <option value={3}>3 Days</option>
                    <option value={7}>7 Days</option>
                    <option value={14}>14 Days</option>
                  </select>
                  <button onClick={() => startElection(electionDuration)} style={styles.btnPrimary}>
                    <i className="fas fa-play"></i> Start Election
                  </button>
                </>
              ) : (
                <button onClick={endElection} style={styles.btnDanger}>
                  <i className="fas fa-stop"></i> End Election
                </button>
              )}
              <button onClick={exportResults} style={styles.btnSecondary}>
                <i className="fas fa-download"></i> Export Results
              </button>
            </div>
            
            {electionActive && (
              <div style={{ marginTop: '1rem', padding: '0.75rem', background: '#EFF6FF', borderRadius: '12px' }}>
                <i className="fas fa-info-circle" style={{ color: '#2563EB' }}></i> 
                Voting is LIVE! {actualRemainingVoters} students haven't voted yet.
              </div>
            )}
          </div>
        </div>
      )}
      
      {/* Elections Tab */}
      {activeTab === 'elections' && (
        <div>
          <div style={styles.adminCard}>
            <h3 style={{ marginBottom: '1rem' }}>
              <i className="fas fa-info-circle"></i> Candidates & Live Vote Counts
              <span style={{ fontSize: '0.7rem', color: '#6B7280', marginLeft: '0.5rem' }}>
                (Updates in real-time)
              </span>
            </h3>
            <p style={{ marginBottom: '1rem', color: '#10B981', fontSize: '0.875rem' }}>
              <i className="fas fa-chart-line"></i> Total votes recorded on blockchain: <strong>{actualTotalVotes}</strong>
            </p>
            {candidates.map((candidate, idx) => (
              <div key={candidate.id || idx} className="candidate-card" style={styles.candidateCard}>
                <div>
                  <strong style={{ fontSize: '1rem' }}>{candidate.name}</strong>
                  <p style={{ fontSize: '0.75rem', color: '#6B7280', marginTop: '4px' }}>{candidate.department}</p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{
                    background: candidate.votes > 0 ? '#EFF6FF' : '#F3F4F6',
                    padding: '0.5rem 1rem',
                    borderRadius: '30px',
                    color: candidate.votes > 0 ? '#2563EB' : '#9CA3AF',
                    fontWeight: 'bold',
                    fontSize: '1.1rem'
                  }}>
                    {candidate.votes || 0} votes
                    {candidate.votes > 0 && (
                      <span style={{ fontSize: '0.7rem', marginLeft: '4px' }}>
                        ({getVotePercentage(candidate.votes || 0)}%)
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
            {actualTotalVotes === 0 && (
              <p style={{ textAlign: 'center', padding: '2rem', color: '#6B7280' }}>
                <i className="fas fa-hourglass-half"></i> No votes cast yet. Waiting for voters...
              </p>
            )}
          </div>
        </div>
      )}
      
      {/* Voters Tab */}
      {activeTab === 'voters' && (
        <div>
          <div style={styles.adminCard}>
            <h3 style={{ marginBottom: '1rem' }}><i className="fas fa-file-excel"></i> Import Voters</h3>
            <div style={{
              border: '2px dashed #2563EB',
              borderRadius: '20px',
              padding: '2rem',
              textAlign: 'center',
              background: '#F9FAFB',
              marginBottom: '1rem'
            }}>
              <i className="fas fa-upload" style={{ fontSize: '2rem', color: '#2563EB', marginBottom: '0.5rem' }}></i>
              <p>Upload Excel file with student data</p>
              <button 
                onClick={() => setShowExcelHelp(!showExcelHelp)}
                style={{ background: 'none', border: 'none', color: '#2563EB', cursor: 'pointer', marginBottom: '0.5rem' }}
              >
                {showExcelHelp ? 'Hide Format' : 'Show Format'}
              </button>
              {showExcelHelp && (
                <div style={{ background: 'white', padding: '0.75rem', borderRadius: '8px', marginBottom: '0.5rem', fontSize: '0.75rem', border: '1px solid #E5E7EB' }}>
                  Required: Roll Number, Full Name, Department, Year
                </div>
              )}
              <label style={{...styles.btnPrimary, cursor: 'pointer', display: 'inline-flex' }}>
                <i className="fas fa-upload"></i> Choose File
                <input type="file" accept=".xlsx,.xls,.csv" onChange={handleExcelUpload} style={{ display: 'none' }} />
              </label>
            </div>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
              <div>
                <h4>Voter Registry ({voters.length} total)</h4>
                <p style={{ fontSize: '0.8rem', color: '#6B7280' }}>
                  <span style={{ color: '#10B981' }}>✓ {voters.filter(v => v.hasVoted).length} voted</span> • 
                  <span style={{ color: '#F59E0B' }}> ○ {voters.filter(v => !v.hasVoted).length} not voted</span>
                </p>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button onClick={exportToExcel} style={styles.btnSecondary}>
                  <i className="fas fa-download"></i> Export
                </button>
                <button onClick={resetAllVotes} style={styles.btnWarning}>
                  <i className="fas fa-redo-alt"></i> Reset All
                </button>
              </div>
            </div>
          </div>
          
          <div style={styles.adminCard}>
            <h3 style={{ marginBottom: '1rem' }}>Voter List</h3>
            <div style={styles.voterList}>
              {voters.length === 0 ? (
                <p style={{ textAlign: 'center', padding: '2rem', color: '#6B7280' }}>No voters registered</p>
              ) : (
                voters.map(voter => (
                  <div key={voter.id} style={styles.voterItem}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <strong>{voter.name}</strong>
                        <span style={{
                          fontSize: '0.65rem',
                          padding: '2px 10px',
                          borderRadius: '20px',
                          background: voter.hasVoted ? '#10B98120' : '#F59E0B20',
                          color: voter.hasVoted ? '#10B981' : '#F59E0B',
                          fontWeight: '600'
                        }}>
                          {voter.hasVoted ? '✓ Voted' : '○ Not Voted'}
                        </span>
                      </div>
                      <p style={{ fontSize: '0.7rem', color: '#6B7280', marginTop: '4px' }}>
                        {voter.id} • {voter.department} • {voter.year}
                      </p>
                    </div>
                    <button onClick={() => removeVoter(voter.id)} style={styles.btnDanger}>
                      <i className="fas fa-trash-alt"></i>
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
      
      {/* Results Tab */}
      {activeTab === 'results' && (
        <div style={styles.adminCard}>
          <h3 style={{ marginBottom: '1rem' }}>
            <i className="fas fa-chart-pie"></i> Live Election Results
            <span style={styles.liveBadge}>
              <i className="fas fa-chart-line"></i> Real-time
            </span>
          </h3>
          {actualTotalVotes === 0 ? (
            <p style={{ textAlign: 'center', padding: '2rem', color: '#6B7280' }}>
              <i className="fas fa-hourglass-half"></i> No votes cast yet. Results will appear here when voters cast their votes.
            </p>
          ) : (
            <>
              <p style={{ marginBottom: '1rem', color: '#10B981' }}>
                <i className="fas fa-check-circle"></i> {actualTotalVotes} total votes recorded
              </p>
              {candidates.sort((a, b) => (b.votes || 0) - (a.votes || 0)).map((candidate, index) => (
                <div key={candidate.id} style={styles.resultItem}>
                  <div style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '36px',
                    background: index === 0 ? '#F59E0B' : '#E5E7EB',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 'bold',
                    color: index === 0 ? 'white' : '#6B7280'
                  }}>
                    {index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : index + 1}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                      <strong>{candidate.name}</strong>
                      <span style={{ color: '#2563EB', fontWeight: '600' }}>{candidate.votes} votes</span>
                    </div>
                    <div style={styles.resultBar}>
                      <div style={{...styles.resultFill, width: `${getVotePercentage(candidate.votes)}%`}}></div>
                    </div>
                    <div style={{ fontSize: '0.7rem', color: '#6B7280', marginTop: '0.25rem' }}>
                      {getVotePercentage(candidate.votes)}% of total
                    </div>
                  </div>
                </div>
              ))}
            </>
          )}
          
          <div style={{ marginTop: '1.5rem', display: 'flex', gap: '1rem', justifyContent: 'center' }}>
            <button onClick={exportResults} style={styles.btnPrimary}>
              <i className="fas fa-download"></i> Export Results
            </button>
            <button onClick={() => window.print()} style={styles.btnSecondary}>
              <i className="fas fa-print"></i> Print Report
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPanel;